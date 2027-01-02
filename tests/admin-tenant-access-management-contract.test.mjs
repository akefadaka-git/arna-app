import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const route = readFileSync(new URL('../src/router/routes-admin.ts', import.meta.url), 'utf8');
const navigation = readFileSync(new URL('../src/router/admin-labels.ts', import.meta.url), 'utf8');
const page = readFileSync(new URL('../src/router/pages/AdminTenantAccessRoute.vue', import.meta.url), 'utf8');
const pin = JSON.parse(readFileSync(new URL('../docs/security/ARNA-TENANT-ACCESS-API-SHA.json', import.meta.url), 'utf8'));

test('tenant access admin route and navigation are permission-gated by the API catalogue slug', () => {
  assert.ok(route.includes("path: 'admin/tenant-access'"));
  assert.ok(route.includes('platform.access.assignments.read'));
  assert.ok(route.includes('platform.access.audit.read'));
  assert.ok(navigation.includes("to: '/admin/tenant-access'"));
  assert.ok(navigation.includes('platform.access.assignments.read'));
  assert.ok(navigation.includes('platform.access.audit.read'));
});

test('tenant access UI consumes the immutable API candidate and existing tenant-access routes', () => {
  assert.equal(pin.api_repository, 'akefadaka-git/arna-api');
  assert.equal(pin.api_pull_request, 471);
  assert.equal(pin.api_candidate_sha, '139f06d9abd29169e4195655a05679fe4c9daea9');
  assert.ok(page.includes('membership/${action}'));
  assert.ok(page.includes("transitionMembership('suspend')"));
  assert.ok(page.includes("transitionMembership('reactivate')"));
  assert.ok(page.includes("transitionMembership('revoke')"));
  assert.ok(page.includes('/effective-access'));
  assert.ok(page.includes('/roles/${selectedRoleId.value}/permissions'));
  assert.ok(page.includes('permission_ids: selectedPermissionIds.value'));
  assert.ok(page.includes('loadAllPages<PermissionRow>'));
  assert.ok(page.includes('membershipLastPage'));
  assert.ok(page.includes('membershipSearch'));
  assert.ok(page.includes('/role-assignments/'));
  assert.ok(page.includes('/permission-assignments/'));
  assert.ok(page.includes('/revoke'));
  assert.ok(page.includes('api.post(`/api/admin/tenant-access/users/'));
  assert.ok(!page.includes('api.delete(`/api/admin/tenant-access/users/'));
  assert.ok(page.includes('revokeRoleAssignment'));
  assert.ok(page.includes('revokePermissionAssignment'));
  assert.ok(page.includes("api.post<RoleDetail>('/api/admin/tenant-access/roles'"));
  assert.ok(page.includes('api.patch<RoleDetail>'));
  assert.ok(page.includes('roleMetadataReason'));
  assert.ok(page.includes('Role slug'));
});

test('lifecycle and assignment reasons are required before the UI enables mutations', () => {
  assert.ok(page.includes("auth.hasPermission('platform.access.assignments.manage')"));
  assert.ok(page.includes("auth.hasPermission('platform.access.overrides.manage')"));
  assert.ok(page.includes('membershipReason.trim().length < 3'));
  assert.ok(page.includes('assignmentReason.trim().length < 3'));
  assert.ok(page.includes('roleReason.trim().length < 3'));
  assert.ok(page.includes('Revoked memberships cannot be reactivated'));
});
