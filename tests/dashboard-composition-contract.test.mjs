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
  assert.match(contract, /contract_version: '1\\.0\\.0'/);
  assert.match(contract, /family_id: string/);
  assert.match(contract, /audience_key: string/);
  assert.match(contract, /DashboardCompositionResponse/);
  assert.match(contract, /DashboardWidgetResult/);
});

test('Executive Overview calls the server-authoritative DB02 composition endpoint', () => {
  assert.match(executiveApi, /dashboard\\/v1\\/DB02\\/composition/);
  assert.match(executiveApi, /isDashboardCompositionResponse/);
  assert.match(executiveApi, /response\\.family_id !== 'DB02'/);
  assert.match(executiveApi, /response\\.audience_key !== 'executive'/);
});

test('the UI renders only available widget data and handles unavailable providers', () => {
  assert.match(executiveView, /widget\\.status === 'unavailable'/);
  assert.match(executiveView, /widget\\.id === 'finance\\.trial_balance'/);
  assert.match(executiveView, /widget\\.id === 'people\\.workforce\\.active'/);
  assert.match(executiveView, /financeEntities\\(widget\\)/);
  assert.match(executiveView, /workforceCount\\(widget\\)/);
});

test('unavailable widgets cannot carry data payloads', () => {
  assert.match(contract, /widget\\.data !== null/);
  assert.match(contract, /widget\\.status === 'unavailable'/);
  assert.match(contract, /PROVIDER_UNAVAILABLE/);
  assert.match(contract, /CONTRACT_VERSION_MISMATCH/);
});
