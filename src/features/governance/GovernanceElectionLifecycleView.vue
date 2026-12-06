<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import PageTitle from '@/layouts/AppShell/PageTitle';
import PageHeader from '@/components/patterns/PageHeader';
import { useAuthStore } from '@/stores/auth';
import {
  acceptElectorate,
  approveElectionTally,
  captureSourceSnapshot,
  castAnonymousBallot,
  issueElectionCredential,
  listSourceSnapshots,
  prepareElectorateAcceptance,
  reconcileSourceSnapshot,
  reserveElectionEntitlement,
  reserveElectionProxyEntitlement,
  certifyElectionResult,
  confirmBallotBoxClosure,
  getBallotBox,
  getCertifiedElectionResult,
  listElectionTallies,
  listElections,
  openBallotBox,
  prepareElectionRecount,
  prepareElectionTally,
  proposeBallotBoxClosure,
  transferBallotBoxCustody,
} from './election-api';
import type {
  BallotBoxDetail,
  SourceSnapshot,
  BallotReconciliation,
  CertifiedElectionResult,
  ElectionRecord,
  TallyRecord,
} from './election-api';

const appName = import.meta.env.VITE_APP_NAME ?? 'ዓርና';
const auth = useAuthStore();
const elections = ref<readonly ElectionRecord[]>([]);
const sourceSnapshots = ref<readonly SourceSnapshot[]>([]);
const selectedSnapshotId = ref<number | null>(null);
const acceptanceId = ref('');
const acceptanceState = ref('');
const entitlementClaimId = ref('');
const credentialSecret = ref('');
const ballotReceipt = ref('');
const selectedElectionId = ref<number | null>(null);
const boxDetail = ref<BallotBoxDetail | null>(null);
const tallies = ref<readonly TallyRecord[]>([]);
const certifiedResult = ref<CertifiedElectionResult | null>(null);
const loading = ref(false);
const submitting = ref(false);
const errorMessage = ref('');
const successMessage = ref('');

const canViewRegister = computed(() => auth.hasPermission('governance.election.register.view'));
const canPrepareSnapshot = computed(() => auth.hasPermission('governance.election.register.prepare'));
const canReconcileSnapshot = computed(() => auth.hasPermission('governance.election.register.reconcile'));
const canPrepareAcceptance = computed(() => auth.hasPermission('governance.election.register.accept.prepare'));
const canReviewAcceptance = computed(() => auth.hasPermission('governance.election.register.accept.review'));
const canReserveEntitlement = computed(() => auth.hasPermission('governance.election.entitlement.manage'));
const canReserveProxyEntitlement = computed(() => auth.hasPermission('governance.election.proxy.manage'));
const canIssueCredential = computed(() => auth.hasPermission('governance.election.ballot.credential.issue'));
const canCastBallot = computed(() => auth.hasPermission('governance.election.ballot.cast'));
const canViewTallies = computed(() => auth.hasPermission('governance.election.tally.view'));
const canManageBox = computed(() => auth.hasPermission('governance.election.ballot.box.manage'));
const canCloseBox = computed(() => auth.hasPermission('governance.election.ballot.box.close'));
const canPrepareTally = computed(() => auth.hasPermission('governance.election.tally.prepare'));
const canApproveTally = computed(() => auth.hasPermission('governance.election.tally.approve'));
const canRecount = computed(() => auth.hasPermission('governance.election.tally.recount'));
const canCertify = computed(() => auth.hasPermission('governance.election.results.certify'));
const box = computed(() => boxDetail.value?.box ?? null);
const latestTally = computed(() => [...tallies.value].sort((a, b) => b.revision - a.revision)[0] ?? null);
const currentCustodian = computed(() => box.value?.current_custodian_user_id === auth.userId);
const closureCountFields = ['issued', 'cast', 'spoiled', 'unused', 'returned'] as const;
const reconciliationFields = ['issued', 'cast', 'spoiled', 'unused', 'returned', 'valid', 'invalid', 'challenged'] as const;
const canConfirmClosure = computed(() =>
  box.value?.state === 'closure_pending'
  && canCloseBox.value
  && box.value.closure_proposed_by !== auth.userId,
);
const canCertifyLatest = computed(() =>
  Boolean(latestTally.value?.state === 'approved'
    && canCertify.value
    && latestTally.value.prepared_by !== auth.userId
    && latestTally.value.approved_by !== auth.userId),
);

