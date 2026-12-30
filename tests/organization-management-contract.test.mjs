import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=(p)=>readFileSync(p,'utf8');
const route=read('src/router/routes-workspace.ts'), nav=read('src/router/shell-labels.ts');
const keys=read('src/core/localization/navigation.ts'), messages=read('src/core/localization/messages.ts');
const view=read('src/features/organization/OrganizationManagementView.vue'), api=read('src/features/organization/api.ts');
const slugs=['organization.unit.view','organization.unit.manage','organization.assignment.view','organization.assignment.manage'];
test('route and navigation use explicit API permissions only',()=>{
  for(const s of slugs){assert.ok(route.includes(s));assert.ok(nav.includes(s));}
  assert.ok(route.includes("permissionMode: 'any'")); assert.ok(nav.includes("permissionMode: 'any'"));
  assert.ok(!route.includes('organization.management.access')); assert.ok(!nav.includes('organization.management.access'));
});
test('API adapter uses registered unit and assignment endpoints only',()=>{
  for(const p of ["'/api/organization/units'","'/api/organization/assignments/'"])assert.ok(api.includes(p));
  assert.ok(!api.includes("'/organization/units'"));
  assert.ok(api.includes('getWithMeta'));
  for(const p of ['/organization/management','executive-scopes','employee-transfers','department-catalogue','project.team'])assert.ok(!api.includes(p));
});
test('pagination metadata and per_page are retained',()=>{
  for(const k of ['current_page','last_page','per_page','total'])assert.ok(api.includes(k));
  assert.ok(api.includes('params:{page,per_page:perPage}'));
  assert.ok(view.includes('units.last_page')); assert.ok(view.includes('assignments.last_page'));
});
test('UI controls are independently permission-gated without role fallbacks',()=>{
  for(const s of slugs)assert.ok(view.includes(s));
  assert.ok(!view.includes('hasRole(')); assert.ok(!view.includes('organization.management.access'));
  assert.ok(view.includes('loadManualUnit'));
  assert.match(view,/function localDateInputValue\(date=new Date\(\)\)/);
  assert.match(view,/date\.getFullYear\(\)/); assert.match(view,/date\.getMonth\(\)/); assert.match(view,/date\.getDate\(\)/);
  assert.doesNotMatch(view,/toISOString\(\)/);
});
test('Amharic and English navigation labels are registered',()=>{
  assert.ok(keys.includes("'organization-management': 'nav.organizationManagement'"));
  assert.ok(messages.includes("'nav.organizationManagement': 'Organization management'"));
  assert.ok(messages.includes("'nav.organizationManagement': 'የድርጅት አስተዳደር'"));
});