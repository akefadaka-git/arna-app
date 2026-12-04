import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const legacyLatin = ['MA', 'SES'].join('');
const legacyAmharic = ['ማ', 'ሴ', 'ስ'].join('');

const legacyLatin = ['MA', 'SES'].join('');
const legacyAmharic = ['ማ', 'ሴ', 'ስ'].join('');

const [vite, manifest, router, routes, layout, labels, entry, guards, adminRoutes, portalRoutes, financeDashboard] = await Promise.all([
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
});

test('Finance uses the shared shell and permission-filtered navigation', () => {
  assert.match(layout, /<AppShell/);
  assert.match(layout, /financeNavItems/);
  assert.match(layout, /financeUserMenuItems/);
  assert.match(labels, /permission: 'finance\.entity\.view'/);
  const financeMenu = labels.split('export const financeUserMenuItems:')[1] ?? '';
  assert.ok(financeMenu.includes("id: 'go-to-workspace'"));
  assert.doesNotMatch(financeMenu.split('...arnaUserMenuItems')[0], /permission:/);
});

test('Finance restores the existing first-party SSO identity before router installation', () => {
  assert.ok(entry.includes("bootstrapApp(pinia, { tokenStorage: 'memory' })"));
  assert.match(entry, /createAppRouter\('finance'\)/);
  assert.ok(entry.indexOf('await bootstrapApp') < entry.indexOf('app.use(router)'));
});

test('Admin and Shareholder Portal enforce application-level permissions at their route roots', () => {
  assert.match(guards, /applicationAccess\?: string/);
  assert.match(guards, /record\.meta\.applicationAccess/);
  assert.match(adminRoutes, /applicationAccess: 'app\.admin\.access'/);
  assert.match(portalRoutes, /applicationAccess: 'app\.portal\.access'/);
});

test('Finance branding and launcher labels use the canonical ARNA identity', () => {
  assert.match(labels, /label: 'መተግበሪያዎች'/);
  assert.doesNotMatch(labels, new RegExp(legacyAmharic + '|' + legacyLatin, 'i'));
});

test('Finance landing dashboard supports app-authorized roles without entity-view grants', () => {
  assert.match(routes, /name: 'finance-dashboard'/);
  assert.match(routes, /FinanceDashboardView\.vue/);
  assert.match(routes, /permission: 'finance\.entity\.view'/);
  assert.match(financeDashboard, /auth\.hasPermission\('finance\.entity\.view'\)/);
  assert.match(financeDashboard, /v-if="canOpenFinanceWorkspace"/);
  assert.match(financeDashboard, /finance-dashboard-no-workspace-permission/);
});
