import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('Executive Overview is a separate permission-gated workspace route', async () => {
  const routes = await read('../src/router/routes-workspace.ts');
  assert.match(routes, /path: 'executive-overview'[\s\S]*?name: 'executive-overview'[\s\S]*?ExecutiveOverviewView\.vue'[\s\S]*?permission: 'dashboard\.executive\.view'[\s\S]*?requiredRoles: \['ceo', 'president', 'finance_manager'\]/);
  assert.match(routes, /path: 'dashboard'[\s\S]*?name: 'dashboard'[\s\S]*?DashboardView\.vue'[\s\S]*?props: \{ labels: dashboardViewLabels \}/);
});

test('workspace navigation item is filtered by the same canonical permission', async () => {
  const shell = await read('../src/router/shell-labels.ts');
  assert.match(shell, /id: 'executive-overview'[\s\S]*?to: '\/executive-overview'[\s\S]*?permission: 'dashboard\.executive\.view'[\s\S]*?requiredRoles: \['ceo', 'president', 'finance_manager'\]/);
});

test('route and sidebar UX gates require an approved audience role as well as permission', async () => {
  const guards = await read('../src/router/guards.ts');
  const sidebar = await read('../src/layouts/AppShell/AppSidebar/AppSidebar.vue');
  assert.match(guards, /requiredRoles[\s\S]*?auth\.hasRole/);
  assert.match(sidebar, /passesRoleCheck[\s\S]*?auth\.hasRole/);
});

test('Executive Overview UI consumes only returned authorized widgets', async () => {
  const view = await read('../src/features/executive-overview/ExecutiveOverviewView.vue');
  const api = await read('../src/features/executive-overview/api.ts');
  assert.match(view, /overview\.widgets/);
  assert.match(api, /\/api\/dashboard\/v1\/overview/);
  assert.doesNotMatch(api, /omitted_widgets|unavailable_widgets/);
  assert.match(view, /effectiveTenantId/);
  assert.match(view, /overview\.value = null/);
  assert.match(view, /formatCalendarDate\(widget\.as_of/);
  assert.match(view, /formatCalendarDate\(overview\.generated_at/);
  assert.match(view, /useLocaleStore/);
  const labels = await read('../src/features/executive-overview/labels.ts');
  assert.match(labels, /executiveOverviewEnglishLabels/);
});

test('tenant changes clear prior-scope figures and abort superseded overview requests', async () => {
  const view = await read('../src/features/executive-overview/ExecutiveOverviewView.vue');
  assert.match(view, /activeController\?\.abort\(\)/);
  assert.match(view, /const controller = new AbortController\(\)/);
  assert.match(view, /requestOverview\(\{ signal: controller\.signal \}\)/);
  assert.match(view, /inject\(executiveOverviewRequestKey, getExecutiveOverview\)/);
  assert.match(view, /watch\([\s\S]*?tenant\.effectiveTenantId[\s\S]*?clearSensitiveViewState\(\)[\s\S]*?void load\(\)/);
  assert.match(view, /sequence === requestSequence/);
  assert.match(view, /!controller\.signal\.aborted/);
});

test('unmount invalidates pending responses and aborts the active request', async () => {
  const view = await read('../src/features/executive-overview/ExecutiveOverviewView.vue');
  assert.match(view, /onBeforeUnmount\(\(\) => \{[\s\S]*?requestSequence \+= 1[\s\S]*?activeController\?\.abort\(\)[\s\S]*?activeController = null[\s\S]*?\}\)/);
  assert.match(view, /if \(sequence === requestSequence\) overview\.value = result/);
  assert.match(view, /if \(sequence === requestSequence\) isLoading\.value = false/);
});


test('authorization-context changes immediately clear sensitive overview state', async () => {
  const view = await read('../src/features/executive-overview/ExecutiveOverviewView.vue');
  assert.match(view, /const auth = useAuthStore\(\)/);
  assert.match(view, /watch\([\s\S]*?\(\) => auth\.user[\s\S]*?clearSensitiveViewState\(\)/);
  assert.match(view, /activeController\?\.abort\(\)/);
  assert.match(view, /auth\.hasPermission\('dashboard\.executive\.view'\)/);
  assert.match(view, /\['ceo', 'president', 'finance_manager'\]\.some\(\(role\) => auth\.hasRole\(role\)\)/);
});

test('forbidden and unavailable responses have distinct non-disclosing user states', async () => {
  const view = await read('../src/features/executive-overview/ExecutiveOverviewView.vue');
  const labels = await read('../src/features/executive-overview/labels.ts');
  assert.match(view, /status === 403[\s\S]*?return 'forbidden'/);
  assert.match(view, /status === 404 \|\| status >= 500 \|\| failure\.category === 'network'/);
  assert.match(view, /labels\.forbiddenDescription/);
  assert.match(view, /labels\.unavailableDescription/);
  assert.doesNotMatch(view, /permission slug|omitted_widgets|inaccessible widget/i);
  assert.match(labels, /forbiddenTitle/);
  assert.match(labels, /unavailableTitle/);
});

test('partial-data notice is driven only by the explicit response status', async () => {
  const view = await read('../src/features/executive-overview/ExecutiveOverviewView.vue');
  const api = await read('../src/features/executive-overview/api.ts');
  assert.match(api, /status: 'complete' \| 'partial'/);
  assert.match(view, /overview\.status === 'partial'/);
  assert.match(view, /labels\.partialDataMessage/);
});

test('workforce widget is a distinct aggregate-only card with bilingual labels', async () => {
  const api = await read('../src/features/executive-overview/api.ts');
  const view = await read('../src/features/executive-overview/ExecutiveOverviewView.vue');
  const labels = await read('../src/features/executive-overview/labels.ts');
  assert.match(api, /key: 'people\.workforce\.active'/);
  assert.match(api, /readonly active: number/);
  assert.match(view, /widget\.key === 'people\.workforce\.active'/);
  assert.match(view, /executive-overview-workforce-count/);
  assert.match(view, /formatCalendarDate\(widget\.observed_at/);
  assert.match(labels, /activeWorkforceLabel: 'ንቁ ሠራተኞች'/);
  assert.match(labels, /activeWorkforceLabel: 'Active employees'/);
  assert.doesNotMatch(view, /employee_number|person_id|user_id/);
});


test('workforce contract preserves provenance, locale, and responsive aggregate presentation', async () => {
  const api = await read('../src/features/executive-overview/api.ts');
  const view = await read('../src/features/executive-overview/ExecutiveOverviewView.vue');
  const labels = await read('../src/features/executive-overview/labels.ts');
  assert.match(api, /ExecutiveOverviewWidget[\s\S]*ExecutiveOverviewFinanceWidget[\s\S]*ExecutiveOverviewWorkforceWidget/);
  assert.match(api, /metric_key: 'active_workforce'/);
  assert.match(api, /calculation_version: string/);
  assert.match(api, /observed_at: string/);
  assert.match(view, /locale\.locale === 'en' \? executiveOverviewEnglishLabels : props\.labels/);
  assert.match(view, /formatCalendarDate\(widget\.observed_at/);
  assert.match(view, /repeat\(auto-fit, minmax\(min\(100%, 320px\), 1fr\)\)/);
  assert.match(labels, /workforceTitle: 'የሰው ኃይል'/);
  assert.match(labels, /workforceTitle: 'Workforce'/);
});


test('Executive Overview uses reusable responsive metric widgets and exposes source provenance', async () => {
  const view = await read('../src/features/executive-overview/ExecutiveOverviewView.vue');
  const labels = await read('../src/features/executive-overview/labels.ts');
  assert.match(view, /import \{ MetricWidget \} from '@\/components\/visual'/);
  assert.match(view, /<MetricWidget/);
  assert.match(view, /variant="raised"/);
  assert.match(view, /data-testid="executive-overview-finance-metrics"/);
  assert.match(view, /data-testid="executive-overview-workforce-card"/);
  assert.match(view, /overview\.contract_version/);
  assert.match(view, /widget\.source\.calculation_version/);
  assert.match(view, /new Intl\.NumberFormat/);
  assert.match(view, /min\(100%, 320px\)/);
  assert.match(view, /min\(100%, 180px\)/);
  assert.match(view, /labels\.metricsRegionLabel/);
  assert.match(labels, /metricsRegionLabel: 'የተፈቀዱ መለኪያዎች'/);
  assert.match(labels, /metricsRegionLabel: 'Authorized metrics'/);
  assert.match(labels, /completeDataMessage/);
  assert.match(labels, /sourceVersionLabel/);
  assert.doesNotMatch(view, /ChartPanel/);
});

test('Executive Overview API pair pins the current immutable API contract and authorization boundary', async () => {
  const pair = JSON.parse(await read('../docs/dashboard/ARNA-EXECUTIVE-OVERVIEW-A1-APP-API-PAIR.json'));
  assert.equal(pair.api.repository, 'akefadaka-git/arna-api');
  assert.equal(pair.api.sha, '87adbca747f0fc72ebdac35f0b457333f062f550');
  assert.equal(pair.endpoint.method, 'GET');
  assert.equal(pair.endpoint.path, '/api/dashboard/v1/overview');
  assert.equal(pair.authorization.tenant_scoped, true);
  assert.deepEqual(pair.authorization.audience_roles, ['ceo', 'president', 'finance_manager']);
  assert.equal(pair.data_integrity.synthetic_values, false);
  assert.equal(pair.data_integrity.client_aggregation, false);
});


test('Executive Overview navigation resolves approved Amharic and English labels', async () => {
  const sidebar = await read('../src/layouts/AppShell/AppSidebar/AppSidebar.vue');
  const resolver = await read('../src/core/localization/navigation.ts');
  const messages = await read('../src/core/localization/messages.ts');
  assert.match(sidebar, /function localizedLabel\(item: NavItem \| NavLeaf\): string/);
  assert.match(sidebar, /resolveNavigationLabel\(item\.id, item\.label, localeStore\.locale, t\)/);
  assert.match(resolver, /'executive-overview': 'nav\.executiveOverview'/);
  assert.match(messages, /'nav\.executiveOverview': 'Executive overview'/);
  assert.match(messages, /'nav\.executiveOverview': 'የአስፈጻሚ አጠቃላይ እይታ'/);
});
