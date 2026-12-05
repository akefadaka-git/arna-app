import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

const routes = readFileSync(new URL('../src/router/routes-admin.ts', import.meta.url), 'utf8');
const api = readFileSync(new URL('../src/features/governance/election-api.ts', import.meta.url), 'utf8');
const page = readFileSync(new URL('../src/features/governance/ElectionWorkspacePage.vue', import.meta.url), 'utf8');

test('admin election workspace route uses backend-owned permission', () => {
  assert.match(routes, /path: 'admin\\/elections'[\\s\\S]*?name: 'admin-elections'[\\s\\S]*?meta: \\{ permission: 'governance\\.election\\.view' \\}/);
});
test('client uses canonical tenant-scoped election endpoints', () => {
  assert.match(api, /\\/api\\/governance\\/elections/);
  assert.match(api, /\\/api\\/governance\\/elections\\/\\$\\{id\\}/);
});
test('workspace is read-only and excludes ballot submission', () => {
  assert.match(page, /Read-only election register/);
  assert.match(page, /does not activate elections/);
  assert.doesNotMatch(page, /submitBallot|castVote|channel:\\s*'online'/);
});
