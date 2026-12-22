import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateDashboardCompositionV2,
  validateDashboardNodeDiscoveryV2,
} from '../src/features/dashboard-runtime/runtime-contract-validator-v2.mjs';

const node = (node_id, node_type, parent_node_id) => ({
  node_id, node_type, parent_node_id, label_key: `dashboard.${node_type}`,
  application_id: null, application_slug: null, domain_id: null, dashboard_family_id: null,
  audience_profile_ids: ['authenticated'], entry_permission: null, lifecycle_state: 'active',
  sort_order: 0, feature_flag: null, metadata_version: 1,
});

test('accepts the authorized global-to-platform discovery graph', () => {
  const value = {
    contract_version: '2.0.0',
    generated_at: '2026-12-22T10:00:00Z',
    nodes: [
      node('global:main', 'global', null),
      node('executive:main', 'executive', 'global:main'),
      node('platform:main', 'platform', 'executive:main'),
    ],
  };
  assert.doesNotThrow(() => validateDashboardNodeDiscoveryV2(value));
});

test('rejects discovery with unresolved parent links', () => {
  const value = {
    contract_version: '2.0.0',
    generated_at: '2026-12-22T10:00:00Z',
    nodes: [node('app:finance', 'application', 'platform:main')],
  };
  assert.throws(() => validateDashboardNodeDiscoveryV2(value), /unresolved parent/);
});

test('rejects duplicate node identifiers', () => {
  const value = {
    contract_version: '2.0.0',
    generated_at: '2026-12-22T10:00:00Z',
    nodes: [node('global:main', 'global', null), node('global:main', 'global', null)],
  };
  assert.throws(() => validateDashboardNodeDiscoveryV2(value), /must be unique/);
});

test('accepts a v2 composition with explicit freshness lineage', () => {
  const value = {
    contract_version: '2.0.0',
    node_id: 'app:finance',
    manifest_version: '1.0.0',
    generated_at: '2026-12-22T10:00:00Z',
    status: 'complete',
    widgets: [{
      widget_id: 'finance.position',
      status: 'available',
      value: { amount: -120 },
      observed_at: '2026-12-22T09:59:00Z',
      generated_at: '2026-12-22T10:00:00Z',
      lineage: { source_domain: 'finance', source_key: 'trial_balance', calculation_version: 'v1' },
    }],
  };
  assert.doesNotThrow(() => validateDashboardCompositionV2(value, 'app:finance'));
});

test('rejects composition for a different node identity', () => {
  const value = {
    contract_version: '2.0.0',
    node_id: 'app:admin',
    manifest_version: '1.0.0',
    generated_at: '2026-12-22T10:00:00Z',
    status: 'complete',
    widgets: [],
  };
  assert.throws(() => validateDashboardCompositionV2(value, 'app:finance'), /invalid/);
});
