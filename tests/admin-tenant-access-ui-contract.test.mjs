import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const page = readFileSync(new URL('../src/router/pages/AdminTenantAccessRoute.vue', import.meta.url), 'utf8');
const routes = readFileSync(new URL('../src/router/routes-admin.ts', import.meta.url), 'utf8');
const navigation = readFileSync(new URL('../src/router/admin-labels.ts', import.meta.url), 'utf8');
const apiRoutes = readFileSync(new URL('../../arna-api/routes/api.php', import.meta.url), 'utf8');

test('tenant access oversight is registered behind tenant access read permissions', () => {
  assert.match(routes, /path: 'admin\/tenant-access'/);
  assert.match(routes, /name: 'admin-tenant-access'/);
  assert.match(routes, /AdminTenantAccessRoute\.vue/);
  assert.match(routes, /'platform\.access\.assignments\.read'/);
  assert.match(routes, /'platform\.access\.memberships\.read'/);
  assert.match(routes, /'platform\.access\.audit\.read'/);
  assert.match(navigation, /to: '\/admin\/tenant-access'/);
});

test('tenant access view reads only tenant-scoped groups, memberships and audit endpoints', () => {
  assert.match(page, /\/api\/admin\/tenant-access\/groups/);
  assert.match(page, /\/api\/admin\/tenant-access\/memberships/);
  assert.match(page, /\/api\/admin\/tenant-access\/audit/);
  assert.match(page, /READ ONLY/);
  assert.match(page, /labels\.readOnly/);
  assert.doesNotMatch(page, /api\.(post|put|patch|delete)\(/);
});

test('API protects tenant access reads with authentication, tenant membership and read permissions', () => {
  const start = apiRoutes.indexOf("->prefix('admin/tenant-access')");
  assert.notEqual(start, -1);
  const section = apiRoutes.slice(apiRoutes.lastIndexOf('Route::middleware([', start), apiRoutes.indexOf('Route::fallback', start));
  assert.match(section, /'auth:sanctum'/);
  assert.match(section, /'tenant\.membership'/);
  assert.match(section, /'auth\.permission:app\.admin\.access'/);
  assert.match(section, /\/groups.*platform\.access\.assignments\.read/s);
  assert.match(section, /\/memberships.*platform\.access\.memberships\.read/s);
  assert.match(section, /\/audit.*platform\.access\.audit\.read/s);
});
