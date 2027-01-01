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
const workspaceRoutes = read('src/router/routes-workspace.ts');
const governanceOverview = read('src/features/governance/GovernanceOverviewView.vue');
const governanceBodyDetail = read('src/features/governance/GovernanceBodyDetailView.vue');
const governanceService = read('src/features/governance/service.ts');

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
  assert.ok(brand.includes("defineProps<{ locale?: 'am' | 'en'; markOnly?: boolean }>()"));
  assert.ok(brand.includes('props.locale'));
  assert.ok(brand.includes('markOnly'));
  assert.ok(brand.includes('src="/logo.png"'));
  assert.ok(brand.includes('data-testid="arna-brand-symbol"'));
  assert.doesNotMatch(brand, /useLocaleStore|from ['"]@\/stores\//);
  assert.ok(publicHeader.includes('<AranaBrand :locale="locale" />'));
});

test('shared header uses the approved four-row, three-column composition and locale-aware language controls', () => {
  const header = read('src/layouts/AppShell/AppHeader/AppHeader.vue');
  const shellLayout = read('src/layouts/AppShell/AppShell.vue');
  const language = read('src/layouts/AppShell/LanguageSelector/LanguageSelector.vue');
  assert.ok(header.includes('grid-template-areas:'));
  assert.ok(header.includes('"brand identity actions"'));
  assert.ok(header.includes('"brand meta calendar"'));
  assert.ok(header.includes('"brand tagline search"'));
  assert.ok(header.includes('"brand nav ."'));
  assert.ok(header.includes('grid-template-rows: repeat(4'));
  assert.ok(header.includes('grid-template-columns: var(--arna-header-brand-column)'));
  assert.ok(header.includes('class="app-header__brand"'));
  assert.ok(header.includes('data-testid="app-header-identity"'));
  assert.ok(header.includes('data-testid="app-header-meta"'));
  assert.ok(header.includes('data-testid="app-header-tagline"'));
  assert.ok(header.includes('data-testid="app-header-search"'));
  assert.ok(header.includes('data-testid="app-header-calendar"'));
  assert.ok(header.includes('min-height: 2.75rem'));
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


test('Governance routes require Governance application entry as well as feature permissions', () => {
  const routes = [
    ['governance', 'governance.view'],
    ['governance/meetings', 'governance.meeting.view'],
    ['governance/attendance', 'governance.attendance.view'],
    ['governance/proxies', 'governance.proxy.view'],
    ['governance/bodies', 'governance.body.view'],
    ['governance/bodies/:id', 'governance.body.view'],
    ['governance/people', 'governance.member.view'],
    ['governance/people/:bodyId/:membershipId', 'governance.member.view'],
  ];

  for (const [path, permission] of routes) {
    const start = workspaceRoutes.indexOf("path: '" + path + "'");
    assert.notEqual(start, -1, 'missing Governance route: ' + path);
    const end = workspaceRoutes.indexOf('\n      },', start);
    const block = workspaceRoutes.slice(start, end === -1 ? workspaceRoutes.length : end);
    assert.ok(block.includes("applicationAccess: 'app.governance.access'"), path + ' must require Governance entry');
    assert.ok(block.includes("permission: '" + permission + "'"), path + ' must require its feature permission');
  }
});

test('shareholder-safe Governance routes do not reuse body-view permission for restricted records', () => {
  const attendanceStart = workspaceRoutes.indexOf("path: 'governance/attendance'");
  const attendanceEnd = workspaceRoutes.indexOf('\n      },', attendanceStart);
  const attendance = workspaceRoutes.slice(attendanceStart, attendanceEnd);
  assert.ok(attendance.includes("permission: 'governance.attendance.view'"));
  assert.ok(!attendance.includes("governance.body.view"));

  const peopleStart = workspaceRoutes.indexOf("path: 'governance/people'");
  const peopleEnd = workspaceRoutes.indexOf('\n      },', peopleStart);
  const people = workspaceRoutes.slice(peopleStart, peopleEnd);
  assert.ok(people.includes("permission: 'governance.member.view'"));
  assert.ok(!people.includes("governance.body.view"));
});

test('Governance attendance-finance requires both Governance entry and Finance access', () => {
  const start = workspaceRoutes.indexOf("path: 'governance/attendance-finance'");
  const end = workspaceRoutes.indexOf('\n      },', start);
  const block = workspaceRoutes.slice(start, end);
  assert.ok(block.includes("applicationAccess: 'app.governance.access'"));
  assert.ok(block.includes("'app.finance.access'"));
  assert.ok(block.includes("'finance.account.view'"));
  assert.ok(block.includes("permissionMode: 'all'"));
});


test('Governance overview hides links to member and meeting records without their permissions', () => {
  assert.match(governanceOverview, /auth\.hasPermission\('governance\.meeting\.view'\)/);
  assert.match(governanceOverview, /auth\.hasPermission\('governance\.attendance\.view'\)/);
  assert.match(governanceOverview, /auth\.hasPermission\('governance\.member\.view'\)/);
});

test('Governance body detail omits officer and roster requests without member-view permission', () => {
  assert.match(governanceBodyDetail, /auth\.hasPermission\('governance\.member\.view'\)/);
  assert.match(governanceBodyDetail, /includeMemberDetails: canViewMemberDetails\.value/);
  assert.match(governanceBodyDetail, /v-if="canViewMemberDetails" data-testid="governance-body-detail-view-officers"/);
  assert.match(governanceBodyDetail, /v-if="canViewMemberDetails" data-testid="governance-body-detail-view-roster"/);
  assert.match(governanceBodyDetail, /watch\(\[routeId, auth\.userId, auth\.defaultTenantId, canViewMemberDetails\]/);
  assert.match(governanceService, /includeMemberDetails === true/);
  assert.match(governanceService, /listGovernanceAppointments/);
  assert.match(governanceService, /listGovernanceMemberships/);
});


test('Governance landing is distinct from body-directory access', () => {
  const start = workspaceRoutes.indexOf("path: 'governance'");
  const end = workspaceRoutes.indexOf('\n      },', start);
  const route = workspaceRoutes.slice(start, end);
  assert.ok(route.includes("applicationAccess: 'app.governance.access'"));
  assert.ok(route.includes("permission: 'governance.view'"));
  assert.match(governanceOverview, /auth\.hasPermission\('governance\.body\.view'\)/);
  assert.match(governanceOverview, /v-if="canViewBodies"/);
});
