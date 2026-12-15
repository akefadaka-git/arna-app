import { mkdirSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const baseUrl = process.env.APP_SHELLS_URL ?? 'http://127.0.0.1:4175/tests/fixtures/app-shells.html';
const requestedSurface = process.env.APP_SHELL_SURFACE;
const allSurfaces = [
  { key: 'workspace', label: 'Workspace' },
  { key: 'portal', label: 'Shareholder Portal' },
  { key: 'admin', label: 'Administration' },
  { key: 'finance', label: 'Finance' },
];
const surfaces = requestedSurface
  ? allSurfaces.filter((surface) => surface.key === requestedSurface)
  : allSurfaces;
if (requestedSurface && surfaces.length === 0) {
  throw new Error(`Unsupported APP_SHELL_SURFACE: ${requestedSurface}`);
}
const viewports = [
  { width: 320, height: 740 },
  { width: 360, height: 800 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1024, height: 900 },
  { width: 1280, height: 900 },
  { width: 1440, height: 960 },
];

for (const surface of surfaces) {
  test(`mounted ${surface.label} shell renders ARNA chrome and remains responsive`, async ({ page }) => {
    const runtimeErrors = [];
    page.on('pageerror', (error) => runtimeErrors.push(error.stack || error.message));
    page.on('console', (message) => { if (message.type() === 'error') runtimeErrors.push(message.text()); });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${baseUrl}?surface=${surface.key}`);

    const fixtureError = await page.evaluate(() => window.__ARNA_SHELL_FIXTURE_ERROR__ || '');
    const root = page.getByTestId('app-shell-root');
    if (await root.count() === 0) {
      const markup = await page.locator('#app').innerHTML();
      throw new Error(`Mounted shell missing. Runtime errors: ${runtimeErrors.join(' | ')}. Fixture error: ${fixtureError}. App markup: ${markup.slice(0, 1200)}`);
    }
    await expect(root).toBeVisible();

    // Header acceptance is visual and behavioral, not merely a shell-mount check.
    const header = page.getByTestId('app-header-root');
    await expect(header).not.toHaveAttribute('data-sticky', 'true');
    await expect(header).not.toHaveCSS('position', 'sticky');
    await expect(page.getByTestId('app-header-identity')).toBeVisible();
    await expect(page.getByTestId('app-header-company-name')).toBeVisible();
    await expect(page.getByTestId('app-header-tagline')).toBeVisible();
    await expect(page.getByTestId('app-header-breadcrumbs')).toBeVisible();
    await expect(page.getByTestId('app-header-breadcrumbs')).toContainText(/\S/);
    await expect(page.getByTestId('app-header-breadcrumb-current')).toBeVisible();
    await expect(page.getByTestId('app-header-search-trigger')).toHaveAttribute('title', /\S/);
    await expect(page.locator('.app-header-navigation__search-shortcut')).toHaveCount(0);
    const languageToggle = page.getByTestId('language-selector-toggle');
    await expect(languageToggle).toBeVisible();
    await expect(languageToggle).toHaveText(/^(AM|EN)$/);
    await expect(languageToggle).toHaveAttribute('aria-label', /\S/);
    await expect(page.getByTestId('language-selector')).toBeVisible();
    const tooltip = page.locator('.app-shell__header-tooltip').first();
    await expect(tooltip).toHaveAttribute('data-tooltip', /\S/);
    await tooltip.hover();
    const tooltipContent = await tooltip.evaluate((element) => getComputedStyle(element, '::after').content);
    expect(tooltipContent).not.toBe('none');
    expect(tooltipContent).not.toBe('""');

    await expect(page.getByTestId('arna-brand-root')).toBeVisible();
    const brand = page.getByTestId('arna-brand-root');
    const amharicSelected = (await languageToggle.textContent())?.trim() === 'AM';
    if (amharicSelected) {
      await expect(brand).toContainText('ዓርና');
      await expect(brand).not.toContainText('Maale Arna Smart System');
      await expect(page.getByTestId('app-header-company-name')).not.toContainText('Maale Arna Share Company');
      await expect(page.getByTestId('app-header-tagline')).not.toContainText('One platform');
    } else {
      await expect(brand).toContainText('ARNA');
      await expect(brand).not.toContainText('ማሌ ዓርና');
      await expect(page.getByTestId('app-header-company-name')).not.toContainText('ማሌ ዓርና');
      await expect(page.getByTestId('app-header-tagline')).not.toContainText('አንድ መድረክ');
    }
    await expect(page.getByTestId('app-shell-main')).toHaveAttribute('id', 'arna-main-content');
    await expect(page.getByTestId('shell-child-page')).toContainText(surface.label);
    await expect(page.getByTestId('platform-access-header')).toHaveCount(0);
    await page.setViewportSize({ width: 1440, height: 960 });
    await expect(page.getByTestId('platform-access-sidebar').first()).toBeVisible();
    await expect(page.getByTestId('platform-access-footer')).toBeVisible();

    const skip = page.locator('a[href="#arna-main-content"]').first();
    await expect(skip).toBeAttached();
    await skip.focus();
    await expect(skip).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('app-shell-main')).toBeFocused();
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    });

    for (const viewport of viewports) {
      await page.setViewportSize(viewport);
      const dimensions = await page.evaluate(() => {
        const elements = Array.from(document.querySelectorAll('body *'));
        const overflow = elements.map((element) => {
          const rect = element.getBoundingClientRect();
          return {
            tag: element.tagName.toLowerCase(),
            className: typeof element.className === 'string' ? element.className : '',
            testId: element.getAttribute('data-testid'),
            left: Math.round(rect.left * 100) / 100,
            right: Math.round(rect.right * 100) / 100,
            width: Math.round(rect.width * 100) / 100,
          };
        }).filter((element) => element.right > window.innerWidth + 1 || element.left < -1)
          .sort((a, b) => b.right - a.right)
          .slice(0, 16);
        const pseudoElements = elements.flatMap((element) => ['::before', '::after'].map((pseudo) => {
          const style = getComputedStyle(element, pseudo);
          const rect = element.getBoundingClientRect();
          return {
            tag: element.tagName.toLowerCase(),
            className: typeof element.className === 'string' ? element.className : '',
            testId: element.getAttribute('data-testid'),
            pseudo,
            content: style.content,
            position: style.position,
            width: style.width,
            left: style.left,
            right: style.right,
            transform: style.transform,
            hostLeft: Math.round(rect.left * 100) / 100,
            hostRight: Math.round(rect.right * 100) / 100,
          };
        })).filter((item) => item.content !== 'none' && item.content !== 'normal');
        return {
          viewport: document.documentElement.clientWidth,
          document: document.documentElement.scrollWidth,
          body: document.body.scrollWidth,
          overflow,
          pseudoElements: pseudoElements.slice(0, 30),
        };
      });
      expect(
        dimensions.document,
        surface.label + ' horizontal overflow at ' + viewport.width + 'px: ' + JSON.stringify({
          body: dimensions.body,
          overflow: dimensions.overflow,
          pseudoElements: dimensions.pseudoElements,
        }),
      ).toBeLessThanOrEqual(dimensions.viewport + 1);
      const actionLayout = await page.getByTestId('app-header-actions').evaluate((element) => {
        const style = getComputedStyle(element);
        const cluster = element.querySelector('[data-testid="app-header-action-cluster"]');
        const clusterStyle = cluster ? getComputedStyle(cluster) : null;
        const clusterRect = cluster?.getBoundingClientRect();
        const itemRects = cluster
          ? Array.from(cluster.querySelectorAll('.app-shell__header-tooltip')).map((item) => {
              const itemRect = item.getBoundingClientRect();
              return { left: itemRect.left, right: itemRect.right };
            })
          : [];
        const itemsWithinCluster = Boolean(clusterRect) && itemRects.every((item) =>
          item.left >= clusterRect.left - 1 && item.right <= clusterRect.right + 1,
        );
        const rect = element.getBoundingClientRect();
        const headerRect = element.closest('[data-testid="app-header-root"]').getBoundingClientRect();
        return {
          display: style.display,
          flexWrap: style.flexWrap,
          overflowX: style.overflowX,
          clusterDisplay: clusterStyle?.display ?? 'missing',
          clusterFlexWrap: clusterStyle?.flexWrap ?? 'missing',
          itemsWithinCluster,
          left: rect.left,
          right: rect.right,
          headerLeft: headerRect.left,
          headerRight: headerRect.right,
        };
      });
      expect(actionLayout.display).toBe('flex');
      expect(actionLayout.clusterDisplay).toBe('flex');
      expect(actionLayout.clusterFlexWrap, surface.label + ' action cluster should wrap at ' + viewport.width + 'px').toBe('wrap');
      expect(actionLayout.itemsWithinCluster, surface.label + ' header controls should remain inside the action cluster').toBe(true);
      const expectedActionWrap = viewport.width < 1200 ? 'wrap' : 'nowrap';
      expect(actionLayout.flexWrap, surface.label + ' header actions flex-wrap contract at ' + viewport.width + 'px').toBe(expectedActionWrap);
      expect(actionLayout.overflowX, surface.label + ' account and tenant dropdowns must not be clipped').toBe('visible');
      expect(actionLayout.left).toBeGreaterThanOrEqual(actionLayout.headerLeft - 1);
      expect(actionLayout.right).toBeLessThanOrEqual(actionLayout.headerRight + 1);
    }

    await page.evaluate(async () => {
      await Promise.all(Array.from(document.images).map((image) => image.decode().catch(() => undefined)));
      await document.fonts.ready;
    });

    const screenshotDirectory = 'artifacts/visual-review/platform-shells';
    mkdirSync(screenshotDirectory, { recursive: true });

    const themeCases = [
      { key: 'light', colorScheme: 'light', attribute: 'light' },
    ];

    for (const themeCase of themeCases) {
      await page.emulateMedia({ colorScheme: themeCase.colorScheme });
      await page.evaluate((attribute) => {
        if (attribute) document.documentElement.setAttribute('data-theme', attribute);
        else document.documentElement.removeAttribute('data-theme');
      }, themeCase.attribute);

      for (const viewport of [
        { width: 390, height: 844 },
        { width: 768, height: 1024 },
        { width: 1440, height: 960 },
      ]) {
        await page.setViewportSize(viewport);

        if (surface.key === 'workspace' && themeCase.key === 'light' && viewport.width === 1440) {
          const footerLayout = await page.evaluate(() => {
            const footer = document.querySelector('[data-testid="app-footer-root"]');
            const slot = footer?.querySelector('[data-testid="app-footer-slot"]');
            const legal = slot?.querySelector('.arana-footer-content');
            const copyright = slot?.querySelector('.arana-footer-content__copyright');
            const platformLinks = slot?.querySelector('.platform-access--footer');
            const measure = (element) => {
              if (!element) return null;
              const rect = element.getBoundingClientRect();
              const style = getComputedStyle(element);
              return {
                width: Math.round(rect.width),
                display: style.display,
                flex: style.flex,
                gridTemplateColumns: style.gridTemplateColumns,
                minWidth: style.minWidth,
              };
            };
            return {
              attributes: {
                regionCount: footer?.getAttribute('data-region-count'),
                stretchSlot: footer?.getAttribute('data-stretch-slot'),
              },
              footer: measure(footer),
              slot: measure(slot),
              legal: measure(legal),
              copyright: measure(copyright),
              platformLinks: measure(platformLinks),
              slotChildCount: slot?.children.length ?? 0,
            };
          });
          console.log('ARNA footer runtime layout', JSON.stringify(footerLayout));
          expect(footerLayout.attributes.stretchSlot).toBe('true');
          expect(footerLayout.slot.display).toBe('grid');
          // A zero flex basis allocates the available desktop row width instead of allowing the nested grid's min-content width to collapse.
          expect(footerLayout.slot.flex).toBe('1 1 0px');
          expect(footerLayout.slot.width).toBeGreaterThan(600);
          expect(footerLayout.legal.width).toBeGreaterThan(800);
          expect(footerLayout.copyright.width, 'desktop copyright must receive a real text column instead of collapsing to one glyph').toBeGreaterThan(250);
          expect(footerLayout.platformLinks.width).toBeGreaterThan(0);
        }

        await page.screenshot({
          path: `${screenshotDirectory}/${surface.key}-${themeCase.key}-${viewport.width}.png`,
          fullPage: true,
        });
      }

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      const serious = results.violations.filter((item) => ['serious', 'critical'].includes(item.impact));
      expect(serious.map((item) => item.id + ': ' + item.help), JSON.stringify(serious, null, 2)).toEqual([]);
    }
  });
}

test('NEXUS AppHeader and open command search screenshots cover all required widths and locales', async ({ page }) => {
  test.skip(requestedSurface !== 'workspace', 'Capture the shared shell once on the Workspace host.');
  const widths = [320, 360, 390, 640, 768, 1024, 1280, 1440];
  await page.setViewportSize({ width: 390, height: 900 });
  await page.route('**/api/locale', async (route) => {
    const payload = route.request().postDataJSON();
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ data: { locale: payload.locale } }),
    });
  });
  await page.goto(`${baseUrl}?surface=workspace`);
  const header = page.getByTestId('app-header-root');
  await expect(header).toBeVisible();
  for (const locale of ['am', 'en']) {
    const languageToggle = page.getByTestId('language-selector-toggle');
    const activeLocale = (await languageToggle.textContent())?.trim() === 'AM' ? 'am' : 'en';
    if (activeLocale !== locale) await languageToggle.click();
    await expect(languageToggle).toHaveText(locale === 'am' ? 'AM' : 'EN');
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      await expect(header).toBeVisible();
      await page.waitForTimeout(80);
      if (width <= 390) {
        const brand = page.getByTestId('arna-brand-root');
        const search = page.getByTestId('app-header-search-trigger');
        await expect(brand).toBeVisible();
        await expect(search).toBeVisible();
        const [brandBounds, searchBounds] = await Promise.all([
          brand.boundingBox(),
          search.boundingBox(),
        ]);
        expect(brandBounds, `brand should have a visible box at ${width}px (${locale})`).not.toBeNull();
        expect(searchBounds, `search should have a visible box at ${width}px (${locale})`).not.toBeNull();
        const overlaps = brandBounds.x < searchBounds.x + searchBounds.width
          && brandBounds.x + brandBounds.width > searchBounds.x
          && brandBounds.y < searchBounds.y + searchBounds.height
          && brandBounds.y + brandBounds.height > searchBounds.y;
        expect(overlaps, `brand and search must not overlap at ${width}px (${locale})`).toBe(false);
      }
      const base = `artifacts/app-header-review/${locale}/${width}`;
      mkdirSync(base, { recursive: true });
      await header.screenshot({ path: `${base}/app-header.png` });
      await page.getByTestId('app-header-search-trigger').click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      await dialog.screenshot({ path: `${base}/command-search-open.png` });
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
    }
  }
});



for (const surface of surfaces) {
  test(`mounted ${surface.label} AppShell opens an accessible mobile drawer and restores focus on close`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${baseUrl}?surface=${surface.key}`);
    await expect(page.getByTestId('app-shell-root')).toBeVisible();

    const toggle = page.getByTestId('app-header-mobile-toggle');
    const drawer = page.getByTestId('app-mobile-drawer-root');
    const close = page.getByTestId('app-mobile-drawer-close');
    const previousOverflow = await page.evaluate(() => document.body.style.overflow);

    await expect(toggle).toBeVisible();
    await toggle.click();
    await expect(drawer).toBeVisible();
    await expect(drawer).toHaveAttribute('open', '');
    await expect(drawer).toHaveRole('dialog');
    await expect(close).toBeVisible();
    await expect(drawer.getByTestId('app-mobile-drawer-body')).toBeVisible();
    await expect(drawer.getByRole('link').first(), `${surface.label} drawer should expose permission-filtered navigation`).toBeVisible();
    await expect(page.locator('body')).toHaveCSS('overflow', 'hidden');
    // Capture the settled modal, not the first animation frame.
    await drawer.evaluate(async (element) => {
      await Promise.all(element.getAnimations({ subtree: true }).map((animation) =>
        animation.finished.catch(() => undefined),
      ));
    });
    const drawerBounds = await drawer.boundingBox();
    expect(drawerBounds?.width ?? 0, 'mobile drawer must render at its intended sidebar width').toBeGreaterThan(200);

    const screenshotDirectory = 'artifacts/visual-review/app-shell-mobile-drawer';
    mkdirSync(screenshotDirectory, { recursive: true });
    await page.screenshot({
      path: `${screenshotDirectory}/${surface.key}-390-open.png`,
      fullPage: true,
    });

    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await expect(toggle).toBeFocused();
    await expect(page.locator('body')).toHaveCSS('overflow', previousOverflow || 'visible');

    await toggle.click();
    await expect(drawer).toBeVisible();
    await close.click();
    await expect(drawer).toBeHidden();
    await expect(toggle).toBeFocused();
  });
}


