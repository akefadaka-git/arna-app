import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('Executive Overview remains a separate permission-gated workspace route', async () => {
  const routes = await read('../src/router/routes-workspace.ts');
  assert.match(routes, /path: 'executive-overview'[\s\S]*?name: 'executive-overview'[\s\S]*?ExecutiveOverviewView\.vue'[\s\S]*?permission: 'dashboard\.executive\.view'[\s\S]*?requiredRoles: \['ceo', 'president', 'finance_manager'\]/);
  assert.match(routes, /path: 'dashboard'[\s\S]*?name: 'dashboard'[\s\S]*?DashboardView\.vue'[\s\S]*?props: \{ labels: dashboardViewLabels \}/);
});

test('workspace navigation retains the canonical Executive permission and role gate', async () => {
  const shell = await read('../src/router/shell-labels.ts');
  assert.match(shell, /id: 'executive-overview'[\s\S]*?to: '\/executive-overview'[\s\S]*?permission: 'dashboard\.executive\.view'[\s\S]*?requiredRoles: \['ceo', 'president', 'finance_manager'\]/);
});

test('route and sidebar UX gates require an approved audience role as well as permission', async () => {
  const guards = await read('../src/router/guards.ts');
  const sidebar = await read('../src/layouts/AppShell/AppSidebar/AppSidebar.vue');
  assert.match(guards, /requiredRoles[\s\S]*?auth\.hasRole/);
  assert.match(sidebar, /passesRoleCheck[\s\S]*?auth\.hasRole/);
});

test('Executive Overview calls and validates the server-authoritative DB02 composition contract', async () => {
  const api = await read('../src/features/executive-overview/api.ts');
  const contracts = await read('../src/features/dashboard-catalogue/contracts.ts');
  assert.ok(api.includes('/api/dashboard/v1/DB02/composition'));
  assert.ok(api.includes('isDashboardCompositionResponse'));
  assert.ok(api.includes("response.family_id !== 'DB02'"));
  assert.ok(api.includes("response.audience_key !== 'executive'"));
  assert.ok(contracts.includes("contract_version: '1.0.0'"));
  assert.ok(contracts.includes('family_id: string'));
  assert.ok(contracts.includes('audience_key: string'));
});

test('tenant and identity changes clear sensitive state and abort superseded requests', async () => {
  const view = await read('../src/features/executive-overview/ExecutiveOverviewView.vue');
  assert.match(view, /activeController\?\.abort\(\)/);
  assert.match(view, /const controller = new AbortController\(\)/);
  assert.match(view, /requestOverview\(\{ signal: controller\.signal \}\)/);
  assert.match(view, /inject\(executiveOverviewRequestKey, getExecutiveOverview\)/);
  assert.match(view, /watch\([\s\S]*?tenant\.effectiveTenantId[\s\S]*?clearSensitiveViewState\(\)[\s\S]*?void load\(\)/);
  assert.match(view, /watch\([\s\S]*?auth\.user[\s\S]*?clearSensitiveViewState\(\)/);
  assert.match(view, /sequence === requestSequence/);
});

test('the renderer handles unavailable, Finance and workforce widgets without trusting unknown IDs', async () => {
  const view = await read('../src/features/executive-overview/ExecutiveOverviewView.vue');
  const api = await read('../src/features/executive-overview/api.ts');
  assert.ok(view.includes("widget.status === 'unavailable'"));
  assert.ok(view.includes("widget.id === 'finance.trial_balance'"));
  assert.ok(view.includes("widget.id === 'people.workforce.active'"));
  assert.ok(view.includes('financeEntities(widget)'));
  assert.ok(view.includes('workforceCount(widget)'));
  assert.ok(api.includes('ExecutiveFinanceEntity'));
  assert.ok(api.includes('ExecutiveWorkforceWidgetData'));
  assert.doesNotMatch(view, /employee_number|person_id|user_id/);
});

test('forbidden and unavailable responses have distinct non-disclosing user states', async () => {
  const view = await read('../src/features/executive-overview/ExecutiveOverviewView.vue');
  const labels = await read('../src/features/executive-overview/labels.ts');
  assert.match(view, /status === 403[\s\S]*?return 'forbidden'/);
  assert.match(view, /status === 404 \|\| status >= 500 \|\| failure\.category === 'network'/);
  assert.match(view, /labels\.forbiddenDescription/);
  assert.match(view, /labels\.unavailableDescription/);
  assert.doesNotMatch(view, /permission slug|omitted_widgets|inaccessible widget/i);
  assert.ok(labels.includes('forbiddenTitle'));
  assert.ok(labels.includes('unavailableTitle'));
});

test('the UI formats generated and source dates and preserves Amharic-first bilingual labels', async () => {
  const view = await read('../src/features/executive-overview/ExecutiveOverviewView.vue');
  const labels = await read('../src/features/executive-overview/labels.ts');
  assert.match(view, /formatCalendarDate\(entry\.as_of/);
  assert.match(view, /formatCalendarDate\(overview\.generated_at/);
  assert.match(view, /formatCalendarDate\(widget\.generated_at/);
  assert.match(view, /locale\.locale === 'en' \? executiveOverviewEnglishLabels : props\.labels/);
  assert.ok(labels.includes("activeWorkforceLabel: 'ንቁ ሠራተኞች'"));
  assert.ok(labels.includes("activeWorkforceLabel: 'Active employees'"));
});
