<script setup lang="ts">
import { computed, ref, watch } from 'vue';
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

const t = computed<Record<string, string>>(() => props.language === 'am' ? {
title:'የሥልጣን ማስረጃና የምርጫ ሂደት', intro:'እያንዳንዱ አስፈላጊ እርምጃ በGovernance API ይረጋገጣል እና ይመዘገባል።',
record:'የሥልጣን ሰነድ መዝግብ', recordHelp:'የታተመና የተፈቀደ ምንጭ ሰነድ ይጫኑ።', type:'የሰነድ ዓይነት', reference:'የሰነድ ማጣቀሻ', date:'የሰነድ ቀን', document:'የታተመ ሰነድ', uploadRecord:'ጫንና መዝግብ', uploadPermission:'የፋይል ጭነትና የምርጫ አስተዳደር ፈቃድ ያስፈልጋል။',
register:'የማስረጃ መዝገብ', review:'ገምግም', reject:'ውድቅ አድርግ', verify:'የሥልጣን ማስረጃ አረጋግጥ', reviewReason:'የገምጋሚ ምክንያት', verifyReason:'የማረጋገጫ ምክንያት', recordedBy:'የመዘገበው', reviewed:'የተገመገመበት', verified:'የተረጋገጠበት', noEvidence:'የሥልጣን ማስረጃ አልተመዘገበም።',
lifecycle:'የምርጫ ሂደት ለውጥ', lifecycleHelp:'ለውጦች በስሪት ቁጥጥርና በማስረጃ የተደገፉ ሲሆኑ በአገልጋዩ ይፈተሻሉ።',
action:'እርምጃ', authorize:'ምርጫውን ፍቀድ', schedule:'ምርጫውን መርሐ ግብር አውጣ', suspend:'ምርጫውን አግድ', resume:'ምርጫውን አስቀጥል', cancel:'ምርጫውን ሰርዝ', archive:'ወደ ማህደር አስገባ',
reason:'ምክንያት', transitionDocument:'የለውጥ ደጋፊ ሰነድ', authorityVersion:'የሥልጣን ስሪት', ruleSetVersion:'የደንብ ስብስብ ስሪት', ruleSetSource:'የታተመ የደንብ ምንጭ', authorityRequirement:'የተለየ የተረጋገጠ የሥልጣን ማስረጃና የታተመ የምርጫ ደንብ ምንጭ ያስፈልጋል።',
scheduledStart:'የታቀደ መጀመሪያ', scheduledEnd:'የታቀደ መጨረሻ', timezone:'የIANA የሰዓት ክልል', submit:'የሂደት ለውጡን አስገባ', status:'የአሁኑ ሁኔታ', version:'የአሁኑ ስሪት', stale:'ያለፈ ስሪት ይከለከላል፤ እንደገና ከመሞከርዎ በፊት ያድሱ።', audit:'የሂደት ለውጥ መዝገብ', noTransitions:'የሂደት ለውጥ አልተመዘገበም።', noActions:'ከአሁኑ የምርጫ ሁኔታ ጋር የሚስማማ የሂደት እርምጃ የለም።',
errPublished:'የተጫነው ሰነድ ገና አልታተመም።', errRecord:'የሥልጣን ማስረጃውን መመዝገብ አልተቻለም።', errReview:'የማስረጃ ግምገማ አልተሳካም።', errVerify:'የሥልጣን ማረጋገጫ አልተሳካም።', errTransition:'የሂደት ለውጡ አልተሳካም። የምርጫውን ስሪት ያድሱና ያረጋግጡ።',
needReview:'ቢያንስ 10 ቁምፊ ያለው የግምገማ ምክንያት ያስገቡ።', needVerify:'ቢያንስ 10 ቁምፊ ያለው የማረጋገጫ ምክንያት ያስገቡ።', needTransition:'የለውጥ ሰነድና ቢያንስ 5 ቁምፊ ያለው ምክንያት ያስፈልጋል።', needAuthorize:'የተረጋገጠ የሥልጣን ማስረጃ፣ የታተመ የደንብ ሰነድና የስሪት መለያዎች ያስፈልጋሉ።', needSchedule:'የመጀመሪያ/መጨረሻ ሰዓትና የIANA የሰዓት ክልል ያስፈልጋሉ።', scheduleInvalid:'የተመረጠው የሰዓት ክልል ይህን የአካባቢ ሰዓት አይቀበልም። ቀኑን፣ ሰዓቱንና የሰዓት ክልሉን ያረጋግጡ።',
successRecord:'የሥልጣን ማስረጃ ተጭኖ ለገለልተኛ ግምገማ ተመዝግቧል።', successReview:'የማስረጃ ግምገማ ተመዝግቧል።', successReject:'ማስረጃው ውድቅ ተደርጓል።', successVerify:'የሥልጣን ማስረጃ ተረጋግጧል።', successTransition:'የምርጫ ሂደት ለውጡ ተመዝግቧል።',
statusPending:'ግምገማ በመጠባበቅ ላይ', statusAuthorized:'ተፈቅዷል', statusReviewed:'ተገምግሟል', statusVerified:'ተረጋግጧል', statusRejected:'ውድቅ ተደርጓል', statusDraft:'ረቂቅ', statusScheduled:'መርሐ ግብር ተይዟል', statusSuspended:'ታግዷል', statusCancelled:'ተሰርዟል', statusArchived:'ወደ ማህደር ገብቷል', electionVersion:'የምርጫ ስሪት', reviewPrefix:'ግምገማ', verificationPrefix:'ማረጋገጫ', typeGeneral:'የጠቅላላ ጉባኤ ውሳኔ', typeBoard:'የቦርድ ውሳኔ', typeRegulatory:'የቁጥጥር ትዕዛዝ', typeOther:'ሌላ የሥልጣን ሰነድ', documentNumber:'የሰነድ ቁጥር'
} : {
title:'Authority evidence and lifecycle', intro:'Every consequential action is checked and persisted by the Governance API.', record:'Record authority instrument', recordHelp:'Upload a published, tenant-owned source document. The API records its digest and requires a different reviewer and verifier.',
type:'Instrument type', reference:'Instrument reference', date:'Instrument date', document:'Published document', uploadRecord:'Upload and record', uploadPermission:'File upload and election management permissions are required to add an authority instrument.',
register:'Evidence register', review:'Mark reviewed', reject:'Reject evidence', verify:'Verify authority', reviewReason:'Independent review rationale', verifyReason:'Verification rationale', recordedBy:'Recorded by', reviewed:'Reviewed', verified:'Verified', noEvidence:'No authority evidence has been recorded for this election.',
lifecycle:'Election lifecycle transition', lifecycleHelp:'Transitions are version-checked, evidence-backed and subject to server-side legal and authority guards.', action:'Action', authorize:'Authorize election', schedule:'Schedule election', suspend:'Suspend election', resume:'Resume election', cancel:'Cancel election', archive:'Archive cancelled election',
reason:'Reason', transitionDocument:'Transition evidence document', authorityVersion:'Authority version', ruleSetVersion:'Rule-set version', ruleSetSource:'Published rule-set source', authorityRequirement:'Requires a separately verified authority instrument and a published, versioned election rule-set source.',
scheduledStart:'Scheduled start', scheduledEnd:'Scheduled end', timezone:'IANA timezone', submit:'Submit lifecycle transition', status:'Current status', version:'Current version', stale:'Stale versions are rejected; reload before retrying.', audit:'Lifecycle audit trail', noTransitions:'No lifecycle transitions recorded.', noActions:'No lifecycle actions are available for the current election state.',
errPublished:'The uploaded document is not published. Publish it through File Management before using it as election evidence.', errRecord:'Authority evidence could not be recorded.', errReview:'Evidence review failed.', errVerify:'Authority verification failed.', errTransition:'Lifecycle transition failed. Refresh and check the current election version.',
needReview:'Enter a review rationale of at least 10 characters.', needVerify:'Enter a verification rationale of at least 10 characters.', needTransition:'A transition requires a supporting published document and a reason of at least 5 characters.', needAuthorize:'Authorization requires verified authority evidence, a published rule-set document, and both version identifiers.', needSchedule:'Scheduling requires start/end times and an IANA timezone.', scheduleInvalid:'The selected timezone does not support this local time. Check the date, time and timezone.',
successRecord:'Authority evidence uploaded and recorded for independent review.', successReview:'Evidence review recorded.', successReject:'Evidence rejected with rationale.', successVerify:'Authority verified. The API revalidated the published document digest.', successTransition:'Election lifecycle transition persisted.',
statusPending:'Pending review', statusAuthorized:'Authorized', statusReviewed:'Reviewed', statusVerified:'Verified', statusRejected:'Rejected', statusDraft:'Draft', statusScheduled:'Scheduled', statusSuspended:'Suspended', statusCancelled:'Cancelled', statusArchived:'Archived', electionVersion:'Election version', reviewPrefix:'Review', verificationPrefix:'Verification', typeGeneral:'General Assembly resolution', typeBoard:'Board resolution', typeRegulatory:'Regulatory order', typeOther:'Other authoritative instrument', documentNumber:'Document'
});
function statusLabel(status: string): string {
 return ({pending_review:t.value.statusPending, reviewed:t.value.statusReviewed, verified:t.value.statusVerified, rejected:t.value.statusRejected, draft:t.value.statusDraft, authorized:t.value.statusAuthorized, scheduled:t.value.statusScheduled, suspended:t.value.statusSuspended, cancelled:t.value.statusCancelled, archived:t.value.statusArchived} as Record<string,string>)[status] ?? status;
}
function instrumentLabel(type: string): string {
 return ({general_assembly_resolution:t.value.typeGeneral, board_resolution:t.value.typeBoard, regulatory_order:t.value.typeRegulatory, other:t.value.typeOther} as Record<string,string>)[type] ?? type;
}
function actionLabel(action: string): string {
 return ({authorize:t.value.authorize, schedule:t.value.schedule, suspend:t.value.suspend, resume:t.value.resume, cancel:t.value.cancel, archive:t.value.archive} as Record<string,string>)[action] ?? action;
}
function localizedError(cause: unknown, fallback: string): string {
 const apiError = cause as { fieldErrors?: Record<string, string[]>; httpStatus?: number; code?: string };
 const versionError = apiError.fieldErrors?.version?.[0];
 if (versionError) return props.language === 'am' ? t.value.stale : versionError;
 if (props.language === 'am') return fallback;
 return cause instanceof Error ? cause.message : fallback;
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
type LifecycleAction = 'authorize' | 'schedule' | 'suspend' | 'resume' | 'cancel' | 'archive';
const lifecycleAction = ref<LifecycleAction>('authorize');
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

const lifecycleActionsByStatus: Record<string, readonly LifecycleAction[]> = {
  draft: ['authorize', 'cancel'],
  authorized: ['schedule', 'suspend', 'cancel'],
  scheduled: ['suspend', 'cancel'],
  suspended: ['resume', 'cancel'],
  cancelled: ['archive'],
  archived: [],
};
const allowedLifecycleActions = computed(() => lifecycleActionsByStatus[props.election.status] ?? []);

watch(() => props.election.status, () => {
  if (!allowedLifecycleActions.value.includes(lifecycleAction.value)) {
    lifecycleAction.value = allowedLifecycleActions.value[0] ?? 'authorize';
  }
}, { immediate: true });

function localDateTimeToIso(value: string, timeZone: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) throw new Error(t.value.scheduleInvalid);
  const [, year, month, day, hour, minute] = match;
  const target = Date.UTC(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute));
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  });
  const wallParts = (date: Date) => Object.fromEntries(
    formatter.formatToParts(date).filter((part) => part.type !== 'literal').map((part) => [part.type, Number(part.value)]),
  );
  let instant = new Date(target);
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const parts = wallParts(instant);
    const representedAsUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
    instant = new Date(target - (representedAsUtc - instant.getTime()));
  }
  const resolved = wallParts(instant);
  if (resolved.year !== Number(year) || resolved.month !== Number(month) || resolved.day !== Number(day)
    || resolved.hour !== Number(hour) || resolved.minute !== Number(minute)) {
    throw new Error(t.value.scheduleInvalid);
  }
  return instant.toISOString();
}