const sourceRecordDateTime = ref(new Date().toISOString().slice(0, 16));
const snapshotReconciliationReason = ref('');
const legalEvidenceTypes = [
  { key: 'adopted_resolution', label: 'Adopted resolution / የጸደቀ ውሳኔ' },
  { key: 'legal_opinion', label: 'Legal opinion / የሕግ አስተያየት' },
  { key: 'operative_constitution', label: 'Operative constitution / ወቅታዊ መተዳደሪያ ደንብ' },
  { key: 'voting_rules', label: 'Voting rules / የድምፅ መስጫ ደንቦች' },
] as const;
const legalEvidenceInputs = ref({
  adopted_resolution: { file_id: '', sha256: '' },
  legal_opinion: { file_id: '', sha256: '' },
  operative_constitution: { file_id: '', sha256: '' },
  voting_rules: { file_id: '', sha256: '' },
});
const acceptanceReason = ref('');
const entitlementShareholderId = ref('');
const proxyAuthorizationId = ref('');
const entitlementChannel = ref<'personal' | 'physical'>('personal');
const ballotCredentialInput = ref('');
const ballotChoiceJson = ref('[\n  { "candidate_id": 1, "rank": 1 }\n]');
const sourceSnapshotNotice = 'A source snapshot is technical evidence only; it does not itself constitute an accepted electorate.';
const openingCustodianId = ref(String(auth.userId ?? ''));
const openingSeal = ref('');
const transferToUserId = ref('');
const transferSeal = ref('');
const closureReason = ref('');
const closureCounts = ref({ issued: 0, cast: 0, spoiled: 0, unused: 0, returned: 0 });
const confirmationReason = ref('');
const reconciliation = ref<BallotReconciliation>({
  issued: 0, cast: 0, spoiled: 0, unused: 0, returned: 0, valid: 0, invalid: 0, challenged: 0,
});
const candidateTalliesJson = ref('[\n  { "candidate_id": 1, "votes": 0, "voting_weight": "0.00" }\n]');
const tallySheetReference = ref('');
const tellerSignatureReference = ref('');
const tallyReason = ref('');
const approvalReason = ref('');
const recountReason = ref('');
const certificationEvidenceReference = ref('');
const certificationReason = ref('');


const forbiddenBallotChoiceKeys = new Set([
  'shareholder_id', 'user_id', 'person_id', 'voter_id', 'proxy_authorization_id',
  'entitlement_claim_id', 'credential_id', 'email', 'phone', 'full_name', 'name',
]);
function containsIdentityField(value: unknown): boolean {
  if (Array.isArray(value)) return value.some(containsIdentityField);
  if (value !== null && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>).some(([key, nested]) =>
      forbiddenBallotChoiceKeys.has(key.toLowerCase()) || containsIdentityField(nested),
    );
  }
  return false;
}

function displayTitle(election: ElectionRecord): string {
  return election.title_am || election.title_en || election.code;
}

function clearMessages(): void {
  errorMessage.value = '';
  successMessage.value = '';
}

async function loadElections(): Promise<void> {
  loading.value = true;
  errorMessage.value = '';
  try {
    const page = await listElections();
    elections.value = page.data;
    if (selectedElectionId.value === null && page.data.length > 0) {
      selectedElectionId.value = page.data[0].id;
    }
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'Unable to load elections.';
  } finally {
    loading.value = false;
  }
}

async function loadSelectedElection(): Promise<void> {
  if (selectedElectionId.value === null) {
    boxDetail.value = null;
    sourceSnapshots.value = [];
    selectedSnapshotId.value = null;
    tallies.value = [];
    certifiedResult.value = null;
    return;
  }
  loading.value = true;
  errorMessage.value = '';
  try {
    const [boxResult, tallyResult, result, snapshotsResult] = await Promise.all([
      getBallotBox(selectedElectionId.value).catch(() => null),
      canViewTallies.value ? listElectionTallies(selectedElectionId.value) : Promise.resolve([]),
      canViewTallies.value ? getCertifiedElectionResult(selectedElectionId.value).catch(() => null) : Promise.resolve(null),
      canViewRegister.value ? listSourceSnapshots(selectedElectionId.value).catch(() => []) : Promise.resolve([]),
    ]);
    boxDetail.value = boxResult;
    tallies.value = tallyResult;
    certifiedResult.value = result;
    sourceSnapshots.value = snapshotsResult;
    if (selectedSnapshotId.value === null && snapshotsResult.length > 0) selectedSnapshotId.value = snapshotsResult[0].id;
    if (selectedSnapshotId.value !== null && !snapshotsResult.some(item => item.id === selectedSnapshotId.value)) {
      selectedSnapshotId.value = snapshotsResult[0]?.id ?? null;
    }
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'Unable to load election lifecycle records.';
  } finally {
    loading.value = false;
  }
}

async function perform(action: () => Promise<unknown>, message: string): Promise<void> {
  clearMessages();
  submitting.value = true;
  try {
    await action();
    successMessage.value = message;
    await loadSelectedElection();
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'The requested action was not accepted.';
  } finally {
    submitting.value = false;
  }
}


