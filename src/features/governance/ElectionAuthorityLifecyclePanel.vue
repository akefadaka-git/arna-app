<script setup lang="ts">
import { computed, ref } from 'vue';
import PermissionGate from '@/components/patterns/PermissionGate';
import { uploadFile } from '@/features/files/service';
import {
  recordElectionAuthorityEvidence,
  reviewElectionAuthorityEvidence,
  verifyElectionAuthorityEvidence,
  transitionGovernanceElection,
} from './election-api';
import type { ElectionAuthorityEvidence, ElectionTransition, GovernanceElection } from './election-api';

const props = defineProps<{
  election: GovernanceElection;
  evidence: readonly ElectionAuthorityEvidence[];
  transitions: readonly ElectionTransition[];
  language: 'en' | 'am';
}>();
const emit = defineEmits<{ refresh: [] }>();

const t = computed(() => props.language === 'am' ? {
title:'የሥልጣን ማስረጃና የምርጫ ሂደት', intro:'እያንዳንዱ አስፈላጊ እርምጃ በGovernance API ይረጋገጣል እና ይመዘገባል።',
record:'የሥልጣን ሰነድ መዝግብ', recordHelp:'የታተመና የተፈቀደ ምንጭ ሰነድ ይጫኑ።', type:'የሰነድ ዓይነት', reference:'የሰነድ ማጣቀሻ', date:'የሰነድ ቀን', document:'የታተመ ሰነድ', uploadRecord:'ጫንና መዝግብ', uploadPermission:'የፋይል ጭነትና የምርጫ አስተዳደር ፈቃድ ያስፈልጋል။',
register:'የማስረጃ መዝገብ', review:'ገምግም', reject:'ውድቅ አድርግ', verify:'የሥልጣን ማስረጃ አረጋግጥ', reviewReason:'የገምጋሚ ምክንያት', verifyReason:'የማረጋገጫ ምክንያት', recordedBy:'የመዘገበው', reviewed:'የተገመገመበት', verified:'የተረጋገጠበት', noEvidence:'የሥልጣን ማስረጃ አልተመዘገበም።',
lifecycle:'የምርጫ ሂደት ለውጥ', lifecycleHelp:'ለውጦች በስሪት ቁጥጥርና በማስረጃ የተደገፉ ሲሆኑ በአገልጋዩ ይፈተሻሉ።',
action:'እርምጃ', authorize:'ምርጫውን ፍቀድ', schedule:'ምርጫውን መርሐ ግብር አውጣ', suspend:'ምርጫውን አግድ', resume:'ምርጫውን አስቀጥል', cancel:'ምርጫውን ሰርዝ', archive:'ወደ ማህደር አስገባ',
reason:'ምክንያት', transitionDocument:'የለውጥ ደጋፊ ሰነድ', authorityVersion:'የሥልጣን ስሪት', ruleSetVersion:'የደንብ ስብስብ ስሪት', ruleSetSource:'የታተመ የደንብ ምንጭ', authorityRequirement:'የተለየ የተረጋገጠ የሥልጣን ማስረጃና የታተመ የምርጫ ደንብ ምንጭ ያስፈልጋል።',
scheduledStart:'የታቀደ መጀመሪያ', scheduledEnd:'የታቀደ መጨረሻ', timezone:'የIANA የሰዓት ክልል', submit:'የሂደት ለውጡን አስገባ', status:'የአሁኑ ሁኔታ', version:'የአሁኑ ስሪት', stale:'ያለፈ ስሪት ይከለከላል፤ እንደገና ከመሞከርዎ በፊት ያድሱ።', audit:'የሂደት ለውጥ መዝገብ', noTransitions:'የሂደት ለውጥ አልተመዘገበም።',
errPublished:'የተጫነው ሰነድ ገና አልታተመም።', errRecord:'የሥልጣን ማስረጃውን መመዝገብ አልተቻለም።', errReview:'የማስረጃ ግምገማ አልተሳካም።', errVerify:'የሥልጣን ማረጋገጫ አልተሳካም።', errTransition:'የሂደት ለውጡ አልተሳካም። የምርጫውን ስሪት ያድሱና ያረጋግጡ።',
needReview:'ቢያንስ 10 ቁምፊ ያለው የግምገማ ምክንያት ያስገቡ።', needVerify:'ቢያንስ 10 ቁምፊ ያለው የማረጋገጫ ምክንያት ያስገቡ።', needTransition:'የለውጥ ሰነድና ቢያንስ 5 ቁምፊ ያለው ምክንያት ያስፈልጋል።', needAuthorize:'የተረጋገጠ የሥልጣን ማስረጃ፣ የታተመ የደንብ ሰነድና የስሪት መለያዎች ያስፈልጋሉ።', needSchedule:'የመጀመሪያ/መጨረሻ ሰዓትና የIANA የሰዓት ክልል ያስፈልጋሉ።',
successRecord:'የሥልጣን ማስረጃ ተጭኖ ለገለልተኛ ግምገማ ተመዝግቧል።', successReview:'የማስረጃ ግምገማ ተመዝግቧል።', successReject:'ማስረጃው ውድቅ ተደርጓል።', successVerify:'የሥልጣን ማስረጃ ተረጋግጧል።', successTransition:'የምርጫ ሂደት ለውጡ ተመዝግቧል።',
statusPending:'ግምገማ በመጠባበቅ ላይ', statusReviewed:'ተገምግሟል', statusVerified:'ተረጋግጧል', statusRejected:'ውድቅ ተደርጓል'
} : {
title:'Authority evidence and lifecycle', intro:'Every consequential action is checked and persisted by the Governance API.', record:'Record authority instrument', recordHelp:'Upload a published, tenant-owned source document. The API records its digest and requires a different reviewer and verifier.',
type:'Instrument type', reference:'Instrument reference', date:'Instrument date', document:'Published document', uploadRecord:'Upload and record', uploadPermission:'File upload and election management permissions are required to add an authority instrument.',
register:'Evidence register', review:'Mark reviewed', reject:'Reject evidence', verify:'Verify authority', reviewReason:'Independent review rationale', verifyReason:'Verification rationale', recordedBy:'Recorded by', reviewed:'Reviewed', verified:'Verified', noEvidence:'No authority evidence has been recorded for this election.',
lifecycle:'Election lifecycle transition', lifecycleHelp:'Transitions are version-checked, evidence-backed and subject to server-side legal and authority guards.', action:'Action', authorize:'Authorize election', schedule:'Schedule election', suspend:'Suspend election', resume:'Resume election', cancel:'Cancel election', archive:'Archive cancelled election',
reason:'Reason', transitionDocument:'Transition evidence document', authorityVersion:'Authority version', ruleSetVersion:'Rule-set version', ruleSetSource:'Published rule-set source', authorityRequirement:'Requires a separately verified authority instrument and a published, versioned election rule-set source.',
scheduledStart:'Scheduled start', scheduledEnd:'Scheduled end', timezone:'IANA timezone', submit:'Submit lifecycle transition', status:'Current status', version:'Current version', stale:'Stale versions are rejected; reload before retrying.', audit:'Lifecycle audit trail', noTransitions:'No lifecycle transitions recorded.',
errPublished:'The uploaded document is not published. Publish it through File Management before using it as election evidence.', errRecord:'Authority evidence could not be recorded.', errReview:'Evidence review failed.', errVerify:'Authority verification failed.', errTransition:'Lifecycle transition failed. Refresh and check the current election version.',
needReview:'Enter a review rationale of at least 10 characters.', needVerify:'Enter a verification rationale of at least 10 characters.', needTransition:'A transition requires a supporting published document and a reason of at least 5 characters.', needAuthorize:'Authorization requires verified authority evidence, a published rule-set document, and both version identifiers.', needSchedule:'Scheduling requires start/end times and an IANA timezone.',
successRecord:'Authority evidence uploaded and recorded for independent review.', successReview:'Evidence review recorded.', successReject:'Evidence rejected with rationale.', successVerify:'Authority verified. The API revalidated the published document digest.', successTransition:'Election lifecycle transition persisted.',
statusPending:'Pending review', statusReviewed:'Reviewed', statusVerified:'Verified', statusRejected:'Rejected'
});
function statusLabel(status: string): string {
 return ({pending_review:t.value.statusPending, reviewed:t.value.statusReviewed, verified:t.value.statusVerified, rejected:t.value.statusRejected} as Record<string,string>)[status] ?? status;
}

