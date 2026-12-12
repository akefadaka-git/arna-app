import { mkdirSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const baseUrl = process.env.APP_SHELLS_URL ?? 'http://127.0.0.1:4175/tests/fixtures/app-shells.html';
const locales = [
  { code: 'am', workspace: 'ወርክስፔስ', portal: 'ባለአክሲዮን ፖርታል', administration: 'አድሚንስትሬሽን' },
  { code: 'en', workspace: 'Workspace', portal: 'Shareholder Portal', administration: 'Administration' },
];
const viewports = [
  { width: 320, height: 740 },
  { width: 360, height: 800 },
  { width: 390, height: 844 },
  { width: 640, height: 900 },
  { width: 768, height: 1024 },
  { width: 1024, height: 900 },
  { width: 1440, height: 960 },
];

function contrastRatio(foreground, background) {
  const channels = (value) => {
    const hex = value.match(/^#([0-9a-f]{6})$/i)?.[1];
    const match = hex
      ? [0, 2, 4].map((offset) => Number.parseInt(hex.slice(offset, offset + 2), 16))
      : value.match(/[\d.]+/g)?.slice(0, 3).map(Number);
    if (!match || match.length !== 3) throw new Error('Unsupported color value: ' + value);
    return match.map((channel) => {
      const normalized = channel / 255;
      return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
    });
  };
  const luminance = (value) => {
    const [r, g, b] = channels(value);
    return (0.2126 * r) + (0.7152 * g) + (0.0722 * b);
  };
  const first = luminance(foreground);
  const second = luminance(background);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}
for (const locale of locales) {
  test(`AppShell-mounted launcher: ${locale.code}, real shell width, responsive layout and complete Axe scan`, async ({ page }) => {
    const runtimeErrors = [];
    page.on('pageerror', (error) => runtimeErrors.push(error.stack || error.message));
    page.on('console', (message) => { if (message.type() === 'error') runtimeErrors.push(message.text()); });
    await page.route('**/api/notifications/unread-count', (route) => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true, data: { count: 0, unread_count: 0 }, count: 0, unread_count: 0 }),
    }));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${baseUrl}?surface=launcher`);
    await page.evaluate((code) => {
      localStorage.setItem('arna.locale', code);
      document.documentElement.lang = code;
    }, locale.code);
    await page.reload();

    await expect(page.getByTestId('app-shell-root')).toBeVisible();
    await expect(page.getByTestId('app-shell-main')).toBeVisible();
    await expect(page.getByTestId('app-shell-content')).toBeVisible();
    await expect(page.getByTestId('app-shell-launcher-page')).toBeVisible();
    await expect(page.getByTestId('launcher-grid-root')).toBeVisible();
    await expect(page.getByTestId('launcher-tile-root')).toHaveCount(5);
    await expect(page.locator('[data-testid="launcher-tile-root"][data-slug="app"]')).toHaveAttribute('href', 'https://app.maalearna.com.et');
    await expect(page.locator('[data-testid="launcher-tile-root"][data-slug="portal"]')).toHaveAttribute('href', 'https://portal.maalearna.com.et');
    await expect(page.locator('[data-testid="launcher-tile-identity"]')).toHaveCount(4);
    await expect(page.locator('[data-identity="public-website"]')).toHaveCount(0);
    await expect(page.locator('[data-identity="unbranded"]')).toHaveCount(1);

    const screenshotDirectory = 'artifacts/visual-review/launcher-app-shell';
    mkdirSync(screenshotDirectory, { recursive: true });
    for (const viewport of viewports) {
      await page.setViewportSize(viewport);
      const dimensions = await page.evaluate(() => {
        const main = document.querySelector('[data-testid="app-shell-main"]');
        const content = document.querySelector('[data-testid="app-shell-content"]');
        const grid = document.querySelector('[data-testid="launcher-grid-grid"]');
        const rect = (element) => {
          const box = element?.getBoundingClientRect();
          return box ? { x: Math.round(box.x), width: Math.round(box.width), right: Math.round(box.right) } : null;
        };
        return {
          viewport: document.documentElement.clientWidth,
          document: document.documentElement.scrollWidth,
          main: rect(main),
          content: rect(content),
          grid: rect(grid),
        };
      });
      expect(dimensions.document, `horizontal overflow at ${viewport.width}px`).toBeLessThanOrEqual(dimensions.viewport + 1);
      expect(dimensions.grid?.width ?? 0).toBeGreaterThan(0);
      expect(dimensions.grid.x).toBeGreaterThanOrEqual(0);
      expect(dimensions.grid.right).toBeLessThanOrEqual(viewport.width + 1);
      if (viewport.width === 1440) {
        console.log('AppShell launcher desktop geometry', JSON.stringify(dimensions));
        expect(dimensions.content.width, 'AppShell content should use the real desktop column, not the isolated fixture width').toBeGreaterThan(900);
        expect(dimensions.grid.width, 'launcher grid should occupy the available desktop content width').toBeGreaterThan(850);
      }
      if ([390, 768, 1440].includes(viewport.width)) {
        await page.screenshot({
          path: `${screenshotDirectory}/launcher-${locale.code}-${viewport.width}.png`,
          fullPage: true,
        });
      }
    }

    await page.setViewportSize({ width: 390, height: 844 });
    const search = page.getByRole('searchbox', { name: 'አፕሊኬሽን ፈልግ' });
    await expect(search).toBeVisible();
    const searchRect = await search.boundingBox();
    expect(searchRect.height).toBeGreaterThanOrEqual(48);
    const categoryGroup = page.getByRole('group', { name: 'በምድብ ይምረጡ' });
    await expect(categoryGroup).toBeVisible();
    const categoryButtons = categoryGroup.getByRole('button');
    for (let index = 0; index < await categoryButtons.count(); index += 1) {
      const rect = await categoryButtons.nth(index).boundingBox();
      expect(rect.height).toBeGreaterThanOrEqual(44);
    }

    // Every closed menu trigger must keep a real, hidden aria-controls target
    // mounted; opening a menu must reveal that same target.
    const menuTriggers = page.locator('[aria-haspopup="menu"][aria-controls]');
    const menuTriggerCount = await menuTriggers.count();
    expect(menuTriggerCount, 'the mounted shell must expose menu triggers').toBeGreaterThan(0);
    for (let index = 0; index < menuTriggerCount; index += 1) {
      const trigger = menuTriggers.nth(index);
      const targetId = await trigger.getAttribute('aria-controls');
      expect(targetId, 'menu trigger must expose aria-controls').toBeTruthy();
      await expect(trigger).toHaveAttribute('aria-expanded', 'false');
      const target = page.locator('#' + targetId);
      await expect(target, 'closed aria-controls target must remain in the DOM').toHaveCount(1);
      await expect(target, 'closed menu target must be hidden').toBeHidden();
    }
    // The language selector is a two-option segmented control, not a popup menu.
    // Verify both locale actions and the single selected state before the Axe scan.
    const languageSelector = page.getByTestId('language-selector');
    await expect(languageSelector).toBeVisible();
    const languageOptions = [
      page.getByTestId('language-selector-am'),
      page.getByTestId('language-selector-en'),
    ];
    for (const option of languageOptions) await expect(option).toBeVisible();
    await expect(languageSelector.locator('[aria-pressed="true"]')).toHaveCount(1);
    const selectedLocale = await languageSelector.locator('[aria-pressed="true"]').getAttribute('data-testid');
    expect(selectedLocale).toBe(locale.code === 'am' ? 'language-selector-am' : 'language-selector-en');

    // Axe cannot calculate contrast over gradient surfaces; manually test each
    // affected text family against both surface-gradient endpoints and badge surface.
    const manualContrast = await page.evaluate(() => {
      const root = getComputedStyle(document.documentElement);
      const token = (name) => root.getPropertyValue(name).trim();
      const samples = [
        { selector: '.arana-copyright', label: 'footer copyright', backgrounds: [token('--arna-color-surface-raised'), token('--arna-color-surface-page')] },
        { selector: '.arana-footer-content__link', label: 'footer legal/support links', backgrounds: [token('--arna-color-surface-raised'), token('--arna-color-surface-page')] },
        { selector: '.platform-access--footer a', label: 'footer platform links', backgrounds: [token('--arna-color-surface-raised'), token('--arna-color-surface-page')] },
        { selector: '.app-footer__version', label: 'footer version', backgrounds: [token('--arna-color-surface-raised'), token('--arna-color-surface-page')] },
        { selector: '.platform-access__count', label: 'platform count badge', backgrounds: [token('--arna-color-surface-accent')] },
      ];
      return samples.flatMap((sample) => [...document.querySelectorAll(sample.selector)].map((element) => ({
        label: sample.label, foreground: getComputedStyle(element).color, backgrounds: sample.backgrounds,
      })));
    });
    const contrastAudit = manualContrast.map((sample) => ({
      ...sample, ratios: sample.backgrounds.map((background) => contrastRatio(sample.foreground, background)),
    }));
    expect(contrastAudit.length, 'all Axe-incomplete text families must be represented').toBeGreaterThanOrEqual(5);
    for (const sample of contrastAudit) {
      for (const ratio of sample.ratios) {
        expect(ratio, sample.label + ' contrast must meet WCAG AA (4.5:1): ' + JSON.stringify(sample)).toBeGreaterThanOrEqual(4.5);
      }
    }

    const axe = await new AxeBuilder({ page }).analyze();
    const axeReport = {
      passes: axe.passes.map(({ id, impact, description, help, nodes }) => ({
        id, impact, description, help, nodes: nodes.length,
      })),
      violations: axe.violations,
      incomplete: axe.incomplete.map(({ id, impact, description, help, nodes }) => ({
        id, impact, description, help,
        nodes: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })),
      })),
      manualContrastAudit: contrastAudit,
      languageMenuAriaControls: { id: controlledMenuId, targetCount: 1 },
      inapplicable: axe.inapplicable.map(({ id, description }) => ({ id, description })),
    };
    console.log(`AppShell launcher complete Axe report [${locale.code}]`, JSON.stringify(axeReport, null, 2));
    expect(axe.violations, JSON.stringify(axe.violations, null, 2)).toEqual([]);

    expect(runtimeErrors, runtimeErrors.join('\\n')).toEqual([]);
  });
}
