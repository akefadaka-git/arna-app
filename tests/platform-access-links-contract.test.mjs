import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
const read = p => readFileSync(p, 'utf8');
const shell = read('src/layouts/AppShell/AppShell.vue');
const links = read('src/layouts/AppShell/PlatformAccessLinks.vue');
const destination = read('src/features/launcher/platform-destination.ts');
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
  assert.ok(links.includes('resolvePlatformApplicationDestination(application.domain)'));
  assert.ok(destination.includes("host.endsWith('.maalearna.com.et')"));
  assert.ok(destination.includes("host === 'www.maalearna.com.et'"));
  assert.ok(destination.includes("host === 'api.maalearna.com.et'"));
  assert.ok(links.includes('useTranslations'));
  for (const key of ['platformAccess.heading', 'platformAccess.trigger', 'platformAccess.sidebar', 'platformAccess.footer']) {
    assert.ok(links.includes(`t('${key}')`), `platform access must use shared key: ${key}`);
  }
  assert.doesNotMatch(links, /platformAccessLabels/);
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

test('shared header uses the approved five-band A–J composition and locale-aware language controls', () => {
  const header = read('src/layouts/AppShell/AppHeader/AppHeader.vue');
  const shellLayout = read('src/layouts/AppShell/AppShell.vue');
  const language = read('src/layouts/AppShell/LanguageSelector/LanguageSelector.vue');
  assert.ok(header.includes('grid-template-areas:'));
  assert.ok(header.includes('"toggle brand actions"'));
  assert.ok(header.includes('"identity identity meta"'));
  assert.ok(header.includes('"nav nav nav"'));
  assert.ok(header.includes('"tagline tagline tagline"'));
  assert.ok(header.includes('"motif search search"'));
  assert.ok(header.includes('<slot name="search" />'));
  assert.ok(header.includes('data-testid="app-header-motif"'));
  assert.ok(header.includes('data-testid="app-header-identity"'));
  assert.ok(header.includes('data-testid="app-header-meta"'));
  assert.ok(header.includes('data-testid="app-header-tagline"'));
  assert.ok(shellLayout.includes('aranaBrandLabels.companyNameAm'));
  assert.ok(shellLayout.includes('aranaBrandLabels.companyNameEn'));
  assert.ok(shellLayout.includes('aranaBrandLabels.tagline[localeStore.locale]'));
  assert.ok(shellLayout.includes('Africa/Addis_Ababa'));
  assert.ok(shellLayout.includes('mode="search"'));
  assert.ok(language.includes(':aria-label="accessibleName"'));
  assert.ok(language.includes('locale.locale.toUpperCase()'));
  assert.ok(language.includes('targetName.value'));
  assert.ok(language.includes('data-testid="language-selector-toggle"'));
  assert.ok(language.includes("locale.locale === 'am' ? 'AM' : 'EN'"));
  assert.ok(language.includes('@click="toggleLanguage"'));
  assert.ok(shellLayout.includes('PlatformAccessLinks variant="sidebar"'));
  assert.ok(shellLayout.includes('PlatformAccessLinks variant="footer"'));
});

test('public language control exposes locale-aware accessible action and flag', () => {
  const header = read('src/layouts/PublicSiteHeader.vue');
  assert.ok(header.includes(':aria-label="copy.switchLocale"'));
  assert.ok(header.includes(':title="copy.switchLocale"'));
  assert.ok(header.includes("locale === 'am' ? '🇺🇸' : '🇪🇹'"));
  assert.ok(header.includes('Switch language to Amharic'));
  assert.ok(header.includes('ወደ እንግሊዝኛ ቀይር'));
  assert.ok(!header.includes('{{ copy.switchLocale }}'));
});
