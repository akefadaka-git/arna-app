import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const baseUrl = process.env.APP_SHELLS_URL ?? 'http://127.0.0.1:4175/tests/fixtures/app-shells.html';
const locales = ['am', 'en'];
const widths = [
  { width: 320, height: 740, label: 'small-phone' },
  { width: 360, height: 800, label: 'phone' },
  { width: 390, height: 844, label: 'large-phone' },
  { width: 768, height: 1024, label: 'tablet' },
  { width: 1440, height: 1000, label: 'desktop' },
];

test('AppHeader brand, action rail and search remain usable at phone, tablet and desktop widths in Amharic and English', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.stack || error.message));
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(baseUrl + '?surface=workspace');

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
    const applicationName = page.getByTestId('app-header-application-name');
    const companyName = page.getByTestId('app-header-company-name');
    const localDate = page.getByTestId('app-header-local-date');
    const localTime = page.getByTestId('app-header-local-time');
    const calendar = page.getByTestId('app-header-calendar');
    const search = page.getByTestId('app-header-search-trigger');
    await expect(brand).toBeVisible();
    await expect(applicationName).toBeVisible();
    await expect(companyName).toBeVisible();
    await expect(localDate).toBeVisible();
    await expect(localTime).toBeVisible();
    await expect(calendar).toBeVisible();
    await expect(search).toBeVisible();
    await expect(symbol).toBeVisible();

    for (const viewport of widths) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      const geometry = await page.evaluate(() => {
        const rect = (selector) => {
          const element = document.querySelector(selector);
          if (!element) throw new Error('Missing element: ' + selector);
          const box = element.getBoundingClientRect();
          return { left: box.left, right: box.right, top: box.top, bottom: box.bottom };
        };
        const brandElement = document.querySelector('[data-testid="arna-brand-root"]');
        const applicationName = document.querySelector('[data-testid="app-header-application-name"]');
        const fullName = applicationName.querySelector('.app-shell__application-name-full');
        const shortName = applicationName.querySelector('.app-shell__application-name-short');
        const headerElement = document.querySelector('[data-testid="app-header-root"]');
        const headerStyle = getComputedStyle(headerElement);
        const brandGridStyle = getComputedStyle(document.querySelector('.app-header__brand'));
        const actions = document.querySelector('.app-header__actions');
        const actionCluster = document.querySelector('.app-shell__header-action-cluster');
        const applicationRect = applicationName.getBoundingClientRect();
        const brandRect = brandElement.getBoundingClientRect();
        const actionStyle = getComputedStyle(actions);
        const clusterStyle = getComputedStyle(actionCluster);
        return {
          viewport: document.documentElement.clientWidth,
          document: document.documentElement.scrollWidth,
          brand: rect('[data-testid="arna-brand-root"]'),
          applicationName: { left: applicationRect.left, right: applicationRect.right, width: applicationRect.width, fullVisible: getComputedStyle(fullName).display !== 'none', shortVisible: getComputedStyle(shortName).display !== 'none' },
          companyName: { width: document.querySelector('[data-testid="app-header-company-name"]').getBoundingClientRect().width, whiteSpace: getComputedStyle(document.querySelector('[data-testid="app-header-company-name"]')).whiteSpace, textOverflow: getComputedStyle(document.querySelector('[data-testid="app-header-company-name"]')).textOverflow },
          localDate: document.querySelector('[data-testid="app-header-local-date"]').textContent.trim(),
          localTime: document.querySelector('[data-testid="app-header-local-time"]').textContent.trim(),
          headerRows: headerStyle.gridTemplateRows.trim().split(/\s+/).length,
          headerColumns: headerStyle.gridTemplateColumns.trim().split(/\s+/).length,
          brandGrid: { rowStart: brandGridStyle.gridRowStart, rowEnd: brandGridStyle.gridRowEnd },
          brandClip: { left: brandRect.left, right: brandRect.right },
          symbol: rect('[data-testid="arna-brand-symbol"]'),
          symbolImage: rect('[data-testid="arna-brand-symbol"] img'),
          actions: {
            ...rect('.app-header__actions'),
            overflowX: actionStyle.overflowX,
          },
          actionCluster: {
            ...rect('.app-shell__header-action-cluster'),
            clientWidth: actionCluster.clientWidth,
            scrollWidth: actionCluster.scrollWidth,
            overflowX: clusterStyle.overflowX,
            flexWrap: clusterStyle.flexWrap,
          },
          search: rect('[data-testid="app-header-search-trigger"]'),
        };
      });
      await expect(brand).toBeVisible();
      await expect(applicationName).toBeVisible();
      await expect(search).toBeVisible();
      await expect(symbol).toBeVisible();
      expect(geometry.document, locale + ' horizontal page overflow at ' + viewport.width + 'px').toBeLessThanOrEqual(geometry.viewport + 1);
      expect(geometry.headerRows, 'header row count at ' + viewport.width + 'px').toBe(viewport.width < 640 ? 5 : 4);
      expect(geometry.headerColumns, 'header must retain three columns at ' + viewport.width + 'px').toBe(3);
      expect(geometry.applicationName.width, locale + ' application name missing at ' + viewport.width + 'px').toBeGreaterThan(0);
      expect(geometry.companyName.width, locale + ' company identity missing at ' + viewport.width + 'px').toBeGreaterThan(0);
      if (viewport.width < 640) {
        expect(geometry.companyName.whiteSpace, locale + ' company identity must wrap instead of truncating').toBe('normal');
        expect(geometry.companyName.textOverflow, locale + ' company identity must not use ellipsis').toBe('clip');
      }
      expect(geometry.localDate.length, locale + ' local date missing').toBeGreaterThan(0);
      expect(geometry.localTime.length, locale + ' local time missing').toBeGreaterThan(0);
      expect(geometry.applicationName.fullVisible !== geometry.applicationName.shortVisible, locale + ' must show exactly one application-name form at ' + viewport.width + 'px').toBe(true);
      expect(geometry.brandGrid.rowStart, 'emblem must start in row one').toBe('brand');
      expect(geometry.brandGrid.rowEnd, 'emblem must span through row four').toBe('brand');
      expect(geometry.symbol.right, locale + ' emblem clipped at ' + viewport.width + 'px: ' + JSON.stringify(geometry)).toBeLessThanOrEqual(geometry.brandClip.right + 1);
      if (viewport.width < 640) {
        const symbolWidth = geometry.symbolImage.right - geometry.symbolImage.left;
        const symbolHeight = geometry.symbolImage.bottom - geometry.symbolImage.top;
        expect(Math.abs(symbolWidth - symbolHeight), locale + ' mobile emblem must remain square at ' + viewport.width + 'px: ' + JSON.stringify(geometry)).toBeLessThanOrEqual(1);
      }
      expect(geometry.actions.left, locale + ' action rail starts outside viewport at ' + viewport.width + 'px').toBeGreaterThanOrEqual(-1);
      expect(geometry.actions.right, locale + ' action rail ends outside viewport at ' + viewport.width + 'px').toBeLessThanOrEqual(geometry.viewport + 1);
      expect(geometry.actions.overflowX, locale + ' action region must not clip dropdown panels').toBe('visible');
      expect(geometry.actionCluster.flexWrap, locale + ' action cluster must wrap at ' + viewport.width + 'px').toBe('wrap');
      expect(geometry.actionCluster.overflowX, locale + ' action cluster must not clip dropdown panels').toBe('visible');
      expect(geometry.actionCluster.scrollWidth, locale + ' action cluster must not overflow horizontally').toBeLessThanOrEqual(geometry.actionCluster.clientWidth + 1);
      const horizontalOverlap = Math.min(geometry.brand.right, geometry.search.right) - Math.max(geometry.brand.left, geometry.search.left);
      const verticalOverlap = Math.min(geometry.brand.bottom, geometry.search.bottom) - Math.max(geometry.brand.top, geometry.search.top);
      expect(horizontalOverlap > 0 && verticalOverlap > 0, locale + ' brand/search overlap at ' + viewport.width + 'px: ' + JSON.stringify(geometry)).toBe(false);

      await page.screenshot({ path: output + '/header-' + locale + '-' + viewport.label + '-' + viewport.width + '.png', fullPage: false });
      await search.click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      await page.screenshot({ path: output + '/search-' + locale + '-' + viewport.label + '-' + viewport.width + '.png', fullPage: false });
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
    }
  }
  const fixtureError = await page.evaluate(() => window.__ARNA_SHELL_FIXTURE_ERROR__ ?? null);
  expect(fixtureError, 'AppShell fixture runtime errors').toBeNull();
  expect(errors, 'AppHeader browser runtime errors').toEqual([]);
});
