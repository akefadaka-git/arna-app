<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import {
  attachElectionCandidateEvidence,
  closeElectionNominationWindow,
  configureElectionNominationWindow,
  correctElectionNomination,
  decideElectionCandidateEligibility,
  getElectionNominationWindow,
  getGovernanceElection,
  listElectionCandidates,
  openElectionNominationWindow,
  recordElectionCandidateConsent,
  recordElectionCandidateDeclarations,
  submitElectionNomination,
  withdrawElectionNomination,
} from './election-api';
import type { ElectionCandidate, ElectionNominationWindow, GovernanceElection } from './election-api';
import { uploadFile } from '@/features/files/service';

const route = useRoute();
const electionId = Number(route.params.electionId);
const language = ref<'en' | 'am'>('en');
const election = ref<GovernanceElection | null>(null);
const candidates = ref<readonly ElectionCandidate[]>([]);
const nominationWindow = ref<ElectionNominationWindow | null>(null);
const loading = ref(true);
const busy = ref(false);
const error = ref('');
const success = ref('');
const search = ref('');
const statusFilter = ref('all');
const expandedCandidate = ref<number | null>(null);

const opensAt = ref('');
const closesAt = ref('');
const closeReason = ref('');
const candidatePersonId = ref('');
const nominationStatement = ref('');
const nominationIdempotencyKey = ref('');
const correctionStatements = ref<Record<number, string>>({});
const correctionReasons = ref<Record<number, string>>({});
const withdrawalReasons = ref<Record<number, string>>({});
const declarationsJson = ref<Record<number, string>>({});
const evidenceFileIds = ref<Record<number, string>>({});
const selectedEvidenceFiles = ref<Record<number, File | null>>({});
const consentFileIds = ref<Record<number, string>>({});
const selectedConsentFiles = ref<Record<number, File | null>>({});
const declarationFileIds = ref<Record<number, string>>({});
const selectedDeclarationFiles = ref<Record<number, File | null>>({});
const evidenceTypes = ref<Record<number, 'identity' | 'qualification' | 'declaration' | 'consent' | 'other'>>({});
const decisionOutcomes = ref<Record<number, 'eligible' | 'ineligible' | 'deferred_unresolved'>>({});
const decisionRationales = ref<Record<number, string>>({});
const decisionEvidence = ref<Record<number, number[]>>({});

