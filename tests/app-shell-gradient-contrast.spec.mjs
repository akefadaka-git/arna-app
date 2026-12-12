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
function parseColor(value) {
  const match = value.match(/[\d.]+/g)?.map(Number);
  if (!match || match.length < 3) return null;
  return match.slice(0, 3).map((channel) => channel <= 1 && value.includes('rgba') ? channel * 255 : channel);
}
function ratio(foreground, background) {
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
    expect(axe.violations, JSON.stringify(axe.violations, null, 2)).toEqual([]);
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
      const foreground = getComputedStyle(element).color;
      const backgrounds = [];
      let current = element;
      while (current && backgrounds.length === 0) {
        const style = getComputedStyle(current);
        const imageColors = style.backgroundImage.match(/rgba?\([^)]*\)|#[0-9a-f]{3,8}/gi) ?? [];
        for (const color of imageColors) backgrounds.push(color);
        if (style.backgroundColor && style.backgroundColor !== 'rgba(0, 0, 0, 0)' && style.backgroundColor !== 'transparent') {
          backgrounds.push(style.backgroundColor);
        }
        if (backgrounds.length === 0) current = current.parentElement;
      }
      const fontSize = Number.parseFloat(getComputedStyle(element).fontSize) || 16;
      const fontWeight = Number.parseInt(getComputedStyle(element).fontWeight, 10) || 400;
      const large = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700);
      return { target, foreground, backgrounds, threshold: large ? 3 : 4.5 };
    }), contrast.nodes);
    expect(results.every((item) => !item.error && item.backgrounds.length > 0), JSON.stringify(results, null, 2)).toBe(true);

    const normalized = results.map((item) => {
      const foreground = item.foreground.match(/[\d.]+/g)?.slice(0, 3).map(Number);
      const backgrounds = item.backgrounds.map((value) => value.match(/[\d.]+/g)?.slice(0, 3).map(Number)).filter((value) => value?.length === 3);
      const ratios = backgrounds.map((background) => ratio(foreground, background));
      return { target: item.target, threshold: item.threshold, ratios, minimum: Math.min(...ratios) };
    });
    console.log('APPSHELL_GRADIENT_CONTRAST_AUDIT', locale, JSON.stringify(normalized));
    for (const item of normalized) {
      expect(item.minimum, `${item.target} gradient contrast must meet WCAG AA`).toBeGreaterThanOrEqual(item.threshold);
    }
  });
}
