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
  assert.ok(routes.includes("path: 'admin/integrations/tenant'"));
  assert.ok(navigation.includes("to: '/admin/integrations/tenant'"));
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


test('Tenant Integration Center uses only tenant-scoped read permissions for section access', () => {
  for (const permission of ['integration.connection.view', 'integration.webhook.view', 'integration.delivery.view']) {
    assert.ok(routes.includes(permission), permission);
    assert.ok(navigation.includes(permission), permission);
  }
  const tenantRouteStart = routes.indexOf("path: 'admin/integrations/tenant'");
  const tenantRoute = routes.slice(tenantRouteStart, tenantRouteStart + 400);
  assert.ok(!tenantRoute.includes('platform.integrations.read'));
});



test('Cumulative Admin routes contain one application and one domain record', () => {
  assert.equal(routes.split("path: 'admin/platforms'").length - 1, 1);
  assert.equal(routes.split("path: 'admin/domains'").length - 1, 1);
});

test('Tenant sections load independently and retry keys remain stable for the same delivery generation', async () => {
  const tenantPage = await readFile(new URL('../src/router/pages/AdminTenantIntegrationsRoute.vue', import.meta.url), 'utf8');
  for (const loader of ['loadConnections', 'loadWebhooks', 'loadDeliveries', 'loadRegistry']) {
    assert.ok(tenantPage.includes('async function ' + loader + '('), loader);
  }
  assert.ok(tenantPage.includes('arna-tenant-delivery-retry:${item.id}:${item.attempt_count}'));
  assert.ok(!tenantPage.includes('crypto.randomUUID()'));
  assert.ok(tenantPage.includes('function selectTab('));
  const webhookStart = tenantPage.indexOf("<section v-else-if=" + "\"activeTab === 'webhooks'\"");
  const deliveryStart = tenantPage.indexOf("<section v-else-if=" + "\"activeTab === 'deliveries'\"");
  assert.ok(tenantPage.slice(webhookStart, deliveryStart).includes('connectionError'));
});