async function handleCaptureSnapshot(): Promise<void> {
  if (selectedElectionId.value === null) return;
  await perform(async () => {
    const snapshot = await captureSourceSnapshot(selectedElectionId.value!, sourceRecordDateTime.value);
    selectedSnapshotId.value = snapshot.id;
  }, 'Immutable shareholder source snapshot captured. Reconciliation is still required.');
}
async function handleReconcileSnapshot(): Promise<void> {
  if (selectedElectionId.value === null || selectedSnapshotId.value === null) return;
  await perform(() => reconcileSourceSnapshot(selectedElectionId.value!, selectedSnapshotId.value!, snapshotReconciliationReason.value),
    'Snapshot reconciliation submitted. Verify the recorded result and reviewer independence.');
}
async function handlePrepareAcceptance(): Promise<void> {
  if (selectedElectionId.value === null || selectedSnapshotId.value === null) return;
  const legalEvidence = legalEvidenceTypes.map(({ key }) => ({
    type: key, file_id: Number(legalEvidenceInputs.value[key].file_id),
    sha256: legalEvidenceInputs.value[key].sha256.trim().toLowerCase(),
  }));
  if (legalEvidence.some(item => !Number.isInteger(item.file_id) || item.file_id < 1 || !/^[a-f0-9]{64}$/.test(item.sha256))) {
    errorMessage.value = 'Enter a published tenant-owned file ID and exact SHA-256 digest for all four legal documents.';
    return;
  }
  await perform(async () => {
    const acceptance = await prepareElectorateAcceptance(selectedElectionId.value!, { snapshot_id: selectedSnapshotId.value!, legal_evidence: legalEvidence });
    acceptanceId.value = String(acceptance.id);
    acceptanceState.value = acceptance.state;
  }, 'Electorate acceptance submitted for independent legal review.');
}
async function handleAcceptElectorate(): Promise<void> {
  if (selectedElectionId.value === null) return;
  const id = Number(acceptanceId.value);
  if (!Number.isInteger(id) || id < 1) { errorMessage.value = 'Enter the acceptance record ID returned by preparation.'; return; }
  await perform(async () => {
    const accepted = await acceptElectorate(selectedElectionId.value!, id, acceptanceReason.value);
    acceptanceState.value = accepted.state;
  }, 'Electorate independently accepted. Credential issuance remains subject to current entitlement and authority checks.');
}
async function handleReserveEntitlement(): Promise<void> {
  if (selectedElectionId.value === null) return;
  const shareholderId = Number(entitlementShareholderId.value);
  if (!Number.isInteger(shareholderId) || shareholderId < 1) { errorMessage.value = 'Enter a valid shareholder ID from the accepted electorate.'; return; }
  await perform(async () => {
    const reservation = await reserveElectionEntitlement(selectedElectionId.value!, shareholderId, entitlementChannel.value);
    if (!reservation.eligible || !reservation.claim_id) throw new Error((reservation.reasons ?? ['Entitlement reservation blocked.']).join(' '));
    entitlementClaimId.value = String(reservation.claim_id);
  }, 'Voting entitlement reserved. No ballot credential has been issued yet.');
}

async function handleReserveProxyEntitlement(): Promise<void> {
  if (selectedElectionId.value === null) return;
  const authorizationId = Number(proxyAuthorizationId.value);
  if (!Number.isInteger(authorizationId) || authorizationId < 1) {
    errorMessage.value = 'Enter a valid independently approved proxy authorization ID.';
    return;
  }
  await perform(async () => {
    const reservation = await reserveElectionProxyEntitlement(selectedElectionId.value!, authorizationId);
    if (!reservation.eligible || !reservation.claim_id) {
      throw new Error((reservation.reasons ?? ['Proxy entitlement reservation was blocked.']).join(' '));
    }
    entitlementClaimId.value = String(reservation.claim_id);
    if (reservation.activation_eligible === false) {
      successMessage.value = 'Proxy entitlement reserved, but ballot activation remains blocked: ' + (reservation.activation_reasons ?? []).join(' ');
    }
  }, 'Proxy voting entitlement reserved. Credential issuance still requires the accepted current electorate and verified authority.');
}

async function handleIssueCredential(): Promise<void> {
  if (selectedElectionId.value === null) return;
  const claimId = Number(entitlementClaimId.value);
  if (!Number.isInteger(claimId) || claimId < 1) { errorMessage.value = 'Enter a valid reserved entitlement claim ID.'; return; }
  await perform(async () => {
    const issued = await issueElectionCredential(selectedElectionId.value!, claimId);
    credentialSecret.value = issued.credential;
    ballotCredentialInput.value = issued.credential;
    ballotReceipt.value = '';
  }, 'One-time synthetic credential issued. Copy it securely; it is not persisted by this App.');
}
async function handleCastBallot(): Promise<void> {
  if (selectedElectionId.value === null) return;
  let choice: unknown;
  try { choice = JSON.parse(ballotChoiceJson.value); } catch { errorMessage.value = 'Ballot choice must be valid JSON.'; return; }
  if (!Array.isArray(choice) || choice.length === 0) { errorMessage.value = 'Ballot choice must be a non-empty JSON array.'; return; }
  if (containsIdentityField(choice)) {
    errorMessage.value = 'Ballot choices cannot contain shareholder, voter, user, proxy, entitlement, credential or contact identifiers.';
    return;
  }
  await perform(async () => {
    const result = await castAnonymousBallot(selectedElectionId.value!, ballotCredentialInput.value.trim(), choice);
    ballotReceipt.value = result.receipt;
    ballotCredentialInput.value = '';
    credentialSecret.value = '';
  }, 'Synthetic ballot accepted. The one-time credential has been cleared from this App view.');
}

async function handleOpenBox(): Promise<void> {
  if (selectedElectionId.value === null) return;
  const custodianId = Number(openingCustodianId.value);
  if (!Number.isInteger(custodianId) || custodianId < 1) {
    errorMessage.value = 'Enter the authenticated custodian user ID.';
    return;
  }
  await perform(() => openBallotBox(selectedElectionId.value!, {
    custodian_user_id: custodianId,
    seal_reference: openingSeal.value,
  }), 'Synthetic ballot box opened and custody recorded.');
}

