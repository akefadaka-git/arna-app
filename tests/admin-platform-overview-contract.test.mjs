import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const [routes, navigation, overview, applications] = await Promise.all([
  readFile(new URL('../src/router/routes-admin.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/router/admin-labels.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/router/pages/AdminOverviewRoute.vue', import.meta.url), 'utf8'),
  readFile(new URL('../src/router/pages/AdminApplicationsRoute.vue', import.meta.url), 'utf8'),
]);

test('Admin overview route and navigation require the API-confirmed platform read permission', () => {
  assert.match(routes, /path: 'admin',[\s\S]*?meta: \{ permission: 'platform\.overview\.read' \}/);
  assert.match(navigation, /to: '\/admin',[\s\S]*?permission: 'platform\.overview\.read'/);
  assert.match(overview, /api\.get<PlatformOverview>\('\/api\/admin\/platform\/overview'\)/);
});

test('application registry route and navigation require the dedicated read permission', () => {
  assert.match(routes, /path: 'admin\/platforms'[\s\S]*?meta: \{ permission: 'platform\.applications\.read' \}/);
  assert.match(navigation, /to: '\/admin\/platforms',[\s\S]*?permission: 'platform\.applications\.read'/);
  assert.match(applications, /api\.get<Page<PlatformApplication>>\('\/api\/admin\/platform\/applications'/);
});

test('application registry distinguishes frontend readiness from provider health', () => {
  assert.match(applications, /frontend_ready/);
  assert.match(applications, /DNS፣ TLS ወይም hosting ጤናን አያረጋግጥም/);
  assert.doesNotMatch(applications, /dns_state|tls_state|hosting_state/);
});

test('existing election, public content, corporate site and audit routes remain registered', () => {
  assert.match(routes, /path: 'admin\/elections'/);
  assert.match(routes, /path: 'admin\/public-content'/);
  assert.match(routes, /path: 'admin\/corporate-site'/);
  assert.match(routes, /path: 'admin\/audit-security'/);
});
