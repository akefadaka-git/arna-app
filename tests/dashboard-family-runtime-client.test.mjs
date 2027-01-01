import test from 'node:test';
import assert from 'node:assert/strict';
import { createDashboardRuntimeClient } from '../src/features/dashboard-runtime/runtime-client.mjs';

const discovery = {
  contract_version: '1.0.0',
  generated_at: '2027-01-01T10:00:00Z',
  families: [{ family_id: 'db02.executive', visible_widget_count: 2 }],
};

const composition = {
  contract_version: '1.0.0',
  family_id: 'db02.executive',
  generated_at: '2027-01-01T10:00:00Z',
  status: 'complete',
  widgets: [{
    id: 'overview.kpi',
    status: 'available',
    value: { total: 12 },
    freshness: { max_age_seconds: 60, observed_at: '2027-01-01T10:00:00Z', is_stale: false },
    lineage: { domain: 'executive', source_key: 'overview', calculation_version: 'v1' },
  }],
};

test('discovers families through the authenticated shared transport and validates contract data', async () => {
  const calls = [];
  const client = createDashboardRuntimeClient({
    async get(path, options) {
      calls.push({ path, options });
      return discovery;
    },
  });

  assert.equal(await client.discoverFamilies(), discovery);
  assert.deepEqual(calls, [{ path: '/api/dashboard/v1/families', options: undefined }]);
});

test('requests one encoded family composition and forwards only cancellation options', async () => {
  const calls = [];
  const controller = new AbortController();
  const client = createDashboardRuntimeClient({
    async get(path, options) {
      calls.push({ path, options });
      return composition;
    },
  });

  assert.equal(await client.getFamilyComposition('db02.executive', { signal: controller.signal }), composition);
  assert.deepEqual(calls, [{
    path: '/api/dashboard/v1/families/db02.executive/composition',
    options: { signal: controller.signal },
  }]);
});

test('rejects malformed family identifiers before making a request', async () => {
  let calls = 0;
  const client = createDashboardRuntimeClient({
    async get() {
      calls++;
      return composition;
    },
  });

  await assert.rejects(client.getFamilyComposition('../db02.executive'), /Invalid dashboard family identifier/);
  assert.equal(calls, 0);
});

test('rejects unsupported or malformed discovery data instead of fabricating an empty result', async () => {
  const client = createDashboardRuntimeClient({
    async get() {
      return { ...discovery, contract_version: '2.0.0' };
    },
  });

  await assert.rejects(client.discoverFamilies(), /Invalid ARNA dashboard runtime response/);
});

test('rejects a composition response for a different family', async () => {
  const client = createDashboardRuntimeClient({
    async get() {
      return { ...composition, family_id: 'db03.board' };
    },
  });

  await assert.rejects(client.getFamilyComposition('db02.executive'), /does not match/);
});

test('does not accept tenant, entity, currency, provider or permission overrides', async () => {
  const calls = [];
  const client = createDashboardRuntimeClient({
    async get(path, options) {
      calls.push({ path, options });
      return discovery;
    },
  });

  await client.discoverFamilies({ tenantId: 999, legalEntityId: 999, currencyCode: 'USD', provider: 'forged', permission: 'admin' });
  assert.deepEqual(calls, [{ path: '/api/dashboard/v1/families', options: undefined }]);
});