const labels = computed(() => language.value === 'am' ? {
  title: 'የእጩነት እና የምርጫ ሂደት',
  subtitle: 'የእጩ መዝገብ፣ ማመልከቻ፣ ፈቃድ፣ ማስረጃ እና የብቃት ግምገማ',
  back: 'ወደ ምርጫዎች',
  refresh: 'አድስ',
  search: 'በስም ወይም በመለያ ፈልግ',
  status: 'ሁኔታ',
  all: 'ሁሉም',
  window: 'የእጩነት ማመልከቻ ጊዜ',
  configure: 'ጊዜውን አስቀምጥ',
  open: 'ማመልከቻ ክፈት',
  close: 'ማመልከቻ ዝጋ',
  opens: 'የመክፈቻ ጊዜ',
  closes: 'የመዝጊያ ጊዜ',
  closeReason: 'የመዝጊያ ምክንያት',
  nomination: 'እጩ አቅርብ',
  personId: 'የሰው መለያ (Person ID)',
  statement: 'የእጩነት ማብራሪያ',
  submit: 'ማመልከቻ አስገባ',
  records: 'የእጩዎች መዝገብ',
  candidate: 'ዕጩ',
  consent: 'የዕጩ ፈቃድ',
  accept: 'በፊርማ ማስረጃ ፈቃድ መዝግብ',
  consentFile: 'የተፈረመ የፈቃድ ማስረጃ ምረጥ',
  declarationFile: 'የተፈረመ የመግለጫ ማስረጃ ምረጥ',
  declarations: 'የእጩ መግለጫዎች (JSON)',
  saveDeclarations: 'መግለጫዎችን አስቀምጥ',
  evidence: 'ማስረጃ',
  uploadAndAttach: 'ማስረጃ ፋይል ጫንና አያይዝ',
  chooseFile: 'የማስረጃ ፋይል ምረጥ',
  fileId: 'የተጫነ ፋይል ID',
  evidenceType: 'የማስረጃ አይነት',
  attach: 'ማስረጃ አያይዝ',
  review: 'የብቃት ውሳኔ',
  outcome: 'ውሳኔ',
  rationale: 'የውሳኔ ምክንያት',
  decide: 'ውሳኔ መዝግብ',
  correct: 'ማመልከቻ አስተካክል',
  correctionReason: 'የማስተካከያ ምክንያት',
  withdraw: 'ማመልከቻ አንሳ',
  withdrawalReason: 'የማንሳት ምክንያት',
  details: 'ዝርዝር',
  none: 'ዕጩ አልተገኘም።',
  loading: 'በመጫን ላይ…',
  reloadError: 'የእጩ መረጃን ማምጣት አልተቻለም።',
  missingAuthority: 'የተረጋገጠ የምርጫ ሥልጣን እና የደንብ ስብስብ ስለሌለ የማመልከቻ ጊዜ ማዋቀር ታግዷል።',
  viewOnly: 'ማንኛውም ውሳኔ በAPI የተመዘገበ ሲሆን ፈቃድ፣ የማንነት እና የሥልጣን ምርመራ በአገልጋዩ ይፈጸማል።',
} : {
  title: 'Candidate intake and review',
  subtitle: 'Candidate register, nominations, consent, evidence and eligibility decisions',
  back: 'Back to elections',
  refresh: 'Refresh',
  search: 'Search by name or public ID',
  status: 'Status',
  all: 'All',
  window: 'Nomination window',
  configure: 'Save window',
  open: 'Open nominations',
  close: 'Close nominations',
  opens: 'Opens at',
  closes: 'Closes at',
  closeReason: 'Closure reason',
  nomination: 'Submit a nomination',
  personId: 'Canonical Person ID',
  statement: 'Nomination statement',
  submit: 'Submit nomination',
  records: 'Candidate register',
  candidate: 'Candidate',
  consent: 'Candidate consent',
  accept: 'Record documented consent',
  consentFile: 'Select signed consent evidence',
  declarationFile: 'Select signed declaration evidence',
  declarations: 'Candidate declarations (JSON)',
  saveDeclarations: 'Save declarations',
  evidence: 'Evidence',
  uploadAndAttach: 'Upload and attach evidence',
  chooseFile: 'Choose evidence file',
  fileId: 'Published tenant file ID',
  evidenceType: 'Evidence type',
  attach: 'Attach evidence',
  review: 'Eligibility decision',
  outcome: 'Outcome',
  rationale: 'Decision rationale',
  decide: 'Record decision',
  correct: 'Correct nomination',
  correctionReason: 'Correction reason',
  withdraw: 'Withdraw nomination',
  withdrawalReason: 'Withdrawal reason',
  details: 'Details',
  none: 'No candidates found.',
  loading: 'Loading…',
  reloadError: 'Candidate data could not be loaded.',
  missingAuthority: 'Nomination intake is blocked because verified election authority and rule-set evidence are not available.',
  viewOnly: 'Every decision is persisted by the API; authorization, identity and authority checks are enforced server-side.',
});

const filtered = computed(() => {
  const query = search.value.trim().toLocaleLowerCase();
  return candidates.value.filter((candidate) => {
    const person = candidate.person;
    const name = [person?.first_name_en, person?.father_name_en, person?.grandfather_name_en,
      person?.first_name_am, person?.father_name_am, person?.grandfather_name_am]
      .filter(Boolean).join(' ').toLocaleLowerCase();
    return (!query || name.includes(query) || String(person?.public_id ?? '').toLocaleLowerCase().includes(query))
      && (statusFilter.value === 'all' || candidate.status === statusFilter.value);
  });
});
const statuses = computed(() => [...new Set(candidates.value.map((candidate) => candidate.status))].sort());
const hasAuthorityContract = computed(() => Boolean(
  election.value?.rule_set_version && election.value.rule_set_digest && election.value.authority_reference,
));

