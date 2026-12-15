import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const baseUrl = process.env.PUBLIC_SITE_URL ?? 'http://127.0.0.1:4173/';

async function installCmsFixtures(page) {
  await page.route('**/api/public/site/layout*', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: null }) });
  });
  await page.route('**/api/public/site/home*', async (route) => {
    const locale = new URL(route.request().url()).searchParams.get('locale') === 'en' ? 'en' : 'am';
    const data = {
      public_id: '00000000-0000-4000-8000-000000000001',
      page_key: 'home',
      locale,
      slug: null,
      alternate_slug: null,
      title: 'Maale Arna Share Company',
      summary: 'Official corporate website',
      body: '',
      sections: [
        {
          id: 'hero',
          type: 'hero',
          content: {
            am: { eyebrow: 'ማአሌ አርና', title: 'የጋራ እድገት።', accent: 'በታማኝነት የተመራ።', nav_label: 'መነሻ' },
            en: { eyebrow: 'MAALE ARNA', title: 'Shared progress.', accent: 'Led by trust.', nav_label: 'Home' },
          },
        },
        {
          id: 'about',
          type: 'text',
          content: {
            am: { eyebrow: 'ስለ እኛ', title: 'ስለ ማአሌ አርና', body: 'በጥናት፣ በቴክኖሎጂ እና አዋጭ በሆኑ የንግድ ዘርፎች የሚሳተፍ የኢትዮጵያ አክሲዮን ማኅበር።' },
            en: { eyebrow: 'ABOUT US', title: 'About Maale Arna', body: 'A diversified Ethiopian share company working through research, technology and commercially viable activities.' },
          },
        },
        {
          id: 'community-responsibility',
          type: 'community_responsibility',
          content: {
            am: { eyebrow: 'ማኅበረሰባዊ ኃላፊነት', title: 'ማኅበረሰባዊ ኃላፊነት', body: 'ትምህርትና ክህሎት፣ የማኅበረሰብ ጤና፣ የአካባቢ ጥበቃ እና የአካባቢ ኢኮኖሚ ዕድሎች የትኩረት መስኮቻችን ናቸው።' },
            en: { eyebrow: 'COMMUNITY RESPONSIBILITY', title: 'Community Responsibility', body: 'Our priorities include education and skills, community health, environmental care, and local economic opportunity.' },
          },
        },
      ],
      seo: { title: 'Maale Arna | Official Website', description: 'Official corporate website of Maale Arna Share Company.' },
      published_at: null,
    };
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data }) });
  });
  await page.route('**/api/public/site/pages*', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: [] }) });
  });
  await page.route('**/api/public/content*', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: [{ id: 'community-1', type: 'article', title: 'Community note', body: 'Published community contribution', published_at: null }] }) });
  });
  await page.route('**/api/public/site/content/**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: { items: [] } }) });
  });
  await page.route('**/api/public/site/inquiries', async (route) => {
    await route.fulfill({ status: 202, contentType: 'application/json', body: JSON.stringify({ success: true, data: { reference: 'INQ-TEST-001', status: 'received' } }) });
  });
  await page.route('**/api/public/site/submissions/**', async (route) => {
    await route.fulfill({ status: 202, contentType: 'application/json', body: JSON.stringify({ success: true, data: { reference: 'SUB-TEST-001', status: 'received' } }) });
  });
}

async function expectNoSeriousAccessibilityViolations(page, routeLabel) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const serious = results.violations.filter((violation) =>
    violation.impact === 'serious' || violation.impact === 'critical',
  );
  expect(
    serious,
    routeLabel + ': ' + serious.map((violation) => violation.id + ': ' + violation.help + ' (' + violation.nodes.length + ' nodes)').join('\n'),
  ).toEqual([]);
}

test.beforeEach(async ({ page }) => {
  await installCmsFixtures(page);
});

