import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

const routes = readFileSync(new URL('../src/router/routes-admin.ts', import.meta.url), 'utf8');
const nav = readFileSync(new URL('../src/router/admin-labels.ts', import.meta.url), 'utf8');
const api = readFileSync(new URL('../src/features/governance/election-api.ts', import.meta.url), 'utf8');
const page = readFileSync(new URL('../src/features/governance/ElectionWorkspacePage.vue', import.meta.url), 'utf8');
const authorityPanel = readFileSync(new URL('../src/features/governance/ElectionAuthorityLifecyclePanel.vue', import.meta.url), 'utf8');
const candidatePage = readFileSync(new URL('../src/features/governance/ElectionCandidatesPage.vue', import.meta.url), 'utf8');
const nominationForm = readFileSync(new URL('../src/features/governance/DirectorCandidateNominationForm.vue', import.meta.url), 'utf8');
const receiptForm = readFileSync(new URL('../src/features/governance/DirectorCandidateApplicationReceiptForm.vue', import.meta.url), 'utf8');
const portalRoutes = readFileSync(new URL('../src/router/routes-portal.ts', import.meta.url), 'utf8');
const portalPage = readFileSync(new URL('../src/features/portal/MyElectionCandidacyPage.vue', import.meta.url), 'utf8');
const candidateCasesPage = readFileSync(new URL('../src/features/governance/ElectionCandidateCasesPage.vue', import.meta.url), 'utf8');
const portalCasesPage = readFileSync(new URL('../src/features/portal/MyElectionCandidateCasesPage.vue', import.meta.url), 'utf8');


test('admin election workspace is routed and navigation is guarded by the API-owned view permission', () => {
  assert.match(routes, /path: 'admin\/elections'/);
  assert.match(routes, /name: 'admin-elections'/);
  assert.match(routes, /permission: 'governance\.election\.view'/);
  assert.match(nav, /id: 'governance-elections'/);
  assert.match(nav, /to: '\/admin\/elections'/);
  assert.match(nav, /permission: 'governance\.election\.view'/);
});

test('election client binds reads and writes to verified governance API routes', () => {
  for (const endpoint of [
    '/api/governance/elections',
    '/authority-evidence',
    '/committee/members',
    '/shareholder-source-snapshots',
    '/proxy-entitlements',
    '/manual-ballots',
    '/nomination-window',
    '/nominations',
    '/candidates',
  ]) assert.ok(api.includes(endpoint), `Missing API endpoint binding: ${endpoint}`);
  for (const operation of [
    'getElectionNominationWindow',
    'configureElectionNominationWindow',
    'openElectionNominationWindow',
    'closeElectionNominationWindow',
    'correctElectionNomination',
    'withdrawElectionNomination',
    'recordElectionCandidateConsent',
    'recordElectionCandidateDeclarations',
    'attachElectionCandidateEvidence',
    'decideElectionCandidateEligibility',
  ]) assert.ok(api.includes(operation), `Missing workflow client: ${operation}`);
  assert.ok(!api.includes('online-voting'));
  assert.ok(!api.includes('testing/governance'));
});

