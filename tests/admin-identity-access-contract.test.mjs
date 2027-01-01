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
  assert.ok(routes.includes("path: 'admin/identity-access'"));
  assert.match(routes, /name: 'admin-identity-access'/);
  assert.ok(routes.includes('AdminIdentityAccessRoute.vue'));
  for (const permission of requiredPermissions) assert.ok(routes.includes(permission), permission);
  assert.match(routes, /permissionMode: 'any'/);
});

test('Admin navigation mirrors the route permission set', () => {
  assert.match(navigation, /id: 'identity-access-center'/);
  assert.ok(navigation.includes("to: '/admin/identity-access'"));
  for (const permission of requiredPermissions) assert.ok(navigation.includes(permission), permission);
});

test('the workspace reads the platform directories and role-assignment data from the API', () => {
  for (const endpoint of [
    '/api/admin/platform/users',
    '/api/admin/platform/tenants',
    '/api/admin/platform/roles',
    '/api/admin/platform/permissions',
  ]) assert.ok(page.includes(endpoint), endpoint);
  assert.ok(page.includes('api.get<'));
  assert.ok(page.includes('api.post('));
  assert.ok(page.includes('api.patch('));
  assert.match(page, /function assignRoleToUser/);
  assert.match(page, /function revokeRoleFromUser/);
  assert.doesNotMatch(page, /READ ONLY/);
});

test('role and permission administration uses versioned API proposals and separate approval', () => {
  for (const endpoint of [
    '/api/admin/platform/authorization-matrix/change-sets',
    '/api/admin/platform/authorization-matrix/proposals',
    '/approve',
    '/publish',
  ]) assert.ok(page.includes(endpoint), endpoint);
  for (const operation of [
    'function createCustomRole',
    'function saveRoleMetadata',
    'function openRoleMatrix',
    'function submitMatrixProposal',
    'function approveMatrixChange',
    'function publishMatrixChange',
    'function refreshMatrixChanges',
  ]) assert.ok(page.includes(operation), operation);
  assert.match(page, /different authorized administrator must approve/);
  assert.match(page, /proposer cannot approve their own change/);
  assert.match(page, /protected canonical role/);
  assert.match(page, /delegation rights/);
  assert.match(page, /is_system/);
});


test('global role assignment picker excludes tenant, application, and inactive roles', () => {
  assert.match(page, /rolePage\.data\.filter\(\(role\) => role\.scope === 'platform' && role\.is_active && role\.tenant_id === null && role\.application_id === null\)/);
  assert.match(page, /Only active platform-scoped roles are assignable here/);
});
