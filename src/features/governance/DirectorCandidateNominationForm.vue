<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import {
  getNominationFormContext,
  searchNominationCandidates,
  searchNominationShareholders,
  submitElectionNomination,
  updateElectionNominationCommitteeStatus,
} from './election-api';
import type {
  ElectionNominationReceipt,
  NominationFormContext,
  NominationFormPerson,
} from './election-api';

const props = defineProps<{
  electionId: number;
  electionLabel?: string;
  language: 'am' | 'en';
}>();

const context = ref<NominationFormContext | null>(null);
const candidateQuery = ref('');
const nominatorQuery = ref('');
const candidateOptions = ref<readonly NominationFormPerson[]>([]);
const nominatorOptions = ref<readonly NominationFormPerson[]>([]);
const candidate = ref<NominationFormPerson | null>(null);
const nominator = ref<NominationFormPerson | null>(null);
const preview = ref(false);
const busy = ref(false);
const loading = ref(true);
const error = ref('');
const success = ref('');
const receipt = ref<ElectionNominationReceipt | null>(null);
let candidateSearchSequence = 0;
let nominatorSearchSequence = 0;

function localDate(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

const form = ref({
  candidate_phone: '',
  candidate_address: '',
  education_level: '',
  work_experience: '',
  candidate_signature: '',
  candidate_signed_date: localDate(),
  nominator_phone: '',
  nominator_signature: '',
  nominator_signed_date: localDate(),
  committee_status: 'received' as 'received' | 'evidence_required' | 'ineligible' | 'approved_for_election',
  committee_remarks: '',
  committee_head_name: '',
  committee_signature: '',
  committee_signed_date: localDate(),
});

const labels = computed(() => props.language === 'am' ? {
  title: 'የዳይሬክተር ዕጩ ማቅረቢያ ቅጽ',
  election: 'የምርጫ ዘመን',
  candidate: '1. የዕጩ መረጃ',
  candidateSearch: 'የዕጩን ሙሉ ስም ይጻፉ',
  phone: 'ስልክ ቁጥር',
  address: 'አድራሻ',
  education: 'የትምህርት ደረጃ',
  experience: 'የሥራ / ሙያ ልምድ',
  nominator: '2. የጠቋሚ መረጃ',
  nominatorSearch: 'የጠቋሚውን ሙሉ ስም ይጻፉ',
  signature: 'ፊርማ (ሙሉ ስም)',
  date: 'ቀን',
  confirmation: '3. የዕጩ ማረጋገጫ',
  confirmationText: 'እኔ ከላይ የተጠቀሰሁት ዕጩ በዳይሬክተርነት ለመወዳደር መቅረቤን ተቀብያለሁ። በዚህ ቅጽ የተሰጠው መረጃ ትክክለኛ መሆኑን አረጋግጣለሁ።',
  preview: 'ቅጹን ቅድሚያ አሳይ',
  edit: 'ወደ ቅጹ ተመለስ',
  save: 'ቅጹን አስቀምጥ',
  noResults: 'ስም አልተገኘም።',
  committee: '4. ለምርጫ ኮሚቴ ብቻ',
  applicationNo: 'የማመልከቻ ቁጥር',
  receivedAt: 'የተቀበለበት ቀን',
  receivedBy: 'የተቀባይ ሙሉ ስም',
  status: 'የማመልከቻ ሁኔታ',
  pendingReceipt: 'የምርጫ ኮሚቴ መቀበያ ይጠበቃል',
  received: 'ተቀባይነት አግኝቷል',
  evidence: 'ተጨማሪ ማስረጃ ያስፈልጋል',
  ineligible: 'ብቁ አይደለም',
  approved: 'ተረጋግጦ ለምርጫ ቀርቧል',
  remarks: 'የተጨማሪ ማስታወሻ',
  chair: 'የኮሚቴ ኃላፊ ስም',
  updateStatus: 'የኮሚቴ ሁኔታን አስቀምጥ',
  loading: 'በመጫን ላይ…',
  noIdentity: 'የእርስዎ የአክሲዮን መለያ አልተረጋገጠም።',
  signedName: 'እባክዎ ፊርማዎን በሙሉ ስም ያስገቡ።',
} : {
  title: 'Director Candidate Nomination Form',
  election: 'Election period',
  candidate: '1. Candidate information',
  candidateSearch: 'Type the candidate full name',
  phone: 'Phone number',
  address: 'Address',
  education: 'Education level',
  experience: 'Work / professional experience',
  nominator: '2. Nominator information',
  nominatorSearch: 'Type the nominator full name',
  signature: 'Signature (full name)',
  date: 'Date',
  confirmation: '3. Candidate confirmation',
  confirmationText: 'I accept my nomination as a director candidate and confirm that the information in this form is accurate.',
  preview: 'Preview form',
  edit: 'Back to form',
  save: 'Save application',
  noResults: 'No matching names found.',
  committee: '4. Election Committee only',
  applicationNo: 'Application number',
  receivedAt: 'Date received',
  receivedBy: 'Received by',
  status: 'Application status',
  pendingReceipt: 'Awaiting Election Committee receipt',
  received: 'Received',
  evidence: 'Additional evidence required',
  ineligible: 'Not eligible',
  approved: 'Verified and approved for election',
  remarks: 'Additional remarks',
  chair: 'Committee chairperson name',
  updateStatus: 'Save committee status',
  loading: 'Loading…',
  noIdentity: 'Your shareholder identity could not be verified.',
  signedName: 'Enter your full name as your signature.',
});

function personName(person: NominationFormPerson | null): string {
  if (!person) return '';
  const am = [person.first_name_am, person.father_name_am, person.grandfather_name_am].filter(Boolean).join(' ');
  const en = [person.first_name_en, person.father_name_en, person.grandfather_name_en].filter(Boolean).join(' ');
  return (props.language === 'am' ? am || en : en || am) || person.public_id || '';
}

function committeeStatusLabel(status?: string | null): string {
  if (status === 'pending_receipt') return labels.value.pendingReceipt;
  if (status === 'received') return labels.value.received;
  if (status === 'evidence_required') return labels.value.evidence;
  if (status === 'ineligible') return labels.value.ineligible;
  if (status === 'approved_for_election') return labels.value.approved;
  return status || '—';
}

async function loadContext(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    context.value = await getNominationFormContext(props.electionId);
    if (!context.value.can_select_nominator && context.value.nominator) {
      nominator.value = context.value.nominator;
      nominatorQuery.value = personName(context.value.nominator);
      form.value.nominator_phone = context.value.nominator.phone ?? '';
    }
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : labels.value.noIdentity;
  } finally {
    loading.value = false;
  }
}

