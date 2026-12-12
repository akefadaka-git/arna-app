import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const baseUrl = process.env.APP_SHELLS_URL ?? 'http://127.0.0.1:4175/tests/fixtures/app-shells.html';
const locales = ['am', 'en'];

function luminance([r, g, b]) {
  const linear = (channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}
function parseCssColor(value) {
  const srgb = value.match(/color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\)/i);
  if (srgb) {
    return {
      rgb: srgb.slice(1, 4).map((channel) => Number(channel) * 255),
      alpha: srgb[4] === undefined ? 1 : Number(srgb[4]),
    };
  }
  const rgb = value.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)/i);
  if (rgb) {
    return {
      rgb: rgb.slice(1, 4).map(Number),
      alpha: rgb[4] === undefined ? 1 : Number(rgb[4]),
    };
  }
  const hex = value.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    const value = hex[1].length === 3 ? hex[1].split('').map((part) => part + part).join('') : hex[1];
    return { rgb: [0, 2, 4].map((index) => Number.parseInt(value.slice(index, index + 2), 16)), alpha: 1 };
  }
  return null;
}
function composite(foreground, background) {
  return foreground.rgb.map((channel, index) => channel * foreground.alpha + background[index] * (1 - foreground.alpha));
}
function contrastRatio(foreground, background) {
  const first = luminance(foreground);
  const second = luminance(background);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

for (const locale of locales) {
  test(`AppShell gradient contrast is manually resolved to WCAG AA: ${locale}`, async ({ page }) => {
    await page.route('**/api/notifications/unread-count', (route) => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true, data: { count: 0, unread_count: 0 }, count: 0, unread_count: 0 }),
    }));
    await page.goto(baseUrl + '?surface=launcher');
    await page.evaluate((code) => {
      localStorage.setItem('arna.locale', code);
      document.documentElement.lang = code;
    }, locale);
    await page.reload();

    const axe = await new AxeBuilder({ page }).analyze();
    expect(
      axe.violations.filter((violation) => violation.id === 'color-contrast'),
      JSON.stringify(axe.violations.filter((violation) => violation.id === 'color-contrast'), null, 2),
    ).toEqual([]);
    const contrast = axe.incomplete.find((item) => item.id === 'color-contrast');
    if (!contrast) return;
    expect(contrast.nodes.length).toBeGreaterThan(0);
    for (const node of contrast.nodes) {
      expect(node.failureSummary ?? '', JSON.stringify(node.target)).toContain('background gradient');
    }

    const results = await page.evaluate((nodes) => nodes.map((node) => {
      const target = node.target.find((selector) => {
        try { return document.querySelector(selector) !== null; } catch { return false; }
      });
      const element = target ? document.querySelector(target) : null;
      if (!element) return { target, error: 'Axe target not found' };
      const style = getComputedStyle(element);
      const foreground = style.color;
      const backgrounds = [];
      let current = element;
      let hasOpaqueBackground = false;
      const isOpaqueColor = (value) => {
        const srgb = value.match(/^color\(srgb\s+[\d.]+\s+[\d.]+\s+[\d.]+(?:\s*\/\s*([\d.]+))?\)$/i);
        if (srgb) return srgb[1] === undefined || Number(srgb[1]) >= 0.999;
        if (/^rgba\(/i.test(value)) {
          const channels = value.match(/[\d.]+/g) ?? [];
          return channels.length < 4 || Number(channels[3]) >= 0.999;
        }
        return /^rgb\(/i.test(value) || /^#[0-9a-f]{3,8}$/i.test(value);
      };
      while (current && !hasOpaqueBackground) {
        const computed = getComputedStyle(current);
        const imageColors = computed.backgroundImage.match(/color\(srgb[^)]*\)|rgba?\([^)]*\)|#[0-9a-f]{3,8}/gi) ?? [];
        for (const color of imageColors) backgrounds.push(color);
        if (computed.backgroundColor && computed.backgroundColor !== 'rgba(0, 0, 0, 0)' && computed.backgroundColor !== 'transparent') {
          backgrounds.push(computed.backgroundColor);
        }
        hasOpaqueBackground = [...imageColors, computed.backgroundColor].some((value) => value && isOpaqueColor(value));
        current = current.parentElement;
      }
      const fontSize = Number.parseFloat(style.fontSize) || 16;
      const fontWeight = Number.parseInt(style.fontWeight, 10) || 400;
      const large = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700);
      return { target, foreground, backgrounds, hasOpaqueBackground, threshold: large ? 3 : 4.5 };
    }), contrast.nodes);
    expect(results.every((item) => !item.error && item.hasOpaqueBackground && item.backgrounds.length > 0), JSON.stringify(results, null, 2)).toBe(true);

    const normalized = results.map((item) => {
      const foreground = parseCssColor(item.foreground);
      const parsedBackgrounds = item.backgrounds.map(parseCssColor).filter(Boolean);
      const opaqueBackgrounds = parsedBackgrounds.filter((color) => color.alpha >= 0.999).map((color) => color.rgb);
      const translucentBackgrounds = parsedBackgrounds.filter((color) => color.alpha < 0.999);
      const effectiveBackgrounds = [
        ...opaqueBackgrounds,
        ...translucentBackgrounds.flatMap((color) => opaqueBackgrounds.map((base) => composite(color, base))),
      ];
      expect(effectiveBackgrounds.length, `${item.target} must resolve at least one opaque background`).toBeGreaterThan(0);
      const ratios = effectiveBackgrounds.map((background) => contrastRatio(foreground.rgb, background));
      return {
        target: item.target,
        threshold: item.threshold,
        foreground: item.foreground,
        backgrounds: item.backgrounds,
        ratios,
        minimum: Math.min(...ratios),
      };
    });
    console.log('APPSHELL_GRADIENT_CONTRAST_AUDIT', locale, JSON.stringify(normalized));
    for (const item of normalized) {
      expect(Number.isFinite(item.minimum), `${item.target} must have a finite measured contrast ratio`).toBe(true);
      expect(item.minimum, `${item.target} gradient contrast must meet WCAG AA`).toBeGreaterThanOrEqual(item.threshold);
    }
  });
}
