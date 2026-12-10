import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const api = readFileSync(new URL('../src/features/governance/proxy-api.ts', import.meta.url), 'utf8');
const view = readFileSync(new URL('../src/features/governance/ProxyAuthorizationView.vue', import.meta.url), 'utf8');
const portal = readFileSync(new URL('../src/features/portal/MyProxyAuthorizationsPage.vue', import.meta.url), 'utf8');
const portalRoutes = readFileSync(new URL('../src/router/routes-portal.ts', import.meta.url), 'utf8');
const workspaceRoutes = readFileSync(new URL('../src/router/routes-workspace.ts', import.meta.url), 'utf8');
const notifications = readFileSync(new URL('../src/features/notifications/NotificationsCenter.vue', import.meta.url), 'utf8');

test('proxy API exposes the full lifecycle and meeting assignment endpoints', () => {
  for (const path of [
    '/api/governance/proxy-authorizations/mine',
    '/api/governance/proxy-authorizations',
    '/submit',
    '/documents',
    '/verify-identity',
    '/verify-documents',
    '/review',
    '/api/governance/meetings/',
  ]) assert.ok(api.includes(path), `missing API route contract: ${path}`);
  assert.ok(api.includes("action: 'suspend' | 'revoke'"));
  assert.ok(api.includes("decision === 'approved' ? 'approve' : 'reject'"));
  assert.ok(api.includes('document_id: documentId'));
  assert.ok(api.includes('/documents/${documentId}'));
  assert.ok(api.includes('/documents/${documentId}/download'));
  assert.ok(api.includes('/${action}'));
});

test('shareholder page resolves its principal from the canonical self-service identity contract', () => {
  assert.match(portal, /useMyShareholder/);
  assert.match(portal, /identity\.shareholder\.value\.id/);
  assert.match(portalRoutes, /path: 'my\/proxies'/);
});

test('workspace exposes separate verifier, reviewer, approver and lifecycle controls', () => {
  assert.match(workspaceRoutes, /path: 'governance\/proxies'/);
  for (const action of [
    'Verify identity', 'Verify document', 'Mark failed', 'Complete review',
    'Request correction', 'Approve', 'Reject', 'Suspend', 'Revoke',
    'Assign to meeting',
  ]) assert.ok(view.includes(action), `missing workflow control: ${action}`);
});

test('every proxy appointment requires explicit independent scopes and evidence upload before submission', () => {
  assert.match(view, /value="attend_meeting"/);
  assert.match(view, /value="vote"/);
  assert.match(view, /permitted_activities: \[\.\.\.form\.value\.permitted_activities\]/);
  assert.match(view, /signed_instrument/);
  assert.match(view, /representative_identity/);
  assert.match(view, /submitProxyAuthorization/);
});

test('proxy correction and evidence replacement remain draft-only API operations', () => {
  assert.ok(api.includes('updateProxyAuthorization'));
  assert.ok(api.includes('removeProxyDocument'));
  assert.ok(api.includes('attachProxyDocument'));
  assert.ok(api.includes('submitProxyAuthorization'));
  assert.match(view, /correction_requested/);
  assert.match(view, /removeProxyDocument/);
});

test('proxy decision, suspension and revocation are distinct lifecycle actions', () => {
  for (const action of ['approve', 'reject', 'suspend', 'revoke']) {
    assert.ok(api.includes(action), `missing lifecycle action: ${action}`);
    assert.ok(view.toLowerCase().includes(action), `missing UI lifecycle action: ${action}`);
  }
});

test('meeting attendance assignment is not presented as election vote casting', () => {
  assert.ok(api.includes('assignProxyAuthorizationToMeeting'));
  assert.ok(view.includes('Assign to meeting'));
  assert.ok(view.includes('Download private evidence'));
  assert.ok(view.includes('downloadEvidence'));
  assert.doesNotMatch(api, /castVote|submitBallot|issueBallot/);
  assert.doesNotMatch(view, /Cast vote|Submit ballot|Mark candidate choice/);
});

test('proxy UI gates lifecycle actions by the required state and evidence inputs', () => {
  assert.match(view, /row\.status !== 'submitted'/);
  assert.match(view, /row\.status !== 'reviewed'/);
  assert.match(view, /row\.status !== 'approved'/);
  assert.match(view, /!\['approved','suspended'\]\.includes\(row\.status\)/);
  assert.match(view, /!reason/);
  assert.match(view, /row\.status !== 'approved' \|\| !meetingId/);
  assert.match(view, /saving \|\| !signedFile/);
  assert.match(view, /saving \|\| !identityFile/);
});


test('attendance and voting are independent explicit proxy permissions', () => {
  assert.match(api, /permitted_activities: \('attend_meeting' \| 'vote'\)\[\]/);
  assert.match(view, /value="attend_meeting"/);
  assert.match(view, /value="vote"/);
  assert.match(view, /አንዱ ሥልጣን ሌላውን አያካትትም/);
  assert.match(view, /ተግባራዊ የውክልና ደንቦችና የመራጮች መዝገብ/);
});