async function lookupCandidates(): Promise<void> {
  const query = candidateQuery.value.trim();
  candidate.value = null;
  const sequence = ++candidateSearchSequence;
  if (query.length < 2) {
    candidateOptions.value = [];
    return;
  }
  try {
    const results = await searchNominationCandidates(props.electionId, query);
    if (sequence === candidateSearchSequence) candidateOptions.value = results;
  } catch (reason) {
    if (sequence === candidateSearchSequence) error.value = reason instanceof Error ? reason.message : labels.value.noResults;
  }
}

async function lookupNominators(): Promise<void> {
  const query = nominatorQuery.value.trim();
  nominator.value = null;
  const sequence = ++nominatorSearchSequence;
  if (query.length < 2) {
    nominatorOptions.value = [];
    return;
  }
  try {
    const results = await searchNominationShareholders(props.electionId, query);
    if (sequence === nominatorSearchSequence) nominatorOptions.value = results;
  } catch (reason) {
    if (sequence === nominatorSearchSequence) error.value = reason instanceof Error ? reason.message : labels.value.noResults;
  }
}

function selectCandidate(person: NominationFormPerson): void {
  candidate.value = person;
  candidateQuery.value = personName(person);
  candidateOptions.value = [];
  form.value.candidate_phone = person.phone ?? '';
  form.value.candidate_address = person.address ?? '';
  form.value.candidate_signature = '';
  form.value.candidate_signed_date = localDate();
  error.value = '';
}

function selectNominator(person: NominationFormPerson): void {
  nominator.value = person;
  nominatorQuery.value = personName(person);
  nominatorOptions.value = [];
  form.value.nominator_phone = person.phone ?? '';
  form.value.nominator_signature = '';
  form.value.nominator_signed_date = localDate();
  error.value = '';
}

const canSelectNominator = computed(() => context.value?.can_select_nominator === true);
const canPreview = computed(() => Boolean(
  candidate.value
  && nominator.value
  && form.value.candidate_signature.trim().length >= 2
  && form.value.nominator_signature.trim().length >= 2
  && form.value.nominator_phone.trim()
  && form.value.candidate_signed_date
  && form.value.nominator_signed_date,
));

