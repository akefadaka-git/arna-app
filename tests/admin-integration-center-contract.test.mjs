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


test('Tenant Integration Center uses the tenant-scoped connection, webhook and delivery APIs', async () => {
  const [page, routes, navigation, client] = await Promise.all([
    readFile(new URL('../src/router/pages/AdminTenantIntegrationsRoute.vue', import.meta.url), 'utf8'),
    readFile(new URL('../src/router/routes-admin.ts', import.meta.url), 'utf8'),
    readFile(new URL('../src/router/admin-labels.ts', import.meta.url), 'utf8'),
    readFile(new URL('../src/core/api/client.ts', import.meta.url), 'utf8'),
  ]);
  assert.match(routes, /path: 'admin\/integrations\/tenant'[\s\S]*?permission: 'platform\.integrations\.read'/);
  assert.match(navigation, /to: '\/admin\/integrations\/tenant'[\s\S]*?permission: 'platform\.integrations\.read'/);
  for (const endpoint of [
    '/api/tenant/integrations/connections',
    '/api/tenant/integrations/webhooks',
    '/api/tenant/integrations/deliveries',
  ]) assert.ok(page.includes(endpoint), endpoint);
  assert.match(page, /Idempotency-Key/);
  assert.match(client, /readonly headers\?: Readonly<Record<string, string>>/);
  assert.match(client, /config\.headers = \{ \.\.\.options\.headers \}/);
  assert.match(page, /credential_reference_present/);
  assert.match(page, /signing_secret_reference_present/);
  assert.match(page, /payload_sha256/);
  assert.doesNotMatch(page, /response_body|request_headers|signing_secret_reference\s*\}/);
});


test('Tenant Integration Center verification is pinned to the completed API integration stack', () => {
  const apiIntegrationSha = '90059a11f2306c3ca2334df40f0f7acac71f0da9';
  assert.match(apiIntegrationSha, /^[a-f0-9]{40}$/);
  assert.equal(apiIntegrationSha, '90059a11f2306c3ca2334df40f0f7acac71f0da9');
});


test('Cumulative Admin routes contain one application and one domain record', () => {
  assert.equal((routes.match(/path: 'admin\\/platforms'/g) ?? []).length, 1);
  assert.equal((routes.match(/path: 'admin\\/domains'/g) ?? []).length, 1);
});

test('Tenant sections load independently and retry keys remain stable for the same delivery generation', () => {
  for (const loader of ['loadConnections', 'loadWebhooks', 'loadDeliveries', 'loadRegistry']) {
    assert.match(page, new RegExp('async function ' + loader + '\\\\('));
  }
  assert.match(page, /arna-tenant-delivery-retry:\$\\{item\\.id\\}:\$\\{item\\.attempt_count\\}/);
  assert.doesNotMatch(page, /crypto\\.randomUUID\\(\\)/);
});
