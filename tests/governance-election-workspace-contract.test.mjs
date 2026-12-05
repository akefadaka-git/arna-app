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

test('client uses canonical tenant-scoped read endpoints for all supporting workflows', () => {
  for (const endpoint of [
    '/api/governance/elections',
    '/authority-evidence',
    '/committee/members',
    '/shareholder-source-snapshots',
    '/proxy-entitlements',
  ]) assert.ok(api.includes(endpoint), `Missing election read endpoint: ${endpoint}`);
  assert.ok(api.includes('/shareholder-source-snapshots/${snapshotId}'));
  assert.ok(api.includes('api.getWithMeta<GovernanceElection>'));
  assert.ok(!api.includes('api.post('));
  assert.ok(!api.includes('api.patch('));
});

test('workspace renders all five read-only election work areas', () => {
  for (const label of [
    'ELECTION DETAIL',
    'Lifecycle history',
    'Authority evidence',
    'Committee roster',
    'Shareholder source snapshots',
    'Proxy and channel entitlements',
  ]) assert.ok(page.includes(label), `Missing workspace section: ${label}`);
  assert.ok(page.includes('blocked_unverified'));
  assert.ok(page.includes('Technical source evidence only'));
  assert.ok(page.includes('cannot reserve, consume or revoke claims'));
});

test('workspace preserves the two-channel model and does not expose voting actions', () => {
  assert.ok(page.includes('only non-proxy channels are personal and physical'));
  assert.ok(!page.includes("channel: 'online'"));
  assert.ok(!page.includes('submitBallot'));
  assert.ok(!page.includes('castVote'));
  assert.ok(!page.includes('reserveChannel'));
  assert.ok(!page.includes('verifyAuthority'));
  assert.ok(!page.includes('appointCommittee'));
  assert.ok(page.includes('This workspace is read-only'));
});