for (const surface of allSurfaces) {
  test(`authenticated ${surface.label} account dropdown renders identity and tenant in Amharic and English`, async ({ page }) => {
    const screenshotDirectory = `artifacts/visual-review/account-menu-review/${surface.key}`;
    mkdirSync(screenshotDirectory, { recursive: true });
    await page.route('**/api/locale', async (route) => {
      const payload = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ data: { locale: payload.locale } }),
      });
    });

    for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 960 }]) {
      await page.setViewportSize(viewport);
      await page.goto(`${baseUrl}?surface=${surface.key}`);
      await expect(page.getByTestId('app-shell-root')).toBeVisible();
      const languageToggle = page.getByTestId('language-selector-toggle');

      for (const locale of ['am', 'en']) {
        const activeLocale = (await languageToggle.textContent())?.trim() === 'AM' ? 'am' : 'en';
        if (activeLocale !== locale) await languageToggle.click();
        await expect(languageToggle).toHaveText(locale === 'am' ? 'AM' : 'EN');

        const trigger = page.getByTestId('user-menu-trigger');
        await expect(trigger).toBeVisible();
        await trigger.click();
        const panel = page.getByTestId('dropdown-menu-panel').filter({ visible: true });
        await expect(panel).toBeVisible();
        await panel.evaluate(async (element) => {
          await Promise.all(element.getAnimations({ subtree: true }).map((animation) =>
            animation.finished.catch(() => undefined),
          ));
        });
        await page.mouse.move(0, 0);
        // The click leaves the trigger focused; blur it to dismiss its tooltip
        // while preserving the controlled dropdown's open state.
        await trigger.evaluate((element) => element.blur());
        await expect(trigger).not.toBeFocused();
        const accountTooltip = page.locator('.app-shell__header-tooltip--account');
        await expect.poll(() => accountTooltip.evaluate((element) =>
          getComputedStyle(element, '::after').opacity,
        )).toBe('0');
        await expect(panel).toBeVisible();
        await expect(page.getByTestId('user-menu-identity')).toBeVisible();
        await expect(page.getByTestId('user-menu-tenant')).toContainText('Maale Arna Share Company');
        await expect(panel).toContainText(locale === 'am' ? 'የተጠቃሚ መለያ' : 'Account');
        await expect(panel).toContainText(locale === 'am' ? 'ድርጅት' : 'Organization');
        await expect(panel).toContainText(locale === 'am' ? 'ውጣ' : 'Sign out');

        const panelBounds = await panel.boundingBox();
        expect(panelBounds).not.toBeNull();
        expect(panelBounds.x).toBeGreaterThanOrEqual(0);
        expect(panelBounds.x + panelBounds.width).toBeLessThanOrEqual(viewport.width + 1);
        await page.evaluate(async () => {
          await Promise.all(Array.from(document.images).map((image) => image.decode().catch(() => undefined)));
          await document.fonts.ready;
        });
        await page.screenshot({
          path: `${screenshotDirectory}/${locale}-${viewport.width}.png`,
          fullPage: false,
        });
        await page.keyboard.press('Escape');
        await expect(panel).toBeHidden();
      }
    }
  });
}