async function handleTransferCustody(): Promise<void> {
  if (selectedElectionId.value === null || !box.value) return;
  await perform(() => transferBallotBoxCustody(selectedElectionId.value!, {
    from_custodian_user_id: box.value!.current_custodian_user_id,
    to_custodian_user_id: Number(transferToUserId.value),
    seal_reference: transferSeal.value,
  }), 'Custody transfer recorded.');
}

async function handleProposeClosure(): Promise<void> {
  if (selectedElectionId.value === null) return;
  await perform(() => proposeBallotBoxClosure(selectedElectionId.value!, {
    counts: closureCounts.value,
    reason: closureReason.value,
  }), 'Ballot-box closure submitted for independent confirmation.');
}

async function handleConfirmClosure(): Promise<void> {
  if (selectedElectionId.value === null) return;
  await perform(() => confirmBallotBoxClosure(selectedElectionId.value!, confirmationReason.value),
    'Ballot-box closure independently confirmed.');
}

function parseCandidateTallies(): readonly { candidate_id: number; votes: number; voting_weight: string }[] {
  const parsed: unknown = JSON.parse(candidateTalliesJson.value);
  if (!Array.isArray(parsed)) throw new Error('Candidate tally input must be a JSON array.');
  return parsed as readonly { candidate_id: number; votes: number; voting_weight: string }[];
}

async function handlePrepareTally(): Promise<void> {
  if (selectedElectionId.value === null) return;
  let rows;
  try { rows = parseCandidateTallies(); } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'Invalid candidate tally JSON.';
    return;
  }
  await perform(() => prepareElectionTally(selectedElectionId.value!, {
    reconciliation: reconciliation.value,
    candidate_tallies: rows,
    tally_sheet_reference: tallySheetReference.value,
    teller_signature_reference: tellerSignatureReference.value,
    reason: tallyReason.value,
  }), 'Tally submitted for independent review.');
}

async function handleApproveTally(record: TallyRecord): Promise<void> {
  if (selectedElectionId.value === null) return;
  await perform(() => approveElectionTally(selectedElectionId.value!, record.id, approvalReason.value),
    'Tally independently approved.');
}

async function handleRecount(record: TallyRecord): Promise<void> {
  if (selectedElectionId.value === null) return;
  let rows;
  try { rows = parseCandidateTallies(); } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'Invalid recount JSON.';
    return;
  }
  await perform(() => prepareElectionRecount(selectedElectionId.value!, record.id, {
    reconciliation: reconciliation.value,
    candidate_tallies: rows,
    tally_sheet_reference: tallySheetReference.value,
    teller_signature_reference: tellerSignatureReference.value,
    reason: recountReason.value,
  }), 'Linked recount submitted for independent review.');
}

async function handleCertify(): Promise<void> {
  if (selectedElectionId.value === null || !latestTally.value) return;
  await perform(async () => {
    await certifyElectionResult(selectedElectionId.value!, {
      tally_record_id: latestTally.value!.id,
      evidence_reference: certificationEvidenceReference.value,
      reason: certificationReason.value,
    });
    certifiedResult.value = await getCertifiedElectionResult(selectedElectionId.value!);
  }, 'Synthetic aggregate result certified.');
}

watch(selectedElectionId, () => { void loadSelectedElection(); });
onMounted(() => { void loadElections(); });
</script>

