import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const baseUrl = process.env.APP_SHELLS_URL ?? 'http://127.0.0.1:4175/tests/fixtures/app-shells.html';
const locales = ['am', 'en'];
const widths = [
  { width: 320, height: 740 },
  { width: 360, height: 800 },
  { width: 390, height: 844 },
];

test('AppHeader brand and search remain separated at 320/360/390px in Amharic and English', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.stack || error.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${baseUrl}?surface=workspace`);

  const output = 'artifacts/app-header-review';
  mkdirSync(output, { recursive: true });

  for (const locale of locales) {
    await page.evaluate((code) => {
      localStorage.setItem('arna.locale', code);
      document.documentElement.lang = code;
    }, locale);
    await page.reload();
    await expect(page.getByTestId('app-shell-root')).toBeVisible();
    const brand = page.getByTestId('arna-brand-root');
    const symbol = page.getByTestId('arna-brand-symbol');
    const search = page.getByTestId('app-header-search-trigger');
    await expect(brand).toBeVisible();
    await expect(search).toBeVisible();
    await expect(symbol).toBeHidden();

    for (const viewport of widths) {
      await page.setViewportSize(viewport);
      const geometry = await page.evaluate(() => {
        const rect = (selector) => {
          const element = document.querySelector(selector);
          if (!element) throw new Error('Missing element: ' + selector);
          const box = element.getBoundingClientRect();
          return { left: box.left, right: box.right, top: box.top, bottom: box.bottom };
        };
        const brandElement = document.querySelector('[data-testid="arna-brand-root"]');
        const brandLabel = document.querySelector('[data-testid="arna-brand-application"]');
        const range = document.createRange();
        range.selectNodeContents(brandLabel);
        const labelRect = range.getBoundingClientRect();
        const brandRect = brandElement.getBoundingClientRect();
        return {
          viewport: document.documentElement.clientWidth,
          document: document.documentElement.scrollWidth,
          brand: rect('[data-testid="arna-brand-root"]'),
          brandLabel: { left: labelRect.left, right: labelRect.right, width: labelRect.width, text: brandLabel.textContent.trim() },
          brandClip: { left: brandRect.left, right: brandRect.right },
          search: rect('[data-testid="app-header-search-trigger"]'),
        };
      });
      await expect(brand).toBeVisible();
      await expect(search).toBeVisible();
      await expect(symbol).toBeHidden();
      expect(geometry.document, `${locale} horizontal overflow at ${viewport.width}px`).toBeLessThanOrEqual(geometry.viewport + 1);
      expect(geometry.brandLabel.width, `${locale} brand label missing at ${viewport.width}px`).toBeGreaterThan(0);
      expect(geometry.brandLabel.left, `${locale} brand label clipped at its start: ${JSON.stringify(geometry)}`).toBeGreaterThanOrEqual(geometry.brandClip.left - 1);
      expect(geometry.brandLabel.right, `${locale} brand label clipped at its end: ${JSON.stringify(geometry)}`).toBeLessThanOrEqual(geometry.brandClip.right + 1);
      const horizontalOverlap = Math.min(geometry.brand.right, geometry.search.right) - Math.max(geometry.brand.left, geometry.search.left);
      const verticalOverlap = Math.min(geometry.brand.bottom, geometry.search.bottom) - Math.max(geometry.brand.top, geometry.search.top);
      expect(horizontalOverlap > 0 && verticalOverlap > 0, `${locale} brand/search overlap at ${viewport.width}px: ${JSON.stringify(geometry)}`).toBe(false);

      await page.screenshot({ path: `${output}/header-${locale}-${viewport.width}.png`, fullPage: false });
      await search.click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      await page.screenshot({ path: `${output}/search-${locale}-${viewport.width}.png`, fullPage: false });
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
    }
  }
  const fixtureError = await page.evaluate(() => window.__ARNA_SHELL_FIXTURE_ERROR__ ?? null);
  expect(fixtureError, 'AppShell fixture runtime errors').toBeNull();
  expect(errors, 'AppHeader browser runtime errors').toEqual([]);
});