const busy = ref(false);
const error = ref('');
const success = ref('');
const instrumentType = ref('general_assembly_resolution');
const instrumentReference = ref('');
const instrumentDate = ref('');
const evidenceFile = ref<File | null>(null);
const reviewReasons = ref<Record<number, string>>({});
const verificationReasons = ref<Record<number, string>>({});
const lifecycleAction = ref<'authorize' | 'schedule' | 'suspend' | 'resume' | 'cancel' | 'archive'>('authorize');
const lifecycleReason = ref('');
const lifecycleEvidenceFile = ref<File | null>(null);
const authorityVersion = ref('');
const ruleSetVersion = ref('');
const ruleSetFile = ref<File | null>(null);
const scheduleStart = ref('');
const scheduleEnd = ref('');
const timezone = ref('Africa/Addis_Ababa');

const selectedVerifiedEvidence = computed(() => props.evidence.find((item) => item.status === 'verified') ?? null);
const lifecyclePermission = computed(() => ({
  authorize: 'governance.election.authorize',
  schedule: 'governance.election.schedule',
  suspend: 'governance.election.suspend',
  resume: 'governance.election.suspend',
  cancel: 'governance.election.cancel',
  archive: 'governance.election.archive',
}[lifecycleAction.value]));

function sha256Hex(bytes: ArrayBuffer): Promise<string> {
  return crypto.subtle.digest('SHA-256', bytes).then((digest) =>
    Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join(''),
  );
}