test('election proxy entitlement API is separate from ballot casting', () => {
  assert.ok(api.includes('/proxy-eligibility?authorization_id='));
  assert.ok(api.includes('/proxy-entitlements'));
  assert.doesNotMatch(api, /castVote|submitBallot|issueBallot/);
  assert.doesNotMatch(view, /Cast vote|Submit ballot|Mark candidate choice/);
});


test('review workspace exposes election proxy eligibility without exposing ballot casting', () => {
  assert.ok(view.includes('evaluateProxyElectionEligibility'));
  assert.ok(view.includes('technical entitlement reservation are managed here'));
  assert.ok(view.includes('legal/electorate activation remains a separate gate'));
  assert.ok(view.includes('Technical eligibility:'));
  assert.ok(view.includes('Legal/electorate activation:'));
  assert.ok(view.includes('electionEligibility.activation_reasons'));
  assert.ok(view.includes('reserveProxyElectionEntitlement'));
  assert.ok(view.includes('Check election voting eligibility'));
  assert.ok(view.includes('Reserve single-channel proxy entitlement'));
  assert.ok(view.includes('It does not activate a ballot or permit vote casting'));
  assert.doesNotMatch(view, /Cast vote|Submit ballot|Mark candidate choice/);
});


test('written proxy appointments are bound to one exact meeting or election', () => {
  assert.ok(api.includes("appointment_scope_type: 'meeting' | 'election'"));
  assert.ok(api.includes('appointment_scope_id: number'));
  assert.ok(view.includes('የተወሰነ ጠቅላላ ጉባኤ ስብሰባ'));
  assert.ok(view.includes('የተወሰነ ምርጫ'));
  assert.ok(view.includes('appointment_scope_id: Number(form.value.appointment_scope_id)'));
  assert.ok(view.includes('በስብሰባ መገኘትና በምርጫ ድምፅ መስጠት'));
});

test('personal and physical election channels share the entitlement claim ledger', () => {
  assert.ok(api.includes('/entitlement-claims'));
  assert.ok(api.includes('reserveElectionChannelEntitlement'));
  assert.ok(api.includes("channel: 'personal' | 'physical'"));
});


test('shareholder and governance screens expose entitlement state and append-only revocation evidence', () => {
  assert.ok(api.includes('ProxyElectionEntitlementClaimEvent'));
  assert.ok(api.includes('entitlement_claims?: readonly ProxyElectionEntitlementClaim[]'));
  assert.ok(api.includes('events?: readonly ProxyElectionEntitlementClaimEvent[]'));
  assert.ok(view.includes('claim.events?.length'));
  assert.ok(view.includes('event.event_type'));
  assert.ok(view.includes('event.reason || \'No reason recorded\''));
  assert.ok(view.includes("v-if=\"row.appointment_scope_type === 'election'\""));
  assert.ok(view.includes('claim.revocation_reason'));
});

test('election entitlement conflict and revocation states are visible to governance reviewers', () => {
  assert.ok(api.includes('listProxyElectionEntitlementClaims'));
  assert.ok(api.includes("'conflict'"));
  assert.ok(api.includes("'revoked'"));
  assert.ok(api.includes('consumed_by: number | null'));
  assert.ok(api.includes('revoked_by: number | null'));
  assert.ok(api.includes('actor_id: number | null'));
  assert.ok(view.includes('Election entitlement ledger'));
  assert.ok(view.includes('channel conflicts and revocation'));
  assert.ok(view.includes('Revocation reason:'));
  assert.ok(view.includes('claim.status'));
});


test('shareholder portal principal identity is loaded from the authenticated shareholder record', () => {
  assert.ok(view.includes('getShareholder(props.shareholderId)'));
  assert.ok(view.includes('principalShareholder.full_name'));
  assert.ok(view.includes('principalShareholder.shareholder_number'));
  assert.ok(readFileSync(new URL('../src/features/shareholders/api.ts', import.meta.url), 'utf8').includes('readonly shareholder_number: string | null'));
});

test('representative can be a shareholder or a non-shareholder', () => {
  assert.ok(view.includes("representativeType: 'shareholder' | 'non_shareholder'") || view.includes("ref<'shareholder' | 'non_shareholder'>('shareholder')"));
  assert.ok(view.includes('ባለአክሲዮን ያልሆነ'));
  assert.ok(view.includes('searchProxyRepresentativeShareholders'));
  assert.ok(view.includes('searchProxyRepresentativeShareholders(query, props.shareholderId)'));
  assert.ok(api.includes('principal_shareholder_id: principalShareholderId'));
  assert.ok(view.includes('selectRepresentativeShareholder'));
  assert.ok(api.includes('representative_shareholder_id?: number'));
  assert.ok(api.includes('/proxy-authorizations/shareholder-search'));
});

test('shareholder representative selection autofills canonical names and persists the shareholder reference', () => {
  assert.ok(view.includes('form.value.representative_shareholder_id = String(candidate.id)'));
  assert.ok(view.includes('form.value.representative_name_am = candidate.name_am'));
  assert.ok(view.includes('form.value.representative_name_en = candidate.name_en'));
  assert.ok(view.includes('representative_shareholder_id: form.value.representative_shareholder_id ? Number(form.value.representative_shareholder_id) : undefined'));
  assert.ok(api.includes('readonly shareholder_number: string | null'));
  assert.ok(api.includes('readonly name_am: string'));
  assert.ok(api.includes('readonly name_en: string'));
});

