import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (p) => readFileSync(p, 'utf8');
const route=read('src/router/routes-workspace.ts'), nav=read('src/router/shell-labels.ts');
const keys=read('src/core/localization/navigation.ts'), messages=read('src/core/localization/messages.ts');
const view=read('src/features/organization/OrganizationManagementView.vue'), api=read('src/features/organization/api.ts');
const slugs=['organization.unit.view','organization.unit.manage','organization.assignment.view','organization.assignment.manage'];
test('Workspace route and navigation use explicit API permissions only',()=>{
 const r=route.match(/path: 'organization-management'[\\s\\S]*?\\n      },/)?.[0]??'';
 const n=nav.match(/id: 'organization-management'[\\s\\S]*?\\n  },/)?.[0]??'';
 for(const s of slugs){assert.ok(r.includes(s));assert.ok(n.includes(s));}
 assert.match(r,/permissionMode: 'any'/);assert.match(n,/permissionMode: 'any'/);
 assert.doesNotMatch(r+n,/organization\\.management\\.access/);
});
test('API adapter uses only registered unit and assignment endpoints',()=>{
 for(const p of ['/organization/units','/organization/assignments/']) assert.ok(api.includes(p));
 assert.ok(api.includes('/assignments'));assert.ok(api.includes('getWithMeta'));
 assert.doesNotMatch(api,/organization\\/management|executive-scopes|employee-transfers|department-catalogue|project\\.team/);
});
test('pagination metadata and per_page are retained',()=>{
 for(const k of ['current_page','last_page','per_page','total'])assert.ok(api.includes(k));
 assert.match(api,/params:\\{page,per_page:perPage\\}/);
 assert.ok(view.includes('units.last_page'));assert.ok(view.includes('assignments.last_page'));
});
test('UI actions check their own explicit permission and no role fallback',()=>{
 for(const s of slugs)assert.ok(view.includes(s));
 assert.doesNotMatch(view,/hasRole\\(|organization\\.management\\.access/);
});
test('Amharic and English navigation labels are registered',()=>{
 assert.ok(keys.includes("'organization-management': 'nav.organizationManagement'"));
 assert.ok(messages.includes("'nav.organizationManagement': 'Organization management'"));
 assert.ok(messages.includes("'nav.organizationManagement': 'የድርጅት አስተዳደር'"));
});