function displayName(candidate: ElectionCandidate): string {
  const p = candidate.person;
  const en = [p?.first_name_en, p?.father_name_en, p?.grandfather_name_en].filter(Boolean).join(' ');
  const am = [p?.first_name_am, p?.father_name_am, p?.grandfather_name_am].filter(Boolean).join(' ');
  return (language.value === 'am' ? am || en : en || am) || p?.public_id || `Candidate #${candidate.id}`;
}
function pretty(value: string | null | undefined): string {
  return value ? value.split('_').map((part) => part ? part.charAt(0).toUpperCase() + part.slice(1) : part).join(' ') : '—';
}
function errorMessage(reason: unknown): string {
  return reason instanceof Error ? reason.message : labels.value.reloadError;
}
function toLocalInput(value: string): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}
async function load(): Promise<void> {
  if (!Number.isSafeInteger(electionId) || electionId < 1) {
    error.value = labels.value.reloadError;
    loading.value = false;
    return;
  }
  loading.value = true;
  error.value = '';
  try {
    const [detail, windowState, candidateRows] = await Promise.all([
      getGovernanceElection(electionId),
      getElectionNominationWindow(electionId),
      listElectionCandidates(electionId),
    ]);
    election.value = detail.election;
    nominationWindow.value = windowState;
    if (windowState?.status === 'draft') {
      opensAt.value = toLocalInput(windowState.opens_at);
      closesAt.value = toLocalInput(windowState.closes_at);
    }
    candidates.value = candidateRows;
    for (const candidate of candidateRows) {
      declarationsJson.value[candidate.id] = JSON.stringify(candidate.declarations ?? {}, null, 2);
      for (const nomination of candidate.nominations) {
        correctionStatements.value[nomination.id] = nomination.statement ?? '';
      }
    }
  } catch (reason) {
    error.value = errorMessage(reason);
  } finally {
    loading.value = false;
  }
}
async function perform(action: () => Promise<unknown>, message: string): Promise<boolean> {
  busy.value = true;
  error.value = '';
  success.value = '';
  try {
    await action();
    success.value = message;
    await load();
    return true;
  } catch (reason) {
    error.value = errorMessage(reason);
    return false;
  } finally {
    busy.value = false;
  }
}
function toIso(value: string): string {
  return new Date(value).toISOString();
}
async function saveWindow(): Promise<void> {
  if (!hasAuthorityContract.value || !opensAt.value || !closesAt.value) {
    error.value = labels.value.missingAuthority;
    return;
  }
  await perform(() => configureElectionNominationWindow(electionId, {
    opens_at: toIso(opensAt.value),
    closes_at: toIso(closesAt.value),
    rule_set_version: election.value!.rule_set_version!,
    rule_set_digest: election.value!.rule_set_digest!,
    authority_reference: election.value!.authority_reference!,
  }), 'Nomination window saved.');
}
async function openWindow(): Promise<void> {
  if (!nominationWindow.value) return;
  await perform(() => openElectionNominationWindow(electionId, nominationWindow.value!.version), 'Nomination window opened.');
}
async function closeWindow(): Promise<void> {
  if (!nominationWindow.value || closeReason.value.trim().length < 5) return;
  await perform(() => closeElectionNominationWindow(electionId, nominationWindow.value!.version, closeReason.value), 'Nomination window closed.');
}
async function submitNomination(): Promise<void> {
  const personId = Number(candidatePersonId.value);
  if (!Number.isSafeInteger(personId) || personId < 1) {
    error.value = 'Enter a valid canonical Person ID.';
    return;
  }
  const completed = await perform(() => submitElectionNomination(electionId, {
    candidate_person_id: personId,
    idempotency_key: nominationIdempotencyKey.value || (nominationIdempotencyKey.value = crypto.randomUUID()),
    statement: nominationStatement.value.trim() || undefined,
  }), 'Nomination submitted and receipt persisted.');
  if (!completed) return;
  nominationIdempotencyKey.value = '';
  candidatePersonId.value = '';
  nominationStatement.value = '';
}
async function correctNomination(submissionId: number): Promise<void> {
  const statement = correctionStatements.value[submissionId] ?? '';
  const reason = correctionReasons.value[submissionId] ?? '';
  await perform(() => correctElectionNomination(electionId, submissionId, statement, reason), 'Correction event recorded.');
}
async function withdrawNomination(submissionId: number): Promise<void> {
  const reason = withdrawalReasons.value[submissionId] ?? '';
  await perform(() => withdrawElectionNomination(electionId, submissionId, reason), 'Withdrawal event recorded.');
}
function onConsentFileChange(candidateId: number, event: Event): void {
  const input = event.target as HTMLInputElement;
  selectedConsentFiles.value[candidateId] = input.files?.[0] ?? null;
}
async function uploadConsentEvidence(candidateId: number): Promise<void> {
  const file = selectedConsentFiles.value[candidateId];
  if (!file) { error.value = 'Select signed consent evidence.'; return; }
  await perform(async () => {
    const uploaded = await uploadFile(file);
    consentFileIds.value[candidateId] = String(uploaded.id);
  }, 'Consent evidence uploaded and published.');
  selectedConsentFiles.value[candidateId] = null;
}
async function acceptConsent(candidateId: number): Promise<void> {
  const fileId = Number(consentFileIds.value[candidateId]);
  if (!Number.isSafeInteger(fileId) || fileId < 1) { error.value = 'Upload or enter a published consent evidence file ID.'; return; }
  await perform(() => recordElectionCandidateConsent(electionId, candidateId, [fileId]), 'Documented candidate consent recorded with evidence.');
}
function onDeclarationFileChange(candidateId: number, event: Event): void {
  const input = event.target as HTMLInputElement;
  selectedDeclarationFiles.value[candidateId] = input.files?.[0] ?? null;
}
async function uploadDeclarationEvidence(candidateId: number): Promise<void> {
  const file = selectedDeclarationFiles.value[candidateId];
  if (!file) { error.value = 'Select signed declaration evidence.'; return; }
  await perform(async () => {
    const uploaded = await uploadFile(file);
    declarationFileIds.value[candidateId] = String(uploaded.id);
  }, 'Declaration evidence uploaded and published.');
  selectedDeclarationFiles.value[candidateId] = null;
}
async function saveDeclarations(candidateId: number): Promise<void> {
  let declarations: Readonly<Record<string, unknown>>;
  try {
    const parsed: unknown = JSON.parse(declarationsJson.value[candidateId] ?? '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Declarations must be a JSON object.');
    if (Object.keys(parsed).length === 0) throw new Error('Provide at least one candidate declaration.');
    declarations = parsed as Readonly<Record<string, unknown>>;
  } catch (reason) {
    error.value = errorMessage(reason);
    return;
  }
  const evidenceFileId = Number(declarationFileIds.value[candidateId]);
  if (!Number.isSafeInteger(evidenceFileId) || evidenceFileId < 1) {
    error.value = 'Upload or enter a published declaration evidence file ID.';
    return;
  }
  await perform(() => recordElectionCandidateDeclarations(electionId, candidateId, declarations, [evidenceFileId]), 'Documented declaration snapshot persisted with evidence.');
}
async function uploadAndAttachEvidence(candidateId: number): Promise<void> {
  const file = selectedEvidenceFiles.value[candidateId];
  if (!file) {
    error.value = 'Select a candidate evidence file to upload.';
    return;
  }
  await perform(async () => {
    const uploaded = await uploadFile(file);
    evidenceFileIds.value[candidateId] = String(uploaded.id);
    return attachElectionCandidateEvidence(
      electionId, candidateId, uploaded.id, evidenceTypes.value[candidateId] ?? 'qualification',
    );
  }, 'Evidence file uploaded, published and attached to the candidate.');
  selectedEvidenceFiles.value[candidateId] = null;
}
function onEvidenceFileChange(candidateId: number, event: Event): void {
  const input = event.target as HTMLInputElement;
  selectedEvidenceFiles.value[candidateId] = input.files?.[0] ?? null;
}
async function attachEvidence(candidateId: number): Promise<void> {
  const fileId = Number(evidenceFileIds.value[candidateId]);
  if (!Number.isSafeInteger(fileId) || fileId < 1) {
    error.value = 'Enter a valid published tenant file ID.';
    return;
  }
  await perform(() => attachElectionCandidateEvidence(
    electionId, candidateId, fileId, evidenceTypes.value[candidateId] ?? 'qualification',
  ), 'Evidence reference attached.');
}
async function decide(candidate: ElectionCandidate): Promise<void> {
  const evidenceIds = decisionEvidence.value[candidate.id] ?? [];
  await perform(() => decideElectionCandidateEligibility(electionId, candidate.id, {
    expected_version: candidate.version,
    outcome: decisionOutcomes.value[candidate.id] ?? 'eligible',
    rationale: decisionRationales.value[candidate.id] ?? '',
    evidence_ids: evidenceIds,
  }), 'Eligibility decision persisted with evidence.');
}
function onEvidenceToggle(candidateId: number, evidenceId: number, event: Event): void {
  toggleEvidence(candidateId, evidenceId, (event.target as HTMLInputElement).checked);
}
function toggleEvidence(candidateId: number, evidenceId: number, checked: boolean): void {
  const current = decisionEvidence.value[candidateId] ?? [];
  decisionEvidence.value[candidateId] = checked
    ? [...new Set([...current, evidenceId])]
    : current.filter((id) => id !== evidenceId);
}
onMounted(load);
</script>

