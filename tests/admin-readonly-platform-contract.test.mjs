import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const routes = await readFile(new URL('../src/router/routes-admin.ts', import.meta.url), 'utf8');
const nav = await readFile(new URL('../src/router/admin-labels.ts', import.meta.url), 'utf8');
const overview = await readFile(new URL('../src/router/pages/AdminOverviewRoute.vue', import.meta.url), 'utf8');
const applications = await readFile(new URL('../src/router/pages/AdminApplicationsRoute.vue', import.meta.url), 'utf8');
const directory = await readFile(new URL('../src/router/pages/AdminDirectoryRoute.vue', import.meta.url), 'utf8');
const memberships = await readFile(new URL('../src/router/pages/AdminTenantMembershipsRoute.vue', import.meta.url), 'utf8');
const audit = await readFile(new URL('../src/router/pages/AdminPlatformAuditSecurityRoute.vue', import.meta.url), 'utf8');

test('Platform overview and application routes use backend-owned read permissions', () => {
  assert.match(routes, /name: 'admin-home'[\s\S]*?platform\.overview\.read/);
  assert.match(routes, /name: 'admin-platforms'[\s\S]*?platform\.applications\.read/);
  assert.match(nav, /to: '\/admin'[\s\S]*?platform\.overview\.read/);
  assert.match(nav, /to: '\/admin\/platforms'[\s\S]*?platform\.applications\.read/);
  assert.match(overview, /\/api\/admin\/platform\/overview/);
  assert.match(applications, /\/api\/admin\/platform\/applications/);
});

test('Identity, RBAC and tenant directories use canonical platform endpoints and permissions', () => {
  for (const slug of ['platform.identity.read', 'platform.rbac.read', 'platform.tenancy.read']) {
    assert.ok(routes.includes(slug));
    assert.ok(nav.includes(slug));
  }
  assert.match(directory, /\/api\/admin\/platform\/identity\/users/);
  assert.match(directory, /\/api\/admin\/platform\/rbac\/roles/);
  assert.match(directory, /\/api\/admin\/platform\/rbac\/permissions/);
  assert.match(directory, /\/api\/admin\/platform\/tenants/);
});

test('Tenant membership detail is read-only and consumes platform tenancy API', () => {
  assert.match(routes, /name: 'admin-tenant-memberships'/);
  assert.match(memberships, /\/api\/admin\/platform\/tenants\//);
  assert.match(memberships, /api\.get/);
  assert.doesNotMatch(memberships, /api\.(post|put|patch|delete)/);
});

test('Platform audit/security uses global read endpoints and is read-only', () => {
  assert.match(routes, /name: 'admin-platform-audit-security'/);
  assert.match(audit, /\/api\/admin\/platform\/audit-logs/);
  assert.match(audit, /\/api\/admin\/platform\/security-events/);
  assert.doesNotMatch(audit, /api\.(post|put|patch|delete)/);
  assert.match(audit, /useAuthStore/);
  assert.match(audit, /auth\.hasPermission\('platform\.audit\.read'\)/);
  assert.match(audit, /auth\.hasPermission\('platform\.security\.read'\)/);
  const cssTokens = [...audit.matchAll(/var\((--[^,)]+)/g)].map((match) => match[1]);
  assert.ok(cssTokens.every((token) => token.startsWith('--arna-') || token.startsWith('--color-')));

});
