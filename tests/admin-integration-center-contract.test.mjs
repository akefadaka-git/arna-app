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
