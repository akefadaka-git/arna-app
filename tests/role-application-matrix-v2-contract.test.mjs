import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const matrix = readFileSync('docs/security/ARNA-USER-ROLE-PERMISSION-ACCESS-PLATFORM-MATRIX.md', 'utf8');
const pair = JSON.parse(readFileSync('docs/security/ARNA_ROLE_MATRIX_SHA_PAIR.json', 'utf8'));

test('matrix v2 contains every canonical role and platform', () => {
  for (const role of ['super_admin','platform_admin','tenant_admin','manager','cfo','hr_manager','shareholder','board','president','secretary','cashier','ceo','coo','auditor','committee','employee','department_head','committee_chair']) {
    assert.match(matrix, new RegExp('\\b' + role + '\\b'), role);
  }
  for (const platform of ['Workspace','Launcher','Portal','Calendar','Governance','Finance','Administration','HR','ARNA AI']) {
    assert.ok(matrix.includes(platform), platform);
  }
});

test('personal Finance boundary is explicit for shareholder, committee, Board and employee', () => {
  assert.match(matrix, /shareholder, committee, board and employee/);
  assert.match(matrix, /server derives owner/);
  assert.match(matrix, /corporate Finance grants are absent/);
  assert.match(matrix, /finance\.personal\.transaction\.view_own/);
});

test('App consumes an immutable API matrix SHA', () => {
  assert.equal(pair.api_repository, 'akefadaka-git/arna-api');
  assert.match(pair.api_sha, /^[0-9a-f]{40}$/);
  assert.equal(pair.matrix_document, 'docs/security/ARNA-USER-ROLE-PERMISSION-ACCESS-PLATFORM-MATRIX.md');
});


test('Admin Identity & Access provides API-backed matrix editing and user role controls', () => {
  const page = readFileSync('src/router/pages/AdminIdentityAccessRoute.vue', 'utf8');
  for (const contract of [
    '/api/admin/platform/authorization-matrix/proposals',
    '/api/admin/platform/authorization-matrix/change-sets',
    '/api/admin/platform/users/',
    'submitMatrixProposal',
    'approveMatrixChange',
    'publishMatrixChange',
    'createCustomRole',
    'assignRoleToUser',
    'data_scope',
    'is_system',
  ]) {
    assert.ok(page.includes(contract), contract);
  }
  assert.match(page, /A different authorized administrator must approve/);
});


test('administrator catalogue discovery is separate from application entry', () => {
  assert.match(matrix, /platform\.catalogue\.discover/);
  assert.match(matrix, /server-derived `can_access` boolean/);
  const store = readFileSync('src/stores/launcher.ts', 'utf8');
  const tile = readFileSync('src/layouts/AppShell/LauncherTile/LauncherTile.vue', 'utf8');
  assert.match(store, /readonly can_access\?: boolean/);
  assert.match(tile, /props\.application\.can_access !== false/);
});