test('shareholder lookup does not expose KYC or private contact data for autofill', () => {
  assert.ok(api.includes('Search active individual shareholders in the authenticated tenant only.'));
  assert.doesNotMatch(api, /national_id|passport_number|date_of_birth|phone_number/);
  assert.ok(view.includes('የተወካዩ መታወቂያ ቁጥር'));
  assert.ok(view.includes('የተወካዩ ስልክ ወይም የመገኛ መረጃ'));
  assert.ok(view.includes('<h3>የሚያያዙ ሰነዶች</h3>'));
  assert.ok(view.includes('ቅድመ እይታ / Preview before submission'));
  assert.ok(!view.includes('<h3>Supporting documents</h3>'));
  for (const englishLabel of ['Signed proxy instrument', 'Representative identity document', 'Upload signed instrument', 'Upload identity document', 'Submit for verification']) {
    assert.ok(!view.includes(englishLabel), `Unexpected English proxy form label: ${englishLabel}`);
  }
});


test('governance proxy route opens the reviewer queue while the shareholder portal stays self-scoped', () => {
  const governanceProxyRoute = workspaceRoutes.match(
    /\{\s*path: 'governance\/proxies'[\s\S]*?\n      \},/,
  );
  assert.ok(governanceProxyRoute, 'governance proxy route must exist');
  assert.match(governanceProxyRoute[0], /component: \(\) => import\('@\/features\/governance\/ProxyAuthorizationView\.vue'\)/);
  assert.match(governanceProxyRoute[0], /props: \{\s*reviewMode: true\s*\}/);

  const shareholderProxyRoute = portalRoutes.match(
    /\{\s*path: 'my\/proxies'[\s\S]*?\n      \},/,
  );
  assert.ok(shareholderProxyRoute, 'shareholder self-service proxy route must exist');
  assert.match(shareholderProxyRoute[0], /MyProxyAuthorizationsPage\.vue/);
  assert.doesNotMatch(shareholderProxyRoute[0], /reviewMode/);
  assert.match(portal, /<ProxyAuthorizationView[^>]*:shareholder-id="identity\.shareholder\.value\.id"/);
  assert.doesNotMatch(portal, /review-mode/);
});


test('proxy actions reload the register and restore the selected full detail', () => {
  assert.match(view, /async function refreshSelectedDetail\(\): Promise<void>/);
  assert.match(view, /const authorizationId = selectedId\.value/);
  assert.match(view, /const detail = await getProxyAuthorization\(authorizationId\)/);
  assert.match(view, /if \(selectedId\.value !== authorizationId\) return/);
  assert.match(view, /await refreshSelectedDetail\(\)/);
  assert.match(view, /await load\(\);\s*await refreshSelectedDetail\(\)/);
});


test('proxy register search and status filters are explicitly scoped to loaded records', () => {
  assert.match(view, /const filteredRows = computed\(\(\) =>/);
  assert.match(view, /row\.reference_code/);
  assert.match(view, /String\(row\.shareholder_id\)/);
  assert.match(view, /row\.representative_name_am/);
  assert.match(view, /row\.representative_name_en/);
  assert.match(view, /registerStatus\.value !== 'all'/);
  assert.match(view, /v-for="row in filteredRows"/);
  assert.match(view, /only to records currently loaded from the API|apply only to records currently loaded from the API/);
  const searchableBlock = view.match(/const searchable = \[[\s\S]*?\]\.join/);
  assert.ok(searchableBlock, 'searchable fields must be explicit');
  assert.doesNotMatch(searchableBlock[0], /identity/i);
  for (const status of ['draft', 'submitted', 'correction_requested', 'reviewed', 'approved', 'rejected', 'suspended', 'revoked', 'expired']) {
    assert.ok(view.includes(`<option value="${status}">`), `missing status filter: ${status}`);
  }
});


test('proxy register controls and result feedback are bilingual and accessible', () => {
  assert.match(view, /ፍለጋ \/ Search loaded records/);
  assert.match(view, /ሁኔታ \/ Status/);
  assert.match(view, /aria-live="polite"/);
  assert.match(view, /role="status"/);
  assert.match(view, /Clear filters/);
  assert.match(view, /registerSearch = ''; registerStatus = 'all'/);
  assert.match(view, /filteredRows\.length }} \/ {{ rows\.length }} የተጫኑ መዝገቦች/);
  assert.match(view, /not full-dataset search or server-side pagination/);
});


