import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

const routes = readFileSync(new URL('../src/router/routes-admin.ts', import.meta.url), 'utf8');
const api = readFileSync(new URL('../src/features/governance/election-api.ts', import.meta.url), 'utf8');
const page = readFileSync(new URL('../src/features/governance/ElectionWorkspacePage.vue', import.meta.url), 'utf8');

test('admin election workspace route uses backend-owned permission', () => {
  assert.ok(routes.includes("path: 'admin/elections'"));
  assert.ok(routes.includes("name: 'admin-elections'"));
  assert.ok(routes.includes("permission: 'governance.election.view'"));
});
test('client uses canonical tenant-scoped election endpoints', () => {
  assert.ok(api.includes('/api/governance/elections'));
  assert.ok(api.includes('/api/governance/elections/${id}'));
});
test('workspace is read-only and excludes ballot submission', () => {
  assert.ok(page.includes('Read-only election register'));
  assert.ok(page.includes('does not activate elections'));
  assert.ok(!page.includes('submitBallot'));
  assert.ok(!page.includes('castVote'));
  assert.ok(!page.includes("channel: 'online'"));
});