async function uploadAndDigest(file: File): Promise<{ id: number; digest: string }> {
  const digest = await sha256Hex(await file.arrayBuffer());
  const resource = await uploadFile(file);
  if (resource.status !== 'published') throw new Error('The uploaded document is not published. Publish it through File Management before using it as election evidence.');
  return { id: resource.id, digest };
}

async function recordEvidence(): Promise<void> {
  if (!evidenceFile.value || !instrumentReference.value.trim()) return;
  busy.value = true; error.value = ''; success.value = '';
  try {
    const { id } = await uploadAndDigest(evidenceFile.value);
    await recordElectionAuthorityEvidence(props.election.id, {
      instrument_type: instrumentType.value,
      instrument_reference: instrumentReference.value.trim(),
      ...(instrumentDate.value ? { instrument_date: instrumentDate.value } : {}),
      document_id: id,
    });
    evidenceFile.value = null;
    instrumentReference.value = '';
    instrumentDate.value = '';
    success.value = 'Authority evidence uploaded and recorded for independent review.';
    emit('refresh');
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Authority evidence could not be recorded.';
  } finally { busy.value = false; }
}

async function reviewEvidence(item: ElectionAuthorityEvidence, decision: 'reviewed' | 'rejected'): Promise<void> {
  const reason = (reviewReasons.value[item.id] ?? '').trim();
  if (reason.length < 10) { error.value = 'Enter a review rationale of at least 10 characters.'; return; }
  busy.value = true; error.value = ''; success.value = '';
  try {
    await reviewElectionAuthorityEvidence(props.election.id, item.id, decision, reason);
    success.value = decision === 'reviewed' ? 'Evidence review recorded.' : 'Evidence rejected with rationale.';
    emit('refresh');
  } catch (cause) { error.value = cause instanceof Error ? cause.message : 'Evidence review failed.'; }
  finally { busy.value = false; }
}

