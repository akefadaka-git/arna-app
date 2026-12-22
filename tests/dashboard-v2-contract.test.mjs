import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateDashboardCompositionV2,
  validateDashboardNodeDiscoveryV2,
} from '../src/features/dashboard-runtime/runtime-contract-validator-v2.mjs';

const node = (node_id, node_type, parent_node_id, extra = {}) => ({
  node_id, node_type, parent_node_id, label_key: `dashboard.${node_type}`,
  application_id: null, application_slug: null, domain_id: null, dashboard_family_id: null,
  audience_profile_ids: ['authenticated'], entry_permission: null, lifecycle_state: 'active',
  sort_order: 0, feature_flag: null, metadata_version: 1, ...extra,
});
const generated = '2026-12-22T10:00:00Z';
const globalGraph = () => [
  node('global:main', 'global', null),
  node('executive:main', 'executive', 'global:main'),
  node('platform:main', 'platform', 'executive:main'),
];
const discovery = nodes => ({ contract_version: '2.0.0', generated_at: generated, nodes });
const validWidget = () => ({
  widget_id: 'finance.position', status: 'available', value: { amount: -120 },
  observed_at: '2026-12-22T09:59:00Z', generated_at: generated,
  lineage: { source_domain: 'finance', source_key: 'trial_balance', calculation_version: 'v1' },
});
const composition = widgets => ({
  contract_version: '2.0.0', node_id: 'app:finance', manifest_version: '1.0.0',
  generated_at: generated, status: 'complete', widgets,
});

test('accepts the authorized global-to-platform discovery graph', () => {
  assert.doesNotThrow(() => validateDashboardNodeDiscoveryV2(discovery(globalGraph())));
});

test('rejects discovery with unresolved parent links', () => {
  assert.throws(() => validateDashboardNodeDiscoveryV2(discovery([
    node('app:finance', 'application', 'platform:main', { application_id: 'finance', application_slug: 'finance' }),
  ])), /unresolved parent/);
});

test('rejects duplicate node identifiers', () => {
  assert.throws(() => validateDashboardNodeDiscoveryV2(discovery([
    ...globalGraph(), node('global:main', 'global', null),
  ])), /must be unique/);
});

test('rejects duplicate or empty audience profile identifiers', () => {
  const graph = globalGraph();
  graph[0].audience_profile_ids = ['authenticated', 'authenticated'];
  assert.throws(() => validateDashboardNodeDiscoveryV2(discovery(graph)), /metadata is invalid/);
  graph[0].audience_profile_ids = [' '];
  assert.throws(() => validateDashboardNodeDiscoveryV2(discovery(graph)), /metadata is invalid/);
});

test('rejects invalid node sort order, metadata version and timestamp', () => {
  const graph = globalGraph();
  graph[1].sort_order = -1;
  assert.throws(() => validateDashboardNodeDiscoveryV2(discovery(graph)), /metadata is invalid/);
  graph[1].sort_order = 0;
  graph[1].metadata_version = 0;
  assert.throws(() => validateDashboardNodeDiscoveryV2(discovery(graph)), /metadata is invalid/);
  assert.throws(() => validateDashboardNodeDiscoveryV2({ ...discovery(globalGraph()), generated_at: 'yesterday' }), /invalid/);
});

test('rejects a domain node whose application lineage disagrees with its ancestor', () => {
  const graph = [
    ...globalGraph(),
    node('app:finance', 'application', 'platform:main', { application_id: 'finance-app', application_slug: 'finance' }),
    node('domain:D24', 'domain', 'app:finance', { application_id: 'other-app', application_slug: 'finance', domain_id: 'D24' }),
  ];
  assert.throws(() => validateDashboardNodeDiscoveryV2(discovery(graph)), /owning application/);
});

test('accepts a v2 composition with explicit freshness lineage', () => {
  assert.doesNotThrow(() => validateDashboardCompositionV2(composition([validWidget()]), 'app:finance'));
});

test('rejects composition for a different node identity', () => {
  assert.throws(() => validateDashboardCompositionV2({ ...composition([]), node_id: 'app:admin' }, 'app:finance'), /invalid/);
});

test('rejects malformed freshness timestamps and incomplete lineage', () => {
  const widget = validWidget();
  widget.observed_at = 'not-a-date';
  assert.throws(() => validateDashboardCompositionV2(composition([widget]), 'app:finance'), /runtime contract/);
  const missingLineage = validWidget();
  delete missingLineage.lineage.calculation_version;
  assert.throws(() => validateDashboardCompositionV2(composition([missingLineage]), 'app:finance'), /runtime contract/);
});

test('rejects duplicate widget IDs and available widgets without values', () => {
  assert.throws(() => validateDashboardCompositionV2(composition([validWidget(), validWidget()]), 'app:finance'), /must be unique/);
  const noValue = validWidget();
  delete noValue.value;
  assert.throws(() => validateDashboardCompositionV2(composition([noValue]), 'app:finance'), /include a value/);
});