<template>
  <main class="candidate-workspace" aria-labelledby="candidate-workspace-title">
    <header class="workspace-heading">
      <div>
        <p class="eyebrow">ARNA · GOVERNANCE</p>
        <h1 id="candidate-workspace-title">{{ labels.title }}</h1>
        <p class="subtitle">{{ labels.subtitle }}</p>
      </div>
      <div class="heading-actions">
        <RouterLink class="button button-quiet" to="/admin/elections">← {{ labels.back }}</RouterLink>
        <RouterLink class="button button-quiet" :to="`/admin/elections/${electionId}/candidate-cases`">Objections &amp; appeals</RouterLink>
        <button class="button button-quiet" type="button" @click="language = language === 'en' ? 'am' : 'en'">{{ language === 'en' ? 'አማርኛ' : 'English' }}</button>
        <button class="button button-primary" type="button" :disabled="loading || busy" @click="load">{{ labels.refresh }}</button>
      </div>
    </header>

    <p class="readonly-notice">{{ labels.viewOnly }}</p>
    <p v-if="error" class="state-message state-error" role="alert">{{ error }}</p>
    <p v-if="success" class="state-message state-success" role="status">{{ success }}</p>
    <div v-if="loading" class="state-message" role="status">{{ labels.loading }}</div>

    <template v-else>
      <section class="candidate-card">
        <div class="register-heading"><h2>{{ labels.window }}</h2><span class="status-pill">{{ pretty(nominationWindow?.status ?? 'not_configured') }}</span></div>
        <p v-if="!hasAuthorityContract" class="state-message state-error">{{ labels.missingAuthority }}</p>
        <dl v-if="nominationWindow" class="candidate-metadata">
          <div><dt>{{ labels.opens }}</dt><dd>{{ nominationWindow.opens_at }}</dd></div>
          <div><dt>{{ labels.closes }}</dt><dd>{{ nominationWindow.closes_at }}</dd></div>
          <div><dt>Rule set</dt><dd>{{ nominationWindow.rule_set_version }} · v{{ nominationWindow.version }}</dd></div>
          <div><dt>Authority</dt><dd>{{ nominationWindow.authority_reference }}</dd></div>
        </dl>
        <div v-if="!nominationWindow || nominationWindow.status === 'draft'" class="form-grid">
          <label>{{ labels.opens }}<input v-model="opensAt" class="field" type="datetime-local" required></label>
          <label>{{ labels.closes }}<input v-model="closesAt" class="field" type="datetime-local" required></label>
          <button class="button button-primary" :disabled="busy || !hasAuthorityContract" @click="saveWindow">{{ labels.configure }}</button>
          <button v-if="nominationWindow?.status === 'draft'" class="button button-primary" :disabled="busy" @click="openWindow">{{ labels.open }}</button>
        </div>
        <div v-if="nominationWindow?.status === 'open'" class="form-grid">
          <label>{{ labels.closeReason }}<input v-model="closeReason" class="field" minlength="5" maxlength="2000" required></label>
          <button class="button button-danger" :disabled="busy || closeReason.trim().length < 5" @click="closeWindow">{{ labels.close }}</button>
        </div>
      </section>

      <section class="candidate-card">
        <h2>{{ labels.nomination }}</h2>
        <p class="subtitle">Submission is accepted only for an active canonical Person and an authorized shareholder identity while the API confirms the authoritative window is open.</p>
        <div class="form-grid">
          <label>{{ labels.personId }}<input v-model="candidatePersonId" class="field" type="number" min="1" step="1" required></label>
          <label>{{ labels.statement }}<textarea v-model="nominationStatement" class="field" rows="3" maxlength="10000"></textarea></label>
          <button class="button button-primary" :disabled="busy || nominationWindow?.status !== 'open'" @click="submitNomination">{{ labels.submit }}</button>
        </div>
      </section>

      <section class="candidate-card">
        <div class="register-heading"><h2>{{ labels.records }}</h2><span class="record-count">{{ candidates.length }}</span></div>
        <div class="candidate-filters">
          <label>{{ labels.search }}<input v-model="search" class="field" type="search"></label>
          <label>{{ labels.status }}<select v-model="statusFilter" class="field"><option value="all">{{ labels.all }}</option><option v-for="status in statuses" :key="status" :value="status">{{ pretty(status) }}</option></select></label>
        </div>
        <div v-if="filtered.length === 0" class="state-message">{{ labels.none }}</div>
        <article v-for="candidate in filtered" :key="candidate.id" class="candidate-row">
          <div class="candidate-primary">
            <div><strong>{{ displayName(candidate) }}</strong><p>{{ candidate.person?.public_id || `Person #${candidate.person_id}` }} · {{ pretty(candidate.status) }}</p></div>
            <button class="button button-quiet" @click="expandedCandidate = expandedCandidate === candidate.id ? null : candidate.id">{{ expandedCandidate === candidate.id ? 'Hide' : labels.details }}</button>
          </div>
          <dl class="candidate-metadata">
            <div><dt>{{ labels.consent }}</dt><dd>{{ pretty(candidate.consent_status) }}</dd></div>
            <div><dt>Nominations</dt><dd>{{ candidate.nominations.length }}</dd></div>
            <div><dt>{{ labels.evidence }}</dt><dd>{{ candidate.evidence.length }}</dd></div>
            <div><dt>{{ labels.review }}</dt><dd>{{ pretty(candidate.decisions[candidate.decisions.length - 1]?.outcome) }}</dd></div>
          </dl>

          <div v-if="expandedCandidate === candidate.id" class="candidate-details">
            <section class="operation-panel">
              <h3>{{ labels.consent }}</h3>
              <label>{{ labels.consentFile }}<input class="field" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" @change="onConsentFileChange(candidate.id, $event)"></label>
              <button class="button button-quiet" :disabled="busy || !selectedConsentFiles[candidate.id]" @click="uploadConsentEvidence(candidate.id)">Upload consent evidence</button>
              <label>Published consent file ID<input v-model="consentFileIds[candidate.id]" class="field" type="number" min="1" step="1"></label>
              <button class="button button-primary" :disabled="busy || candidate.consent_status !== 'pending' || !candidate.nominations.length || !consentFileIds[candidate.id]" @click="acceptConsent(candidate.id)">{{ labels.accept }}</button>
              <p class="help-text">This administration workflow records documented consent with a published, tenant-owned signed evidence file. Direct self-service consent requires the separate candidate portal.</p>
            </section>

            <section class="operation-panel">
              <h3>{{ labels.declarations }}</h3>
              <textarea v-model="declarationsJson[candidate.id]" class="field code-field" rows="6" spellcheck="false"></textarea>
              <label>{{ labels.declarationFile }}<input class="field" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" @change="onDeclarationFileChange(candidate.id, $event)"></label>
              <button class="button button-quiet" :disabled="busy || !selectedDeclarationFiles[candidate.id]" @click="uploadDeclarationEvidence(candidate.id)">Upload declaration evidence</button>
              <label>Published declaration file ID<input v-model="declarationFileIds[candidate.id]" class="field" type="number" min="1" step="1"></label>
              <button class="button button-primary" :disabled="busy || !candidate.nominations.length || !declarationFileIds[candidate.id]" @click="saveDeclarations(candidate.id)">{{ labels.saveDeclarations }}</button>
            </section>

            <section class="operation-panel">
              <h3>{{ labels.evidence }}</h3>
              <div class="form-grid">
                <label>{{ labels.chooseFile }}<input class="field" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" @change="onEvidenceFileChange(candidate.id, $event)"></label>
                <label>{{ labels.evidenceType }}<select v-model="evidenceTypes[candidate.id]" class="field"><option value="identity">Identity</option><option value="qualification">Qualification</option><option value="declaration">Declaration</option><option value="consent">Consent</option><option value="other">Other</option></select></label>
                <button class="button button-primary" :disabled="busy || !selectedEvidenceFiles[candidate.id]" @click="uploadAndAttachEvidence(candidate.id)">{{ labels.uploadAndAttach }}</button>
                <label>{{ labels.fileId }}<input v-model="evidenceFileIds[candidate.id]" class="field" type="number" min="1" step="1"></label>
                <button class="button button-quiet" :disabled="busy || !evidenceFileIds[candidate.id]" @click="attachEvidence(candidate.id)">{{ labels.attach }}</button>
              </div>
              <ul><li v-for="item in candidate.evidence" :key="item.id">#{{ item.id }} · {{ pretty(item.evidence_type) }} · {{ item.attached_at }}</li></ul>
            </section>

            <section class="operation-panel">
              <h3>{{ labels.review }}</h3>
              <label>{{ labels.outcome }}<select v-model="decisionOutcomes[candidate.id]" class="field"><option value="eligible">Eligible</option><option value="ineligible">Ineligible</option><option value="deferred_unresolved">Deferred / unresolved</option></select></label>
              <label>{{ labels.rationale }}<textarea v-model="decisionRationales[candidate.id]" class="field" rows="3" minlength="5" maxlength="2000" required></textarea></label>
              <fieldset><legend>Select candidate evidence supporting this decision</legend>
                <label v-for="item in candidate.evidence" :key="item.id" class="check-row"><input type="checkbox" :checked="(decisionEvidence[candidate.id] ?? []).includes(item.id)" @change="onEvidenceToggle(candidate.id, item.id, $event)"> #{{ item.id }} · {{ pretty(item.evidence_type) }}</label>
              </fieldset>
              <button class="button button-primary" :disabled="busy || candidate.consent_status !== 'accepted' || !decisionEvidence[candidate.id]?.length || ['eligible','ineligible'].includes(candidate.status)" @click="decide(candidate)">{{ labels.decide }}</button>
              <p class="help-text">The API verifies committee authority, conflict-of-interest restrictions, evidence ownership, rule-set integrity and candidate version before recording a decision.</p>
            </section>

            <section v-for="nomination in candidate.nominations" :key="nomination.id" class="operation-panel">
              <h3>Nomination #{{ nomination.id }} · {{ pretty(nomination.status) }}</h3>
              <label>{{ labels.statement }}<textarea v-model="correctionStatements[nomination.id]" class="field" rows="2" maxlength="10000"></textarea></label>
              <label>{{ labels.correctionReason }}<input v-model="correctionReasons[nomination.id]" class="field" minlength="5" maxlength="2000" required></label>
              <button class="button button-quiet" :disabled="busy || nominationWindow?.status !== 'open'" @click="correctNomination(nomination.id)">{{ labels.correct }}</button>
              <label>{{ labels.withdrawalReason }}<input v-model="withdrawalReasons[nomination.id]" class="field" minlength="5" maxlength="2000"></label>
              <button class="button button-danger" :disabled="busy" @click="withdrawNomination(nomination.id)">{{ labels.withdraw }}</button>
            </section>
          </div>
        </article>
      </section>
    </template>
  </main>
