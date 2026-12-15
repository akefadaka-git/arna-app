import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const [vite, manifest, router, routes, layout, labels, entry, guards, adminRoutes, portalRoutes, financeDashboard, workspaceRoutes] = await Promise.all([
  readFile(new URL('../vite.config.ts', import.meta.url), 'utf8'),
  readFile(new URL('../package.json', import.meta.url), 'utf8'),
  readFile(new URL('../src/router/index.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/router/routes-finance.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/layouts/FinanceLayout.vue', import.meta.url), 'utf8'),
  readFile(new URL('../src/router/shell-labels.ts', import.meta.url), 'utf8'),
  readFile(new URL('../finance-entry/main.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/router/guards.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/router/routes-admin.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/router/routes-portal.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/finance/FinanceDashboardView.vue', import.meta.url), 'utf8'),
  readFile(new URL('../src/router/routes-workspace.ts', import.meta.url), 'utf8'),
]);

test('Finance is an independent fifth static build with its own domain artifact', () => {
  const pkg = JSON.parse(manifest);
  assert.match(vite, /finance-entry\/index\.html/);
  assert.match(vite, /outDir: 'dist-finance'/);
  assert.match(vite, /mode === 'finance'/);
  assert.equal(pkg.scripts['dev:finance'], 'vite --mode finance');
  assert.match(pkg.scripts['build:finance'], /vite build --mode finance/);
  assert.match(pkg.scripts['build:all'], /--mode finance/);
});

test('Finance router scope requires application access and Finance entity permission', () => {
  assert.match(router, /'workspace' \| 'portal' \| 'admin' \| 'finance'/);
  assert.match(router, /routesFinance/);
  assert.match(routes, /applicationAccess: 'app\.finance\.access'/);
  assert.match(routes, /permission: 'finance\.entity\.view'/);
  assert.match(routes, /FinanceWorkspaceView\.vue/);
  assert.doesNotMatch(workspaceRoutes, /FinanceWorkspaceView\.vue|name:\s*'finance-workspace'/);
});

test('Finance uses the shared shell and permission-filtered navigation', () => {
  assert.match(layout, /<AppShell/);
  assert.match(layout, /financeNavItems/);
  assert.match(layout, /getArnaUserMenuItems/);
  assert.match(layout, /getArnaUserMenuItems\(localeStore\.locale\)/);
  assert.match(labels, /permission: 'finance\.entity\.view'/);
  const accountMenu = labels.split('export function getArnaUserMenuItems')[1]?.split('export const arnaUserMenuItems')[0] ?? '';
  assert.match(accountMenu, /profile/);
  assert.match(accountMenu, /preferences/);
  assert.match(accountMenu, /security/);
  assert.match(accountMenu, /logout/);
  assert.doesNotMatch(accountMenu, /go-to-workspace|WORKSPACE_LAUNCHER_URL/);
  assert.ok(layout.includes("import AppShell from '@/layouts/AppShell'"));
  assert.ok(layout.includes('getArnaUserMenuItems(localeStore.locale)'));
});

test('Finance restores the existing first-party SSO identity before router installation', () => {
  assert.ok(entry.includes("bootstrapApp(pinia, { tokenStorage: 'memory' })"));
  assert.match(entry, /createAppRouter\('finance'\)/);
  assert.ok(entry.indexOf('await bootstrapApp') < entry.indexOf('app.use(router)'));
});

test('Admin modules use page permissions while Shareholder Portal retains its app-level boundary', () => {
  assert.match(guards, /applicationAccess\?: string/);
  assert.match(guards, /record\.meta\.applicationAccess/);
  assert.match(adminRoutes, /meta: \{ requiresAuth: true \}/);
  assert.doesNotMatch(adminRoutes, /applicationAccess: 'app\.admin\.access'/);
  assert.match(adminRoutes, /permission: \['audit\.view', 'security-event\.view'\]/);
  assert.match(adminRoutes, /permission: 'platform\.applications\.read'/);
  assert.match(portalRoutes, /applicationAccess: 'app\.portal\.access'/);
});

test('Finance uses the canonical ARNA platform labels in the shared authenticated shell', async () => {
  const platformLabels = await readFile(new URL('../src/router/launcher-labels.ts', import.meta.url), 'utf8');
  const shell = await readFile(new URL('../src/layouts/AppShell/AppShell.vue', import.meta.url), 'utf8');
  assert.match(platformLabels, /Your platforms/);
  assert.match(platformLabels, /መድረኮች/);
  assert.doesNotMatch(shell, /PlatformAccessLinks variant="header"/);
  assert.match(shell, /PlatformAccessLinks variant="sidebar"/);
  assert.match(shell, /PlatformAccessLinks variant="footer"/);
  assert.doesNotMatch(labels, /ማሴስ|MASES/i);
});

test('Finance landing dashboard supports app-authorized roles without entity-view grants', () => {
  assert.match(routes, /name: 'finance-dashboard'/);
  assert.match(routes, /FinanceDashboardView\.vue/);
  assert.match(routes, /permission: 'finance\.entity\.view'/);
  assert.match(financeDashboard, /auth\.hasPermission\('finance\.entity\.view'\)/);
  assert.match(financeDashboard, /v-if="canOpen"/);
  assert.match(financeDashboard, /finance-dashboard-no-workspace-permission/);
  assert.match(financeDashboard, /listFinanceEntities/);
  assert.match(financeDashboard, /Promise\.allSettled/);
  assert.match(financeDashboard, /finance-dashboard-loading/);
  assert.match(financeDashboard, /finance-dashboard-error/);
  assert.match(financeDashboard, /finance-dashboard-empty/);
  assert.match(financeDashboard, /finance-dashboard-partial-error/);
  assert.match(financeDashboard, /grid-template-columns:\s*repeat\(auto-fit/);
});
