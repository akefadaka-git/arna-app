import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const [routes, navigation, page] = await Promise.all([
  readFile(new URL('../src/router/routes-admin.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/router/admin-labels.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/router/pages/AdminDomainsRoute.vue', import.meta.url), 'utf8'),
]);

test('platform domain inventory route and navigation use the dedicated read permission', () => {
  assert.match(routes, /path: 'admin\/domains'[\s\S]*?meta: \{ permission: 'platform\.domains\.read' \}/);
  assert.match(navigation, /to: '\/admin\/domains',[\s\S]*?permission: 'platform\.domains\.read'/);
  assert.match(page, /api\.get<DomainInventory>\('\/api\/admin\/platform\/domains'/);
});

test('domain inventory distinguishes registry projections from external verification', () => {
  assert.match(page, /ownership_state/);
  assert.match(page, /dns_state/);
  assert.match(page, /persistent_domain_registry: false/);
  assert.match(page, /DNS፣ TLS፣ hosting ወይም የዶሜይን ባለቤትነት/);
  assert.doesNotMatch(page, /verifyDomain|mutateProvider|dnsProvider/);
});