function nominationIdempotencyStorageKey(): string {
  return `arna:governance:election:${props.electionId}:nomination:${candidate.value?.id ?? 'candidate'}:${nominator.value?.shareholder_id ?? 'self'}`;
}

function getNominationIdempotencyKey(payload: Record<string, unknown>): string {
  const storageKey = nominationIdempotencyStorageKey();
  const fingerprint = JSON.stringify(payload);
  try {
    if (typeof window === 'undefined') return crypto.randomUUID();
    const stored = window.localStorage.getItem(storageKey);
    const previous = stored ? JSON.parse(stored) as { key?: unknown; fingerprint?: unknown } : null;
    if (typeof previous?.key === 'string' && previous.fingerprint === fingerprint) return previous.key;
    const key = crypto.randomUUID();
    window.localStorage.setItem(storageKey, JSON.stringify({ key, fingerprint }));
    return key;
  } catch {
    return crypto.randomUUID();
  }
}

function clearNominationIdempotencyKey(): void {
  try {
    if (typeof window !== 'undefined') window.localStorage.removeItem(nominationIdempotencyStorageKey());
  } catch {
    // Storage can be unavailable in restricted browser contexts; the API remains authoritative.
  }
}

function previewForm(): void {
  if (!canPreview.value) {
    error.value = labels.value.signedName;
    return;
  }
  error.value = '';
  preview.value = true;
}

async function saveForm(): Promise<void> {
  if (!candidate.value || !candidate.value.id || !nominator.value || !canPreview.value) return;
  if (canSelectNominator.value && !nominator.value.shareholder_id) {
    error.value = 'Select an active shareholder as the nominator.';
    return;
  }
  busy.value = true;
  error.value = '';
  success.value = '';
  try {
    const nominationPayload = {
      candidate_person_id: Number(candidate.value.id),
      ...(canSelectNominator.value ? { nominator_shareholder_id: Number(nominator.value.shareholder_id) } : {}),
      candidate_phone: form.value.candidate_phone,
      candidate_address: form.value.candidate_address,
      education_level: form.value.education_level,
      work_experience: form.value.work_experience,
      candidate_signature: form.value.candidate_signature.trim(),
      candidate_signed_date: form.value.candidate_signed_date,
      nominator_phone: form.value.nominator_phone,
      nominator_signature: form.value.nominator_signature.trim(),
      nominator_signed_date: form.value.nominator_signed_date,
    };
    const payload = {
      ...nominationPayload,
      idempotency_key: getNominationIdempotencyKey(nominationPayload),
    };
    receipt.value = await submitElectionNomination(props.electionId, payload);
    success.value = receipt.value.application_number
      ? `Application saved: ${receipt.value.application_number}`
      : 'Application saved.';
    clearNominationIdempotencyKey();
    preview.value = false;
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : 'The application could not be saved.';
  } finally {
    busy.value = false;
  }
}

async function saveCommitteeStatus(): Promise<void> {
  if (!receipt.value || !form.value.committee_head_name.trim() || !form.value.committee_signature.trim()) return;
  busy.value = true;
  error.value = '';
  success.value = '';
  try {
    const updated = await updateElectionNominationCommitteeStatus(props.electionId, receipt.value.id, {
      committee_status: form.value.committee_status,
      committee_remarks: form.value.committee_remarks,
      committee_head_name: form.value.committee_head_name.trim(),
      committee_signature: form.value.committee_signature.trim(),
      committee_signed_date: form.value.committee_signed_date,
    });
    receipt.value = { ...receipt.value, ...updated };
    success.value = 'Committee status saved.';
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : 'Committee status could not be saved.';
  } finally {
    busy.value = false;
  }
}

watch(() => props.electionId, () => {
  context.value = null;
  candidate.value = null;
  nominator.value = null;
  receipt.value = null;
  preview.value = false;
  void loadContext();
});

onMounted(loadContext);
</script>