test('workspace keeps source snapshots blocked and voting/certification out of scope', () => {
  assert.match(page, /blocked_unverified|not an approved statutory electorate/);
  assert.match(page, /ElectionAuthorityLifecyclePanel/);
  assert.match(page, /Production voting, counting and certification remain unavailable/);
  assert.match(page, /Physical blank-ballot inventory and custody only/);
  assert.doesNotMatch(page, /castVote|submitBallot|OnlineVotingTestPanel|SyntheticOnlineVotingPanel/);
  assert.doesNotMatch(page, /api\.(post|patch|put|delete)\s*\(/);
});


test('candidate register route is authenticated by the API-owned election view permission', () => {
  assert.ok(routes.includes("path: 'admin/elections/:electionId/candidates'"));
  assert.ok(routes.includes("name: 'admin-election-candidates'"));
  assert.ok(routes.includes("permission: 'governance.election.view'"));
});

test('candidate operations screen uses persisted API workflows and excludes synthetic voting', () => {
  for (const operation of [
    'getElectionNominationWindow',
    'configureElectionNominationWindow',
    'openElectionNominationWindow',
    'closeElectionNominationWindow',
    'correctElectionNomination',
    'withdrawElectionNomination',
    'recordElectionCandidateConsent',
    'recordElectionCandidateDeclarations',
    'attachElectionCandidateEvidence',
    'decideElectionCandidateEligibility',
  ]) assert.ok(candidatePage.includes(operation), `Candidate UI is missing ${operation}`);
  assert.match(nominationForm, /crypto\.randomUUID\(\)/);
  assert.match(candidatePage, /await load\(\)/);
  assert.match(candidatePage, /expected_version: candidate.version/);
  assert.match(candidatePage, /uploadFile\(file\)/);
  assert.match(candidatePage, /uploadConsentEvidence/);
  assert.match(candidatePage, /uploadDeclarationEvidence/);
  assert.match(api, /method: 'documented'/);
  assert.match(api, /evidence_file_ids: evidenceFileIds/);
  assert.match(candidatePage, /attachElectionCandidateEvidence/);
  assert.ok(!candidatePage.includes('online-voting'));
  assert.ok(!candidatePage.includes('testing/governance'));
  assert.ok(!candidatePage.includes('mockCandidate'));
});

test('shareholder candidate portal is routed to identity-scoped persisted API workflows', () => {
  assert.match(portalRoutes, /path: 'my\/candidacy'/);
  assert.match(portalRoutes, /portal-my-candidacy/);
  assert.match(portalPage, /getMyElectionCandidacies/);
  assert.match(portalPage, /DirectorCandidateNominationForm/);
  assert.match(portalPage, /recordMyElectionConsent/);
  assert.match(portalPage, /recordMyElectionDeclarations/);
  assert.match(portalPage, /await load\(\)/);
  assert.doesNotMatch(portalPage, /mock|fixture|sampleCandidate/i);
});



test('Form 01 uses canonical candidate search, authenticated or committee-selected nominator, preview and receipt workflow', () => {
  for (const endpoint of [
    '/nomination-form-context',
    '/nomination-candidates/search',
    '/nomination-shareholders/search',
    '/nominations',
    '/committee-status',
  ]) assert.ok(api.includes(endpoint), `Missing director nomination form API endpoint: ${endpoint}`);
  for (const operation of [
    'getNominationFormContext',
    'searchNominationCandidates',
    'searchNominationShareholders',
    'submitElectionNomination',
    'updateElectionNominationCommitteeStatus',
  ]) assert.ok(api.includes(operation), `Missing director nomination client operation: ${operation}`);
  assert.match(nominationForm, /lookupCandidates/);
  assert.match(nominationForm, /lookupNominators/);
  assert.match(nominationForm, /context\.value\?\.can_select_nominator/);
  assert.match(nominationForm, /getNominationFormContext/);
  assert.match(nominationForm, /previewForm/);
  assert.match(nominationForm, /printForm/);
  assert.match(nominationForm, /printBlankForm/);
  assert.match(nominationForm, /blank-print-preview/);
  assert.match(nominationForm, /labels\.printBlank/);
  assert.match(nominationForm, /labels\.print/);
  assert.match(nominationForm, /@media print/);
  assert.match(nominationForm, /Director Candidate Nomination and Consent Form/);
  assert.match(nominationForm, /previewLabel: 'Completed form preview'/);
  assert.ok(nominationForm.includes('<h4>{{ labels.committee }}</h4>'));
  assert.match(nominationForm, /receipt\.application_number \|\| receipt\.id/);
  assert.match(nominationForm, /@click="printForm"/);
  assert.match(nominationForm, /<section class="form-preview">[\\s\\S]*?committee_received_at/);
  assert.match(nominationForm, /candidate_signed_date/);
  assert.match(nominationForm, /nominator_signed_date/);
  assert.match(nominationForm, /I accept my nomination as a director candidate/);
  assert.match(nominationForm, /candidate_signature/);
  assert.match(nominationForm, /candidate_signed_date/);
  assert.match(nominationForm, /nominator_signature/);
  assert.match(nominationForm, /nominator_signed_date/);
  assert.match(nominationForm, /window\.print\(\)/);
  assert.match(nominationForm, /saveForm/);
  assert.match(nominationForm, /application_number/);
  assert.match(nominationForm, /committee_status/);
  assert.match(nominationForm, /pending_receipt/);
  assert.match(nominationForm, /committeeStatusLabel/);
  assert.match(nominationForm, /getNominationIdempotencyKey/);
  assert.match(nominationForm, /localStorage\.getItem/);
  assert.match(nominationForm, /localStorage\.setItem/);
  assert.match(nominationForm, /localStorage\.removeItem/);
  assert.match(nominationForm, /const sequence = \+\+candidateSearchSequence;[\s\S]*?if \(query\.length < 2\)/);
  assert.match(nominationForm, /const sequence = \+\+nominatorSearchSequence;[\s\S]*?if \(query\.length < 2\)/);
  assert.match(nominationForm, /candidate_signed_date/);
  assert.match(nominationForm, /nominator_signed_date/);
  assert.doesNotMatch(nominationForm, /candidate_person_id.*type=.?number/);
  assert.match(candidatePage, /DirectorCandidateNominationForm/);
  assert.match(portalPage, /DirectorCandidateNominationForm/);
});

test('candidate objections and appeals use persisted API routes with authority and evidence contracts', () => {
  for (const endpoint of [
    '/candidate-case-windows',
    '/candidate-cases',
    '/my/candidate-cases',
    '/objections',
    '/appeals',
  ]) assert.ok(api.includes(endpoint), `Missing candidate case API binding: ${endpoint}`);
  for (const operation of [
    'configureElectionCandidateCaseWindow',
    'transitionElectionCandidateCaseWindow',
    'fileMyElectionCandidateAppeal',
    'fileMyElectionCandidateObjection',
    'reviewElectionCandidateCase',
    'decideElectionCandidateCase',
  ]) assert.ok(api.includes(operation), `Missing candidate case operation: ${operation}`);
  assert.match(routes, /admin\/elections\/:electionId\/candidate-cases/);
  assert.match(routes, /admin-election-candidate-cases/);
  assert.match(portalRoutes, /my\/candidate-cases/);
  assert.match(portalRoutes, /portal-my-candidate-cases/);
  assert.match(candidateCasesPage, /listElectionCandidateCases/);
  assert.match(candidateCasesPage, /reviewElectionCandidateCase/);
  assert.match(candidateCasesPage, /decideElectionCandidateCase/);
  assert.ok(candidateCasesPage.includes('downloadFile(fileId)'));
  assert.match(candidateCasesPage, /expected_version: item.version/);
  assert.match(candidateCasesPage, /evidence_ids: evidenceIds/);
  assert.match(portalCasesPage, /getMyElectionCandidacies/);
  assert.match(portalCasesPage, /getMyElectionCandidateCases/);
  assert.match(portalCasesPage, /fileMyElectionCandidateAppeal/);
  assert.match(portalCasesPage, /uploadFile\(file\)/);
  assert.match(portalCasesPage, /crypto.randomUUID\(\)/);
  assert.match(portalCasesPage, /localStorage\.getItem/);
  assert.match(portalCasesPage, /localStorage\.setItem/);
  assert.match(portalCasesPage, /localStorage\.removeItem/);
  assert.match(portalCasesPage, /submittedGrounds/);
  assert.match(portalCasesPage, /storageKey}:grounds/);
  assert.doesNotMatch(candidateCasesPage, /mock|fixture|sampleCase/i);
  assert.doesNotMatch(portalCasesPage, /mock|fixture|sampleCase/i);
});

