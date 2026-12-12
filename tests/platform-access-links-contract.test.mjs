import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
const read = p => readFileSync(p, 'utf8');
const shell = read('src/layouts/AppShell/AppShell.vue');
const links = read('src/layouts/AppShell/PlatformAccessLinks.vue');
const publicHeader = read('src/layouts/PublicSiteHeader.vue');
const publicLinks = read('src/features/public-site/public-links.ts');
const launcherService = read('src/features/launcher/service.ts');

test('all authenticated applications receive platform links in the shared shell', () => {
  for (const path of ['src/layouts/AuthenticatedLayout/AuthenticatedLayout.vue','src/features/portal/PortalLayout.vue','src/layouts/AdminLayout/AdminLayout.vue','src/layouts/FinanceLayout.vue']) {
    assert.ok(read(path).includes('AppShell'), path + ' must use the shared authenticated shell');
  }
  for (const variant of ['sidebar','footer']) assert.ok(shell.includes('variant="' + variant + '"'));
  assert.ok(shell.includes('useLauncherFetchState'));
  assert.doesNotMatch(shell, /PlatformAccessLinks variant="header"/);
  assert.ok(shell.includes('ensurePlatformApplicationsLoaded'));
  assert.ok(shell.includes('tenantStore.effectiveTenantId'));
  assert.ok(shell.includes(':applications="launcherStore.applications"'));
  assert.ok(launcherService.includes("'/api/launcher'"));
});

test('platform destinations come only from active, ready, authorized launcher records', () => {
  assert.ok(links.includes('application.is_active'));
  assert.ok(links.includes('application.is_frontend_ready'));
  assert.ok(links.includes('application.domain'));
  assert.ok(links.includes("host.endsWith('.maalearna.com.et')"));
  assert.ok(links.includes("host === 'www.maalearna.com.et'"));
  assert.ok(links.includes("host === 'api.maalearna.com.et'"));
  assert.ok(links.includes('platformAccessLabels'));
});

test('public header blocks authenticated platform hosts from CMS navigation', () => {
  for (const host of ['app.maalearna.com.et','portal.maalearna.com.et','admin.maalearna.com.et','finance.maalearna.com.et','api.maalearna.com.et']) assert.ok(publicLinks.includes(host));
  assert.ok(publicLinks.includes('AUTHENTICATED_PLATFORM_HOSTS'));
  assert.ok(publicHeader.includes('resolvePublicNavigationHref(item.href)'));
  assert.doesNotMatch(publicHeader, /CorporateApplicationLinks|PlatformAccessLinks/);
});

test('authenticated user menus no longer hardcode cross-platform destinations', () => {
  for (const path of ['src/router/shell-labels.ts','src/router/admin-labels.ts','src/layouts/FinanceLayout.vue','src/layouts/AdminLayout/AdminLayout.vue','src/features/portal/PortalLayout.vue']) {
    assert.doesNotMatch(read(path), /go-to-workspace|WORKSPACE_URL|WORKSPACE_LAUNCHER_URL/);
  }
});

test('public brand lockup is independent of authenticated Pinia stores', () => {
  const brand = read('src/layouts/AppShell/AranaBrand/AranaBrand.vue');
  assert.ok(brand.includes("defineProps<{ locale?: 'am' | 'en' }>()"));
  assert.ok(brand.includes('props.locale'));
  assert.doesNotMatch(brand, /useLocaleStore|from ['"]@\/stores\//);
  assert.ok(publicHeader.includes('<AranaBrand :locale="locale" />'));
});

test('shared header uses four identity rows and locale-aware language controls', () => {
  const header = read('src/layouts/AppShell/AppHeader/AppHeader.vue');
  const shellLayout = read('src/layouts/AppShell/AppShell.vue');
  const language = read('src/layouts/AppShell/LanguageSelector/LanguageSelector.vue');
  assert.match(header, /grid-template-areas:[^;]*identity[^;]*tagline[^;]*nav/s);
  assert.match(header, /data-testid="app-header-identity"/);
  assert.match(header, /data-testid="app-header-tagline"/);
  assert.match(shellLayout, /aranaBrandLabels\\.companyNameAm/);
  assert.match(shellLayout, /aranaBrandLabels\\.companyNameEn/);
  assert.match(shellLayout, /aranaBrandLabels\\.tagline\\[localeStore\\.locale\\]/);
  assert.match(language, /:aria-label="labels\\.triggerAriaLabel\\[locale\\.locale\\]"/);
  assert.match(language, /:aria-pressed="locale\\.locale === 'am'"/);
  assert.match(language, /:aria-pressed="locale\\.locale === 'en'"/);
  assert.match(shellLayout, /PlatformAccessLinks variant="sidebar"/);
  assert.match(shellLayout, /PlatformAccessLinks variant="footer"/);
});

test('public language control exposes locale-aware accessible action and flag', () => {
  const header = read('src/layouts/PublicSiteHeader.vue');
  assert.match(header, /:aria-label="copy\\.switchLocale"/);
  assert.match(header, /:title="copy\\.switchLocale"/);
  assert.match(header, /locale === 'am' \\? '🇺🇸' : '🇪🇹'/);
  assert.match(header, /Switch language to Amharic/);
  assert.match(header, /ወደ እንግሊዝኛ ቀይር/);
  assert.doesNotMatch(header, /\\{\\{ copy\\.switchLocale \\}\\}/);
});