async function verifyEvidence(item: ElectionAuthorityEvidence): Promise<void> {
  const reason = (verificationReasons.value[item.id] ?? '').trim();
  if (reason.length < 10) { error.value = 'Enter a verification rationale of at least 10 characters.'; return; }
  busy.value = true; error.value = ''; success.value = '';
  try {
    await verifyElectionAuthorityEvidence(props.election.id, item.id, reason);
    success.value = 'Authority verified. The API revalidated the published document digest.';
    emit('refresh');
  } catch (cause) { error.value = cause instanceof Error ? cause.message : 'Authority verification failed.'; }
  finally { busy.value = false; }
}

async function transition(): Promise<void> {
  if (!lifecycleEvidenceFile.value || lifecycleReason.value.trim().length < 5) {
    error.value = 'A transition requires a supporting published document and a reason of at least 5 characters.';
    return;
  }
  if (lifecycleAction.value === 'authorize' && (!selectedVerifiedEvidence.value || !ruleSetFile.value || !authorityVersion.value.trim() || !ruleSetVersion.value.trim())) {
    error.value = 'Authorization requires verified authority evidence, a published rule-set document, and both version identifiers.';
    return;
  }
  if (lifecycleAction.value === 'schedule' && (!scheduleStart.value || !scheduleEnd.value || !timezone.value.trim())) {
    error.value = 'Scheduling requires start/end times and an IANA timezone.';
    return;
  }
  busy.value = true; error.value = ''; success.value = '';
  try {
    const transitionEvidence = await uploadAndDigest(lifecycleEvidenceFile.value);
    const payload: Record<string, unknown> = {
      action: lifecycleAction.value,
      expected_version: props.election.version,
      reason: lifecycleReason.value.trim(),
      evidence_references: [`file:${transitionEvidence.id}:${transitionEvidence.digest}`],
    };
    if (lifecycleAction.value === 'authorize' && selectedVerifiedEvidence.value && ruleSetFile.value) {
      const ruleSet = await uploadAndDigest(ruleSetFile.value);
      payload.authority = {
        authority_reference: selectedVerifiedEvidence.value.instrument_reference,
        authority_document_id: selectedVerifiedEvidence.value.document_id,
        authority_evidence_id: selectedVerifiedEvidence.value.id,
        authority_evidence_digest: selectedVerifiedEvidence.value.content_sha256,
        authority_version: authorityVersion.value.trim(),
        rule_set_document_id: ruleSet.id,
        rule_set_version: ruleSetVersion.value.trim(),
        rule_set_digest: ruleSet.digest,
      };
    }
    if (lifecycleAction.value === 'schedule') {
      payload.schedule = {
        scheduled_start_at: new Date(scheduleStart.value).toISOString(),
        scheduled_end_at: new Date(scheduleEnd.value).toISOString(),
        timezone: timezone.value.trim(),
      };
    }
    await transitionGovernanceElection(props.election.id, payload);
    lifecycleReason.value = '';
    lifecycleEvidenceFile.value = null;
    ruleSetFile.value = null;
    success.value = 'Election lifecycle transition persisted.';
    emit('refresh');
  } catch (cause) { error.value = cause instanceof Error ? cause.message : 'Lifecycle transition failed. Refresh and check the current election version.'; }
  finally { busy.value = false; }
}
</script>