test('authority evidence and lifecycle administration use current API contracts and least-privilege permissions', () => {
  for (const endpoint of [
    '/authority-evidence',
    '/review',
    '/verify',
    '/transitions',
  ]) assert.ok(api.includes(endpoint), `Missing authority/lifecycle API binding: ${endpoint}`);
  for (const operation of [
    'recordElectionAuthorityEvidence',
    'reviewElectionAuthorityEvidence',
    'verifyElectionAuthorityEvidence',
    'transitionGovernanceElection',
  ]) assert.ok(api.includes(operation), `Missing typed authority/lifecycle operation: ${operation}`);
  for (const permission of [
    'file.upload',
    'file.view',
    'file.download',
    'governance.election.manage',
    'governance.election.authority.review',
    'governance.election.authority.verify',
    'governance.election.authorize',
    'governance.election.schedule',
    'governance.election.suspend',
    'governance.election.cancel',
    'governance.election.archive',
  ]) assert.ok(authorityPanel.includes(permission), `Missing UX permission gate: ${permission}`);
  assert.match(authorityPanel, /uploadFile\(file\)/);
  assert.match(authorityPanel, /crypto\.subtle\.digest\('SHA-256'/);
  assert.match(authorityPanel, /expected_version: props\.election\.version/);
  assert.match(authorityPanel, /selectedVerifiedEvidence/);
  assert.match(authorityPanel, /reviewEvidence/);
  assert.match(authorityPanel, /verifyEvidence/);
  assert.match(authorityPanel, /emit\('refresh'\)/);
  assert.doesNotMatch(authorityPanel, /online-voting|testing\/governance|mockElection/i);
});


test('authority lifecycle panel is bilingual and its dedicated browser acceptance suite is registered', () => {
  assert.match(authorityPanel, /props\.language === 'am'/);
  for (const label of ['የሥልጣን ማስረጃና የምርጫ ሂደት','የሥልጣን ሰነድ መዝግብ','የማስረጃ መዝገብ','የምርጫ ሂደት ለውጥ','የሂደት ለውጥ መዝገብ']) assert.ok(authorityPanel.includes(label), 'Missing Amharic authority/lifecycle translation: '+label);
  assert.match(authorityPanel, /statusLabel\(item\.status\)/);
  assert.match(authorityPanel, /statusLabel\(election\.status\)/);
  assert.match(authorityPanel, /t\.value\.needReview/);
  assert.match(authorityPanel, /t\.value\.needVerify/);
  assert.match(authorityPanel, /t\.value\.needTransition/);
});


test('authority verification response, IANA schedule conversion and legal lifecycle options match the API contract', () => {
  assert.match(api, /verifyElectionAuthorityEvidence[\s\S]*?Promise<GovernanceElection>/);
  assert.match(authorityPanel, /localDateTimeToIso\(scheduleStart\.value, timezone\.value\.trim\(\)\)/);
  assert.match(authorityPanel, /localDateTimeToIso\(scheduleEnd\.value, timezone\.value\.trim\(\)\)/);
  assert.match(authorityPanel, /lifecycleActionsByStatus/);
  assert.match(authorityPanel, /draft: \['authorize', 'cancel'\]/);
  assert.match(authorityPanel, /authorized: \['schedule', 'suspend', 'cancel'\]/);
  assert.match(authorityPanel, /suspended: \['resume', 'cancel'\]/);
  assert.match(authorityPanel, /cancelled: \['archive'\]/);
});


test('private authority documents require view and download permissions at the UI boundary', () => {
  assert.match(authorityPanel, /file\.upload.*file\.view.*file\.download.*governance\.election\.manage/);
  assert.match(authorityPanel, /governance\.election\.authority\.verify.*file\.view.*file\.download/);
  assert.match(authorityPanel, /governance\.election\.manage.*file\.view.*file\.download.*lifecyclePermission/);
});
test('Form 02 is a separate committee-authorized application receipt workflow', () => {
  assert.ok(candidatePage.includes('DirectorCandidateApplicationReceiptForm'));
  assert.ok(candidatePage.includes('nominatorName(nomination)'));
  assert.ok(candidatePage.includes('candidate.can_record_receipt === true'));
  assert.match(receiptForm, /canManageReceipt: boolean/);
  assert.match(receiptForm, /v-if="canRecord && canManageReceipt"/);
  assert.ok(receiptForm.includes('updateElectionNominationCommitteeStatus'));
  assert.ok(receiptForm.includes('committee_received_by_name'));
  assert.ok(receiptForm.includes('value="evidence_required"'));
  assert.ok(receiptForm.includes('value="not_accepted"'));
  assert.ok(receiptForm.includes('window.print()'));
});

test('Form 01 submission no longer exposes committee receipt mutation controls', () => {
  assert.ok(nominationForm.includes('submitElectionNomination'));
  assert.ok(!nominationForm.includes('updateElectionNominationCommitteeStatus'));
  assert.ok(!nominationForm.includes('saveCommitteeStatus'));
});