function sha256Hex(bytes: ArrayBuffer): Promise<string> {
  return crypto.subtle.digest('SHA-256', bytes).then((digest) =>
    Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join(''),
  );
}

async function uploadAndDigest(file: File): Promise<{ id: number; digest: string }> {
  const digest = await sha256Hex(await file.arrayBuffer());
  const resource = await uploadFile(file);
  if (resource.status !== 'published') throw new Error(t.value.errPublished);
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
    success.value = t.value.successRecord;
    emit('refresh');
  } catch (cause) {
    error.value = localizedError(cause, t.value.errRecord);
  } finally { busy.value = false; }
}

async function reviewEvidence(item: ElectionAuthorityEvidence, decision: 'reviewed' | 'rejected'): Promise<void> {
  const reason = (reviewReasons.value[item.id] ?? '').trim();
  if (reason.length < 10) { error.value = t.value.needReview; return; }
  busy.value = true; error.value = ''; success.value = '';
  try {
    await reviewElectionAuthorityEvidence(props.election.id, item.id, decision, reason);
    success.value = decision === 'reviewed' ? t.value.successReview : t.value.successReject;
    emit('refresh');
  } catch (cause) { error.value = localizedError(cause, t.value.errReview); }
  finally { busy.value = false; }
}

async function verifyEvidence(item: ElectionAuthorityEvidence): Promise<void> {
  const reason = (verificationReasons.value[item.id] ?? '').trim();
  if (reason.length < 10) { error.value = t.value.needVerify; return; }
  busy.value = true; error.value = ''; success.value = '';
  try {
    await verifyElectionAuthorityEvidence(props.election.id, item.id, reason);
    success.value = t.value.successVerify;
    emit('refresh');
  } catch (cause) { error.value = localizedError(cause, t.value.errVerify); }
  finally { busy.value = false; }
}

