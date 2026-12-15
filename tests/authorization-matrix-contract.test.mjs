import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const workspace = read('../src/router/routes-workspace.ts');
const portal = read('../src/router/routes-portal.ts');
const admin = read('../src/router/routes-admin.ts');
const finance = read('../src/router/routes-finance.ts');

test('each deployable app root keeps its own application permission', () => {
  assert.match(workspace, /applicationAccess: 'app\.app\.access'/);
  assert.match(portal, /applicationAccess: 'app\.portal\.access'/);
  assert.match(finance, /applicationAccess: 'app\.finance\.access'/);
  assert.match(admin, /meta: \{ requiresAuth: true \}/);
  assert.doesNotMatch(admin, /applicationAccess: 'app\.admin\.access'/);
});

test('Calendar and Governance routes require both app access and page permission', () => {
  assert.match(workspace, /applicationAccess: 'app\.calendar\.access', permission: 'calendar\.view'/);
  assert.match(workspace, /applicationAccess: 'app\.governance\.access', permission: 'governance\.body\.view'/);
  assert.match(workspace, /applicationAccess: 'app\.governance\.access', permission: 'governance\.meeting\.view'/);
  assert.match(workspace, /applicationAccess: 'app\.governance\.access', permission: 'governance\.attendance\.view'/);
  assert.match(workspace, /applicationAccess: 'app\.governance\.access', permission: 'governance\.member\.view'/);
});

test('workspace utility routes enforce their own page permissions', () => {
  assert.match(workspace, /permission: 'app\.launcher\.access'/);
  assert.match(workspace, /permission: 'notifications\.view'/);
  assert.match(workspace, /permission: 'announcement\.view'/);
  assert.match(workspace, /permission: 'user\.profile\.view'/);
});

test('Admin modules are independently gated by their specific permissions', () => {
  assert.match(admin, /path: 'admin\/elections',[\s\S]{0,300}permission: 'governance\.election\.view'/);
  assert.match(admin, /path: 'admin\/public-content',[\s\S]{0,300}permission: 'public-content\.review'/);
  assert.match(admin, /path: 'admin\/audit-security',[\s\S]{0,300}permission: \['audit\.view', 'security-event\.view'\]/);
  assert.match(admin, /path: 'admin\/integrations\/tenant',[\s\S]{0,400}integration\.connection\.view/);
  assert.match(admin, /path: 'account',[\s\S]{0,300}permission: 'user\.profile\.view'/);
});

test('Board application entry excludes Administration, HR and ARNA AI', () => {
  const matrix = read('../docs/security/ARNA-APPLICATION-ROLE-MATRIX.md');
  assert.match(matrix, /\| `board` \| X \| X \| X \| X \| X \| X \| — \| — \| — \|/);
  assert.match(matrix, /Board-specific Finance entry only\. No Administration, HR, or ARNA AI application-entry grants/);
});
