import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const routes = readFileSync(new URL('../src/router/routes-admin.ts', import.meta.url), 'utf8');
const navigation = readFileSync(new URL('../src/router/admin-labels.ts', import.meta.url), 'utf8');
const page = readFileSync(new URL('../src/router/pages/AdminIdentityAccessRoute.vue', import.meta.url), 'utf8');

const requiredPermissions = [
  'platform.users.read',
  'platform.tenants.read',
  'platform.access.roles.read',
  'platform.access.permissions.read',
];

test('Admin identity and access route is guarded by the canonical read permissions', () => {
  assert.match(routes, /path: 'admin\/identity-access'/);
  assert.match(routes, /name: 'admin-identity-access'/);
  assert.match(routes, /AdminIdentityAccessRoute\.vue/);
  for (const permission of requiredPermissions) assert.ok(routes.includes(permission), permission);
  assert.match(routes, /permissionMode: 'any'/);
});

test('Admin navigation mirrors the route permission set', () => {
  assert.match(navigation, /id: 'identity-access-center'/);
  assert.match(navigation, /to: '\/admin\/identity-access'/);
  for (const permission of requiredPermissions) assert.ok(navigation.includes(permission), permission);
});

test('the workspace reads only the four platform directory endpoints', () => {
  for (const endpoint of [
    '/api/admin/platform/users',
    '/api/admin/platform/tenants',
    '/api/admin/platform/roles',
    '/api/admin/platform/permissions',
  ]) assert.ok(page.includes(endpoint), endpoint);
  assert.match(page, /api\.get</);
  assert.match(page, /READ ONLY/);
  assert.match(page, /directory-table-wrap/);
});

test('identity, tenant and RBAC directory UI does not perform mutations', () => {
  assert.doesNotMatch(page, /api\.(post|put|patch|delete)\s*\(/);
  assert.match(page, /የሚና ማሻሻያ/);
  assert.match(page, /የቴናንት መፍጠር/);
});