test('meeting assignment is restricted to the exact designated meeting and requires confirmation', () => {
  assert.match(view, /function confirmMeetingAssignment\(row: ProxyAuthorization\): void/);
  assert.match(view, /row\.appointment_scope_type !== 'meeting'/);
  assert.match(view, /String\(row\.appointment_scope_id\) !== meetingId\.value/);
  assert.match(view, /item\.meeting_kind === 'general_assembly' && item\.status === 'scheduled'/);
  assert.match(view, /window\.confirm\(/);
  assert.match(view, /Assign only to the designated General Assembly meeting/);
  assert.match(view, /election-scoped and cannot be assigned to a meeting/);
  assert.match(view, /@click="confirmMeetingAssignment\(row\)"/);
  assert.match(view, /String\(row\.appointment_scope_id\) !== meetingId/);
});

test('proxy register filters appointment scope and independent identity and document verification stages', () => {
  assert.match(view, /registerScope = ref<'all' \| 'meeting' \| 'election'>\('all'\)/);
  assert.match(view, /row\.appointment_scope_type !== registerScope\.value/);
  assert.match(view, /row\.identity_verification_status !== registerIdentityVerification\.value/);
  assert.match(view, /row\.document_verification_status !== registerDocumentVerification\.value/);
  assert.match(view, /Appointment scope/);
  assert.match(view, /Identity verification/);
  assert.match(view, /Document verification/);
  assert.match(view, /Filter loaded proxy authorizations by identity verification/);
  assert.match(view, /registerIdentityVerification = 'all'; registerDocumentVerification = 'all'/);
  assert.match(view, /not full-dataset search or server-side pagination/);
});


test('proxy register filters effective start dates inclusively and clear resets the date range', () => {
  assert.match(view, /registerEffectiveFrom = ref\(''\)/);
  assert.match(view, /registerEffectiveTo = ref\(''\)/);
  assert.match(view, /row\.effective_from < registerEffectiveFrom\.value/);
  assert.match(view, /row\.effective_from > registerEffectiveTo\.value/);
  assert.match(view, /type="date" aria-label="Filter proxy authorizations by effective start date from"/);
  assert.match(view, /type="date" aria-label="Filter proxy authorizations by effective start date to"/);
  assert.match(view, /registerEffectiveFrom = ''; registerEffectiveTo = ''/);
});


test('proxy register filters expiry dates inclusively and excludes records without an expiry when filtering', () => {
  assert.match(view, /registerExpiryFrom = ref\(''\)/);
  assert.match(view, /registerExpiryTo = ref\(''\)/);
  assert.match(view, /!row\.effective_until \|\| row\.effective_until < registerExpiryFrom\.value/);
  assert.match(view, /!row\.effective_until \|\| row\.effective_until > registerExpiryTo\.value/);
  assert.match(view, /type="date" aria-label="Filter proxy authorizations by expiry date from"/);
  assert.match(view, /type="date" aria-label="Filter proxy authorizations by expiry date to"/);
  assert.match(view, /registerExpiryFrom = ''; registerExpiryTo = ''/);
});

test('proxy register filters by the exact designated meeting or election ID without broadening appointment scope', () => {
  assert.match(view, /registerAppointmentId = ref\(''\)/);
  assert.match(view, /String\(row\.appointment_scope_id \?\? ''\) !== registerAppointmentId\.value/);
  assert.match(view, /Filter loaded proxy authorizations by exact meeting or election ID/);
  assert.match(view, /type="number" min="1" step="1"/);
  assert.match(view, /registerAppointmentId = ''/);
  assert.match(view, /registerScope\.value !== 'all'/);
});

test('proxy register filters general and limited authority scopes independently and clear resets the selection', () => {
  assert.match(view, /registerAuthorityScope = ref<'all' \| ProxyAuthorization\['authority_scope'\]>\('all'\)/);
  assert.match(view, /row\.authority_scope !== registerAuthorityScope\.value/);
  assert.match(view, /Filter loaded proxy authorizations by authority scope/);
  assert.match(view, /<option value="general">/);
  assert.match(view, /<option value="limited">/);
  assert.match(view, /registerAuthorityScope = 'all'/);
});


test('proxy register filters explicit permitted activities and clear resets the selection', () => {
  assert.match(view, /registerActivity = ref<'all' \| 'attend_meeting' \| 'vote'>\('all'\)/);
  assert.match(view, /activities\.includes\(registerActivity\.value\)/);
  assert.match(view, /catch \{ activities = \[\]; \}/);
  assert.match(view, /Filter loaded proxy authorizations by permitted activity/);
  assert.match(view, /<option value="attend_meeting">/);
  assert.match(view, /<option value="vote">/);
  assert.match(view, /registerActivity = 'all'/);
});


test('proxy register filters submission dates inclusively and excludes records without submitted_at only while filtering', () => {
  assert.ok(api.includes('readonly submitted_at: string | null'));
  assert.ok(view.includes("registerSubmittedFrom = ref('')"));
  assert.ok(view.includes("registerSubmittedTo = ref('')"));
  assert.ok(view.includes("row.submitted_at ? String(row.submitted_at).slice(0, 10) : ''"));
  assert.ok(view.includes('if (!submittedDate) return false'));
  assert.ok(view.includes('submittedDate < registerSubmittedFrom.value'));
  assert.ok(view.includes('submittedDate > registerSubmittedTo.value'));
  assert.ok(view.includes('type="date" aria-label="Filter proxy authorizations by submission date from"'));
  assert.ok(view.includes('type="date" aria-label="Filter proxy authorizations by submission date to"'));
  assert.ok(view.includes("registerSubmittedFrom = ''; registerSubmittedTo = ''"));
});


test('proxy audit history exposes only a non-empty string reason from a safely parsed event payload', () => {
  assert.match(view, /function proxyEventReason\(event: NonNullable<ProxyAuthorization\['events'\]>\[number\]\): string \| null/);
  assert.match(view, /try \{ payload = JSON\.parse\(payload\); \} catch \{ return null; \}/);
  assert.match(view, /if \(!payload \|\| typeof payload !== 'object' \|\| Array\.isArray\(payload\)\) return null/);
  assert.match(view, /const reason = \(payload as Record<string, unknown>\)\.reason/);
  assert.match(view, /typeof reason === 'string' && reason\.trim\(\) \? reason\.trim\(\) : null/);
  assert.match(view, /v-if="proxyEventReason\(event\)">Reason: \{\{ proxyEventReason\(event\) \}\}/);
});

test('proxy audit history formats valid event timestamps locally and preserves raw invalid values', () => {
  assert.match(view, /function formatProxyEventDate\(value: string\): string/);
  assert.match(view, /const timestamp = Date\.parse\(value\)/);
  assert.match(view, /if \(!Number\.isFinite\(timestamp\)\) return value/);
  assert.match(view, /new Intl\.DateTimeFormat\(undefined, \{/);
  assert.match(view, /dateStyle: 'medium'/);
  assert.match(view, /timeStyle: 'short'/);
  assert.match(view, /:datetime="event\.occurred_at">\{\{ formatProxyEventDate\(event\.occurred_at\) \}\}/);
});


test('proxy audit history labels system and numbered user actors without exposing extra identity data', () => {
  assert.match(view, /function formatProxyEventActor\(actorId: number \| null\): string/);
  assert.match(view, /actorId === null \? 'ስርዓት \/ System' : `ተጠቃሚ #\$\{actorId\} \/ User #\$\{actorId\}`/);
  assert.match(view, /formatProxyEventActor\(event\.actor_id\)/);
  assert.doesNotMatch(view, /event\.actor_(?:name|email|phone)/);
});

test('proxy audit history localizes known lifecycle statuses and preserves unknown values', () => {
  assert.match(view, /function formatProxyEventStatus\(value: string \| null\): string/);
  for (const [status, label] of [
    ['draft', 'ረቂቅ \/ Draft'],
    ['submitted', 'ቀርቧል \/ Submitted'],
    ['correction_requested', 'ማስተካከያ ተጠይቋል \/ Correction requested'],
    ['reviewed', 'ተገምግሟል \/ Reviewed'],
    ['approved', 'ጸድቋል \/ Approved'],
    ['rejected', 'ውድቅ ተደርጓል \/ Rejected'],
    ['suspended', 'ታግዷል \/ Suspended'],
    ['revoked', 'ተሰርዟል \/ Revoked'],
    ['expired', 'ጊዜው አብቅቷል \/ Expired'],
  ]) {
    assert.ok(view.includes(status + ':'));
    assert.ok(view.includes(label));
  }
  assert.match(view, /return labels\[value\] \?\? value/);
  assert.match(view, /formatProxyEventStatus\(event\.from_status\) \}\} → \{\{ formatProxyEventStatus\(event\.to_status\) \}\}/);
});


test('shareholder can resume an existing draft or correction request from the loaded record', () => {
  assert.match(view, /function hydrateDraftForm\(row: ProxyAuthorization\): void/);
  assert.match(view, /representative_shareholder_id: isShareholderRepresentative \? String\(row\.representative_shareholder_id\) : ''/);
  assert.ok(view.includes("effective_from: String(row.effective_from ?? '').slice(0, 10)"));
  assert.match(view, /hydrateDraftForm\(current\)/);
  assert.match(view, /\['draft', 'correction_requested'\]\.includes\(current\.status\)/);
});

test('shareholder draft validation checks identity, representative, exact appointment, scope and validity dates', () => {
  assert.match(view, /function validateDraftForm\(\): string\[\]/);
  for (const required of [
    'Principal shareholder identity is not verified',
    'Select a representative from the shareholder register',
    'A shareholder cannot appoint themselves',
    'Select a valid meeting or election',
    'Permitted activity must match the selected appointment scope',
    'Enter a valid effective-from date',
    'Expiry cannot be earlier than the effective-from date',
  ]) assert.ok(view.includes(required), `missing client validation: ${required}`);
  assert.match(view, /formErrors\.value = validateDraftForm\(\)/);
  assert.match(view, /if \(formErrors\.value\.length > 0\) return/);
  assert.match(view, /role="alert" aria-label="Form validation errors"/);
});

test('proxy draft form groups fields into representative, appointment-authority, and validity sections', () => {
  assert.ok(view.includes('Representative details'));
  assert.ok(view.includes('Appointment and authority'));
  assert.ok(view.includes('Validity and restrictions'));
});


test('shareholder submission requires a read-only preview and affirmative declaration', () => {
  assert.match(view, /function openSubmissionPreview\(\): void/);
  assert.match(view, /previewOpen\.value = true/);
  assert.match(view, /function submitAfterDeclaration\(authorizationId: number\): Promise<void>/);
  assert.match(view, /if \(!declarationConfirmed\.value\) return/);
  assert.match(view, /v-if="previewOpen" class="submission-preview" aria-label="Read-only proxy submission preview"/);
  assert.match(view, /Preview only — not submitted and not approved/);
  assert.match(view, /v-model="declarationConfirmed" type="checkbox"/);
  assert.match(view, /:disabled="saving \|\| !declarationConfirmed" @click="submitAfterDeclaration\(row\.id\)"/);
  assert.match(view, /Return to edit/);
});

test('submission preview presents appointment authority validity restrictions and attached evidence without mutating the draft', () => {
  for (const field of [
    'Principal shareholder', 'Representative', 'Appointment', 'Authority',
    'Permitted activity', 'Validity', 'Restrictions', 'Evidence',
  ]) assert.ok(view.includes(field), `missing preview field: ${field}`);
  assert.match(view, /@click="openSubmissionPreview"/);
  assert.doesNotMatch(view, /@click="openSubmissionPreview"[^>]*submitProxyAuthorization/);
});


test('submission receipt and tracking use only the successful API response', () => {
  assert.match(api, /readonly reference_code: string/);
  assert.match(api, /readonly submitted_at: string \| null/);
  assert.match(view, /const submissionReceipt = ref<ProxyAuthorization \| null>\(null\)/);
  assert.match(view, /const submitted = await submitProxyAuthorization\(authorizationId\)/);
  assert.match(view, /submitted\.id === authorizationId && submitted\.status === 'submitted'/);
  assert.match(view, /submissionReceipt\.reference_code/);
  assert.match(view, /submissionReceipt\.submitted_at \|\| 'Not returned by API'/);
  assert.match(view, /No version identifier was returned by the API/);
  assert.match(view, /not an official approval instrument/);
  assert.match(view, /function printSubmissionReceipt\(\): void/);
  assert.match(view, /@click="printSubmissionReceipt"/);
});

test('shareholder proxy dashboard summarizes only the currently loaded self-service records', () => {
  assert.match(view, /const shareholderDashboard = computed\(\(\) =>/);
  assert.match(view, /const counts: Record<ProxyAuthorization\['status'\], number>/);
  assert.match(view, /for \(const row of rows\.value\) counts\[row\.status\] \+= 1/);
  assert.match(view, /correctionRequested: counts\.correction_requested/);
  assert.match(view, /awaitingDecision: counts\.submitted \+ counts\.reviewed/);
  assert.match(view, /approved: counts\.approved/);
  assert.match(view, /closed: counts\.rejected \+ counts\.suspended \+ counts\.revoked \+ counts\.expired/);
  assert.match(view, /v-if="!reviewMode && shareholderId" class="shareholder-dashboard"/);
  assert.match(view, /My proxy dashboard/);
  assert.match(view, /up to 100/);
  assert.match(view, /not complete historical or company-wide totals/);
  assert.match(view, /shareholderDashboard\.total/);
  assert.match(view, /shareholderDashboard\.correctionRequested/);
  assert.match(view, /shareholderDashboard\.awaitingDecision/);
  assert.match(view, /shareholderDashboard\.approved/);
  assert.match(view, /shareholderDashboard\.closed/);
  assert.match(api, /listMyProxyAuthorizations\(\): Promise<readonly ProxyAuthorization\[\]>/);
  assert.match(view, /rows\.value = props\.reviewMode \? await listProxyAuthorizations\(\) : await listMyProxyAuthorizations\(\)/);
});


test('reviewer workspace exposes API-derived verification, correction, review and decision queues', () => {
  assert.match(view, /const reviewerQueues = computed\(\(\) =>/);
  assert.match(view, /verification: submitted\.filter/);
  assert.match(view, /row\.identity_verification_status !== 'verified' \|\| row\.document_verification_status !== 'verified'/);
  assert.match(view, /correctionResubmission: rows\.value\.filter\(\(row\) => row\.status === 'correction_requested'\)/);
  assert.match(view, /const correctionResubmitted = \(row: ProxyAuthorization\): boolean =>/);
  assert.match(view, /event\.from_status === 'correction_requested' && event\.to_status === 'submitted'/);
  assert.match(view, /correctionResubmitted: submitted\.filter\(correctionResubmitted\)/);
  assert.match(view, /Correction resubmitted/);
  assert.match(view, /Awaiting shareholder action/);
  assert.match(view, /Correction reason: \{\{ proxyOutcomeReason\(item\) \|\| 'Not returned by API' \}\}/);
  assert.match(view, /review: submitted\.filter/);
  assert.match(view, /row\.identity_verification_status === 'verified' && row\.document_verification_status === 'verified'/);
  assert.match(view, /decision: rows\.value\.filter\(\(row\) => row\.status === 'reviewed'\)/);
  assert.match(view, /v-if="reviewMode" class="reviewer-queues"/);
  assert.match(view, /ለግምገማ ዝግጁ \/ Review ready/);
  assert.match(view, /<h3>Reviewer controls<\/h3>/);
  assert.doesNotMatch(view, /Independent controls|Independent review completed|ገለልተኛ ግምገማ/);
  for (const queue of ['Verification pending', 'Correction resubmission', 'Review ready', 'Decision pending']) {
    assert.ok(view.includes(queue), `missing reviewer queue: ${queue}`);
  }
  assert.match(view, /up to 100 records/);
  assert.match(view, /not complete historical or company-wide totals/);
  assert.match(view, /proxySubmissionAge\(item\.submitted_at\)/);
  assert.match(view, /@click="selected\(item\)"/);
});


test('governance operations dashboard is reviewer-only and reconciles status and workload metrics from the loaded API records', () => {
  assert.match(view, /const governanceDashboard = computed\(\(\) =>/);
  assert.match(view, /for \(const row of rows\.value\) counts\[row\.status\] \+= 1/);
  for (const status of ['draft', 'submitted', 'correction_requested', 'reviewed', 'approved', 'rejected', 'suspended', 'revoked', 'expired']) {
    assert.ok(view.includes(`{{ governanceDashboard.${status} }}`), `missing status card: ${status}`);
  }
  for (const metric of ['verificationPending', 'correctionResubmission', 'correctionResubmitted', 'reviewReady', 'decisionPending']) {
    assert.ok(view.includes(metric), `missing governance workload metric: ${metric}`);
  }
  assert.match(view, /v-if="reviewMode" class="reviewer-queues"/);
  assert.match(view, /Governance operations/);
  assert.match(view, /up to 100 records/);
  assert.match(view, /not complete historical or company-wide totals/);
  assert.match(view, /aria-label="Governance proxy status distribution"/);
  assert.match(view, /function setReviewerStatusFilter\(status: 'all' \| ProxyAuthorization\['status'\]\): void/);
  assert.match(view, /if \(!props\.reviewMode\) return/);
  assert.match(view, /@click="setReviewerStatusFilter\('submitted'\)"/);
  assert.match(view, /@click="setReviewerStatusFilter\('correction_requested'\)"/);
  assert.match(view, /@click="setReviewerStatusFilter\('reviewed'\)"/);
  assert.match(view, /rows\.value = props\.reviewMode \? await listProxyAuthorizations\(\) : await listMyProxyAuthorizations\(\)/);
  assert.match(api, /listProxyAuthorizations\(shareholderId\?: number\): Promise<readonly ProxyAuthorization\[\]>/);
  assert.match(workspaceRoutes, /governance\/proxies/);
  assert.match(workspaceRoutes, /governance\.proxy\.view/);
});


test('review actions remain state-gated and require completed identity and document verification', () => {
  assert.match(view, /row\.status !== 'submitted' \|\| row\.identity_verification_status === 'verified'/);
  assert.match(view, /row\.status !== 'submitted' \|\| row\.identity_verification_status === 'failed'/);
  assert.match(view, /row\.status !== 'submitted' \|\| row\.identity_verification_status !== 'verified' \|\| row\.document_verification_status !== 'verified' \|\| !reason\.trim\(\)/);
  assert.match(view, /row\.status !== 'reviewed' \|\| !reason\.trim\(\)/);
  assert.match(api, /verifyProxyIdentity\(id: number, decision: 'verified' \| 'failed', note\?: string\)/);
  assert.match(api, /verifyProxyDocuments\(id: number, documentId: number, decision: 'verified' \| 'failed', note\?: string\)/);
  assert.match(api, /reviewProxyAuthorization\(id: number, decision: 'reviewed' \| 'correction_requested', reason: string\)/);
  assert.match(api, /decideProxyAuthorization\(id: number, decision: 'approved' \| 'rejected', reason: string\)/);
});


test('decision summaries and shareholder notices use only API status, reasons and audit timestamps', () => {
  assert.match(view, /function proxyOutcomeEvent\(row: ProxyAuthorization\)/);
  assert.match(view, /event\.to_status === row\.status/);
  assert.match(view, /function proxyOutcomeReason\(row: ProxyAuthorization\): string \| null/);
  assert.match(view, /row\.decision_reason\?\.trim\(\)/);
  assert.match(view, /function proxyOutcomeDate\(row: ProxyAuthorization\): string \| null/);
  assert.match(view, /proxyOutcomeEvent\(row\)\?\.occurred_at/);
  assert.match(view, /v-if="\['approved', 'rejected'\]\.includes\(row\.status\)" class="decision-notice section-block"/);
  assert.match(view, /row\.status === 'approved' \? 'ጸድቋል \/ Approved' : 'ውድቅ ተደርጓል \/ Rejected'/);
  assert.match(view, /Decision reason:/);
  assert.match(view, /Decision date:/);
  assert.match(view, /Not returned by API/);
  assert.match(view, /decision-summary-fields/);
  assert.match(view, /Shareholder record/);
  assert.match(view, /Representative/);
  assert.match(view, /Appointment scope/);
  assert.match(view, /Authority scope/);
  assert.match(view, /Permitted activities/);
  assert.match(view, /Validity/);
  assert.match(view, /row\.restrictions/);
  assert.match(view, /does not replace corporate legal certification, a signature or a seal/);
  assert.match(view, /function printDecisionNotice\(\): void/);
  assert.match(view, /@click="printDecisionNotice"/);
  assert.match(view, /\.proxy-workspace:has\(\.decision-notice\)/);
  assert.match(view, /v-else-if="\['correction_requested', 'suspended', 'revoked'\]\.includes\(row\.status\)"/);
  assert.match(view, /proxyOutcomeReason\(row\)/);
  assert.match(api, /readonly decision_reason: string \| null/);
  assert.match(api, /readonly occurred_at: string/);
});


test('proxy evidence preview uses only the existing private authorized download and a strict inline MIME allowlist', () => {
  assert.match(api, /export function downloadProxyDocument\(authorizationId: number, documentId: number\): Promise<Blob>/);
  assert.match(api, /api\.download\(\`\/api\/governance\/proxy-authorizations\/\$\{authorizationId\}\/documents\/\$\{documentId\}\/download\`\)/);
  assert.match(view, /async function supportedEvidencePreviewType\(blob: Blob\): Promise<EvidencePreview\['mimeType'\] \| null>/);
  for (const mimeType of ['application/pdf', 'image/jpeg', 'image/png']) {
    assert.ok(view.includes("'" + mimeType + "'"), `missing supported preview MIME type: ${mimeType}`);
  }
  assert.match(view, /blob\.type\.split\(';', 1\)\[0\]/);
  assert.ok(view.includes("if (mimeType !== 'application/pdf' && mimeType !== 'image/jpeg' && mimeType !== 'image/png') return null"));
  assert.match(view, /async function previewEvidence\(authorizationId: number, documentId: number, fileName\?: string \| null\)/);
  assert.match(view, /const blob = await downloadProxyDocument\(authorizationId, documentId\)/);
  assert.match(view, /blob\.size === 0/);
  assert.match(view, /Inline preview is unavailable for this file type/);
  assert.match(view, /downloadEvidenceBlob\(blob, documentId, fileName\)/);
  assert.match(view, /Retrieved through the existing private, authorized evidence endpoint/);
  assert.doesNotMatch(view, /\/api\/.*(?:preview|public).*document/);
});

test('proxy evidence preview creates temporary object URLs and revokes them on close, replacement and unmount', () => {
  assert.match(view, /const evidencePreview = ref<EvidencePreview \| null>\(null\)/);
  assert.match(view, /URL\.createObjectURL\(blob\)/);
  assert.match(view, /function closeEvidencePreview\(\): void/);
  assert.match(view, /if \(current\) URL\.revokeObjectURL\(current\.url\)/);
  assert.match(view, /closeEvidencePreview\(\);\s*evidencePreview\.value = \{/);
  assert.match(view, /onUnmounted\(\(\) => \{[\s\S]*closeEvidencePreview\(\);/);
  assert.match(view, /window\.setTimeout\(\(\) => URL\.revokeObjectURL\(objectUrl\), 1000\)/);
  assert.ok(view.includes('role="dialog" aria-modal="true" aria-labelledby="private-evidence-preview-title" @keydown.esc="closeEvidencePreview"'));
  assert.match(view, /@click="closeEvidencePreview"/);
});

test('proxy evidence preview renders PDF or raster image only and preserves private download fallback', () => {
  assert.match(view, /v-if="evidencePreview\.mimeType === 'application\/pdf'"/);
  assert.match(view, /title="PDF evidence preview"/);
  assert.match(view, /v-else[\s\S]*:src="evidencePreview\.url"/);
  assert.match(view, /<button type="button" :disabled="saving" @click="previewEvidence\(row\.id, document\.id, document\.original_name\)">Preview evidence<\/button>/);
  assert.match(view, /@click="downloadEvidence\(row\.id, document\.id, document\.original_name\)">Download private evidence/);
  assert.match(view, /Could not retrieve private evidence/);
});


test('proxy evidence inline preview verifies file signatures to prevent MIME spoofing', () => {
  assert.match(view, /const signature = new Uint8Array\(await blob\.slice\(0, 8\)\.arrayBuffer\(\)\)/);
  assert.match(view, /signature\[0\] === 0x25[\s\S]*signature\[4\] === 0x2d/);
  assert.match(view, /signature\[0\] === 0xff[\s\S]*signature\[2\] === 0xff/);
  assert.match(view, /signature\[0\] === 0x89[\s\S]*signature\[7\] === 0x0a/);
  assert.match(view, /return matchesSignature \? mimeType : null/);
  assert.match(view, /const mimeType = await supportedEvidencePreviewType\(blob\)/);
});

test('proxy evidence preview dialog is keyboard-dismissible and programmatically labelled', () => {
  assert.match(view, /role="dialog" aria-modal="true" aria-labelledby="private-evidence-preview-title" @keydown\.esc="closeEvidencePreview"/);
  assert.match(view, /id="private-evidence-preview-title"/);
  assert.match(view, /aria-label="Close evidence preview" autofocus/);
});