async function transition(): Promise<void> {
  if (!allowedLifecycleActions.value.includes(lifecycleAction.value)) { error.value = t.value.noActions; return; }
  if (!lifecycleEvidenceFile.value || lifecycleReason.value.trim().length < 5) {
    error.value = t.value.needTransition;
    return;
  }
  if (lifecycleAction.value === 'authorize' && (!selectedVerifiedEvidence.value || !ruleSetFile.value || !authorityVersion.value.trim() || !ruleSetVersion.value.trim())) {
    error.value = t.value.needAuthorize;
    return;
  }
  if (lifecycleAction.value === 'schedule' && (!scheduleStart.value || !scheduleEnd.value || !timezone.value.trim())) {
    error.value = t.value.needSchedule;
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
        scheduled_start_at: localDateTimeToIso(scheduleStart.value, timezone.value.trim()),
        scheduled_end_at: localDateTimeToIso(scheduleEnd.value, timezone.value.trim()),
        timezone: timezone.value.trim(),
      };
    }
    await transitionGovernanceElection(props.election.id, payload);
    lifecycleReason.value = '';
    lifecycleEvidenceFile.value = null;
    ruleSetFile.value = null;
    success.value = t.value.successTransition;
    emit('refresh');
  } catch (cause) { error.value = localizedError(cause, t.value.errTransition); }
  finally { busy.value = false; }
}
</script>

