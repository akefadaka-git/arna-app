<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import PageTitle from '@/layouts/AppShell/PageTitle';
import PageHeader from '@/components/patterns/PageHeader';
import { useAuthStore } from '@/stores/auth';
import {
  approveElectionTally,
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
  BallotReconciliation,
  CertifiedElectionResult,
  ElectionRecord,
  TallyRecord,
} from './election-api';

const appName = import.meta.env.VITE_APP_NAME;
const auth = useAuthStore();
const elections = ref<readonly ElectionRecord[]>([]);
const selectedElectionId = ref<number | null>(null);
const boxDetail = ref<BallotBoxDetail | null>(null);
const tallies = ref<readonly TallyRecord[]>([]);
const certifiedResult = ref<CertifiedElectionResult | null>(null);
const loading = ref(false);
const submitting = ref(false);
const errorMessage = ref('');
const successMessage = ref('');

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
    tallies.value = [];
    certifiedResult.value = null;
    return;
  }
  loading.value = true;
  errorMessage.value = '';
  try {
    const [boxResult, tallyResult, result] = await Promise.all([
      getBallotBox(selectedElectionId.value).catch(() => null),
      canViewTallies.value ? listElectionTallies(selectedElectionId.value) : Promise.resolve([]),
      canViewTallies.value ? getCertifiedElectionResult(selectedElectionId.value).catch(() => null) : Promise.resolve(null),
    ]);
    boxDetail.value = boxResult;
    tallies.value = tallyResult;
    certifiedResult.value = result;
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