<template>
  <section class="director-nomination-form" aria-labelledby="director-nomination-title">
    <header>
      <h2 id="director-nomination-title">{{ labels.title }}</h2>
      <p>{{ labels.election }}: {{ electionLabel || electionId }}</p>
    </header>

    <p v-if="loading" role="status">{{ labels.loading }}</p>
    <template v-else>
      <p v-if="error" class="form-message form-error" role="alert">{{ error }}</p>
      <p v-if="success" class="form-message form-success" role="status">{{ success }}</p>

      <template v-if="!receipt">
        <template v-if="!preview">
          <section class="form-section">
            <h3>{{ labels.candidate }}</h3>
            <label>{{ labels.candidateSearch }}
              <input v-model="candidateQuery" type="search" autocomplete="off" @input="lookupCandidates">
            </label>
            <ul v-if="candidateOptions.length" class="suggestions" role="listbox">
              <li v-for="person in candidateOptions" :key="person.id">
                <button type="button" role="option" @click="selectCandidate(person)">
                  {{ personName(person) }} <small v-if="person.public_id">{{ person.public_id }}</small>
                </button>
              </li>
            </ul>
            <p v-if="candidateQuery.trim().length >= 2 && !candidateOptions.length && !candidate" class="hint">{{ labels.noResults }}</p>
            <p v-if="candidate" class="selected-person">{{ personName(candidate) }}</p>
            <label>{{ labels.phone }}<input v-model="form.candidate_phone" type="tel" maxlength="20"></label>
            <label>{{ labels.address }}<input v-model="form.candidate_address" maxlength="255"></label>
            <label>{{ labels.education }}<input v-model="form.education_level" maxlength="160"></label>
            <label>{{ labels.experience }}<textarea v-model="form.work_experience" rows="2" maxlength="5000"></textarea></label>
          </section>

          <section class="form-section">
            <h3>{{ labels.nominator }}</h3>
            <template v-if="canSelectNominator">
              <label>{{ labels.nominatorSearch }}
                <input v-model="nominatorQuery" type="search" autocomplete="off" @input="lookupNominators">
              </label>
              <ul v-if="nominatorOptions.length" class="suggestions" role="listbox">
                <li v-for="person in nominatorOptions" :key="person.shareholder_id">
                  <button type="button" role="option" @click="selectNominator(person)">
                    {{ personName(person) }}
                  </button>
                </li>
              </ul>
              <p v-if="nominatorQuery.trim().length >= 2 && !nominatorOptions.length && !nominator" class="hint">{{ labels.noResults }}</p>
            </template>
            <p v-else class="selected-person">{{ personName(nominator) }}</p>
            <label>{{ labels.phone }}<input v-model="form.nominator_phone" type="tel" maxlength="20"></label>
            <label>{{ labels.signature }}<input v-model="form.nominator_signature" maxlength="160" required></label>
            <label>{{ labels.date }}<input v-model="form.nominator_signed_date" type="date" required></label>
          </section>

          <section class="form-section">
            <h3>{{ labels.confirmation }}</h3>
            <p>{{ labels.confirmationText }}</p>
            <p class="selected-person">{{ personName(candidate) }}</p>
            <label>{{ labels.signature }}<input v-model="form.candidate_signature" maxlength="160" required></label>
            <label>{{ labels.date }}<input v-model="form.candidate_signed_date" type="date" required></label>
          </section>

          <button class="button-primary" type="button" :disabled="!canPreview || busy" @click="previewForm">{{ labels.preview }}</button>
        </template>

        <section v-else class="form-preview">
          <h3>{{ labels.title }} — የቅጽ ቅድመ እይታ</h3>
          <p><strong>{{ labels.election }}:</strong> {{ electionLabel || electionId }}</p>
          <h4>{{ labels.candidate }}</h4>
          <p>{{ personName(candidate) }} · {{ form.candidate_phone }} · {{ form.candidate_address }}</p>
          <p>{{ labels.education }}: {{ form.education_level || '—' }}</p>
          <p>{{ labels.experience }}: {{ form.work_experience || '—' }}</p>
          <h4>{{ labels.nominator }}</h4>
          <p>{{ personName(nominator) }} · {{ form.nominator_phone }}</p>
          <p>{{ labels.signature }}: {{ form.nominator_signature }} · {{ form.nominator_signed_date }}</p>
          <h4>{{ labels.confirmation }}</h4>
          <p>{{ labels.confirmationText }}</p>
          <p>{{ personName(candidate) }} · {{ form.candidate_signature }} · {{ form.candidate_signed_date }}</p>
          <div class="form-actions">
            <button type="button" @click="preview = false">{{ labels.edit }}</button>
            <button class="button-primary" type="button" :disabled="busy" @click="saveForm">{{ labels.save }}</button>
          </div>
        </section>
      </template>

      <template v-else>
        <section class="form-section">
          <h3>{{ labels.committee }}</h3>
          <dl>
            <dt>{{ labels.applicationNo }}</dt><dd>{{ receipt.application_number || receipt.id }}</dd>
            <dt>{{ labels.receivedAt }}</dt><dd>{{ receipt.committee_received_at || '—' }}</dd>
            <dt>{{ labels.receivedBy }}</dt><dd>{{ receipt.committee_received_by_name || '—' }}</dd>
            <dt>{{ labels.status }}</dt><dd>{{ committeeStatusLabel(receipt.committee_status) }}</dd>
          </dl>
        </section>
        <section v-if="canSelectNominator" class="form-section">
          <h3>{{ labels.committee }}</h3>
          <label>{{ labels.status }}
            <select v-model="form.committee_status">
              <option value="received">{{ labels.received }}</option>
              <option value="evidence_required">{{ labels.evidence }}</option>
              <option value="ineligible">{{ labels.ineligible }}</option>
              <option value="approved_for_election">{{ labels.approved }}</option>
            </select>
          </label>
          <label>{{ labels.remarks }}<textarea v-model="form.committee_remarks" rows="2"></textarea></label>
          <label>{{ labels.chair }}<input v-model="form.committee_head_name" maxlength="160"></label>
          <label>{{ labels.signature }}<input v-model="form.committee_signature" maxlength="160"></label>
          <label>{{ labels.date }}<input v-model="form.committee_signed_date" type="date"></label>
          <button class="button-primary" type="button" :disabled="busy || !form.committee_head_name.trim() || !form.committee_signature.trim()" @click="saveCommitteeStatus">{{ labels.updateStatus }}</button>
        </section>
      </template>
    </template>
  </section>
