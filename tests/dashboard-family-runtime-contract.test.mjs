import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateDashboardApiErrorResponse,
  validateDashboardFamilyCompositionResponse,
  validateDashboardFamilyDiscoveryResponse,
} from '../src/features/dashboard-runtime/runtime-contract-validator.mjs';

const freshness = { max_age_seconds: 300, observed_at: '2026-12-13T00:00:00Z', is_stale: false };
const lineage = { domain: 'finance', source_key: 'trial_balance', calculation_version: 'v1' };

test('accepts sorted visible family discovery and an empty discovery result', () => {
  const response = { success: true, data: {
    contract_version: '1.0.0',
    generated_at: '2026-12-13T00:00:00Z',
    families: [
      { family_id: 'db01.global', visible_widget_count: 2 },
      { family_id: 'db02.executive', visible_widget_count: 4 },
    ],
  }};
  assert.equal(validateDashboardFamilyDiscoveryResponse(response), response);
  const empty = { success: true, data: { contract_version: '1.0.0', generated_at: '2026-12-13T00:00:00Z', families: [] }};
  assert.equal(validateDashboardFamilyDiscoveryResponse(empty), empty);
});

test('rejects unsorted or malformed family discovery items', () => {
  const response = { success: true, data: {
    contract_version: '1.0.0', generated_at: '2026-12-13T00:00:00Z',
    families: [{ family_id: 'db02.executive', visible_widget_count: 1 }, { family_id: 'db01.global', visible_widget_count: 1 }],
  }};
  assert.throws(() => validateDashboardFamilyDiscoveryResponse(response), /sorted/);
});

test('accepts available, empty, stale, not-applicable and sanitized unavailable widget states', () => {
  const response = { success: true, data: {
    contract_version: '1.0.0', family_id: 'db02.executive', generated_at: '2026-12-13T00:00:00Z', status: 'partial',
    widgets: [
      { id: 'finance.trial_balance', status: 'available', value: { debit: 10 }, freshness, lineage },
      { id: 'people.headcount', status: 'empty', freshness, lineage },
      { id: 'finance.cashflow', status: 'stale', value: { net: 2 }, freshness: { ...freshness, is_stale: true }, lineage },
      { id: 'board.meetings', status: 'not_applicable', freshness: { ...freshness, observed_at: null }, lineage },
      { id: 'hr.payroll', status: 'unavailable', error_code: 'PROVIDER_NOT_CONFIGURED', freshness: { ...freshness, observed_at: null }, lineage },
    ],
  }};
  assert.equal(validateDashboardFamilyCompositionResponse(response, 'db02.executive'), response);
});

test('rejects forbidden placeholders, unknown widget statuses and unredacted provider errors', () => {
  const base = { success: true, data: {
    contract_version: '1.0.0', family_id: 'db02.executive', generated_at: '2026-12-13T00:00:00Z', status: 'complete',
    widgets: [{ id: 'finance.trial_balance', status: 'forbidden', freshness, lineage }],
  }};
  assert.throws(() => validateDashboardFamilyCompositionResponse(base), /unsupported widget status/);
  const leaked = structuredClone(base);
  leaked.data.widgets[0] = { id: 'finance.trial_balance', status: 'error', error_code: 'SQLSTATE[42000]', freshness, lineage };
  assert.throws(() => validateDashboardFamilyCompositionResponse(leaked), /sanitized error_code/);
});

test('rejects wrong family IDs, duplicate widget IDs and missing values for available states', () => {
  const response = { success: true, data: {
    contract_version: '1.0.0', family_id: 'db02.executive', generated_at: '2026-12-13T00:00:00Z', status: 'complete',
    widgets: [{ id: 'finance.trial_balance', status: 'available', value: { debit: 10 }, freshness, lineage }],
  }};
  assert.throws(() => validateDashboardFamilyCompositionResponse(response, 'db03.board'), /does not match/);
  const duplicate = structuredClone(response); duplicate.data.widgets.push(duplicate.data.widgets[0]);
  assert.throws(() => validateDashboardFamilyCompositionResponse(duplicate), /duplicate/);
  const missingValue = structuredClone(response); delete missingValue.data.widgets[0].value;
  assert.throws(() => validateDashboardFamilyCompositionResponse(missingValue), /requires value/);
});

test('accepts the canonical sanitized ARNA API error envelope', () => {
  const response = { success: false, error: {
    code: 'DASHBOARD_FAMILY_NOT_FOUND',
    message: 'The requested dashboard family is not available.',
    request_id: 'req-123',
    timestamp: '2026-12-13T00:00:00Z',
  }};
  assert.equal(validateDashboardApiErrorResponse(response), response);
});

test('enforces freshness consistency for available and stale widget states', () => {
  const base = { success: true, data: {
    contract_version: '1.0.0', family_id: 'db02.executive', generated_at: '2026-12-13T00:00:00Z', status: 'complete',
    widgets: [{ id: 'finance.trial_balance', status: 'available', value: { debit: 10 }, freshness, lineage }],
  }};
  const availableMarkedStale = structuredClone(base);
  availableMarkedStale.data.widgets[0].freshness.is_stale = true;
  assert.throws(() => validateDashboardFamilyCompositionResponse(availableMarkedStale), /cannot be stale/);
  const staleMarkedFresh = structuredClone(base);
  staleMarkedFresh.data.widgets[0].status = 'stale';
  assert.throws(() => validateDashboardFamilyCompositionResponse(staleMarkedFresh), /requires is_stale=true/);
});