<template>
  <div class="authority-admin">
    <header class="section-heading">
      <div><h3>{{ t.title }}</h3><p>{{ t.intro }}</p></div>
      <span class="version-pill">{{ t.electionVersion }} {{ election.version }}</span>
    </header>

    <p v-if="error" class="feedback feedback-error" role="alert">{{ error }}</p>
    <p v-if="success" class="feedback feedback-success" role="status">{{ success }}</p>

    <section class="admin-card">
      <h4>{{ t.record }}</h4>
      <p>{{ t.recordHelp }}</p>
      <PermissionGate :permission="['file.upload', 'file.view', 'file.download', 'governance.election.manage']" mode="all">
        <div class="form-grid">
          <label>{{ t.type }}
            <select v-model="instrumentType" class="field">
              <option value="general_assembly_resolution">{{ t.typeGeneral }}</option>
              <option value="board_resolution">{{ t.typeBoard }}</option>
              <option value="regulatory_order">{{ t.typeRegulatory }}</option>
              <option value="other">{{ t.typeOther }}</option>
            </select>
          </label>
          <label>{{ t.reference }}<input v-model="instrumentReference" class="field" maxlength="180" required></label>
          <label>{{ t.date }}<input v-model="instrumentDate" class="field" type="date"></label>
          <label>{{ t.document }}<input class="field" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" @change="evidenceFile = ($event.target as HTMLInputElement).files?.[0] ?? null"></label>
          <button class="button button-primary" type="button" :disabled="busy || !evidenceFile || !instrumentReference.trim()" @click="recordEvidence">{{ t.uploadRecord }}</button>
        </div>
        <template #fallback><p class="muted">{{ t.uploadPermission }}</p></template>
      </PermissionGate>
    </section>

    <section class="admin-card">
      <h4>{{ t.register }} · {{ evidence.length }}</h4>
      <article v-for="item in evidence" :key="item.id" class="evidence-row">
        <div class="evidence-heading">
          <div><strong>#{{ item.id }} · {{ instrumentLabel(item.instrument_type) }}</strong><p>{{ item.instrument_reference }} · {{ t.documentNumber }} #{{ item.document_id }}</p><code>{{ item.content_sha256 }}</code></div>
          <span class="status-pill" :class="'tone-' + (item.status === 'verified' ? 'positive' : item.status === 'rejected' ? 'negative' : 'warning')">{{ statusLabel(item.status) }}</span>
        </div>
        <small>{{ t.recordedBy }} #{{ item.recorded_by }} · {{ t.reviewed }} {{ item.reviewed_at || '—' }} · {{ t.verified }} {{ item.verified_at || '—' }}</small>
        <PermissionGate v-if="item.status === 'pending_review'" permission="governance.election.authority.review">
          <div class="form-grid">
            <label>{{ t.reviewReason }}<textarea v-model="reviewReasons[item.id]" class="field" rows="2" minlength="10" maxlength="4000"></textarea></label>
            <button class="button button-primary" type="button" :disabled="busy || (reviewReasons[item.id] ?? '').trim().length < 10" @click="reviewEvidence(item, 'reviewed')">{{ t.review }}</button>
            <button class="button button-danger" type="button" :disabled="busy || (reviewReasons[item.id] ?? '').trim().length < 10" @click="reviewEvidence(item, 'rejected')">{{ t.reject }}</button>
          </div>
        </PermissionGate>
        <PermissionGate v-if="item.status === 'reviewed'" :permission="['governance.election.authority.verify', 'file.view', 'file.download']" mode="all">
          <div class="form-grid">
            <label>{{ t.verifyReason }}<textarea v-model="verificationReasons[item.id]" class="field" rows="2" minlength="10" maxlength="4000"></textarea></label>
            <button class="button button-primary" type="button" :disabled="busy || (verificationReasons[item.id] ?? '').trim().length < 10" @click="verifyEvidence(item)">{{ t.verify }}</button>
          </div>
        </PermissionGate>
        <p v-if="item.review_reason" class="muted">{{ t.reviewPrefix }}: {{ item.review_reason }}</p>
        <p v-if="item.verification_reason" class="muted">{{ t.verificationPrefix }}: {{ item.verification_reason }}</p>
      </article>
      <p v-if="!evidence.length" class="muted">{{ t.noEvidence }}</p>
    </section>

    <section class="admin-card">
      <h4>{{ t.lifecycle }}</h4>
      <p>{{ t.lifecycleHelp }}</p>
      <div class="form-grid">
        <label>{{ t.action }}
          <select v-model="lifecycleAction" class="field">
            <option v-for="action in allowedLifecycleActions" :key="action" :value="action">{{ t[action] }}</option>
          </select>
        </label>
        <label>{{ t.reason }}<textarea v-model="lifecycleReason" class="field" rows="2" minlength="5" maxlength="2000" required></textarea></label>
        <label>{{ t.transitionDocument }}<input class="field" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" @change="lifecycleEvidenceFile = ($event.target as HTMLInputElement).files?.[0] ?? null"></label>
      </div>
      <template v-if="lifecycleAction === 'authorize'">
        <p class="muted">{{ t.authorityRequirement }}</p>
        <div class="form-grid">
          <label>{{ t.authorityVersion }}<input v-model="authorityVersion" class="field" maxlength="80"></label>
          <label>{{ t.ruleSetVersion }}<input v-model="ruleSetVersion" class="field" maxlength="80"></label>
          <label>{{ t.ruleSetSource }}<input class="field" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" @change="ruleSetFile = ($event.target as HTMLInputElement).files?.[0] ?? null"></label>
        </div>
      </template>
      <template v-if="lifecycleAction === 'schedule'">
        <div class="form-grid">
          <label>{{ t.scheduledStart }}<input v-model="scheduleStart" class="field" type="datetime-local"></label>
          <label>{{ t.scheduledEnd }}<input v-model="scheduleEnd" class="field" type="datetime-local"></label>
          <label>{{ t.timezone }}<input v-model="timezone" class="field" placeholder="Africa/Addis_Ababa"></label>
        </div>
      </template>
      <p v-if="!allowedLifecycleActions.length" class="muted">{{ t.noActions }}</p>
      <PermissionGate v-else :permission="['governance.election.manage', 'file.view', 'file.download', lifecyclePermission]" mode="all">
        <button class="button button-primary" type="button"  :disabled="busy || !allowedLifecycleActions.includes(lifecycleAction) || !lifecycleEvidenceFile || lifecycleReason.trim().length < 5" @click="transition">{{ t.submit }}</button>
      </PermissionGate>
      <p class="muted">{{ t.status }}: {{ statusLabel(election.status) }} · {{ t.version }}: {{ election.version }}. {{ t.stale }}</p>
    </section>

    <section class="admin-card">
      <h4>{{ t.audit }} · {{ transitions.length }}</h4>
      <ol v-if="transitions.length" class="audit-list">
        <li v-for="event in transitions" :key="event.id">
          <strong>{{ actionLabel(event.action) }} · {{ statusLabel(event.from_status || '') || '—' }} → {{ statusLabel(event.to_status) }}</strong>
          <p>{{ event.reason || '—' }}</p><small>{{ event.created_at }}</small>
        </li>
      </ol>
      <p v-else class="muted">{{ t.noTransitions }}</p>
    </section>
  </div>