<template>
  <div class="authority-admin">
    <header class="section-heading">
      <div><h3>Authority evidence and lifecycle</h3><p>Every consequential action is checked and persisted by the Governance API.</p></div>
      <span class="version-pill">Election v{{ election.version }}</span>
    </header>

    <p v-if="error" class="feedback feedback-error" role="alert">{{ error }}</p>
    <p v-if="success" class="feedback feedback-success" role="status">{{ success }}</p>

    <section class="admin-card">
      <h4>Record authority instrument</h4>
      <p>Upload a published, tenant-owned source document. The API records its digest and requires a different reviewer and verifier.</p>
      <PermissionGate :permission="['file.upload', 'governance.election.manage']" mode="all">
        <div class="form-grid">
          <label>Instrument type
            <select v-model="instrumentType" class="field">
              <option value="general_assembly_resolution">General Assembly resolution</option>
              <option value="board_resolution">Board resolution</option>
              <option value="regulatory_order">Regulatory order</option>
              <option value="other">Other authoritative instrument</option>
            </select>
          </label>
          <label>Instrument reference<input v-model="instrumentReference" class="field" maxlength="180" required></label>
          <label>Instrument date<input v-model="instrumentDate" class="field" type="date"></label>
          <label>Published document<input class="field" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" @change="evidenceFile = ($event.target as HTMLInputElement).files?.[0] ?? null"></label>
          <button class="button button-primary" type="button" :disabled="busy || !evidenceFile || !instrumentReference.trim()" @click="recordEvidence">Upload and record</button>
        </div>
        <template #fallback><p class="muted">File upload and election management permissions are required to add an authority instrument.</p></template>
      </PermissionGate>
    </section>

    <section class="admin-card">
      <h4>Evidence register · {{ evidence.length }}</h4>
      <article v-for="item in evidence" :key="item.id" class="evidence-row">
        <div class="evidence-heading">
          <div><strong>#{{ item.id }} · {{ item.instrument_type }}</strong><p>{{ item.instrument_reference }} · Document #{{ item.document_id }}</p><code>{{ item.content_sha256 }}</code></div>
          <span class="status-pill" :class="'tone-' + (item.status === 'verified' ? 'positive' : item.status === 'rejected' ? 'negative' : 'warning')">{{ item.status }}</span>
        </div>
        <small>Recorded by #{{ item.recorded_by }} · Reviewed {{ item.reviewed_at || '—' }} · Verified {{ item.verified_at || '—' }}</small>
        <PermissionGate v-if="item.status === 'pending_review'" permission="governance.election.authority.review">
          <div class="form-grid">
            <label>Independent review rationale<textarea v-model="reviewReasons[item.id]" class="field" rows="2" minlength="10" maxlength="4000"></textarea></label>
            <button class="button button-primary" type="button" :disabled="busy || (reviewReasons[item.id] ?? '').trim().length < 10" @click="reviewEvidence(item, 'reviewed')">Mark reviewed</button>
            <button class="button button-danger" type="button" :disabled="busy || (reviewReasons[item.id] ?? '').trim().length < 10" @click="reviewEvidence(item, 'rejected')">Reject evidence</button>
          </div>
        </PermissionGate>
        <PermissionGate v-if="item.status === 'reviewed'" permission="governance.election.authority.verify">
          <div class="form-grid">
            <label>Verification rationale<textarea v-model="verificationReasons[item.id]" class="field" rows="2" minlength="10" maxlength="4000"></textarea></label>
            <button class="button button-primary" type="button" :disabled="busy || (verificationReasons[item.id] ?? '').trim().length < 10" @click="verifyEvidence(item)">Verify authority</button>
          </div>
        </PermissionGate>
        <p v-if="item.review_reason" class="muted">Review: {{ item.review_reason }}</p>
        <p v-if="item.verification_reason" class="muted">Verification: {{ item.verification_reason }}</p>
      </article>
      <p v-if="!evidence.length" class="muted">No authority evidence has been recorded for this election.</p>
    </section>

    <section class="admin-card">
      <h4>Election lifecycle transition</h4>
      <p>Transitions are version-checked, evidence-backed and subject to server-side legal and authority guards.</p>
      <div class="form-grid">
        <label>Action
          <select v-model="lifecycleAction" class="field">
            <option value="authorize">Authorize election</option>
            <option value="schedule">Schedule election</option>
            <option value="suspend">Suspend election</option>
            <option value="resume">Resume election</option>
            <option value="cancel">Cancel election</option>
            <option value="archive">Archive cancelled election</option>
          </select>
        </label>
        <label>Reason<textarea v-model="lifecycleReason" class="field" rows="2" minlength="5" maxlength="2000" required></textarea></label>
        <label>Transition evidence document<input class="field" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" @change="lifecycleEvidenceFile = ($event.target as HTMLInputElement).files?.[0] ?? null"></label>
      </div>
      <template v-if="lifecycleAction === 'authorize'">
        <p class="muted">Requires a separately verified authority instrument and a published, versioned election rule-set source.</p>
        <div class="form-grid">
          <label>Authority version<input v-model="authorityVersion" class="field" maxlength="80"></label>
          <label>Rule-set version<input v-model="ruleSetVersion" class="field" maxlength="80"></label>
          <label>Published rule-set source<input class="field" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" @change="ruleSetFile = ($event.target as HTMLInputElement).files?.[0] ?? null"></label>
        </div>
      </template>
      <template v-if="lifecycleAction === 'schedule'">
        <div class="form-grid">
          <label>Scheduled start<input v-model="scheduleStart" class="field" type="datetime-local"></label>
          <label>Scheduled end<input v-model="scheduleEnd" class="field" type="datetime-local"></label>
          <label>IANA timezone<input v-model="timezone" class="field" placeholder="Africa/Addis_Ababa"></label>
        </div>
      </template>
      <PermissionGate :permission="['governance.election.manage', lifecyclePermission]" mode="all">
        <button class="button button-primary" type="button" :disabled="busy || !lifecycleEvidenceFile || lifecycleReason.trim().length < 5" @click="transition">Submit lifecycle transition</button>
      </PermissionGate>
      <p class="muted">Current status: {{ election.status }} · Current version: {{ election.version }}. Stale versions are rejected; reload before retrying.</p>
    </section>

    <section class="admin-card">
      <h4>Lifecycle audit trail · {{ transitions.length }}</h4>
      <ol v-if="transitions.length" class="audit-list">
        <li v-for="event in transitions" :key="event.id">
          <strong>{{ event.action }} · {{ event.from_status || '—' }} → {{ event.to_status }}</strong>
          <p>{{ event.reason || '—' }}</p><small>{{ event.created_at }}</small>
        </li>
      </ol>
      <p v-else class="muted">No lifecycle transitions recorded.</p>
    </section>
  </div>