<template>
  <PageTitle title="የምርጫ የሕይወት ዑደት / Election lifecycle" :suffix="appName" />

  <main class="election-lifecycle" data-testid="governance-election-lifecycle">
    <PageHeader
      title="የምርጫ አስተዳደር / Election operations"
      description="የድምፅ መስጫ ሳጥን ጥበቃ፣ ቆጠራ፣ ድጋሚ ቆጠራ እና የሙከራ ውጤት ማረጋገጫ።"
    />

    <aside class="election-lifecycle__synthetic" role="note">
      <strong>SYNTHETIC ELECTION — NOT FOR PRODUCTION</strong>
      <span>የሙከራ መዝገቦች ብቻ። ይህ ማያ ገጽ ሕጋዊ የምርጫ ፈቃድ ወይም የእውነተኛ ውጤት ማረጋገጫ አይደለም።</span>
    </aside>

    <p v-if="errorMessage" class="election-lifecycle__message election-lifecycle__message--error" role="alert">{{ errorMessage }}</p>
    <p v-if="successMessage" class="election-lifecycle__message election-lifecycle__message--success" role="status">{{ successMessage }}</p>

    <section class="election-lifecycle__panel">
      <label for="election-select">ምርጫ / Election</label>
      <select id="election-select" v-model.number="selectedElectionId" :disabled="loading || elections.length === 0">
        <option :value="null" disabled>ምርጫ ይምረጡ / Select election</option>
        <option v-for="election in elections" :key="election.id" :value="election.id">
          {{ displayTitle(election) }} · {{ election.code }} · {{ election.status }}
        </option>
      </select>
      <p v-if="elections.length === 0 && !loading">ምርጫ አልተገኘም / No elections are available in this tenant.</p>
      <button type="button" class="election-lifecycle__button election-lifecycle__button--secondary" :disabled="loading" @click="loadElections">
        እንደገና አምጣ / Refresh elections
      </button>
    </section>

    <template v-if="selectedElectionId !== null">

      <section class="election-lifecycle__panel" aria-labelledby="electorate-heading" data-testid="governance-electorate-journey">
        <h2 id="electorate-heading">0. የመራጮች ምንጭ እና ሕጋዊ ተቀባይነት / Electorate source and legal acceptance</h2>
        <p>{{ sourceSnapshotNotice }}</p>
        <form v-if="canPrepareSnapshot" class="election-lifecycle__form" @submit.prevent="handleCaptureSnapshot">
          <h3>Capture immutable shareholder snapshot / የአክሲዮን ባለቤቶች ምንጭ ቅጽበታዊ መዝገብ</h3>
          <label>Record-date cutoff<input v-model="sourceRecordDateTime" type="datetime-local" required /></label>
          <button class="election-lifecycle__button" type="submit" :disabled="submitting">Capture snapshot</button>
        </form>
        <div v-if="canViewRegister" class="election-lifecycle__form">
          <h3>Source snapshots / የምንጭ ቅጽበታዊ መዝገቦች</h3>
          <label>Snapshot<select v-model.number="selectedSnapshotId">
            <option :value="null" disabled>Select a captured snapshot</option>
            <option v-for="snapshot in sourceSnapshots" :key="snapshot.id" :value="snapshot.id">#{{ snapshot.id }} · v{{ snapshot.version }} · {{ snapshot.electorate_state }} · {{ snapshot.source_digest.slice(0, 12) }}</option>
          </select></label>
          <p v-if="sourceSnapshots.length === 0">No source snapshots are available for this election.</p>
          <article v-for="snapshot in sourceSnapshots.filter(item => item.id === selectedSnapshotId)" :key="snapshot.id" class="election-lifecycle__record">
            <p>Snapshot #{{ snapshot.id }} · {{ snapshot.snapshot_state }} · electorate {{ snapshot.electorate_state }}</p>
            <p>Prepared by #{{ snapshot.prepared_by }} · source digest <code>{{ snapshot.source_digest }}</code></p>
            <p v-for="entry in snapshot.reconciliations ?? []" :key="entry.id">Reconciliation #{{ entry.id }} · {{ entry.result }} · reviewer #{{ entry.reconciled_by }}</p>
          </article>
          <form v-if="canReconcileSnapshot && selectedSnapshotId !== null" class="election-lifecycle__form" @submit.prevent="handleReconcileSnapshot">
            <label>Independent reconciliation reason<input v-model="snapshotReconciliationReason" minlength="10" maxlength="2000" required /></label>
            <button class="election-lifecycle__button" type="submit" :disabled="submitting">Reconcile source snapshot</button>
          </form>
        </div>
        <form v-if="canPrepareAcceptance && selectedSnapshotId !== null" class="election-lifecycle__form" @submit.prevent="handlePrepareAcceptance">
          <h3>Submit legal electorate evidence / የሕጋዊ መራጮች ማስረጃ ማቅረብ</h3>
          <p>All four documents must already be published in tenant File Management. The API verifies each stored file's SHA-256 bytes.</p>
          <div v-for="evidence in legalEvidenceTypes" :key="evidence.key" class="election-lifecycle__record">
            <strong>{{ evidence.label }}</strong>
            <label>Published file ID<input v-model="legalEvidenceInputs[evidence.key].file_id" type="number" min="1" required /></label>
            <label>Exact SHA-256 digest<input v-model="legalEvidenceInputs[evidence.key].sha256" minlength="64" maxlength="64" pattern="[a-fA-F0-9]{64}" required /></label>
          </div>
          <button class="election-lifecycle__button" type="submit" :disabled="submitting">Submit for independent acceptance</button>
        </form>
        <form v-if="canReviewAcceptance" class="election-lifecycle__form" @submit.prevent="handleAcceptElectorate">
          <h3>Independent acceptance review / ገለልተኛ የመራጮች ማጽደቅ</h3>
          <label>Acceptance record ID<input v-model="acceptanceId" type="number" min="1" required /></label>
          <label>Review decision reason<input v-model="acceptanceReason" minlength="20" maxlength="2000" required /></label>
          <button class="election-lifecycle__button" type="submit" :disabled="submitting">Accept electorate</button>
          <small>Must differ from both the snapshot preparer and independent source reconciler. The API enforces this.</small>
        </form>
        <p v-if="acceptanceState">Last acceptance action: {{ acceptanceState }} · record #{{ acceptanceId || '—' }}</p>
      </section>

      <section class="election-lifecycle__panel" aria-labelledby="voting-heading" data-testid="governance-anonymous-voting-journey">
        <h2 id="voting-heading">0.1 የድምፅ መስጫ መብት እና ሚስጥራዊ ድምፅ / Entitlement and anonymous ballot</h2>
        <p>Only an accepted electorate and verified authority permit credential issuance. A reserved entitlement must belong to that snapshot. The ballot request contains only a one-time credential and choice payload.</p>
        <form v-if="canReserveEntitlement" class="election-lifecycle__form" @submit.prevent="handleReserveEntitlement">
          <h3>Reserve one voting channel / አንድ የድምፅ መስጫ መንገድ ማስያዝ</h3>
          <label>Shareholder ID from accepted electorate<input v-model="entitlementShareholderId" type="number" min="1" required /></label>
          <label>Voting channel<select v-model="entitlementChannel"><option value="personal">Personal / በግል</option><option value="physical">Physical / በአካል</option></select></label>
          <button class="election-lifecycle__button" type="submit" :disabled="submitting">Reserve entitlement</button>
        </form>
        <form v-if="canReserveProxyEntitlement" class="election-lifecycle__form" @submit.prevent="handleReserveProxyEntitlement">
          <h3>Reserve approved proxy entitlement / የጸደቀ ውክልና መብት ማስያዝ</h3>
          <label>Approved election-scoped proxy authorization ID<input v-model="proxyAuthorizationId" type="number" min="1" required /></label>
          <button class="election-lifecycle__button" type="submit" :disabled="submitting">Reserve proxy entitlement</button>
          <small>The API verifies approval, election scope, explicit voting authority and the current accepted electorate before credential issuance.</small>
        </form>
        <form v-if="canIssueCredential" class="election-lifecycle__form" @submit.prevent="handleIssueCredential">
          <h3>Issue one-time synthetic credential / አንድ ጊዜ የሚሠራ የሙከራ መለያ</h3>
          <label>Reserved entitlement claim ID<input v-model="entitlementClaimId" type="number" min="1" required /></label>
          <button class="election-lifecycle__button" type="submit" :disabled="submitting">Issue credential once</button>
          <p v-if="credentialSecret" role="alert">Credential shown once — copy securely. Held only in page memory; cleared after casting or reload.</p>
          <code v-if="credentialSecret" class="election-lifecycle__secret">{{ credentialSecret }}</code>
        </form>
        <form v-if="canCastBallot" class="election-lifecycle__form" @submit.prevent="handleCastBallot">
          <h3>Cast anonymous synthetic ballot / ማንነትን ሳያካትት ድምፅ መስጠት</h3>
          <label>One-time credential<input v-model="ballotCredentialInput" type="password" minlength="64" maxlength="64" autocomplete="off" required /></label>
          <label>Choice payload (JSON array)<textarea v-model="ballotChoiceJson" rows="5" required /></label>
          <button class="election-lifecycle__button" type="submit" :disabled="submitting">Cast ballot</button>
          <small>Do not include shareholder, user, proxy, entitlement or credential identifiers in the choice payload.</small>
        </form>
        <div v-if="ballotReceipt" class="election-lifecycle__record" role="status">
          <strong>Ballot accepted — save this receipt now</strong>
          <code class="election-lifecycle__secret">{{ ballotReceipt }}</code>
          <p>The receipt is not a voter identifier and cannot retrieve the marked ballot. Displayed only in this page session.</p>
        </div>
      </section>

      <section class="election-lifecycle__panel" aria-labelledby="box-heading">
        <h2 id="box-heading">1. የድምፅ መስጫ ሳጥን እና ጥበቃ / Ballot box and custody</h2>
        <template v-if="box">
          <dl class="election-lifecycle__facts">
            <div><dt>State</dt><dd>{{ box.state }}</dd></div>
            <div><dt>Current custodian</dt><dd>#{{ box.current_custodian_user_id }}</dd></div>
            <div><dt>Seal reference</dt><dd>{{ box.seal_reference }}</dd></div>
            <div><dt>Version</dt><dd>{{ box.version }}</dd></div>
          </dl>
          <h3>Custody ledger / የጥበቃ መዝገብ</h3>
          <ol class="election-lifecycle__events">
            <li v-for="event in boxDetail?.custody_events ?? []" :key="event.id">
              <strong>#{{ event.sequence }} · {{ event.event_type }}</strong>
              <span>{{ event.occurred_at }} · actor #{{ event.actor_user_id }} · seal {{ event.seal_reference ?? '—' }}</span>
              <code>{{ event.event_hash }}</code>
            </li>
          </ol>

          <form v-if="canManageBox && box.state === 'open' && currentCustodian" class="election-lifecycle__form" @submit.prevent="handleTransferCustody">
            <h3>Transfer custody / ጥበቃ ማስተላለፍ</h3>
            <label>New custodian user ID<input v-model="transferToUserId" type="number" min="1" required /></label>
            <label>New seal reference<input v-model="transferSeal" maxlength="160" required /></label>
            <button class="election-lifecycle__button" type="submit" :disabled="submitting">Record hand-off</button>
          </form>

          <form v-if="canManageBox && box.state === 'open' && currentCustodian" class="election-lifecycle__form" @submit.prevent="handleProposeClosure">
            <h3>Propose physical closure / መዝጊያ ማቅረብ</h3>
            <div class="election-lifecycle__grid">
              <label v-for="key in closureCountFields" :key="key">{{ key }}<input v-model.number="closureCounts[key]" type="number" min="0" required /></label>
            </div>
            <label>Reason<input v-model="closureReason" minlength="10" maxlength="1000" required /></label>
            <button class="election-lifecycle__button" type="submit" :disabled="submitting">Submit closure proposal</button>
          </form>

          <form v-if="canConfirmClosure" class="election-lifecycle__form" @submit.prevent="handleConfirmClosure">
            <h3>Independent closure confirmation / ገለልተኛ ማረጋገጫ</h3>
            <label>Review reason<input v-model="confirmationReason" minlength="10" maxlength="1000" required /></label>
            <button class="election-lifecycle__button" type="submit" :disabled="submitting">Confirm closure</button>
          </form>
          <p v-if="box.state === 'closed'">የድምፅ መስጫ ሳጥኑ ተዘግቷል / Ballot box closed.</p>
        </template>
        <form v-else-if="canManageBox" class="election-lifecycle__form" @submit.prevent="handleOpenBox">
          <h3>Open synthetic ballot box / የሙከራ ሳጥን መክፈት</h3>
          <label>Custodian user ID<input v-model="openingCustodianId" type="number" min="1" required /></label>
          <label>Physical seal reference<input v-model="openingSeal" maxlength="160" required /></label>
          <button class="election-lifecycle__button" type="submit" :disabled="submitting || Number(openingCustodianId) !== auth.userId">Open box</button>
          <small>The opening actor must be the initial custodian.</small>
        </form>
        <p v-else>Ballot-box details are unavailable or your role cannot manage custody.</p>
      </section>

      <section v-if="box?.state === 'closed' && canViewTallies" class="election-lifecycle__panel" aria-labelledby="tally-heading">
        <h2 id="tally-heading">2. ቆጠራ እና ድጋሚ ቆጠራ / Tally and recount</h2>
        <p>Counts are teller-entered aggregates. The service does not decrypt ballots or determine winners, thresholds, seat allocation or legal authority.</p>
        <div v-if="tallies.length" class="election-lifecycle__records">
          <article v-for="record in tallies" :key="record.id" class="election-lifecycle__record">
            <h3>Revision {{ record.revision }} · {{ record.record_type }} · {{ record.state }}</h3>
            <p>Prepared by #{{ record.prepared_by }} · Approved by {{ record.approved_by ? '#' + record.approved_by : '—' }}</p>
            <p>Evidence: {{ record.tally_sheet_reference }} · {{ record.teller_signature_reference }}</p>
            <template v-if="record.state === 'pending_review' && canApproveTally && record.prepared_by !== auth.userId">
              <label>Independent approval reason<input v-model="approvalReason" minlength="10" maxlength="1000" required /></label>
              <button class="election-lifecycle__button" type="button" :disabled="submitting || !approvalReason.trim()" @click="handleApproveTally(record)">
                Approve tally / ቆጠራ አጽድቅ
              </button>
            </template>
          </article>
        </div>

        <form v-if="canRecount && latestTally?.state === 'approved'" class="election-lifecycle__form" @submit.prevent="handleRecount(latestTally)">
          <h3>Prepare linked recount / ድጋሚ ቆጠራ ማዘጋጀት</h3>
          <div class="election-lifecycle__grid">
            <label v-for="key in reconciliationFields" :key="key">{{ key }}<input v-model.number="reconciliation[key]" type="number" min="0" required /></label>
          </div>
          <label>Candidate tally rows (JSON)<textarea v-model="candidateTalliesJson" rows="4" required /></label>
          <label>Recount sheet reference<input v-model="tallySheetReference" maxlength="200" required /></label>
          <label>Recount teller signature reference<input v-model="tellerSignatureReference" maxlength="200" required /></label>
          <label>Recount reason<input v-model="recountReason" minlength="10" maxlength="2000" required /></label>
          <button class="election-lifecycle__button" type="submit" :disabled="submitting">Submit recount</button>
        </form>

        <form v-if="canPrepareTally && tallies.length === 0" class="election-lifecycle__form" @submit.prevent="handlePrepareTally">
          <h3>Prepare initial tally / የመጀመሪያ ቆጠራ</h3>
          <div class="election-lifecycle__grid">
            <label v-for="key in reconciliationFields" :key="key">{{ key }}<input v-model.number="reconciliation[key]" type="number" min="0" required /></label>
          </div>
          <label>Candidate tally rows (JSON)<textarea v-model="candidateTalliesJson" rows="4" required /></label>
          <label>Tally sheet reference<input v-model="tallySheetReference" maxlength="200" required /></label>
          <label>Teller signature reference<input v-model="tellerSignatureReference" maxlength="200" required /></label>
          <label>Reason<input v-model="tallyReason" minlength="10" maxlength="2000" required /></label>
          <button class="election-lifecycle__button" type="submit" :disabled="submitting">Submit tally</button>
        </form>

        <form v-if="canCertifyLatest" class="election-lifecycle__form" @submit.prevent="handleCertify">
          <h3>Independent synthetic certification / የሙከራ ውጤት ማረጋገጫ</h3>
          <label>Certification evidence reference<input v-model="certificationEvidenceReference" maxlength="200" required /></label>
          <label>Certification reason<input v-model="certificationReason" minlength="20" maxlength="2000" required /></label>
          <button class="election-lifecycle__button" type="submit" :disabled="submitting">Certify aggregate</button>
        </form>

      </section>

      <section v-if="certifiedResult" class="election-lifecycle__panel" aria-labelledby="result-heading">
        <h2 id="result-heading">3. የተረጋገጠ የሙከራ ውጤት / Certified synthetic aggregate</h2>
        <p>{{ certifiedResult.notice }}</p>
        <dl class="election-lifecycle__facts">
          <div><dt>Revision</dt><dd>{{ certifiedResult.revision }}</dd></div>
          <div><dt>Cast ballots</dt><dd>{{ certifiedResult.reconciliation.cast }}</dd></div>
          <div><dt>Valid</dt><dd>{{ certifiedResult.reconciliation.valid }}</dd></div>
          <div><dt>Invalid</dt><dd>{{ certifiedResult.reconciliation.invalid }}</dd></div>
          <div><dt>Challenged</dt><dd>{{ certifiedResult.reconciliation.challenged }}</dd></div>
          <div><dt>Certificate digest</dt><dd><code>{{ certifiedResult.certification.certificate_digest }}</code></dd></div>
        </dl>
        <h3>Candidate aggregates</h3>
        <ul><li v-for="row in certifiedResult.candidate_tallies" :key="row.candidate_id">Candidate #{{ row.candidate_id }} · {{ row.votes }} votes · weight {{ row.voting_weight }}</li></ul>
      </section>
    </template>

    <p v-if="loading" aria-live="polite">በመጫን ላይ… / Loading election records…</p>
  </main>
