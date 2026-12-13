import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('admin platform registry routes are permission-scoped', async () => {
  const routes = await read('../src/router/routes-admin.ts');
  assert.match(routes, /path:\s*'admin\/platforms'[\s\S]*?name:\s*'admin-platform-applications'[\s\S]*?permission:\s*'platform\.applications\.read'/);
  assert.match(routes, /path:\s*'admin\/domains'[\s\S]*?name:\s*'admin-platform-domains'[\s\S]*?permission:\s*'platform\.domains\.read'/);
  assert.match(routes, /applicationAccess:\s*'app\.admin\.access'/);
});

test('applications registry uses the canonical read endpoint and bounded filters', async () => {
  const page = await read('../src/router/pages/AdminApplicationsRoute.vue');
  assert.match(page, /api\.get<Page<PlatformApplication>>\('\/api\/admin\/platform\/applications'/);
  for (const field of ['search:', 'status:', 'per_page: 25', 'page: page.value']) assert.ok(page.includes(field), `missing query field ${field}`);
  assert.match(page, /role="alert"/);
  assert.match(page, /registry-empty/);
  assert.doesNotMatch(page, /api\.(post|put|patch|delete)\(/);
});

test('domain inventory reports unobserved infrastructure rather than fabricated provider health', async () => {
  const page = await read('../src/router/pages/AdminDomainsRoute.vue');
  assert.match(page, /api\.get<DomainInventory>\('\/api\/admin\/platform\/domains'/);
  for (const field of ['search:', 'source:', 'per_page: 25', 'page: page.value']) assert.ok(page.includes(field), `missing query field ${field}`);
  for (const field of ['ownership_verification_available: false', 'dns_provider_connected: false', 'tls_provider_connected: false', 'hosting_provider_connected: false', 'live_provider_mutations_enabled: false']) assert.ok(page.includes(field), `missing safe capability ${field}`);
  for (const field of ['ownership_state', 'dns_state', 'tls_state', 'hosting_state']) assert.ok(page.includes(field), `missing explicit state ${field}`);
  assert.match(page, /role="alert"/);
  assert.doesNotMatch(page, /api\.(post|put|patch|delete)\(/);
});