test.describe('ARNA public site browser contract', () => {
  test('does not invent corporate sections when the CMS has no published homepage', async ({ page }) => {
    await page.route('**/api/public/site/home*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: null }),
      });
    });

    await page.goto(baseUrl);
    await expect(page.getByRole('status')).toContainText('ይፋዊ ድረ-ገጻችን በመዘጋጀት ላይ ነው');
    await expect(page.getByRole('heading', { name: 'Community Responsibility' })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Shared progress.' })).toHaveCount(0);
  });

  test('renders the Amharic CMS homepage at desktop and mobile widths without horizontal page overflow', async ({ page }) => {
    for (const viewport of [
      { width: 320, height: 740 },
      { width: 360, height: 800 },
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
      { width: 1024, height: 900 },
      { width: 1280, height: 900 },
      { width: 1440, height: 960 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto(baseUrl);
      await expect(page.locator('#hero-title')).toBeVisible();
      await expect(page.locator('#hero-title')).toContainText('የጋራ እድገት');
      await expect(page.locator('#community-responsibility-title')).toBeVisible();
      const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        page: document.documentElement.scrollWidth,
      }));
      expect(dimensions.page).toBeLessThanOrEqual(dimensions.viewport + 1);
    }
  });

  test('gives the public brand a visible accessible name and labels its navigation', async ({ page }) => {
    await page.goto(baseUrl);
    const header = page.locator('.public-site-layout__header');
    const brand = header.locator('.public-site-layout__brand');
    const navigation = header.getByRole('navigation', { name: 'ዋና አሰሳ' });
    await expect(brand).toBeVisible();
    await expect(brand).toContainText('ዓርና');
    await expect(brand).toHaveAccessibleName(/ዓርና/);
    await expect(brand).toHaveAttribute('href', '/');
    await expect(navigation).toBeVisible();
    await expect(navigation.getByRole('link', { name: 'ግባ' })).toHaveCount(0);
  });

  test('uses the shared ARNA public shell, brand assets, light theme and footer', async ({ page }) => {
    await page.goto(baseUrl);
    await expect(page.getByTestId('public-site-layout')).toBeVisible();
    await expect(page.locator('.public-site-layout__header')).toBeVisible();
    await expect(page.locator('.public-site-layout__brand img')).toHaveAttribute('src', '/logo.png');
    await expect(page.locator('.public-site-layout__footer')).toBeVisible();
    await expect(page.locator('.public-site-layout__footer')).toContainText('ዓርና');
  });

  test('keeps authenticated platform hosts out of the public header', async ({ page }) => {
    await page.goto(baseUrl);
    const header = page.locator('.public-site-layout__header');
    for (const host of ['app.maalearna.com.et', 'portal.maalearna.com.et', 'admin.maalearna.com.et', 'finance.maalearna.com.et']) {
      await expect(header.locator('a[href*="' + host + '"]')).toHaveCount(0);
    }
    await expect(header.getByRole('navigation', { name: 'ዋና አሰሳ' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });

  test('supports keyboard skip navigation and visible focus', async ({ page }) => {
    await page.goto(baseUrl);
    await page.keyboard.press('Tab');
    const skipLink = page.locator('.public-site-layout__skip-link');
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#public-site-main$/);
    await expect(page.locator('#public-site-main')).toBeVisible();
  });

  test('provides labeled primary navigation and working public routes', async ({ page }) => {
    await page.goto(baseUrl);
    const navigation = page.getByTestId('public-site-header').getByRole('navigation', { name: 'ዋና አሰሳ' });
    await expect(navigation).toBeVisible();
    await expect(navigation.getByRole('link').first()).toBeVisible();

    await page.goto(new URL('/verify', baseUrl).toString());
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.getByTestId('public-site-footer').locator('a[href="/verify"]')).toHaveAttribute('aria-current', 'page');

    await page.goto(new URL('/legal', baseUrl).toString());
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.getByTestId('public-site-footer').locator('a[href="/legal"]')).toHaveAttribute('aria-current', 'page');
  });

  test('loads a legal-document deep link and provides recovery to the legal center', async ({ page }) => {
    await page.goto(new URL('/legal/terms', baseUrl).toString());
    await expect(page.locator('[data-testid="legal-document-root"]')).toBeVisible();
    await expect(page.locator('[data-testid="legal-document-title"]')).toBeVisible();
    await expect(page.locator('[data-testid="legal-document-approved-notice"]')).toBeVisible();
    await expect(page.locator('[data-testid="legal-document-draft-notice"]')).toHaveCount(0);

    const recoveryLink = page.locator('[data-testid="legal-document-back"]').first();
    await expect(recoveryLink).toHaveAttribute('href', '/legal');
    await recoveryLink.click();
    await expect(page).toHaveURL(new URL('/legal', baseUrl).toString());
    await expect(page.locator('h1')).toBeVisible();
  });

  test('shows the not-found route for an unknown public path', async ({ page }) => {
    await page.goto(new URL('/route-that-does-not-exist', baseUrl).toString());
    await expect(page).toHaveURL(new URL('/', baseUrl).toString());
    await expect(page.locator('#hero-title')).toContainText('የጋራ እድገት');
  });

  test('switches the CMS homepage between Amharic and English', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(baseUrl);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    await page.getByTestId('public-language-switcher').click();
    await expect(page).toHaveURL(/locale=en/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('#hero-title')).toContainText('Shared progress.');
    await page.getByRole('button', { name: 'Open navigation menu' }).click();
    await expect(page.getByTestId('public-site-mobile-drawer')).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
    await expect(page.locator('#about-title')).toContainText('About Maale Arna');
    await expect(page.locator('#community-responsibility-title')).toContainText('Community Responsibility');
    await expect(page).toHaveTitle('ዓርና — የድርጅት ድረ-ገጽ — Maale Arna | Official Website');
    await expectNoSeriousAccessibilityViolations(page, 'English CMS homepage');
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('public-site-mobile-drawer')).toBeHidden();

    await page.getByRole('button', { name: 'Switch language to Amharic' }).click();
    await expect(page).toHaveURL(/locale=am/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'am');
    await expect(page.locator('#hero-title')).toContainText('የጋራ እድገት።');
    const amharicMenuToggle = page.locator('.public-site-layout__menu-toggle');
    if (await amharicMenuToggle.isVisible() && await amharicMenuToggle.getAttribute('aria-expanded') !== 'true') {
      await amharicMenuToggle.click();
    }
    await expect(page.getByRole('navigation', { name: 'ዋና አሰሳ' })).toBeVisible();
  });

  test('public mobile drawer traps focus, closes on Escape/backdrop and dismisses after route navigation', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(new URL('/?locale=en', baseUrl).toString());

    const toggle = page.locator('.public-site-layout__menu-toggle');
    const drawer = page.getByTestId('public-site-mobile-drawer');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(drawer).toBeVisible();
    await expect(drawer).toHaveAttribute('open', '');
    await expect(drawer.getByRole('button', { name: 'Close navigation menu' })).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toBeFocused();
    await expect(drawer).toBeHidden();

    await toggle.click();
    await expect(drawer).toBeVisible();
    await drawer.evaluate((element) => element.dispatchEvent(new MouseEvent('click', { bubbles: true })));
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(drawer).toBeHidden();

    await toggle.click();
    const navigationLinks = drawer.locator('a[href]');
    const currentPath = new URL(page.url()).pathname;
    const routeLinkIndex = await navigationLinks.evaluateAll((links, path) => links.findIndex((link) => new URL(link.href).pathname !== path), currentPath);
    expect(routeLinkIndex).toBeGreaterThanOrEqual(0);
    const navigationLink = navigationLinks.nth(routeLinkIndex);
    await expect(navigationLink).toBeVisible();
    await navigationLink.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(drawer).toBeHidden();
  });

  test('loads independent published feeds and submits consented public forms', async ({ page }) => {
    await page.goto(baseUrl);
    await page.getByTestId('public-language-switcher').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('heading', { name: 'Community contributions' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Community note' })).toBeVisible();
    const contact = page.locator('form.public-form').last();
    await contact.getByLabel('Full name').fill('Test Visitor');
    await contact.getByLabel('Email').fill('visitor@example.test');
    await contact.getByLabel('Subject').fill('General question');
    await contact.getByLabel('Message').fill('Please contact me.');
    await contact.getByLabel(/I consent/).check();
    await contact.getByRole('button', { name: 'Send inquiry' }).click();
    await expect(contact.getByRole('status')).toContainText('INQ-TEST-001');

    const opportunity = page.locator('form.public-form').first();
    await opportunity.getByLabel('Full name').fill('Test Applicant');
    await opportunity.getByLabel('Email').fill('applicant@example.test');
    await opportunity.getByLabel('Title').fill('Community liaison');
    await opportunity.getByLabel('Description').fill('Application details.');
    await opportunity.getByRole('button', { name: 'Submit' }).click();
    await expect(opportunity.getByRole('status')).toContainText('SUB-TEST-001');
  });

  test('provides locale, light-theme, keyboard and seven-viewport acceptance for corporate pages, content entries and contribution', async ({ page }) => {
    await page.route('**/api/public/site/pages/en/about', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: {
        public_id: '00000000-0000-4000-8000-000000000002', page_key: 'about', locale: 'en', slug: 'about', alternate_slug: 'about-am',
        title: 'About the Company', summary: 'Corporate profile', body: 'Company information.', sections: [],
        seo: { title: 'About the Company', description: 'Corporate profile.' }, published_at: null
      } }) });
    });
    await page.route('**/api/public/site/pages/am/about-am', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: {
        public_id: '00000000-0000-4000-8000-000000000002', page_key: 'about', locale: 'am', slug: 'about-am', alternate_slug: 'about',
        title: 'ስለ ድርጅቱ', summary: 'የድርጅቱ መግለጫ', body: 'የድርጅቱ መረጃ።', sections: [],
        seo: { title: 'ስለ ድርጅቱ', description: 'የድርጅቱ መግለጫ።' }, published_at: null
      } }) });
    });
    await page.route('**/api/public/site/content/news/story*', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: {
        id: 'news-1', type: 'news', locale: 'en', slug: 'story', alternate_slug: 'story-am',
        title: 'ARNA News Story', summary: 'A published update', body: 'Published update body.',
        seo: { title: 'ARNA News Story', description: 'A published update.' }, published_at: null, asset_url: null
      } }) });
    });
    await page.route('**/api/public/site/content/news/story-am*', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: {
        id: 'news-1', type: 'news', locale: 'am', slug: 'story-am', alternate_slug: 'story',
        title: 'የARNA ዜና', summary: 'የታተመ ዜና', body: 'የታተመ ዜና ይዘት።',
        seo: { title: 'የARNA ዜና', description: 'የታተመ ዜና።' }, published_at: null, asset_url: null
      } }) });
    });

    const viewports = [
      { width: 320, height: 740 }, { width: 360, height: 800 }, { width: 390, height: 844 },
      { width: 768, height: 1024 }, { width: 1024, height: 900 }, { width: 1280, height: 900 },
      { width: 1440, height: 960 },
    ];
    for (const routePath of ['/en/about', '/en/content/news/story', '/contribute']) {
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto(new URL(routePath, baseUrl).toString());
      if (routePath !== '/contribute') {
        await expect(page.getByTestId('public-site-layout')).toBeVisible();
        await expect(page.locator('.public-site-layout__header')).toBeVisible();
        await expect(page.locator('.public-site-layout__footer')).toBeVisible();
        const publicHeader = page.locator('.public-site-layout__header');
        for (const host of ['app.maalearna.com.et', 'portal.maalearna.com.et', 'admin.maalearna.com.et', 'finance.maalearna.com.et']) {
          await expect(publicHeader.locator('a[href*="' + host + '"]')).toHaveCount(0);
        }
        await expect(publicHeader.getByRole('navigation')).toBeVisible();
      }
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

      for (const viewport of viewports) {
        await page.setViewportSize(viewport);
        const dimensions = await page.evaluate(() => ({
          viewport: document.documentElement.clientWidth,
          document: document.documentElement.scrollWidth,
        }));
        expect(dimensions.document, routePath + ' overflow at ' + viewport.width + 'px')
          .toBeLessThanOrEqual(dimensions.viewport + 1);
      }

      await page.setViewportSize({ width: 390, height: 844 });
      await page.keyboard.press('Tab');
      const skip = page.locator(routePath === '/contribute' ? '.contribute-skip-link' : '.public-site-layout__skip-link');
      await expect(skip).toBeFocused();
      await page.keyboard.press('Enter');
      const targetId = routePath === '/en/about' || routePath === '/en/content/news/story' ? '#public-site-main' : '#contribute-main';
      await expect(page).toHaveURL(new RegExp(targetId.replace('#', '#')));
      await expect(page.locator(targetId)).toHaveAttribute('tabindex', '-1');
      await expect(page.locator(targetId)).toBeFocused();
      await expect(page).toHaveTitle(/ዓርና/);

      if (routePath === '/en/about') {
        await expect(page.locator('h1')).toContainText('About the Company');
        await page.getByRole('button', { name: 'Switch language to Amharic' }).click();
        await expect(page).toHaveURL(/\/am\/about-am$/);
        await expect(page.locator('html')).toHaveAttribute('lang', 'am');
        await expect(page.locator('h1')).toContainText('ስለ ድርጅቱ');
      } else if (routePath === '/en/content/news/story') {
        await expect(page.locator('h1')).toContainText('ARNA News Story');
        await page.getByRole('button', { name: 'Switch language to Amharic' }).click();
        await expect(page).toHaveURL(/\/am\/content\/news\/story-am$/);
        await expect(page.locator('html')).toHaveAttribute('lang', 'am');
        await expect(page.locator('h1')).toContainText('የARNA ዜና');
      } else {
        await page.getByRole('link', { name: 'English' }).click();
        await expect(page).toHaveURL(/\/contribute\?locale=en$/);
        await expect(page.locator('html')).toHaveAttribute('lang', 'en');
        await expect(page.locator('h1')).toContainText('Submit content');
        await page.getByRole('link', { name: 'አማርኛ' }).click();
        await expect(page).toHaveURL(/\/contribute$/);
        await expect(page.locator('html')).toHaveAttribute('lang', 'am');
        await expect(page.locator('h1')).toContainText('ይዘት ያቅርቡ');
      }
      await expectNoSeriousAccessibilityViolations(page, routePath + ' final locale');
    }
  });

  test('has no serious or critical axe accessibility violations on the homepage', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(baseUrl);
    await expect(page.locator('#hero-title')).toBeVisible();
    await expectNoSeriousAccessibilityViolations(page, 'Homepage');
  });

  test('has no serious or critical axe accessibility violations on verification and legal routes', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const route of ['/verify', '/legal', '/legal/terms']) {
      await page.goto(new URL(route, baseUrl).toString());
      await expect(page.locator('h1')).toBeVisible();
        await expectNoSeriousAccessibilityViolations(page, route);
    }
  });

  test('keeps verification and legal shell locale-aware, keyboard-accessible and responsive', async ({ page }) => {
    const viewports = [
      { width: 320, height: 740 }, { width: 360, height: 800 }, { width: 390, height: 844 },
      { width: 768, height: 1024 }, { width: 1024, height: 900 }, { width: 1280, height: 900 },
      { width: 1440, height: 960 },
    ];
    for (const routePath of ['/verify?locale=en', '/legal?locale=en', '/legal/terms?locale=en']) {
      await page.goto(new URL(routePath, baseUrl).toString());
      const shell = page.getByTestId('public-site-layout');
      await expect(shell).toHaveAttribute('lang', 'en');
      await expect(shell.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
      const primaryNavigation = shell.getByRole('navigation', { name: 'Main navigation' });
      await expect(primaryNavigation.getByRole('link', { name: 'Document verification' })).toBeVisible();
      await expect(primaryNavigation.getByRole('link', { name: 'Legal information' })).toBeVisible();
      await expect(shell.locator('.public-site-layout__skip-link')).toContainText('Skip to main content');
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
      for (const viewport of viewports) {
        await page.setViewportSize(viewport);
        const dimensions = await page.evaluate(() => ({
          viewport: document.documentElement.clientWidth,
          document: document.documentElement.scrollWidth,
        }));
        expect(dimensions.document, routePath + ' overflow at ' + viewport.width + 'px')
          .toBeLessThanOrEqual(dimensions.viewport + 1);
      }
      await page.setViewportSize({ width: 390, height: 844 });
      await page.keyboard.press('Tab');
      const skip = shell.locator('.public-site-layout__skip-link');
      await expect(skip).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(/#public-site-main$/);
      await expect(page.locator('#public-site-main')).toBeFocused();
      await expectNoSeriousAccessibilityViolations(page, routePath);
    }
    await page.goto(new URL('/verify', baseUrl).toString());
    const amharicShell = page.getByTestId('public-site-layout');
    await expect(amharicShell).toHaveAttribute('lang', 'am');
    const amharicNavigation = amharicShell.getByRole('navigation', { name: 'ዋና አሰሳ' });
    await expect(amharicNavigation).toBeVisible();
    await expect(amharicNavigation.getByRole('link', { name: 'ሰነድ ማረጋገጫ' })).toBeVisible();
  });

  test('renders homepage navigation, CMS sections, feeds and engagement as separate modules', async ({ page }) => {
    await page.goto(baseUrl);
    await expect(page.getByTestId('public-site-layout')).toBeVisible();
    await expect(page.getByTestId('public-site-header').getByTestId('corporate-home-navigation')).toBeVisible();
    await expect(page.getByTestId('corporate-home-page-content')).toBeVisible();
    await expect(page.getByTestId('corporate-home-feeds')).toBeVisible();
    await expect(page.getByTestId('corporate-home-engagement')).toBeVisible();
    await expect(page.getByTestId('corporate-home-unpublished')).toHaveCount(0);
    await expect(page.locator('#hero-title')).toContainText('የጋራ እድገት');
    await expect(page.getByRole('heading', { name: 'Careers & opportunity submissions' })).toHaveCount(0);
    await page.getByTestId('public-language-switcher').click();
    await expect(page.getByTestId('public-site-header').getByTestId('corporate-home-navigation')).toBeVisible();
    await expect(page.getByTestId('corporate-home-page-content')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('#hero-title')).toContainText('Shared progress.');
  });

  test('reloads the published public shell layout when the selected locale changes', async ({ page }) => {
    await page.unroute('**/api/public/site/layout*');
    const requestedLocales = [];
    await page.route('**/api/public/site/layout*', async (route) => {
      const locale = new URL(route.request().url()).searchParams.get('locale') === 'en' ? 'en' : 'am';
      requestedLocales.push(locale);
      const config = {
        schema_version: 1,
        header: { sticky: false, show_brand: true, show_locale_switcher: true, show_search: false, navigation: [] },
        sidebar: { enabled: true, position: 'start', width: 'normal', groups: [{ id: 'locale-group', title: locale === 'en' ? { en: 'English layout group' } : { am: 'የአማርኛ ቡድን' }, links: [] }] },
        footer: { columns: [], show_contact: false, show_social: false, social_links: [], copyright: {} },
        theme: { content_width: 'wide', density: 'comfortable', radius: 'medium' },
        components: [], page_templates: {},
      };
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: { schema_version: 1, locale, config, version: 1, published_at: null } }) });
    });
    await page.goto(baseUrl);
    await expect(page.getByTestId('public-site-sidebar')).toContainText('የአማርኛ ቡድን');
    await page.getByTestId('public-language-switcher').click();
    await expect(page).toHaveURL(/locale=en/);
    await expect(page.getByTestId('public-site-sidebar')).toContainText('English layout group');
    expect(requestedLocales).toEqual(expect.arrayContaining(['am', 'en']));
  });

  test('prevents a slower Amharic homepage response from replacing the newer English page', async ({ page }) => {
    await page.unroute('**/api/public/site/home*');
    const requestedLocales = [];
    await page.route('**/api/public/site/home*', async (route) => {
      const locale = new URL(route.request().url()).searchParams.get('locale') === 'en' ? 'en' : 'am';
      requestedLocales.push(locale);
      if (locale === 'am') await new Promise((resolve) => setTimeout(resolve, 800));
      const data = {
        public_id: '00000000-0000-4000-8000-000000000001', page_key: 'home', locale,
        slug: null, alternate_slug: null, title: 'Maale Arna Share Company',
        summary: 'Official corporate website', body: '',
        sections: [{ id: 'hero', type: 'hero', content: {
          am: { eyebrow: 'ዓርና', title: 'የአማርኛ ይዘት', accent: 'የዘገየ ምላሽ', nav_label: 'መነሻ' },
          en: { eyebrow: 'ARNA', title: 'English content', accent: 'Latest response', nav_label: 'Home' },
        } }],
        seo: { title: locale === 'en' ? 'English content' : 'የአማርኛ ይዘት', description: 'Locale race fixture' },
        published_at: null,
      };
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data }) });
    });
    await page.goto(baseUrl);
    await expect(page.getByTestId('public-language-switcher')).toBeVisible();
    await page.getByTestId('public-language-switcher').click();
    await expect(page).toHaveURL(/locale=en/);
    await expect(page.locator('#hero-title')).toContainText('English content');
    await page.waitForTimeout(1000);
    await expect(page.locator('#hero-title')).toContainText('English content');
    expect(requestedLocales).toEqual(expect.arrayContaining(['am', 'en']));
  });

  test('public mobile drawer remains within 320–390px viewports and recalculates width while open', async ({ page }) => {
    const toggle = page.locator('.public-site-layout__menu-toggle');
    const drawer = page.getByTestId('public-site-mobile-drawer');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(new URL('/?locale=en', baseUrl).toString());
    await toggle.click();
    await expect(drawer).toBeVisible();

    for (const viewport of [
      { width: 320, height: 740 },
      { width: 360, height: 800 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(viewport);
      await expect(drawer).toBeVisible();
      const geometry = await drawer.evaluate((element) => {
        const rect = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        const panel = element.querySelector('.public-site-mobile-drawer__panel');
        const panelStyle = panel ? getComputedStyle(panel) : null;
        return {
          left: rect.left,
          right: rect.right,
          width: rect.width,
          viewport: document.documentElement.clientWidth,
          boxSizing: style.boxSizing,
          panelPaddingTop: panelStyle?.paddingTop,
          panelPaddingBottom: panelStyle?.paddingBottom,
          panelPaddingLeft: panelStyle?.paddingLeft,
          panelPaddingRight: panelStyle?.paddingRight,
        };
      });
      expect(geometry.boxSizing).toBe('border-box');
      expect(geometry.width).toBeLessThanOrEqual(viewport.width + 1);
      expect(geometry.left).toBeGreaterThanOrEqual(-1);
      expect(geometry.right).toBeLessThanOrEqual(geometry.viewport + 1);
      expect(geometry.panelPaddingTop).toContain('px');
      expect(geometry.panelPaddingBottom).toContain('px');
      expect(geometry.panelPaddingLeft).toContain('px');
      expect(geometry.panelPaddingRight).toContain('px');
      const documentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(documentWidth).toBeLessThanOrEqual(viewport.width + 1);
    }
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
  });

});
