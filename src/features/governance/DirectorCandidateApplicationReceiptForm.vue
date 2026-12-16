<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { getNominationFormContext, updateElectionNominationCommitteeStatus } from './election-api';
import type { ElectionCandidate } from './election-api';

type NominationRow = ElectionCandidate['nominations'][number];
type ReceiptStatus = 'received' | 'evidence_required' | 'not_accepted';

const props = defineProps<{
  electionId: number;
  candidateName: string;
  candidate: ElectionCandidate;
  nominatorName: string;
  electionLabel?: string;
  nomination: NominationRow;
  language: 'am' | 'en';
}>();
const emit = defineEmits<{ saved: [] }>();

const receipt = ref<NominationRow>({ ...props.nomination });
const status = ref<ReceiptStatus>('received');
const signature = ref('');
const signedDate = ref(localDate());
const busy = ref(false);
const canManageReceipt = ref(false);
const error = ref('');
const success = ref('');

function localDate(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

watch(() => props.nomination, (value) => {
  receipt.value = { ...value };
  status.value = 'received';
  signature.value = '';
  signedDate.value = localDate();
}, { immediate: true });

const labels = computed(() => props.language === 'am' ? {
  company: 'የማሌ ዓርና አክሲዮን ማኅበር',
  election: 'የዳይሬክተር ምርጫ',
  title: 'ቅጽ 02፡ የዕጩ ማመልከቻ መቀበያ ቅጽ',
  qualification: 'የተገለጸ ብቃት / የሙያ መረጃ',
  phoneIdentifier: 'ስልክ / መለያ መረጃ',
  note: 'ይህ ቅጽ ማመልከቻው መቅረቡንና መቀበሉን ብቻ ያረጋግጣል፤ የዕጩን ብቁነት ወይም ለምርጫ መፍቀድን አያረጋግጥም።',
  copyNote: 'የመቀበያ ቅጹ ቅጂ ለአቅራቢው ይሰጥ።',
  number: 'የማመልከቻ ቁጥር',
  submitted: 'የቀረበበት ቀን',
  candidate: 'የዕጩ ሙሉ ስም',
  nominator: 'የአቅራቢው ሙሉ ስም',
  status: 'የማመልከቻው ሁኔታ',
  received: 'ተቀብሏል',
  evidence: 'ተጨማሪ ማስረጃ ያስፈልጋል',
  notAccepted: 'አልተቀበለም',
  ineligible: 'ብቁ አይደለም',
  approved: 'ተረጋግጦ ለምርጫ ቀርቧል',
  receivedBy: 'የተቀባይ ሙሉ ስም',
  signature: 'ፊርማ',
  date: 'ቀን',
  save: 'መቀበያውን መዝግብ',
  print: 'ቅጹን አትም',
  pending: 'የኮሚቴ መቀበያ ይጠበቃል',
  locked: 'የመቀበያ ውሳኔ ተመዝግቧል',
  signedBy: 'የተፈረመው በ',
  error: 'የመቀበያ መዝገቡን ማስቀመጥ አልተቻለም።',
} : {
  company: 'Maale Arna Share Company',
  election: 'Director Election',
  title: 'Form 02: Candidate Application Receipt',
  qualification: 'Stated qualifications / professional information',
  phoneIdentifier: 'Phone / identifier information',
  note: 'This form confirms submission and receipt only; it does not confirm candidate eligibility or approval for election.',
  copyNote: 'A copy of this receipt must be given to the applicant.',
  number: 'Application number',
  submitted: 'Date submitted',
  candidate: 'Candidate full name',
  nominator: 'Applicant / nominator full name',
  status: 'Application status',
  received: 'Received',
  evidence: 'Additional evidence required',
  notAccepted: 'Not accepted',
  ineligible: 'Not eligible',
  approved: 'Approved for election',
  receivedBy: 'Receiving official',
  signature: 'Signature (type full name)',
  date: 'Date',
  save: 'Record receipt',
  print: 'Print receipt',
  pending: 'Awaiting Election Committee receipt',
  locked: 'Receipt decision recorded',
  signedBy: 'Recorded by',
  error: 'The receipt could not be saved.',
});

const canRecord = computed(() => ['pending_receipt', 'evidence_required'].includes(
  receipt.value.committee_status ?? 'pending_receipt',
));
const statusLabel = computed(() => {
  const current = receipt.value.committee_status;
  if (current === 'received') return labels.value.received;
  if (current === 'evidence_required') return labels.value.evidence;
  if (current === 'not_accepted') return labels.value.notAccepted;
  if (current === 'ineligible') return labels.value.ineligible;
  if (current === 'approved_for_election') return labels.value.approved;
  return labels.value.pending;
});
const applicationNumber = computed(() => receipt.value.application_number || `#${receipt.value.id}`);
const hasRecordedReceipt = computed(() => Boolean(receipt.value.committee_received_at));

function formatDate(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

async function saveReceipt(): Promise<void> {
  if (!canRecord.value || signature.value.trim().length < 2 || !signedDate.value) return;
  busy.value = true;
  error.value = '';
  success.value = '';
  try {
    const updated = await updateElectionNominationCommitteeStatus(props.electionId, receipt.value.id, {
      committee_status: status.value,
      committee_signature: signature.value.trim(),
      committee_signed_date: signedDate.value,
    });
    receipt.value = { ...receipt.value, ...updated };
    success.value = labels.value.locked;
    emit('saved');
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : labels.value.error;
  } finally {
    busy.value = false;
  }
}

async function loadReceiptPermission(): Promise<void> {
  try {
    const context = await getNominationFormContext(props.electionId);
    canManageReceipt.value = context.can_select_nominator === true;
  } catch {
    canManageReceipt.value = false;
  }
}

function printReceipt(): void {
  window.print();
}

onMounted(loadReceiptPermission);
</script>

<template>
  <section class="form02-receipt" aria-labelledby="form02-receipt-title">
    <header class="receipt-heading no-print">
      <h4 id="form02-receipt-title">{{ labels.title }}</h4>
      <span class="receipt-state">{{ statusLabel }}</span>
    </header>

    <p v-if="error" class="receipt-error no-print" role="alert">{{ error }}</p>
    <p v-if="success" class="receipt-success no-print" role="status">{{ success }}</p>

    <div class="receipt-print">
      <div class="print-header"><h3>{{ labels.company }}</h3><p>{{ labels.election }}<span v-if="electionLabel"> · {{ electionLabel }}</span></p><h2 class="print-title">{{ labels.title }}</h2></div>
      <dl class="receipt-fields">
        <div><dt>{{ labels.number }}</dt><dd>{{ applicationNumber }}</dd></div>
        <div><dt>{{ labels.submitted }}</dt><dd>{{ formatDate(receipt.submitted_at) }}</dd></div>
        <div><dt>{{ labels.candidate }}</dt><dd>{{ candidateName }}</dd></div>
        <div><dt>{{ labels.qualification }}</dt><dd>{{ [candidate.education_level, candidate.work_experience].filter(Boolean).join(' · ') || '—' }}</dd></div>
        <div><dt>{{ labels.nominator }}</dt><dd>{{ nominatorName }}</dd></div>
        <div><dt>{{ labels.phoneIdentifier }}</dt><dd>{{ nomination.nominator_phone || '—' }}</dd></div>
        <div><dt>{{ labels.status }}</dt><dd>{{ statusLabel }}</dd></div>
        <div><dt>{{ labels.receivedBy }}</dt><dd>{{ receipt.committee_received_by_name || '—' }}</dd></div>
        <div><dt>{{ labels.signature }}</dt><dd>{{ receipt.committee_signature || '____________________________' }}</dd></div>
        <div><dt>{{ labels.date }}</dt><dd>{{ receipt.committee_signed_date || '________________' }}</dd></div>
      </dl>
    </div>

    <div v-if="canRecord && canManageReceipt" class="receipt-editor no-print">
      <label>{{ labels.status }}
        <select v-model="status" class="field">
          <option value="received">{{ labels.received }}</option>
          <option value="evidence_required">{{ labels.evidence }}</option>
          <option value="not_accepted">{{ labels.notAccepted }}</option>
        </select>
      </label>
      <label>{{ labels.signature }}
        <input v-model="signature" class="field" maxlength="160" autocomplete="name" required>
      </label>
      <label>{{ labels.date }}
        <input v-model="signedDate" class="field" type="date" required>
      </label>
      <button class="button-primary" type="button" :disabled="busy || signature.trim().length < 2 || !signedDate" @click="saveReceipt">
        {{ busy ? '…' : labels.save }}
      </button>
    </div>
    <div class="receipt-actions no-print">
      <p v-if="!canRecord" class="receipt-locked">{{ labels.locked }}</p>
      <p class="receipt-note">{{ labels.note }}</p>
      <p class="receipt-note">{{ labels.copyNote }}</p>
      <button v-if="hasRecordedReceipt" type="button" class="button-quiet" @click="printReceipt">{{ labels.print }}</button>
    </div>
  </section>
</template>

<style scoped>
.form02-receipt { display:grid; gap:.75rem; padding:.9rem; border:1px solid var(--color-border,#dce1e6); border-radius:.65rem; background:var(--color-surface-muted,#f8f9fa); }
.receipt-heading,.receipt-actions { display:flex; align-items:center; justify-content:space-between; gap:.75rem; flex-wrap:wrap; }
.receipt-heading h4,.print-title { margin:0; }
.print-header { text-align:center; margin-bottom:1rem; }
.print-header h3,.print-header p { margin:.2rem 0; }
.receipt-state { font-size:.82rem; font-weight:650; }
.receipt-fields { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.65rem 1rem; margin:0; }
.receipt-fields div { min-width:0; }
.receipt-fields dt { color:var(--color-text-muted,#68717b); font-size:.78rem; }
.receipt-fields dd { margin:.15rem 0 0; overflow-wrap:anywhere; font-weight:600; }
.receipt-editor { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.7rem; }
.receipt-editor label { display:grid; gap:.3rem; }
.receipt-editor button { justify-self:start; }
.field { width:100%; min-width:0; }
.receipt-error { color:var(--color-danger,#a32626); }
.receipt-success { color:var(--color-success,#176b3a); }
.receipt-locked,.receipt-note { margin:0; color:var(--color-text-muted,#68717b); }
.button-quiet { border:1px solid var(--color-border,#cfd5dc); border-radius:.5rem; padding:.5rem .8rem; background:transparent; }
@media(max-width:640px) { .receipt-fields,.receipt-editor { grid-template-columns:1fr; } }
@media print {
  :global(body *) { visibility:hidden !important; }
  .receipt-print,.receipt-print * { visibility:visible !important; }
  .receipt-print { position:absolute; left:0; top:0; width:100%; padding:1.5rem; background:#fff; color:#000; }
  .receipt-fields { grid-template-columns:1fr 1fr; }
  .receipt-fields dt { color:#333; }
}
</style>