</template>

<style scoped>
.election-lifecycle { display:flex; flex-direction:column; gap:1rem; min-width:0; }
.election-lifecycle__synthetic { display:flex; flex-direction:column; gap:.35rem; padding:1rem; border:2px solid #a33; border-radius:.5rem; color:#7b2020; background:#fff7f5; }
.election-lifecycle__panel { display:flex; flex-direction:column; gap:.85rem; padding:1rem; border:1px solid var(--arna-color-border-subtle); border-radius:var(--arna-radius-lg); background:var(--arna-color-surface-page); }
.election-lifecycle__panel h2,.election-lifecycle__panel h3 { margin:0; color:var(--arna-color-text-primary); }
.election-lifecycle__panel label { display:flex; flex-direction:column; gap:.35rem; color:var(--arna-color-text-secondary); font-weight:600; }
.election-lifecycle input,.election-lifecycle select,.election-lifecycle textarea { width:100%; min-height:2.6rem; padding:.55rem .7rem; border:1px solid var(--arna-color-border-subtle); border-radius:var(--arna-radius-sm); color:var(--arna-color-text-primary); background:var(--arna-color-surface-page); font:inherit; }
.election-lifecycle textarea { min-height:7rem; font-family:ui-monospace,monospace; }
.election-lifecycle__secret { display:block; overflow-wrap:anywhere; padding:.75rem; border:1px dashed var(--arna-color-border-subtle); border-radius:var(--arna-radius-sm); user-select:all; }
.election-lifecycle__form { display:grid; gap:.8rem; padding:1rem; border:1px solid var(--arna-color-border-subtle); border-radius:var(--arna-radius-md); }
.election-lifecycle__grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(8rem,1fr)); gap:.7rem; }
.election-lifecycle__facts { display:grid; grid-template-columns:repeat(auto-fit,minmax(11rem,1fr)); gap:.75rem; margin:0; }
.election-lifecycle__facts div { min-width:0; padding:.7rem; border-radius:var(--arna-radius-sm); background:var(--arna-color-surface-raised); }
.election-lifecycle__facts dt { color:var(--arna-color-text-secondary); font-size:.85rem; }
.election-lifecycle__facts dd { margin:.2rem 0 0; overflow-wrap:anywhere; font-weight:600; }
.election-lifecycle__events,.election-lifecycle__records { display:grid; gap:.65rem; padding-left:1.25rem; }
.election-lifecycle__events li,.election-lifecycle__record { display:grid; gap:.35rem; padding:.75rem; border:1px solid var(--arna-color-border-subtle); border-radius:var(--arna-radius-sm); overflow-wrap:anywhere; }
.election-lifecycle__events code,.election-lifecycle__facts code { overflow-wrap:anywhere; font-size:.75rem; }
.election-lifecycle__button { justify-self:start; min-height:2.6rem; padding:.55rem .9rem; border:1px solid var(--arna-color-action-primary); border-radius:var(--arna-radius-sm); color:var(--arna-color-text-inverse); background:var(--arna-color-action-primary); font:inherit; font-weight:600; cursor:pointer; }
.election-lifecycle__button--secondary { color:var(--arna-color-text-brand); background:transparent; }
.election-lifecycle__button:disabled { opacity:.55; cursor:not-allowed; }
.election-lifecycle__message { padding:.75rem 1rem; border-radius:var(--arna-radius-sm); }
.election-lifecycle__message--error { color:#8b1e1e; background:#fff0ef; }
.election-lifecycle__message--success { color:#14532d; background:#eefbf1; }
@media (min-width: 48rem) { .election-lifecycle__panel { padding:1.25rem; } }
</style>