</template>

<style scoped>
.candidate-workspace { display:grid; gap:1.1rem; padding:clamp(1rem,2vw,2rem); color:var(--color-text,#20252b); }
.workspace-heading,.register-heading,.candidate-primary { display:flex; align-items:center; justify-content:space-between; gap:1rem; }
.workspace-heading h1 { margin:.2rem 0; }
.eyebrow { margin:0; font-size:.72rem; font-weight:700; letter-spacing:.09em; opacity:.68; }
.subtitle,.candidate-primary p,.help-text { margin:.35rem 0 0; color:var(--color-text-muted,#68717b); }
.heading-actions,.candidate-filters,.form-grid { display:flex; align-items:end; gap:.75rem; flex-wrap:wrap; }
.candidate-card { border:1px solid var(--color-border,#dce1e6); border-radius:1rem; padding:1.1rem; background:var(--color-surface,#fff); }
.candidate-filters { margin:1rem 0; }
.candidate-filters label,.form-grid label,.operation-panel label { display:grid; gap:.35rem; flex:1 1 14rem; }
.field { width:100%; min-width:0; }
.candidate-row { border:1px solid var(--color-border,#e1e5e9); border-radius:.75rem; padding:1rem; margin-top:.75rem; }
.candidate-metadata { display:flex; gap:1.5rem; flex-wrap:wrap; margin:.9rem 0 0; }
.candidate-metadata div { min-width:7rem; }
.candidate-metadata dt { color:var(--color-text-muted,#68717b); font-size:.78rem; }
.candidate-metadata dd { margin:.2rem 0 0; font-weight:650; }
.record-count { border-radius:99px; padding:.25rem .7rem; background:var(--color-surface-muted,#f0f2f4); }
.candidate-details { display:grid; gap:.8rem; margin-top:1rem; }
.operation-panel { display:grid; gap:.7rem; padding:1rem; border:1px solid var(--color-border,#e1e5e9); border-radius:.75rem; }
.operation-panel h3 { margin:0; }
.code-field { font-family:ui-monospace,monospace; }
.check-row { display:flex!important; align-items:center; gap:.6rem!important; margin:.35rem 0; }
.state-message { padding:.8rem; border-radius:.65rem; background:var(--color-surface-muted,#f0f2f4); }
.state-error { color:var(--color-danger,#a32626); }
.state-success { color:var(--color-success,#176b3a); }
@media(max-width:640px) { .workspace-heading,.candidate-primary { align-items:flex-start; flex-direction:column; } .candidate-metadata { gap:.8rem; } }
</style>
