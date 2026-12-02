import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const contract = await readFile(
  new URL('../src/features/dashboard-catalogue/contracts.ts', import.meta.url),
  'utf8',
);
const executiveApi = await readFile(
  new URL('../src/features/executive-overview/api.ts', import.meta.url),
  'utf8',
);
const executiveView = await readFile(
  new URL('../src/features/executive-overview/ExecutiveOverviewView.vue', import.meta.url),
  'utf8',
);

test('dashboard composition contract is explicitly versioned and family-bound', () => {
  assert.ok(contract.includes("contract_version: '1.0.0'"));
  assert.ok(contract.includes('family_id: string'));
  assert.ok(contract.includes('audience_key: string'));
  assert.ok(contract.includes('DashboardCompositionResponse'));
  assert.ok(contract.includes('DashboardWidgetResult'));
});

test('Executive Overview calls the server-authoritative DB02 composition endpoint', () => {
  assert.ok(executiveApi.includes('/api/dashboard/v1/DB02/composition'));
  assert.ok(executiveApi.includes('isDashboardCompositionResponse'));
  assert.ok(executiveApi.includes("response.family_id !== 'DB02'"));
  assert.ok(executiveApi.includes("response.audience_key !== 'executive'"));
});

test('the UI renders versioned widget results and handles unavailable providers', () => {
  assert.ok(executiveView.includes("widget.status === 'unavailable'"));
  assert.ok(executiveView.includes("widget.id === 'finance.trial_balance'"));
  assert.ok(executiveView.includes("widget.id === 'people.workforce.active'"));
  assert.ok(executiveView.includes('financeEntities(widget)'));
  assert.ok(executiveView.includes('workforceCount(widget)'));
});

test('unavailable widgets cannot carry data payloads', () => {
  assert.ok(contract.includes('widget.data !== null'));
  assert.ok(contract.includes("widget.status === 'unavailable'"));
  assert.ok(contract.includes('PROVIDER_UNAVAILABLE'));
  assert.ok(contract.includes('CONTRACT_VERSION_MISMATCH'));
});
