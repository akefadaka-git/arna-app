import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const page = readFileSync(new URL('../src/router/pages/AdminTenantAccessRoute.vue', import.meta.url), 'utf8');
const routes = readFileSync(new URL('../src/router/routes-admin.ts', import.meta.url), 'utf8');
const navigation = readFileSync(new URL('../src/router/admin-labels.ts', import.meta.url), 'utf8');

test('tenant access route and navigation are gated by tenant read permissions', () => {
  assert.match(routes, /path: 'admin\/tenant-access'/);
  assert.match(routes, /name: 'admin-tenant-access'/);
  assert.match(routes, /AdminTenantAccessRoute\.vue/);
  assert.match(routes, /'platform\.access\.assignments\.read'/);
  assert.match(routes, /'platform\.access\.memberships\.read'/);
  assert.match(routes, /'platform\.access\.audit\.read'/);
  assert.match(navigation, /to: '\/admin\/tenant-access'/);
});

test('membership detail is tenant-scoped and assignment catalogs are read only until explicitly authorized', () => {
  assert.match(page, /\/api\/admin\/tenant-access\/memberships\/\$\{row\.user_id\}/);
  assert.match(page, /\/api\/admin\/tenant-access\/users\/\$\{row\.user_id\}\/assignments/);
  assert.match(page, /\/api\/admin\/tenant-access\/roles/);
  assert.match(page, /\/api\/admin\/tenant-access\/permissions/);
  assert.match(page, /auth\.hasPermission\('platform\.access\.assignments\.read'\)/);
  assert.match(page, /auth\.hasPermission\('platform\.access\.overrides\.manage'\)/);
  assert.match(page, /auth\.hasPermission\('platform\.access\.memberships\.manage'\)/);
});

test('role and permission changes require a reason, explicit confirmation and audited API mutations', () => {
  assert.match(page, /window\.confirm/);
  assert.match(page, /changeReason\.value\.trim\(\)\.length < 3/);
  assert.match(page, /api\.post\(.*\/roles/);
  assert.match(page, /api\.post\(.*\/permissions/);
  assert.match(page, /api\.delete\(.*\/roles/);
  assert.match(page, /api\.delete\(.*\/permissions/);
  assert.match(page, /recorded in the tenant audit trail/);
  assert.match(page, /Member audit history/);
  assert.match(page, /params: \{ user_id: row\.user_id, per_page: 50 \}/);
});

test('membership lifecycle controls remain permission-gated and expose last-administrator safeguards', () => {
  assert.match(page, /canManageMemberships/);
  assert.match(page, /memberships\/\$\{selectedMembership\.value\.user_id\}\/\$\{action\}/);
  assert.match(page, /last-administrator safeguards/);
  assert.match(page, /api\.post/);
});

test('no direct write is possible while a membership or account is inactive', () => {
  assert.match(page, /function selectedIsActive\(\)/);
  assert.match(page, /!selectedIsActive\(\)/);
  assert.match(page, /Assignments are read-only while the tenant membership or account is inactive/);
});