</template>

<style scoped>
.authority-admin{display:grid;gap:1rem;min-width:0}.section-heading,.evidence-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:1rem}.section-heading h3,.admin-card h4{margin:0}.section-heading p,.admin-card>p,.evidence-row p,.muted{color:var(--text-muted,#64748b);font-size:.84rem;line-height:1.5}.admin-card{display:grid;gap:.8rem;padding:1rem;border:1px solid var(--border-subtle,#e1e6ee);border-radius:.9rem;background:var(--surface,#fff)}.form-grid{display:flex;align-items:end;gap:.75rem;flex-wrap:wrap}.form-grid label{display:grid;gap:.35rem;flex:1 1 14rem;font-size:.82rem}.field{width:100%;min-width:0}.evidence-row{display:grid;gap:.55rem;padding:.85rem 0;border-top:1px solid var(--border-subtle,#e1e6ee)}.evidence-row code{overflow-wrap:anywhere;font-size:.72rem}.evidence-row small,.audit-list small{color:var(--text-muted,#64748b)}.status-pill,.version-pill{padding:.25rem .6rem;border-radius:99px;background:var(--surface-muted,#f1f3f6);font-size:.72rem;font-weight:700}.feedback{padding:.7rem .85rem;border-radius:.65rem}.feedback-error{background:#fff0f0;color:#8e2020}.feedback-success{background:#edf8f0;color:#176b3a}.audit-list{display:grid;gap:.7rem;padding-left:1.2rem}.audit-list p{margin:.2rem 0}.button-danger{background:var(--color-danger,#a32626);color:white}
</style>
