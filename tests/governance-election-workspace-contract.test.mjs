import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

const routes = readFileSync(new URL('../src/router/routes-admin.ts', import.meta.url), 'utf8');
const nav = readFileSync(new URL('../src/router/admin-labels.ts', import.meta.url), 'utf8');
const api = readFileSync(new URL('../src/features/governance/election-api.ts', import.meta.url), 'utf8');
const page = readFileSync(new URL('../src/features/governance/ElectionWorkspacePage.vue', import.meta.url), 'utf8');
const candidatePage = readFileSync(new URL('../src/features/governance/ElectionCandidatesPage.vue', import.meta.url), 'utf8');

test('admin election workspace is routed and navigation is guarded by the API-owned view permission', () => {
  assert.match(routes, /path: 'admin\/elections'/);
  assert.match(routes, /name: 'admin-elections'/);
  assert.match(routes, /permission: 'governance\.election\.view'/);
  assert.match(nav, /id: 'governance-elections'/);
  assert.match(nav, /to: '\/admin\/elections'/);
  assert.match(nav, /permission: 'governance\.election\.view'/);
});

test('read client calls only current-main election GET endpoints', () => {
  for (const endpoint of [
    '/api/governance/elections',
    '/authority-evidence',
    '/committee/members',
    '/shareholder-source-snapshots',
    '/proxy-entitlements',
    '/manual-ballots',
  ]) assert.ok(api.includes(endpoint), `Missing read endpoint: ${endpoint}`);
  assert.match(api, /api\.getWithMeta<GovernanceElection>/);
  assert.doesNotMatch(api, /api\.(post|patch|put|delete)\s*\(/);
  assert.doesNotMatch(api, /online-voting|testing\/governance/);
});

test('workspace keeps source snapshots blocked and voting/certification out of scope', () => {
  assert.match(page, /blocked_unverified|not an approved statutory electorate/);
  assert.match(page, /does not conduct voting, count ballots or certify results/);
  assert.match(page, /Physical blank-ballot inventory and custody only/);
  assert.doesNotMatch(page, /castVote|submitBallot|OnlineVotingTestPanel|SyntheticOnlineVotingPanel/);
  assert.doesNotMatch(page, /api\.(post|patch|put|delete)\s*\(/);
});


test('candidate register route is authenticated by the API-owned election view permission', () => {
  assert.ok(routes.includes("path: 'admin/elections/:electionId/candidates'"));
  assert.ok(routes.includes("name: 'admin-election-candidates'"));
  assert.ok(routes.includes("permission: 'governance.election.view'"));
});

test('candidate register reads the current production candidate endpoint without synthetic voting calls', () => {
  assert.ok(api.includes('listElectionCandidates'));
  assert.ok(api.includes('/api/governance/elections/${electionId}/candidates'));
  assert.doesNotMatch(api, /api\.(post|patch|put|delete)\s*\(/);
  assert.ok(candidatePage.includes('listElectionCandidates'));
  assert.ok(candidatePage.includes('does not make eligibility decisions'));
  assert.ok(!candidatePage.includes('online-voting'));
  assert.ok(!candidatePage.includes('test/elections'));
});
