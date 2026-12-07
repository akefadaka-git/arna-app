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

test('client uses tenant-scoped election read and physical ballot custody endpoints', () => {
  for (const endpoint of [
    '/api/governance/elections',
    '/authority-evidence',
    '/committee/members',
    '/shareholder-source-snapshots',
    '/proxy-entitlements',
  ]) assert.ok(api.includes(endpoint), `Missing election read endpoint: ${endpoint}`);
  assert.ok(api.includes('/shareholder-source-snapshots/${snapshotId}'));
  assert.ok(api.includes('api.getWithMeta<GovernanceElection>'));
  for (const endpoint of ['/manual-ballots', '/manual-ballots/allocate', '/issue', '/return', '/spoil', '/replace']) {
    assert.ok(api.includes(endpoint), `Missing manual ballot endpoint: ${endpoint}`);
  }
  assert.ok(api.includes('api.post('));
  assert.ok(api.includes('/api/governance/test/elections/'));
  assert.ok(api.includes('/online-voting/credentials'));
  assert.ok(api.includes('/online-voting/cast'));
  assert.ok(api.includes('/online-voting/receipts/verify'));
  assert.ok(!api.includes("channel: 'online'"));
});

test('workspace renders election records and physical ballot custody work areas', () => {
  for (const label of [
    'ELECTION DETAIL',
    'Lifecycle history',
    'Authority evidence',
    'Committee roster',
    'Shareholder source snapshots',
    'Proxy entitlements',
    'Manual ballots',
    'Physical ballot inventory and custody',
  ]) assert.ok(page.includes(label), `Missing workspace section: ${label}`);
  assert.ok(page.includes('blocked_unverified'));
  assert.ok(page.includes('Technical source evidence only'));
  assert.ok(page.includes('cannot reserve, consume or revoke claims'));
  assert.ok(page.includes('No manual ballot serials have been allocated'));
  assert.ok(page.includes('append') || page.includes('custody_events'));
});

test('workspace preserves the two-channel model and does not expose voting actions', () => {
  assert.ok(page.includes('only non-proxy channels are personal and physical'));
  assert.ok(!page.includes("channel: 'online'"));
  assert.ok(!page.includes('submitBallot'));
  assert.ok(!page.includes('castVote'));
  assert.ok(!page.includes('reserveChannel'));
  assert.ok(!page.includes('verifyAuthority'));
  assert.ok(!page.includes('appointCommittee'));
  assert.ok(page.includes('Online voting remains disabled'));
  assert.ok(page.includes("import.meta.env.MODE === 'workspace-e2e'"));
  assert.ok(page.includes('VITE_ARNA_ONLINE_VOTING_TEST_UI'));
  assert.ok(page.includes('OnlineVotingTestPanel'));
  assert.ok(page.includes('const filteredElections = computed'));
  assert.ok(page.includes('Search current page'));
  assert.ok(page.includes('const snapshotResults = computed'));
  assert.ok(page.includes('v-for="snapshot in snapshotResults"'));
  assert.ok(page.includes('const filteredProxyEntitlements = computed'));
  assert.ok(page.includes('v-for="claim in filteredProxyEntitlements"'));
  assert.ok(page.includes('proxyChannelFilter'));
  assert.ok(page.includes('proxyStatusFilter'));
  assert.ok(page.includes("interfaceLanguage.value === 'am'"));
  assert.ok(page.includes('Switch to Amharic'));
  assert.ok(page.includes('የቦርድ ምርጫ የሥራ ቦታ'));
  assert.ok(page.includes('heading-actions'));
  assert.ok(page.includes('sourceSnapshots.length === 0'));
  assert.ok(page.includes('proxyEntitlements.length === 0'));
  assert.ok(page.includes('ui.noAuthority'));
  assert.ok(page.includes('ui.noCommittee'));
  assert.ok(page.includes('ui.physicalCustody'));
  assert.ok(!page.includes("noAuthority: '{{ ui.noAuthority }}'"));
  assert.ok(!page.includes("noCommittee: '{{ ui.noCommittee }}'"));
  assert.ok(page.includes('Filter by status'));
  assert.ok(page.includes('overview-grid'));
  assert.ok(page.includes('Current page only'));
  assert.ok(page.includes('custodyConfirmed'));
  assert.ok(page.includes('I confirm this physical custody event'));
  assert.ok(page.includes('max-width: 480px'));
  assert.ok(page.includes('focus-visible'));
  assert.ok(page.includes('This workspace provides read-only election'));
});


const syntheticApi = readFileSync(new URL('../src/features/governance/synthetic-election-api.ts', import.meta.url), 'utf8');
const syntheticPanel = readFileSync(new URL('../src/features/governance/SyntheticOnlineVotingPanel.vue', import.meta.url), 'utf8');
const syntheticHarness = readFileSync(new URL('../src/test-harnesses/SyntheticVotingBrowserHarness.vue', import.meta.url), 'utf8');

test('synthetic voting client covers the isolated API lifecycle without adding production routes', () => {
  for (const endpoint of [
    '/api/testing/governance/elections',
    '/credentials',
    '/ballots',
    '/close',
    '/tally',
  ]) assert.ok(syntheticApi.includes(endpoint), `Missing synthetic API endpoint: ${endpoint}`);
  assert.ok(syntheticPanel.includes('NOT A PRODUCTION FEATURE'));
  assert.ok(syntheticPanel.includes('SYNTH-VOTER-101'));
  assert.ok(syntheticPanel.includes('production election workspace controls remain disabled'));
  assert.ok(syntheticHarness.includes('SyntheticOnlineVotingPanel'));
  assert.ok(!routes.includes('SyntheticOnlineVotingPanel'));
  assert.ok(!page.includes('SyntheticOnlineVotingPanel'));
  assert.ok(!api.includes('/api/testing/governance/elections'));
});
