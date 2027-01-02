import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const route = readFileSync(new URL('../src/router/routes-admin.ts', import.meta.url), 'utf8');
const navigation = readFileSync(new URL('../src/router/admin-labels.ts', import.meta.url), 'utf8');
const page = readFileSync(new URL('../src/router/pages/AdminTenantAccessRoute.vue', import.meta.url), 'utf8');
const pin = JSON.parse(readFileSync(new URL('../docs/security/ARNA-TENANT-ACCESS-API-SHA.json', import.meta.url), 'utf8'));

test('tenant access admin route and navigation are permission-gated by the API catalogue slug', () => {
  assert.match(route, /path: 'admin\\/tenant-access'[\\s\\S]*?platform\\.access\\.assignments\\.read[\\s\\S]*?platform\\.access\\.audit\\.read/);
  assert.match(navigation, /to: '\\/admin\\/tenant-access'[\\s\\S]*?platform\\.access\\.assignments\\.read[\\s\\S]*?platform\\.access\\.audit\\.read/);
});

test('tenant access UI consumes the immutable API candidate and existing tenant-access routes', () => {
  assert.equal(pin.api_repository, 'akefadaka-git/arna-api');
  assert.equal(pin.api_pull_request, 470);
  assert.equal(pin.api_candidate_sha, 'df05ab7aee256431bbed79f77933d150c49e8af7');
  assert.match(page, /membership\\/\\$\\{action\\}/);
  assert.match(page, /transitionMembership\\('suspend'\\)/);
  assert.match(page, /transitionMembership\\('reactivate'\\)/);
  assert.match(page, /transitionMembership\\('revoke'\\)/);
  assert.match(page, /\\/effective-access/);
  assert.match(page, /\\/roles\\/\\$\\{selectedRoleId\\}\\/permissions/);
  assert.match(page, /permission_ids: selectedPermissionIds\\.value/);
  assert.match(page, /loadAllPages<PermissionRow>/);
  assert.match(page, /membershipLastPage/);
  assert.match(page, /membershipSearch/);
});

test('lifecycle and assignment reasons are required before the UI enables mutations', () => {
  assert.match(page, /auth\\.hasPermission\\('platform\\.access\\.assignments\\.manage'\\)/);
  assert.match(page, /auth\\.hasPermission\\('platform\\.access\\.overrides\\.manage'\\)/);
  assert.match(page, /membershipReason\\.trim\\(\\)\\.length < 3/);
  assert.match(page, /assignmentReason\\.trim\\(\\)\\.length < 3/);
  assert.match(page, /roleReason\\.trim\\(\\)\\.length < 3/);
  assert.match(page, /Revoked memberships cannot be reactivated/);
});
