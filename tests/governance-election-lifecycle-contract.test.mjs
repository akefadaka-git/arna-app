import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('election operations route is permission-gated and reachable from workspace navigation', async () => {
  const routes = await read('../src/router/routes-workspace.ts');
  const navigation = await read('../src/router/shell-labels.ts');
  assert.ok(routes.includes("import.meta.env.DEV ? [{"));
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
    '/shareholder-source-snapshots',
    '/electorate-acceptances',
    '/ballot-credentials',
    '/anonymous-ballots',
    '/entitlement-claims',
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
  assert.ok(!view.includes('shareholder_id:'));
  assert.ok(!view.includes('credential_id:'));
  assert.ok(!view.includes('encrypted_choice'));
});

test('electorate acceptance and anonymous voting journeys use the exact API request contracts', async () => {
  const api = await read('../src/features/governance/election-api.ts');
  const view = await read('../src/features/governance/GovernanceElectionLifecycleView.vue');
  for (const contract of [
    'listSourceSnapshots', 'captureSourceSnapshot', 'reconcileSourceSnapshot',
    'prepareElectorateAcceptance', 'acceptElectorate', 'reserveElectionEntitlement',
    'issueElectionCredential', 'castAnonymousBallot', 'reserveElectionProxyEntitlement', 'record_date_time',
    'snapshot_id', 'legal_evidence', 'entitlement_claim_id',
  ]) assert.ok(api.includes(contract), `Missing electorate/voting contract ${contract}`);
  for (const marker of [
    'governance.election.register.prepare', 'governance.election.register.reconcile',
    'governance.election.register.accept.prepare', 'governance.election.register.accept.review',
    'governance.election.entitlement.manage', 'governance.election.proxy.manage', 'governance.election.ballot.credential.issue',
    'governance.election.ballot.cast',
  ]) assert.ok(view.includes(marker), `Missing permission gate ${marker}`);
  assert.ok(view.includes('data-testid="governance-electorate-journey"'));
  assert.ok(view.includes('data-testid="governance-anonymous-voting-journey"'));
  assert.ok(view.includes('credentialSecret.value = issued.credential'));
  assert.ok(view.includes("ballotCredentialInput.value = ''"));
  assert.ok(view.includes('ballotReceipt.value = result.receipt'));
  assert.ok(!view.includes('localStorage'));
  assert.ok(!view.includes('sessionStorage'));
  assert.ok(!view.includes('shareholder_id:'));
});

test('ballot choice payload rejects identity-bearing fields recursively before anonymous cast', async () => {
  const view = await read('../src/features/governance/GovernanceElectionLifecycleView.vue');
  assert.ok(view.includes('const forbiddenBallotChoiceKeys = new Set'));
  assert.ok(view.includes('function containsIdentityField(value: unknown)'));
  assert.ok(view.includes('if (containsIdentityField(choice))'));
  for (const key of ['shareholder_id', 'user_id', 'person_id', 'voter_id', 'proxy_authorization_id', 'entitlement_claim_id', 'credential_id']) {
    assert.ok(view.includes(`'${key}'`), `Missing identity-field rejection for ${key}`);
  }
});

test('synthetic election route and navigation are development-only', async () => {
  const routes = await read('../src/router/routes-workspace.ts');
  const navigation = await read('../src/router/shell-labels.ts');
  assert.ok(routes.includes("import.meta.env.DEV ? [{"));
  assert.ok(navigation.includes("import.meta.env.DEV ? [{"));
});
