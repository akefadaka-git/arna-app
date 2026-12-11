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
  for (const variant of ['header','sidebar','footer']) assert.ok(shell.includes('variant="' + variant + '"'));
  assert.ok(shell.includes('useLauncherFetchState'));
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
