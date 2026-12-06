import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('election operations route is permission-gated and reachable from workspace navigation', async () => {
  const routes = await read('../src/router/routes-workspace.ts');
  const navigation = await read('../src/router/shell-labels.ts');
  assert.ok(routes.includes("path: 'governance/elections'"));
  assert.ok(routes.includes("name: 'governance-elections'"));
  assert.ok(routes.includes("meta: { permission: 'governance.election.view' }"));
  assert.ok(navigation.includes("to: '/governance/elections'"));
  assert.ok(navigation.includes("permission: 'governance.election.view'"));
});

test('election API client calls only implemented custody, tally, recount and certification contracts', async () => {
  const api = await read('../src/features/governance/election-api.ts');
  for (const endpoint of [
    '/api/governance/elections?per_page=100',
    '/ballot-box',
    '/ballot-box/open',
    '/ballot-box/custody-transfers',
    '/ballot-box/closure-proposals',
    '/ballot-box/closure-confirmation',
    '/tallies',
    '/approve',
    '/recounts',
    '/certifications',
    '/results',
  ]) assert.ok(api.includes(endpoint), `Missing API contract ${endpoint}`);
});

test('election workspace remains synthetic-only and keeps voter identity separate from aggregate tallies', async () => {
  const view = await read('../src/features/governance/GovernanceElectionLifecycleView.vue');
  assert.ok(view.includes('SYNTHETIC ELECTION — NOT FOR PRODUCTION'));
  assert.ok(view.includes('current_custodian_user_id'));
  assert.ok(view.includes('closure_proposed_by !== auth.userId'));
  assert.ok(view.includes('prepared_by !== auth.userId'));
  assert.ok(view.includes('approved_by !== auth.userId'));
  assert.ok(view.includes('candidate_tallies'));
  assert.ok(!view.includes('shareholder_id'));
  assert.ok(!view.includes('credential_id'));
  assert.ok(!view.includes('encrypted_choice'));
});
