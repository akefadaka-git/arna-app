import { mkdirSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const baseUrl = process.env.LAUNCHER_GRID_URL ?? 'http://127.0.0.1:4175/tests/fixtures/launcher-grid.html';
const viewports = [
  { width: 320, height: 740 },
  { width: 360, height: 800 },
  { width: 390, height: 844 },
  { width: 640, height: 900 },
  { width: 768, height: 1024 },
  { width: 1024, height: 900 },
  { width: 1440, height: 960 },
];
const locales = [
  { code: 'am', workspace: 'ወርክስፔስ', portal: 'ባለአክሲዮን ፖርታል', administration: 'አድሚንስትሬሽን' },
  { code: 'en', workspace: 'Workspace', portal: 'Shareholder Portal', administration: 'Administration' },
];

for (const locale of locales) {
  test(`launcher renders ${locale.code} content without overflow at seven breakpoints`, async ({ page }) => {
    const runtimeErrors = [];
    page.on('pageerror', (error) => runtimeErrors.push(error.stack || error.message));
    await page.goto(`${baseUrl}?locale=${locale.code}`);
    await expect(page.getByTestId('launcher-grid-root')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByTestId('launcher-tile-root')).toHaveCount(5);
    await expect(page.getByRole('link', { name: new RegExp(locale.workspace) })).toHaveAttribute('href', 'https://app.maalearna.com.et');
    await expect(page.getByRole('link', { name: new RegExp(locale.portal) })).toHaveAttribute('href', 'https://portal.maalearna.com.et');
    await expect(page.locator('[data-testid="launcher-tile-identity"]')).toHaveCount(4);
    await expect(page.locator('[data-identity="public-website"]')).toHaveCount(0);
    await expect(page.locator('[data-identity="unbranded"]')).toHaveCount(1);

    const screenshotDirectory = 'artifacts/visual-review/launcher-grid';
    mkdirSync(screenshotDirectory, { recursive: true });
    for (const viewport of viewports) {
      await page.setViewportSize(viewport);
      const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        document: document.documentElement.scrollWidth,
        grid: document.querySelector('[data-testid="launcher-grid-grid"]')?.getBoundingClientRect().width ?? 0,
      }));
      expect(dimensions.document, `horizontal overflow at ${viewport.width}px`).toBeLessThanOrEqual(dimensions.viewport + 1);
      expect(dimensions.grid).toBeGreaterThan(0);
      const tiles = page.locator('[data-testid="launcher-tile-root"]');
      for (let index = 0; index < await tiles.count(); index += 1) {
        const rect = await tiles.nth(index).boundingBox();
        expect(rect, `tile ${index} missing at ${viewport.width}px`).not.toBeNull();
        expect(rect.x).toBeGreaterThanOrEqual(0);
        expect(rect.x + rect.width).toBeLessThanOrEqual(viewport.width + 1);
      }
      if ([390, 768, 1440].includes(viewport.width)) {
        await page.screenshot({
          path: `${screenshotDirectory}/launcher-${locale.code}-${viewport.width}.png`,
          fullPage: true,
        });
      }
    }
    expect(runtimeErrors, runtimeErrors.join('\n')).toEqual([]);
  });

  test(`launcher controls, focus, touch targets and WCAG 2.2 AA scan pass in ${locale.code}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${baseUrl}?locale=${locale.code}`);

    const search = page.getByRole('searchbox', { name: 'አፕሊኬሽን ፈልግ' });
    await expect(search).toBeVisible();
    const searchBox = await search.boundingBox();
    expect(searchBox.height).toBeGreaterThanOrEqual(48);

    const categoryGroup = page.getByRole('group', { name: 'በምድብ ይምረጡ' });
    await expect(categoryGroup).toBeVisible();
    const categoryButtons = categoryGroup.getByRole('button');
    for (let index = 0; index < await categoryButtons.count(); index += 1) {
      const rect = await categoryButtons.nth(index).boundingBox();
      expect(rect.height, 'category control must meet 44px target').toBeGreaterThanOrEqual(44);
    }

    await page.keyboard.press('Tab');
    await expect(search).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(categoryButtons.first()).toBeFocused();

    await categoryGroup.getByRole('button', { name: 'አስተዳደር' }).click();
    await expect(page.getByTestId('launcher-tile-root')).toHaveCount(2);
    await expect(page.getByRole('link', { name: new RegExp(locale.administration) })).toBeVisible();
    await search.fill('does-not-exist');
    await expect(page.getByTestId('launcher-grid-root')).toHaveAttribute('data-state', 'no-results');
    await expect(page.getByText('የሚዛመዱ አፕሊኬሽኖች የሉም')).toBeVisible();
    await categoryGroup.getByRole('button', { name: 'ሁሉም' }).click();
    await search.clear();
    await expect(page.getByTestId('launcher-tile-root')).toHaveCount(5);

    const axe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const serious = axe.violations.filter((violation) => ['serious', 'critical'].includes(violation.impact));
    expect(serious, JSON.stringify(serious, null, 2)).toEqual([]);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    const motionStyles = await page.locator('[data-testid="launcher-tile-root"]').first().evaluate((node) => ({
      reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
      transitionProperty: getComputedStyle(node).transitionProperty,
    }));
    expect(motionStyles.reducedMotion).toBe(true);
    expect(motionStyles.transitionProperty).toBe('none');

    await page.emulateMedia({ forcedColors: 'active' });
    await search.focus();
    await page.keyboard.press('Tab');
    for (let index = 0; index < await categoryButtons.count(); index += 1) {
      await page.keyboard.press('Tab');
    }
    await expect(page.locator('[data-testid="launcher-tile-root"]').first()).toBeFocused();
    const focusStyle = await page.locator('[data-testid="launcher-tile-root"]').first().evaluate((node) => getComputedStyle(node).outlineStyle);
    expect(focusStyle).not.toBe('none');
  });
}