</template>

<style scoped>
.authority-admin{display:grid;gap:1rem;min-width:0}.section-heading,.evidence-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:1rem}.section-heading h3,.admin-card h4{margin:0}.section-heading p,.admin-card>p,.evidence-row p,.muted{color:var(--text-muted,#64748b);font-size:.84rem;line-height:1.5}.admin-card{display:grid;gap:.8rem;padding:1rem;border:1px solid var(--border-subtle,#e1e6ee);border-radius:.9rem;background:var(--surface,#fff)}.form-grid{display:flex;align-items:end;gap:.75rem;flex-wrap:wrap}.form-grid label{display:grid;gap:.35rem;flex:1 1 14rem;font-size:.82rem}.field{width:100%;min-width:0}.evidence-row{display:grid;gap:.55rem;padding:.85rem 0;border-top:1px solid var(--border-subtle,#e1e6ee)}.evidence-row code{overflow-wrap:anywhere;font-size:.72rem}.evidence-row small,.audit-list small{color:var(--text-muted,#64748b)}.status-pill,.version-pill{padding:.25rem .6rem;border-radius:99px;background:var(--surface-muted,#f1f3f6);font-size:.72rem;font-weight:700}.feedback{padding:.7rem .85rem;border-radius:.65rem}.feedback-error{background:#fff0f0;color:#8e2020}.feedback-success{background:#edf8f0;color:#176b3a}.audit-list{display:grid;gap:.7rem;padding-left:1.2rem}.audit-list p{margin:.2rem 0}.button-danger{background:var(--color-danger,#a32626);color:white}
</style>