</template>

<style scoped>
.director-nomination-form { display: grid; gap: 1rem; min-width: 0; }
.director-nomination-form header h2, .director-nomination-form header p { margin: 0; }
.form-section, .form-preview { display: grid; gap: .75rem; padding: 1rem; border: 1px solid var(--arna-color-border, #d5d9df); border-radius: .75rem; }
.form-section h3, .form-preview h3, .form-preview h4 { margin: 0; }
.form-section label { display: grid; gap: .35rem; }
.form-section input, .form-section textarea, .form-section select { width: 100%; min-height: 2.5rem; padding: .6rem .7rem; border: 1px solid var(--arna-color-border, #d5d9df); border-radius: .5rem; font: inherit; background: var(--arna-color-surface, #fff); color: inherit; }
.form-section textarea { min-height: 5rem; }
.suggestions { display: grid; gap: .25rem; padding: .25rem; margin: 0; list-style: none; border: 1px solid var(--arna-color-border, #d5d9df); border-radius: .5rem; }
.suggestions button { width: 100%; padding: .55rem; text-align: left; border: 0; border-radius: .35rem; background: transparent; color: inherit; }
.suggestions button:hover, .suggestions button:focus-visible { background: var(--arna-color-surface-subtle, #f4f5f7); }
.suggestions small { display: block; opacity: .65; }
.selected-person, .hint, .form-message { margin: 0; padding: .65rem; border-radius: .45rem; background: var(--arna-color-surface-subtle, #f4f5f7); }
.form-error { color: var(--arna-color-danger, #a21); }
.form-success { color: var(--arna-color-success, #176b42); }
.form-actions { display: flex; flex-wrap: wrap; gap: .5rem; }
.form-actions button, .director-nomination-form button { min-height: 2.5rem; padding: .55rem .85rem; border: 1px solid var(--arna-color-border, #d5d9df); border-radius: .5rem; background: var(--arna-color-surface, #fff); color: inherit; }
.director-nomination-form button.button-primary, .form-actions button.button-primary { border-color: var(--arna-color-primary, #315d9b); background: var(--arna-color-primary, #315d9b); color: #fff; }
.director-nomination-form button:disabled { opacity: .55; cursor: not-allowed; }
dl { display: grid; grid-template-columns: minmax(9rem, auto) 1fr; gap: .4rem .75rem; margin: 0; }
dt { font-weight: 600; }
dd { margin: 0; overflow-wrap: anywhere; }
</style>
