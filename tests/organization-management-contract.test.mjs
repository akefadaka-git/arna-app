import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(path, 'utf8');
const route = read('src/router/routes-workspace.ts');
const navigation = read('src/router/shell-labels.ts');
const view = read('src/features/organization/OrganizationManagementView.vue');
const api = read('src/features/organization/api.ts');

test('Organization Management is a Workspace route gated by workforce authorization', () => {
  assert.match(route, /path: 'organization-management'[\s\S]*?OrganizationManagementView\.vue[\s\S]*?permission: 'organization\.management\.access'/);
  assert.match(navigation, /id: 'organization-management'[\s\S]*?to: '\/organization-management'[\s\S]*?permission: 'organization\.management\.access'/);
  assert.doesNotMatch(route.match(/path: 'organization-management'[\s\S]*?\n      },/)?.[0] ?? '', /app\.admin\.access|app\.finance\.access/);
});

test('the UI preserves the approved catalogue and evidence-gated activation lifecycle', () => {
  assert.match(api, /\/organization\/management\/department-catalogue/);
  assert.match(api, /\/activate/);
  assert.match(api, /legal_entity_id: number/);
  assert.match(view, /departmentDraft\.legal_entity_id/);
  assert.match(view, /pending_activation/);
  assert.match(view, /evidence_reference/);
  assert.match(view, /Department activated with evidence reference/);
});

test('leadership, transfers and project team assignments use dedicated API contracts', () => {
  assert.match(api, /executive-scopes/);
  assert.match(view, /submitExecutiveScope/);
  assert.match(view, /Assign CEO \/ COO executive scope/);
  assert.match(api, /\/leadership/);
  assert.match(api, /employee-transfers/);
  assert.match(api, /permission_slugs/);
  assert.match(api, /project\.budget\.view/);
  assert.match(api, /project\.team\.view/);
  assert.match(view, /submitLeadership/);
  assert.match(view, /submitTransfer/);
  assert.match(view, /submitProject/);
  assert.match(view, /submitTeam/);
  assert.match(view, /endTeamMember/);
});

test('project team permission choices are a finite allow-list, not arbitrary role grants', () => {
  assert.match(api, /PROJECT_PERMISSION_OPTIONS/);
  assert.match(api, /project\.member\.assign/);
  assert.match(api, /project\.task\.assign/);
  assert.match(view, /Permissions limited to this project/);
  assert.doesNotMatch(view, /app\.admin\.access|app\.finance\.access/);
});
