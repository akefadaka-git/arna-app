import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const [routes, navigation, page] = await Promise.all([
  readFile(new URL('../src/router/routes-admin.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/router/admin-labels.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/router/pages/AdminIntegrationsRoute.vue', import.meta.url), 'utf8'),
]);

test('Integration Center route and navigation require the dedicated backend permission', () => {
  assert.match(routes, /path: 'admin\/integrations'[\s\S]*?meta: \{ permission: 'platform\.integrations\.read' \}/);
  assert.match(navigation, /to: '\/admin\/integrations',[\s\S]*?permission: 'platform\.integrations\.read'/);
  assert.match(page, /api\.get<IntegrationInventory>\('\/api\/admin\/platform\/integrations'/);
});

test('Integration Center communicates evidence limits and does not expose provider actions', () => {
  assert.match(page, /connection_state/);
  assert.match(page, /health_state/);
  assert.match(page, /credential_values_exposed: false/);
  assert.match(page, /provider_mutations_enabled: false/);
  assert.match(page, /ቀጥታ የአቅራቢ ጤና ምርመራ/);
  assert.doesNotMatch(page, /rotateCredential|executeWebhook|mutateProvider|saveIntegrationConfig/);
});


test('Integration Center exposes the persistent registration and guarded lifecycle API contract', () => {
  assert.match(page, /api\.get<RegistryPage>\('\/api\/admin\/platform\/integrations\/registry'/);
  assert.match(page, /api\.post<Registration>\('\/api\/admin\/platform\/integrations\/registry'/);
  assert.match(page, /\/approve/);
  assert.match(page, /\/suspend/);
  assert.match(page, /credential_reference_present/);
  assert.match(page, /lifecycle_state/);
  assert.match(page, /health_state/);
  assert.match(page, /platform\.integrations\.approve/);
  assert.match(page, /platform\.integrations\.manage/);
  assert.doesNotMatch(page, /credential_reference:\s*['"](?:secret|password|token)/i);
});

test('Integration Center exposes the retirement transition', () => {
  assert.ok(page.includes('/retire'));
});

test('Integration Center exposes provider adapter registration, approval, attachment and health evidence contracts', () => {
  assert.match(page, /api\.get<ProviderAdapter\[]>\('\/api\/admin\/platform\/integrations\/adapters'/);
  assert.match(page, /api\.post<ProviderAdapter>\('\/api\/admin\/platform\/integrations\/adapters'/);
  assert.match(page, /\/adapters\/\$\{id\}\/approve/);
  assert.match(page, /\/registry\/\$\{integrationId\}\/adapter/);
  assert.match(page, /\/registry\/\$\{integrationId\}\/health-checks/);
  assert.match(page, /health_check_path/);
  assert.match(page, /allowed_hosts/);
  assert.match(page, /evidence_sha256/);
  assert.match(page, /adapter_id/);
  assert.doesNotMatch(page, /response\.data\.secret|healthResponseBody/);
});

test('Integration Center exposes opt-in scheduled monitoring configuration and health history', () => {
  assert.match(page, /monitoring_enabled/);
  assert.match(page, /monitoring_interval_minutes/);
  assert.match(page, /\/monitoring/);
  assert.match(page, /health-state-history/);
  assert.match(page, /health-alerts/);
  assert.match(page, /last_health_check_at/);
  assert.match(page, /next_health_check_at/);
  assert.match(page, /STALE/);
  assert.match(page, /Manual only/);
});
