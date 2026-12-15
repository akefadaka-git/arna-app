<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import {
  attachProxyDocument,
  assignProxyAuthorizationToMeeting,
  changeProxyAuthorizationState,
  createProxyAuthorization,
  decideProxyAuthorization,
  downloadProxyDocument,
  evaluateProxyElectionEligibility,
  reserveProxyElectionEntitlement,
  searchProxyRepresentativeShareholders,
  listMyProxyAuthorizations,
  listProxyElectionEntitlementClaims,
  listProxyAuthorizations,
  getProxyAuthorization,
  reviewProxyAuthorization,
  removeProxyDocument,
  submitProxyAuthorization,
  updateProxyAuthorization,
  verifyProxyDocuments,
  verifyProxyIdentity,
} from './proxy-api';
import type { ProxyAuthorization, ProxyElectionEligibility, ProxyElectionEntitlementClaim, ProxyRepresentativeShareholder } from './proxy-api';
import { getShareholder } from '@/features/shareholders/api';
import type { Shareholder } from '@/features/shareholders/api';
import { listGovernanceMeetings } from './attendance-api';
import type { GovernanceMeeting } from './attendance-api';

const props = withDefaults(defineProps<{ shareholderId?: number; reviewMode?: boolean }>(), {
  reviewMode: false,
});


function formatProxyEventStatus(value: string | null): string {
  if (!value) return '—';
  const labels: Record<string, string> = {
    draft: 'ረቂቅ / Draft',
    submitted: 'ቀርቧል / Submitted',
    correction_requested: 'ማስተካከያ ተጠይቋል / Correction requested',
    reviewed: 'ተገምግሟል / Reviewed',
    approved: 'ጸድቋል / Approved',
    rejected: 'ውድቅ ተደርጓል / Rejected',
    suspended: 'ታግዷል / Suspended',
    revoked: 'ተሰርዟል / Revoked',
    expired: 'ጊዜው አብቅቷል / Expired',
  };
  return labels[value] ?? value;
}

function formatProxyEventActor(actorId: number | null): string {
  return actorId === null ? 'ስርዓት / System' : `ተጠቃሚ #${actorId} / User #${actorId}`;
}

function formatProxyEventDate(value: string): string {
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return value;
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(timestamp));
}

function proxySubmissionAge(value: string | null): string {
  if (!value) return 'Submission date unavailable';
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return 'Submission date unavailable';
  const days = Math.max(0, Math.floor((Date.now() - timestamp) / 86_400_000));
  return `${days} ${days === 1 ? 'day' : 'days'} ago`;
}

function proxyEventReason(event: NonNullable<ProxyAuthorization['events']>[number]): string | null {
  let payload: unknown = event.payload;
  if (typeof payload === 'string') {
    try { payload = JSON.parse(payload); } catch { return null; }
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;
  const reason = (payload as Record<string, unknown>).reason;
  return typeof reason === 'string' && reason.trim() ? reason.trim() : null;
}

function proxyOutcomeEvent(row: ProxyAuthorization): NonNullable<ProxyAuthorization['events']>[number] | null {
  const events = (row.events ?? []).filter((event) => event.to_status === row.status);
  return [...events].sort((left, right) => Date.parse(right.occurred_at) - Date.parse(left.occurred_at))[0] ?? null;
}

function proxyOutcomeReason(row: ProxyAuthorization): string | null {
  return row.decision_reason?.trim() || (proxyOutcomeEvent(row) ? proxyEventReason(proxyOutcomeEvent(row)!) : null);
}

function proxyOutcomeDate(row: ProxyAuthorization): string | null {
  return proxyOutcomeEvent(row)?.occurred_at ?? null;
}

function printDecisionNotice(): void {
  window.print();
}
const rows = ref<readonly ProxyAuthorization[]>([]);
const registerSearch = ref('');
const registerStatus = ref<'all' | ProxyAuthorization['status']>('all');
const registerScope = ref<'all' | 'meeting' | 'election'>('all');
const registerAuthorityScope = ref<'all' | ProxyAuthorization['authority_scope']>('all');
const registerActivity = ref<'all' | 'attend_meeting' | 'vote'>('all');
const registerAppointmentId = ref('');
const registerIdentityVerification = ref<'all' | ProxyAuthorization['identity_verification_status']>('all');
const registerDocumentVerification = ref<'all' | ProxyAuthorization['document_verification_status']>('all');
const registerEffectiveFrom = ref('');
const registerEffectiveTo = ref('');
const registerExpiryFrom = ref('');
const registerExpiryTo = ref('');
const registerSubmittedFrom = ref('');
const registerSubmittedTo = ref('');
const filteredRows = computed(() => {
  const query = registerSearch.value.trim().toLocaleLowerCase();
  return rows.value.filter((row) => {
    if (registerStatus.value !== 'all' && row.status !== registerStatus.value) return false;
    if (registerScope.value !== 'all' && row.appointment_scope_type !== registerScope.value) return false;
    if (registerAuthorityScope.value !== 'all' && row.authority_scope !== registerAuthorityScope.value) return false;
    if (registerActivity.value !== 'all') {
      let activities: unknown = row.permitted_activities;
      if (typeof activities === 'string') {
        try { activities = JSON.parse(activities); } catch { activities = []; }
      }
      if (!Array.isArray(activities) || !activities.includes(registerActivity.value)) return false;
    }
    if (registerAppointmentId.value && String(row.appointment_scope_id ?? '') !== registerAppointmentId.value) return false;
    if (registerIdentityVerification.value !== 'all' && row.identity_verification_status !== registerIdentityVerification.value) return false;
    if (registerDocumentVerification.value !== 'all' && row.document_verification_status !== registerDocumentVerification.value) return false;
    if (registerEffectiveFrom.value && row.effective_from < registerEffectiveFrom.value) return false;
    if (registerEffectiveTo.value && row.effective_from > registerEffectiveTo.value) return false;
    if (registerExpiryFrom.value && (!row.effective_until || row.effective_until < registerExpiryFrom.value)) return false;
    if (registerExpiryTo.value && (!row.effective_until || row.effective_until > registerExpiryTo.value)) return false;
    if (registerSubmittedFrom.value || registerSubmittedTo.value) {
      const submittedDate = row.submitted_at ? String(row.submitted_at).slice(0, 10) : '';
      if (!submittedDate) return false;
      if (registerSubmittedFrom.value && submittedDate < registerSubmittedFrom.value) return false;
      if (registerSubmittedTo.value && submittedDate > registerSubmittedTo.value) return false;
    }
    if (!query) return true;
    const searchable = [
      row.reference_code,
      String(row.shareholder_id),
      row.representative_name_am ?? '',
      row.representative_name_en ?? '',
    ].join(' ').toLocaleLowerCase();
    return searchable.includes(query);
  });
});

const reviewerQueues = computed(() => {
  const submitted = rows.value.filter((row) => row.status === 'submitted');
  const correctionResubmitted = (row: ProxyAuthorization): boolean =>
    (row.events ?? []).some((event) =>
      event.from_status === 'correction_requested' && event.to_status === 'submitted');
  return {
    verification: submitted.filter((row) =>
      row.identity_verification_status !== 'verified' || row.document_verification_status !== 'verified'),
    correctionResubmission: rows.value.filter((row) => row.status === 'correction_requested'),
    correctionResubmitted: submitted.filter(correctionResubmitted),
    review: submitted.filter((row) =>
      row.identity_verification_status === 'verified' && row.document_verification_status === 'verified'),
    decision: rows.value.filter((row) => row.status === 'reviewed'),
  };
});

const governanceDashboard = computed(() => {
  const counts: Record<ProxyAuthorization['status'], number> = {
    draft: 0,
    submitted: 0,
    correction_requested: 0,
    reviewed: 0,
    approved: 0,
    rejected: 0,
    suspended: 0,
    revoked: 0,
    expired: 0,
  };
  for (const row of rows.value) counts[row.status] += 1;
  return {
    total: rows.value.length,
    ...counts,
    verificationPending: reviewerQueues.value.verification.length,
    correctionResubmission: reviewerQueues.value.correctionResubmission.length,
    correctionResubmitted: reviewerQueues.value.correctionResubmitted.length,
    reviewReady: reviewerQueues.value.review.length,
    decisionPending: reviewerQueues.value.decision.length,
  };
});

function setReviewerStatusFilter(status: 'all' | ProxyAuthorization['status']): void {
  if (!props.reviewMode) return;
  registerStatus.value = status;
  registerSearch.value = '';
  registerScope.value = 'all';
  registerAuthorityScope.value = 'all';
  registerActivity.value = 'all';
  registerAppointmentId.value = '';
  registerIdentityVerification.value = 'all';
  registerDocumentVerification.value = 'all';
  registerEffectiveFrom.value = '';
  registerEffectiveTo.value = '';
  registerExpiryFrom.value = '';
  registerExpiryTo.value = '';
  registerSubmittedFrom.value = '';
  registerSubmittedTo.value = '';
}

const shareholderDashboard = computed(() => {
  const counts: Record<ProxyAuthorization['status'], number> = {
    draft: 0,
    submitted: 0,
    correction_requested: 0,
    reviewed: 0,
    approved: 0,
    rejected: 0,
    suspended: 0,
    revoked: 0,
    expired: 0,
  };
  for (const row of rows.value) counts[row.status] += 1;
  return {
    total: rows.value.length,
    draft: counts.draft,
    correctionRequested: counts.correction_requested,
    awaitingDecision: counts.submitted + counts.reviewed,
    approved: counts.approved,
    closed: counts.rejected + counts.suspended + counts.revoked + counts.expired,
  };
});
const principalShareholder = ref<Shareholder | null>(null);
const representativeType = ref<'shareholder' | 'non_shareholder'>('shareholder');
const representativeSearch = ref('');
const representativeMatches = ref<readonly ProxyRepresentativeShareholder[]>([]);
const selectedRepresentativeShareholder = ref<ProxyRepresentativeShareholder | null>(null);
const searchingRepresentatives = ref(false);
let representativeSearchTimer: ReturnType<typeof setTimeout> | undefined;
let representativeLookupSequence = 0;
const meetings = ref<readonly GovernanceMeeting[]>([]);
const loading = ref(false);
const saving = ref(false);
const error = ref('');
const notice = ref('');
const reason = ref('');
const selectedId = ref<number | null>(null);
const meetingId = ref('');
const electionId = ref('');
const electionEligibility = ref<ProxyElectionEligibility | null>(null);
const electionClaims = ref<readonly ProxyElectionEntitlementClaim[]>([]);
const signedFile = ref<File | null>(null);
const identityFile = ref<File | null>(null);
const formErrors = ref<string[]>([]);
const previewOpen = ref(false);
const declarationConfirmed = ref(false);
const submissionReceipt = ref<ProxyAuthorization | null>(null);
const form = ref({
  representative_name_am: '',
  representative_name_en: '',
  representative_identity_number: '',
  representative_contact: '',
  representative_user_id: '',
  representative_shareholder_id: '',
  authority_scope: 'general' as 'general' | 'limited',
  appointment_scope_type: 'meeting' as 'meeting' | 'election',
  appointment_scope_id: '',
  permitted_activities: ['attend_meeting'] as ('attend_meeting' | 'vote')[],
  restrictions: '',
  effective_from: new Date().toISOString().slice(0, 10),
  effective_until: '',
});

watch(representativeSearch, (value) => {
  if (representativeSearchTimer) clearTimeout(representativeSearchTimer);
  const query = value.trim();
  if (selectedRepresentativeShareholder.value
    && query !== selectedRepresentativeShareholder.value.name_am
    && query !== selectedRepresentativeShareholder.value.name_en) {
    selectedRepresentativeShareholder.value = null;
    form.value.representative_shareholder_id = '';
    form.value.representative_user_id = '';
    form.value.representative_name_am = '';
    form.value.representative_name_en = '';
  }
  const sequence = ++representativeLookupSequence;
  if (query.length < 2 || representativeType.value !== 'shareholder') {
    representativeMatches.value = [];
    searchingRepresentatives.value = false;
    return;
  }
  representativeSearchTimer = setTimeout(async () => {
    searchingRepresentatives.value = true;
    try {
      if (!props.shareholderId) return;
      const matches = await searchProxyRepresentativeShareholders(query, props.shareholderId);
      if (sequence === representativeLookupSequence) representativeMatches.value = matches;
    } catch (err) {
      if (sequence === representativeLookupSequence) {
        representativeMatches.value = [];
        error.value = err instanceof Error ? err.message : 'የባለአክሲዮኖች ፍለጋ አልተሳካም።';
      }
    } finally {
      if (sequence === representativeLookupSequence) searchingRepresentatives.value = false;
    }
  }, 250);
});

function selectRepresentativeShareholder(candidate: ProxyRepresentativeShareholder): void {
  formErrors.value = [];
  selectedRepresentativeShareholder.value = candidate;
  representativeSearch.value = candidate.name_am || candidate.name_en;
  representativeMatches.value = [];
  form.value.representative_shareholder_id = String(candidate.id);
  form.value.representative_user_id = '';
  form.value.representative_name_am = candidate.name_am;
  form.value.representative_name_en = candidate.name_en;
  form.value.representative_identity_number = '';
  form.value.representative_contact = '';
}

function onRepresentativeTypeChange(event: Event): void {
  changeRepresentativeType((event.target as HTMLSelectElement).value as 'shareholder' | 'non_shareholder');
}

function changeRepresentativeType(value: 'shareholder' | 'non_shareholder'): void {
  representativeType.value = value;
  representativeLookupSequence += 1;
  representativeSearch.value = '';
  representativeMatches.value = [];
  selectedRepresentativeShareholder.value = null;
  form.value.representative_shareholder_id = '';
  form.value.representative_user_id = '';
  form.value.representative_name_am = '';
  form.value.representative_name_en = '';
  form.value.representative_identity_number = '';
  form.value.representative_contact = '';
}

function hydrateDraftForm(row: ProxyAuthorization): void {
  const isShareholderRepresentative = row.representative_shareholder_id !== null
    && row.representative_shareholder_id !== undefined;
  representativeType.value = isShareholderRepresentative ? 'shareholder' : 'non_shareholder';
  representativeSearch.value = row.representative_name_am || row.representative_name_en || '';
  selectedRepresentativeShareholder.value = isShareholderRepresentative
    ? {
        id: row.representative_shareholder_id as number,
        shareholder_number: null,
        shareholder_type: 'individual',
        name_am: row.representative_name_am ?? '',
        name_en: row.representative_name_en ?? '',
      }
    : null;

  let activities: unknown = row.permitted_activities;
  if (typeof activities === 'string') {
    try { activities = JSON.parse(activities); } catch { activities = []; }
  }
  const allowed = Array.isArray(activities)
    ? activities.filter((item): item is 'attend_meeting' | 'vote' => item === 'attend_meeting' || item === 'vote')
    : [];

  form.value = {
    representative_name_am: row.representative_name_am ?? '',
    representative_name_en: row.representative_name_en ?? '',
    representative_identity_number: '',
    representative_contact: row.representative_contact ?? '',
    representative_user_id: row.representative_user_id ? String(row.representative_user_id) : '',
    representative_shareholder_id: isShareholderRepresentative ? String(row.representative_shareholder_id) : '',
    authority_scope: row.authority_scope,
    appointment_scope_type: row.appointment_scope_type ?? 'meeting',
    appointment_scope_id: row.appointment_scope_id ? String(row.appointment_scope_id) : '',
    permitted_activities: allowed,
    restrictions: row.restrictions ?? '',
    effective_from: String(row.effective_from ?? '').slice(0, 10),
    effective_until: row.effective_until ? String(row.effective_until).slice(0, 10) : '',
  };
  formErrors.value = [];
}

function validateDraftForm(): string[] {
  const issues: string[] = [];
  const validDate = (value: string): boolean =>
    /^\\d{4}-\\d{2}-\\d{2}$/.test(value) && Number.isFinite(Date.parse(value + 'T00:00:00Z'));

  if (!principalShareholder.value || principalShareholder.value.id !== props.shareholderId) {
    issues.push('የባለአክሲዮኑ መለያ አልተረጋገጠም / Principal shareholder identity is not verified.');
  }
  if (representativeType.value === 'shareholder') {
    if (!selectedRepresentativeShareholder.value
      || String(selectedRepresentativeShareholder.value.id) !== form.value.representative_shareholder_id) {
      issues.push('ከዝርዝሩ ተወካይ ይምረጡ / Select a representative from the shareholder register.');
    } else if (selectedRepresentativeShareholder.value.id === props.shareholderId) {
      issues.push('ራስዎን እንደ ተወካይ መምረጥ አይቻልም / A shareholder cannot appoint themselves.');
    }
  } else if (!form.value.representative_name_am.trim()) {
    issues.push('የተወካዩን ሙሉ ስም ያስገቡ / Enter the representative’s full name.');
  }

  const appointmentId = Number(form.value.appointment_scope_id);
  if (!Number.isInteger(appointmentId) || appointmentId < 1) {
    issues.push('ትክክለኛ የስብሰባ ወይም የምርጫ መለያ ይምረጡ / Select a valid meeting or election.');
  }
  const expectedActivity = form.value.appointment_scope_type === 'meeting' ? 'attend_meeting' : 'vote';
  if (form.value.permitted_activities.length !== 1 || form.value.permitted_activities[0] !== expectedActivity) {
    issues.push('የተፈቀደው ተግባር ከተመረጠው ዒላማ ጋር መዛመድ አለበት / Permitted activity must match the selected appointment scope.');
  }
  if (!validDate(form.value.effective_from)) {
    issues.push('የሚጀምርበትን ትክክለኛ ቀን ያስገቡ / Enter a valid effective-from date.');
  }
  if (form.value.effective_until) {
    if (!validDate(form.value.effective_until)) {
      issues.push('የሚያበቃበትን ትክክለኛ ቀን ያስገቡ / Enter a valid expiry date.');
    } else if (validDate(form.value.effective_from) && form.value.effective_until < form.value.effective_from) {
      issues.push('የማብቂያ ቀን ከመጀመሪያ ቀን በፊት መሆን አይችልም / Expiry cannot be earlier than the effective-from date.');
    }
  }
  return issues;
}

async function loadPrincipalShareholder(): Promise<void> {
  if (!props.shareholderId) return;
  try {
    principalShareholder.value = await getShareholder(props.shareholderId);
    if (principalShareholder.value.id !== props.shareholderId) {
      principalShareholder.value = null;
      throw new Error('የባለአክሲዮኑ መለያ ማረጋገጥ አልተቻለም።');
    }
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'የባለአክሲዮኑን መረጃ ማምጣት አልተቻለም።';
  }
}

function onAppointmentScopeChange(): void {
  formErrors.value = [];
  form.value.appointment_scope_id = '';
  form.value.permitted_activities = form.value.appointment_scope_type === 'meeting'
    ? ['attend_meeting']
    : ['vote'];
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    rows.value = props.reviewMode ? await listProxyAuthorizations() : await listMyProxyAuthorizations();
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Could not load proxy authorizations.';
  } finally {
    loading.value = false;
  }
}

async function refreshSelectedDetail(): Promise<void> {
  const authorizationId = selectedId.value;
  if (authorizationId === null) return;

  const detail = await getProxyAuthorization(authorizationId);
  if (selectedId.value !== authorizationId) return;

  rows.value = rows.value.map((item) => item.id === detail.id ? detail : item);
  reason.value = detail.decision_reason ?? '';
  if (detail.appointment_scope_type === 'election' && detail.appointment_scope_id) {
    electionId.value = String(detail.appointment_scope_id);
    if (props.reviewMode) {
      electionClaims.value = await listProxyElectionEntitlementClaims(detail.appointment_scope_id);
    } else {
      electionClaims.value = detail.entitlement_claims ?? [];
    }
  } else {
    electionId.value = '';
    electionClaims.value = detail.entitlement_claims ?? [];
  }
}

function printSubmissionReceipt(): void {
  window.print();
}

function openSubmissionPreview(): void {
  formErrors.value = validateDraftForm();
  if (formErrors.value.length > 0) return;
  previewOpen.value = true;
  declarationConfirmed.value = false;
}

async function submitAfterDeclaration(authorizationId: number): Promise<void> {
  if (!declarationConfirmed.value) return;
  submissionReceipt.value = null;
  await runAction(
    async () => {
      const submitted = await submitProxyAuthorization(authorizationId);
      if (submitted.id === authorizationId && submitted.status === 'submitted') {
        submissionReceipt.value = submitted;
      }
      return submitted;
    },
    'Submitted for independent verification.',
  );
  previewOpen.value = false;
  declarationConfirmed.value = false;
}

async function saveDraft(): Promise<void> {
  if (!props.shareholderId) return;
  formErrors.value = validateDraftForm();
  if (formErrors.value.length > 0) return;
  saving.value = true;
  error.value = '';
  notice.value = '';
  try {
    const payload = {
      shareholder_id: props.shareholderId,
      representative_name_am: form.value.representative_name_am || undefined,
      representative_name_en: form.value.representative_name_en || undefined,
      representative_identity_number: form.value.representative_identity_number || undefined,
      representative_contact: form.value.representative_contact || undefined,
      representative_user_id: form.value.representative_user_id ? Number(form.value.representative_user_id) : undefined,
      representative_shareholder_id: form.value.representative_shareholder_id ? Number(form.value.representative_shareholder_id) : undefined,
      authority_scope: form.value.authority_scope,
      appointment_scope_type: form.value.appointment_scope_type,
      appointment_scope_id: Number(form.value.appointment_scope_id),
      permitted_activities: [...form.value.permitted_activities],
      restrictions: form.value.restrictions || undefined,
      effective_from: form.value.effective_from,
      effective_until: form.value.effective_until || undefined,
    };
    const current = rows.value.find((item) => item.id === selectedId.value);
    if (current && ['draft', 'correction_requested'].includes(current.status)) {
      await updateProxyAuthorization(current.id, payload);
      notice.value = `Draft ${current.reference_code} updated.`;
    } else {
      const record = await createProxyAuthorization(payload);
      selectedId.value = record.id;
      notice.value = `Draft ${record.reference_code} created. Attach the signed instrument and representative identity document.`;
    }
    await load();
    await refreshSelectedDetail();
    formErrors.value = [];
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Could not create proxy authorization.';
  } finally {
    saving.value = false;
  }
}

function confirmMeetingAssignment(row: ProxyAuthorization): void {
  if (row.status !== 'approved' || row.appointment_scope_type !== 'meeting'
    || !row.appointment_scope_id || String(row.appointment_scope_id) !== meetingId.value) return;

  const meeting = meetings.value.find((item) => String(item.id) === meetingId.value
    && item.meeting_kind === 'general_assembly' && item.status === 'scheduled');
  if (!meeting) return;

  const meetingName = meeting.title_am || meeting.title_en || meeting.meeting_code;
  const confirmed = window.confirm(
    `ይህን ውክልና ${meetingName} ላይ መመደብ ይፈልጋሉ? / Assign this proxy authorization to ${meetingName}?`,
  );
  if (!confirmed) return;

  void runAction(
    () => assignProxyAuthorizationToMeeting(meeting.id, row.id),
    'Proxy assigned to its designated meeting.',
  );
}

async function loadMeetings(): Promise<void> {
  try {
    meetings.value = await listGovernanceMeetings();
  } catch {
    meetings.value = [];
  }
}

function setSignedFile(event: Event): void { signedFile.value = (event.target as HTMLInputElement).files?.[0] ?? null; }
function setIdentityFile(event: Event): void { identityFile.value = (event.target as HTMLInputElement).files?.[0] ?? null; }

async function attach(kind: 'signed_instrument' | 'representative_identity', file: File | null): Promise<void> {
  if (!selectedId.value || !file) return;
  saving.value = true;
  error.value = '';
  try {
    await attachProxyDocument(selectedId.value, file, kind);
    notice.value = 'Document uploaded and attached.';
    await load();
    await refreshSelectedDetail();
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Could not attach document.';
  } finally {
    saving.value = false;
  }
}

interface EvidencePreview {
  readonly url: string;
  readonly mimeType: 'application/pdf' | 'image/jpeg' | 'image/png';
  readonly fileName: string;
}

const evidencePreview = ref<EvidencePreview | null>(null);

async function supportedEvidencePreviewType(blob: Blob): Promise<EvidencePreview['mimeType'] | null> {
  const mimeType = blob.type.split(';', 1)[0]?.trim().toLocaleLowerCase();
  if (mimeType !== 'application/pdf' && mimeType !== 'image/jpeg' && mimeType !== 'image/png') return null;

  const signature = new Uint8Array(await blob.slice(0, 8).arrayBuffer());
  const matchesSignature = mimeType === 'application/pdf'
    ? signature.length >= 5 && signature[0] === 0x25 && signature[1] === 0x50 && signature[2] === 0x44 && signature[3] === 0x46 && signature[4] === 0x2d
    : mimeType === 'image/jpeg'
      ? signature.length >= 3 && signature[0] === 0xff && signature[1] === 0xd8 && signature[2] === 0xff
      : signature.length === 8 && signature[0] === 0x89 && signature[1] === 0x50 && signature[2] === 0x4e && signature[3] === 0x47 && signature[4] === 0x0d && signature[5] === 0x0a && signature[6] === 0x1a && signature[7] === 0x0a;

  return matchesSignature ? mimeType : null;
}

function downloadEvidenceBlob(blob: Blob, documentId: number, fileName?: string | null): void {
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = fileName?.trim() || ('proxy-evidence-' + documentId);
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

function closeEvidencePreview(): void {
  const current = evidencePreview.value;
  evidencePreview.value = null;
  if (current) URL.revokeObjectURL(current.url);
}

async function previewEvidence(authorizationId: number, documentId: number, fileName?: string | null): Promise<void> {
  saving.value = true;
  error.value = '';
  notice.value = '';
  try {
    const blob = await downloadProxyDocument(authorizationId, documentId);
    if (blob.size === 0) throw new Error('The authorized evidence download returned an empty file.');
    const mimeType = await supportedEvidencePreviewType(blob);
    if (!mimeType) {
      downloadEvidenceBlob(blob, documentId, fileName);
      notice.value = 'Inline preview is unavailable for this file type. The private download was started instead.';
      return;
    }
    closeEvidencePreview();
    evidencePreview.value = {
      url: URL.createObjectURL(blob),
      mimeType,
      fileName: fileName?.trim() || ('proxy-evidence-' + documentId),
    };
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Could not retrieve private evidence.';
  } finally {
    saving.value = false;
  }
}

async function downloadEvidence(authorizationId: number, documentId: number, fileName?: string | null): Promise<void> {
  saving.value = true;
  error.value = '';
  try {
    const blob = await downloadProxyDocument(authorizationId, documentId);
    if (blob.size === 0) throw new Error('The authorized evidence download returned an empty file.');
    downloadEvidenceBlob(blob, documentId, fileName);
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Could not retrieve private evidence.';
  } finally {
    saving.value = false;
  }
}
async function runAction(action: () => Promise<unknown>, success: string): Promise<void> {
  saving.value = true;
  error.value = '';
  notice.value = '';
  try {
    await action();
    notice.value = success;
    await load();
    await refreshSelectedDetail();
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'The action could not be completed.';
  } finally {
    saving.value = false;
  }
}


function hasVotePermission(row: ProxyAuthorization): boolean {
  if (row.appointment_scope_type !== 'election') return false;
  const raw = row.permitted_activities;
  if (Array.isArray(raw)) return raw.includes('vote');
  if (typeof raw !== 'string') return false;
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.includes('vote');
  } catch {
    return false;
  }
}

async function checkElectionEligibility(authorizationId: number): Promise<void> {
  if (!electionId.value || Number(electionId.value) < 1) return;
  saving.value = true;
  error.value = '';
  electionEligibility.value = null;
  try {
    electionEligibility.value = await evaluateProxyElectionEligibility(Number(electionId.value), authorizationId);
    electionClaims.value = props.reviewMode ? await listProxyElectionEntitlementClaims(Number(electionId.value)) : [];
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Could not evaluate election proxy eligibility.';
  } finally {
    saving.value = false;
  }
}

async function reserveElectionEntitlement(authorizationId: number): Promise<void> {
  if (!electionId.value) return;
  saving.value = true;
  error.value = '';
  try {
    const result = await reserveProxyElectionEntitlement(Number(electionId.value), authorizationId);
    if (result.eligible) {
      notice.value = `Proxy entitlement reserved (#${result.claim_id}). Ballot activation remains disabled.`;
      if (electionEligibility.value) {
        electionEligibility.value = {
          ...electionEligibility.value,
          status: 'reserved',
          ballot_activation: result.ballot_activation,
        };
      }
    } else {
      electionEligibility.value = {
        eligible: false,
        status: result.status === 'conflict' ? 'conflict' : 'blocked',
        conflict: result.conflict ?? result.status === 'conflict',
        existing_claim: result.existing_claim ?? null,
        election_id: result.election_id,
        shareholder_id: result.shareholder_id,
        proxy_authorization_id: authorizationId,
        source_snapshot_id: null,
        reasons: result.reasons ?? [],
        ballot_activation: result.ballot_activation,
      };
    }
    electionClaims.value = props.reviewMode ? await listProxyElectionEntitlementClaims(Number(electionId.value)) : [];
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Could not reserve the election proxy entitlement.';
  } finally {
    saving.value = false;
  }
}

async function selected(row: ProxyAuthorization): Promise<void> {
  if (selectedId.value !== row.id) submissionReceipt.value = null;
  selectedId.value = row.id;
  electionId.value = row.appointment_scope_type === 'election' && row.appointment_scope_id ? String(row.appointment_scope_id) : '';
  electionEligibility.value = null;
  electionClaims.value = [];
  reason.value = row.decision_reason ?? '';
  if (props.reviewMode && row.appointment_scope_type === 'election' && row.appointment_scope_id) {
    try { electionClaims.value = await listProxyElectionEntitlementClaims(row.appointment_scope_id); } catch { electionClaims.value = []; }
  } else {
    electionClaims.value = row.entitlement_claims ?? [];
  }
  try {
    await refreshSelectedDetail();
    const current = rows.value.find((item) => item.id === row.id);
    if (!props.reviewMode && current && ['draft', 'correction_requested'].includes(current.status)) {
      hydrateDraftForm(current);
      notice.value = `Draft ${current.reference_code} loaded for editing.`;
    }
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Could not load proxy details.';
  }
}

onMounted(() => { void load(); void loadMeetings(); void loadPrincipalShareholder(); });
onUnmounted(() => {
  if (representativeSearchTimer) clearTimeout(representativeSearchTimer);
  representativeLookupSequence += 1;
  closeEvidencePreview();
});
</script>

<template>
  <main class="proxy-workspace" aria-labelledby="proxy-title">
    <header>
      <p class="eyebrow">Governance · Shareholder authority</p>
      <h1 id="proxy-title">የውክልና ምዝገባና ማጽደቂያ / Proxy authorizations</h1>
      <p>Register, verify and administer shareholder proxy authority with separate verification and approval steps.</p>
      <button type="button" :disabled="loading" @click="load">Refresh</button>
    </header>

    <p v-if="notice" role="status" class="notice">{{ notice }}</p>
    <p v-if="error" role="alert" class="error">{{ error }}</p>
    <section v-if="evidencePreview" class="evidence-preview-backdrop" role="dialog" aria-modal="true" aria-labelledby="private-evidence-preview-title" @keydown.esc="closeEvidencePreview">
      <div class="evidence-preview-panel">
        <header class="evidence-preview-heading">
          <div>
            <h2 id="private-evidence-preview-title">Private evidence preview</h2>
            <p>{{ evidencePreview.fileName }} · {{ evidencePreview.mimeType }}</p>
          </div>
          <button type="button" @click="closeEvidencePreview" aria-label="Close evidence preview" autofocus>Close</button>
        </header>
        <iframe
          v-if="evidencePreview.mimeType === 'application/pdf'"
          :src="evidencePreview.url"
          title="PDF evidence preview"
          sandbox="allow-same-origin"
        ></iframe>
        <img
          v-else
          :src="evidencePreview.url"
          :alt="'Evidence preview: ' + evidencePreview.fileName"
        />
        <p class="muted">Retrieved through the existing private, authorized evidence endpoint. This temporary preview is not a public file link.</p>
      </div>
    </section>
    <section v-if="submissionReceipt" class="submission-receipt" aria-label="Proxy submission receipt">
      <h2>የውክልና ማቅረቢያ ደረሰኝ / Proxy submission receipt</h2>
      <p role="status">ውክልናው በተሳካ ሁኔታ ቀርቧል። / Submission accepted by the API.</p>
      <dl class="preview-grid">
        <div><dt>የማጣቀሻ ቁጥር / Reference</dt><dd>{{ submissionReceipt.reference_code }}</dd></div>
        <div><dt>የመዝገብ ቁጥር / Record ID</dt><dd>{{ submissionReceipt.id }}</dd></div>
        <div><dt>ሁኔታ / Status</dt><dd>{{ submissionReceipt.status }}</dd></div>
        <div><dt>የቀረበበት ጊዜ / Submitted at</dt><dd>{{ submissionReceipt.submitted_at || 'Not returned by API' }}</dd></div>
      </dl>
      <p class="muted">የስሪት ቁጥር በAPI ምላሹ አልተሰጠም። / No version identifier was returned by the API; this receipt does not invent one.</p>
      <p class="muted">ይህ የማስረከቢያ ማረጋገጫ ነው፤ የሕጋዊ ማጽደቂያ ሰነድ አይደለም። / Submission confirmation only; not an official approval instrument.</p>
      <button type="button" @click="printSubmissionReceipt">ደረሰኙን አትም / Print receipt</button>
    </section>

    <section v-if="!reviewMode && shareholderId" class="panel">
      <h2>አዲስ ውክልና</h2>
      <form class="form-grid" @submit.prevent="saveDraft">
        <ul v-if="formErrors.length" class="error form-errors" role="alert" aria-label="Form validation errors">
          <li v-for="issue in formErrors" :key="issue">{{ issue }}</li>
        </ul>
        <section class="identity-block" aria-labelledby="principal-shareholder-title">
          <h3 id="principal-shareholder-title">ውክልና የሚሰጠው ባለአክሲዮን</h3>
          <p v-if="principalShareholder">{{ principalShareholder.full_name }} · የባለአክሲዮን መለያ #{{ principalShareholder.shareholder_number || principalShareholder.id }}</p>
          <p v-else>የባለአክሲዮኑ መረጃ በመጫን ላይ...</p>
          <small>ይህ መረጃ ከገባው የባለአክሲዮን መለያ በራስ-ሰር የተወሰደ ሲሆን መቀየር አይቻልም።</small>
        </section>
        <h3 class="form-section-title">የተወካይ መረጃ / Representative details</h3>
        <label>የተወካዩ ዓይነት
          <select :value="representativeType" @change="onRepresentativeTypeChange">
            <option value="shareholder">ባለአክሲዮን</option>
            <option value="non_shareholder">ባለአክሲዮን ያልሆነ</option>
          </select>
        </label>
        <template v-if="representativeType === 'shareholder'">
          <label>የተወካዩን የባለአክሲዮን ስም ይፈልጉ
            <input v-model="representativeSearch" maxlength="100" autocomplete="off" placeholder="ስም ወይም የባለአክሲዮን ቁጥር ያስገቡ" aria-label="የተወካዩን የባለአክሲዮን ስም ይፈልጉ" role="combobox" aria-autocomplete="list" :aria-expanded="representativeMatches.length > 0" />
          </label>
          <p v-if="searchingRepresentatives" class="muted">በመፈለግ ላይ...</p>
          <ul v-if="representativeMatches.length" class="lookup-options" role="listbox" aria-label="ተመሳሳይ የባለአክሲዮን ስሞች">
            <li v-for="candidate in representativeMatches" :key="candidate.id">
              <button type="button" role="option" @click="selectRepresentativeShareholder(candidate)">
                <strong>{{ candidate.name_am || candidate.name_en }}</strong>
                <span>{{ candidate.name_en }} · {{ candidate.shareholder_number || ('#' + candidate.id) }}</span>
              </button>
            </li>
          </ul>
          <p v-if="selectedRepresentativeShareholder" class="selected-person" role="status">
            የተመረጠው፦ {{ selectedRepresentativeShareholder.name_am || selectedRepresentativeShareholder.name_en }}
            · ቁጥር {{ selectedRepresentativeShareholder.shareholder_number || selectedRepresentativeShareholder.id }}
          </p>
        </template>
        <template v-else>
          <label>የተወካዩ ሙሉ ስም (አማርኛ)
            <input v-model="form.representative_name_am" maxlength="190" required />
          </label>
          <label>የተወካዩ ሙሉ ስም (እንግሊዝኛ)
            <input v-model="form.representative_name_en" maxlength="190" />
          </label>
          <label>የARNA ተጠቃሚ መለያ (ካለ)
            <input v-model="form.representative_user_id" type="number" min="1" />
          </label>
        </template>
        <label>የተወካዩ መታወቂያ ቁጥር
          <input v-model="form.representative_identity_number" maxlength="100" autocomplete="off" />
        </label>
        <label>የተወካዩ ስልክ ወይም የመገኛ መረጃ
          <input v-model="form.representative_contact" maxlength="100" />
        </label>
        <h3 class="form-section-title">የቀጠሮ እና ሥልጣን ወሰን / Appointment and authority</h3>
        <label>የውክልና ወሰን
          <select v-model="form.authority_scope">
            <option value="general">አጠቃላይ ውክልና</option>
            <option value="limited">የተገደበ ውክልና</option>
          </select>
        </label>
        <label>የውክልና ዒላማ
          <select v-model="form.appointment_scope_type" required @change="onAppointmentScopeChange">
            <option value="meeting">የተወሰነ ጠቅላላ ጉባኤ ስብሰባ</option>
            <option value="election">የተወሰነ ምርጫ</option>
          </select>
        </label>
        <label v-if="form.appointment_scope_type === 'meeting'">ጠቅላላ ጉባኤ ስብሰባ
          <select v-model="form.appointment_scope_id" required>
            <option value="">ትክክለኛውን ስብሰባ ይምረጡ</option>
            <option v-for="meeting in meetings.filter((item) => item.meeting_kind === 'general_assembly')" :key="meeting.id" :value="String(meeting.id)">
              {{ meeting.title_am || meeting.title_en || meeting.meeting_code }} · {{ meeting.starts_at }}
            </option>
          </select>
        </label>
        <label v-else>የምርጫ መለያ ቁጥር
          <input v-model="form.appointment_scope_id" type="number" min="1" required />
        </label>
        <fieldset class="scope-fieldset">
          <legend>የተፈቀደ የውክልና ሥልጣን</legend>
          <label v-if="form.appointment_scope_type === 'meeting'" class="scope-option">
            <input v-model="form.permitted_activities" type="checkbox" value="attend_meeting" />
            <span>በዚህ ጠቅላላ ጉባኤ መገኘትና መወከል</span>
          </label>
          <label v-else class="scope-option">
            <input v-model="form.permitted_activities" type="checkbox" value="vote" />
            <span>በዚህ ምርጫ ድምፅ መስጠት</span>
          </label>
          <small>በስብሰባ መገኘትና በምርጫ ድምፅ መስጠት በተለያዩ የጽሑፍ ውክልናዎች መፈቀድ አለባቸው። አንዱ ሥልጣን ሌላውን አያካትትም። የምርጫ ድምፅ አሰጣጥ የሚታገደው ተግባራዊ የውክልና ደንቦችና የመራጮች መዝገብ በገለልተኛ ማስረጃ እስኪረጋገጡ ድረስ ነው።</small>
        </fieldset>
        <h3 class="form-section-title">የውክልና ቆይታ / Validity and restrictions</h3>
        <label>የውክልና ገደቦች
          <textarea v-model="form.restrictions" rows="2" maxlength="4000" />
        </label>
        <label>ውክልናው የሚጀምርበት ቀን
          <input v-model="form.effective_from" type="date" required />
        </label>
        <label>ውክልናው የሚያበቃበት ቀን (አማራጭ)
          <input v-model="form.effective_until" type="date" />
        </label>
        <button type="submit" :disabled="saving || !principalShareholder || (representativeType === 'shareholder' && !selectedRepresentativeShareholder) || (representativeType === 'non_shareholder' && !form.representative_name_am.trim())">{{ selectedId && rows.some((row) => row.id === selectedId && ['draft','correction_requested'].includes(row.status)) ? 'ረቂቅ አስቀምጥ' : 'ረቂቅ ፍጠር' }}</button>
      </form>
    </section>

    <section v-if="!reviewMode && shareholderId" class="shareholder-dashboard" aria-labelledby="shareholder-proxy-dashboard-title">
      <div class="dashboard-heading">
        <div>
          <p class="eyebrow">Shareholder self-service</p>
          <h2 id="shareholder-proxy-dashboard-title">የውክልና አጠቃላይ እይታ / My proxy dashboard</h2>
        </div>
        <p class="dashboard-total"><strong>{{ shareholderDashboard.total }}</strong> loaded records</p>
      </div>
      <p class="muted dashboard-scope" role="note">
        ቁጥሮቹ ከAPI በአሁኑ ጊዜ ከተጫኑት መዝገቦች ብቻ የተቆጠሩ ናቸው። APIው እስከ 100 መዝገቦችን ብቻ ይመልሳል፤ እነዚህ ቁጥሮች ሙሉ ታሪካዊ ወይም የድርጅቱ አጠቃላይ ቁጥር አይደሉም። / Counts below are calculated only from records currently loaded from the API (up to 100); they are not complete historical or company-wide totals.
      </p>
      <div class="dashboard-cards" aria-live="polite">
        <article class="dashboard-card">
          <span>ረቂቆች / Drafts</span>
          <strong>{{ shareholderDashboard.draft }}</strong>
          <small>Saved but not submitted</small>
        </article>
        <article class="dashboard-card">
          <span>ማስተካከያ / Corrections requested</span>
          <strong>{{ shareholderDashboard.correctionRequested }}</strong>
          <small>Needs shareholder action</small>
        </article>
        <article class="dashboard-card">
          <span>በግምገማ ላይ / In review</span>
          <strong>{{ shareholderDashboard.awaitingDecision }}</strong>
          <small>Submitted or reviewed</small>
        </article>
        <article class="dashboard-card">
          <span>ጸድቀዋል / Approved</span>
          <strong>{{ shareholderDashboard.approved }}</strong>
          <small>Approval status returned by API</small>
        </article>
        <article class="dashboard-card">
          <span>ሌሎች የተዘጉ / Other outcomes</span>
          <strong>{{ shareholderDashboard.closed }}</strong>
          <small>Rejected, suspended, revoked or expired</small>
        </article>
      </div>
      <p v-if="loading" class="muted" role="status">Dashboard totals update after the proxy list loads.</p>
      <p v-else-if="shareholderDashboard.total === 0" class="muted" role="status">No loaded proxy records yet. Create a draft below to begin.</p>
    </section>

    <section v-if="reviewMode" class="reviewer-queues" aria-labelledby="reviewer-queues-title">
      <div class="dashboard-heading">
        <div>
          <p class="eyebrow">Governance operations</p>
          <h2 id="reviewer-queues-title">Verification and correction work queues</h2>
        </div>
        <p class="dashboard-total"><strong>{{ rows.length }}</strong> loaded records · API list is limited to up to 100 records</p>
      </div>
      <p class="dashboard-scope">Queues are derived only from API-returned lifecycle and verification states. They are not complete historical or company-wide totals. Select a record to open its detail and available actions.</p>
      <div class="dashboard-cards" aria-label="Governance proxy status distribution">
        <button type="button" class="dashboard-card dashboard-filter" @click="setReviewerStatusFilter('all')">
          <span>ሁሉም የተጫኑ መዝገቦች / All loaded records</span>
          <strong>{{ governanceDashboard.total }}</strong>
          <small>Clear status filter</small>
        </button>
        <button type="button" class="dashboard-card dashboard-filter" @click="setReviewerStatusFilter('draft')">
          <span>ረቂቅ / Draft</span><strong>{{ governanceDashboard.draft }}</strong>
        </button>
        <button type="button" class="dashboard-card dashboard-filter" @click="setReviewerStatusFilter('submitted')">
          <span>ቀርቧል / Submitted</span><strong>{{ governanceDashboard.submitted }}</strong>
        </button>
        <button type="button" class="dashboard-card dashboard-filter" @click="setReviewerStatusFilter('correction_requested')">
          <span>ማስተካከያ / Correction requested</span><strong>{{ governanceDashboard.correction_requested }}</strong>
        </button>
        <button type="button" class="dashboard-card dashboard-filter" @click="setReviewerStatusFilter('reviewed')">
          <span>ተገምግሟል / Reviewed</span><strong>{{ governanceDashboard.reviewed }}</strong>
        </button>
        <button type="button" class="dashboard-card dashboard-filter" @click="setReviewerStatusFilter('approved')">
          <span>ጸድቋል / Approved</span><strong>{{ governanceDashboard.approved }}</strong>
        </button>
        <button type="button" class="dashboard-card dashboard-filter" @click="setReviewerStatusFilter('rejected')">
          <span>ውድቅ / Rejected</span><strong>{{ governanceDashboard.rejected }}</strong>
        </button>
        <button type="button" class="dashboard-card dashboard-filter" @click="setReviewerStatusFilter('suspended')">
          <span>ታግዷል / Suspended</span><strong>{{ governanceDashboard.suspended }}</strong>
        </button>
        <button type="button" class="dashboard-card dashboard-filter" @click="setReviewerStatusFilter('revoked')">
          <span>ተሰርዟል / Revoked</span><strong>{{ governanceDashboard.revoked }}</strong>
        </button>
        <button type="button" class="dashboard-card dashboard-filter" @click="setReviewerStatusFilter('expired')">
          <span>ጊዜው አብቅቷል / Expired</span><strong>{{ governanceDashboard.expired }}</strong>
        </button>
      </div>
      <div class="reviewer-queue-grid">
        <section class="reviewer-queue" aria-labelledby="verification-queue-title">
          <h3 id="verification-queue-title">ማንነትና ሰነድ ማረጋገጫ / Verification pending <span>{{ reviewerQueues.verification.length }}</span></h3>
          <p class="muted">Submitted records where identity or document verification is not yet verified.</p>
          <button v-for="item in reviewerQueues.verification" :key="item.id" type="button" class="queue-record" @click="selected(item)">
            <strong>{{ item.reference_code }}</strong>
            <span>Identity: {{ item.identity_verification_status }} · Documents: {{ item.document_verification_status }}</span>
            <span>{{ item.appointment_scope_type || 'Scope unavailable' }} #{{ item.appointment_scope_id ?? '—' }}</span>
            <span>Submitted: {{ item.submitted_at ? formatProxyEventDate(item.submitted_at) : 'Not returned' }} · {{ proxySubmissionAge(item.submitted_at) }}</span>
          </button>
          <p v-if="!reviewerQueues.verification.length" class="muted" role="status">No loaded records awaiting verification.</p>
        </section>
        <section class="reviewer-queue" aria-labelledby="correction-queue-title">
          <h3 id="correction-queue-title">ማስተካከያ መልሶ ማቅረብ / Correction resubmission <span>{{ reviewerQueues.correctionResubmission.length }}</span></h3>
          <p class="muted">Correction has been requested; awaiting shareholder resubmission.</p>
          <button v-for="item in reviewerQueues.correctionResubmission" :key="item.id" type="button" class="queue-record" @click="selected(item)">
            <strong>{{ item.reference_code }}</strong>
            <span>Awaiting shareholder action · Identity: {{ item.identity_verification_status }} · Documents: {{ item.document_verification_status }}</span>
            <span>{{ item.appointment_scope_type || 'Scope unavailable' }} #{{ item.appointment_scope_id ?? '—' }}</span>
            <span>Correction reason: {{ proxyOutcomeReason(item) || 'Not returned by API' }}</span>
            <span>Prior submission: {{ item.submitted_at ? formatProxyEventDate(item.submitted_at) : 'Not returned' }} · {{ proxySubmissionAge(item.submitted_at) }}</span>
          </button>
          <p v-if="!reviewerQueues.correctionResubmission.length" class="muted" role="status">No loaded records awaiting correction resubmission.</p>
        </section>
        <section class="reviewer-queue" aria-labelledby="correction-resubmitted-queue-title">
          <h3 id="correction-resubmitted-queue-title">የተመለሰ ማስተካከያ / Correction resubmitted <span>{{ reviewerQueues.correctionResubmitted.length }}</span></h3>
          <p class="muted">Submitted records whose API event history records a transition from correction requested to submitted; they return to the normal verification and review gates.</p>
          <button v-for="item in reviewerQueues.correctionResubmitted" :key="item.id" type="button" class="queue-record" @click="selected(item)">
            <strong>{{ item.reference_code }}</strong>
            <span>Identity: {{ item.identity_verification_status }} · Documents: {{ item.document_verification_status }}</span>
            <span>{{ item.appointment_scope_type || 'Scope unavailable' }} #{{ item.appointment_scope_id ?? '—' }}</span>
            <span>Resubmitted: {{ item.submitted_at ? formatProxyEventDate(item.submitted_at) : 'Not returned' }} · {{ proxySubmissionAge(item.submitted_at) }}</span>
          </button>
          <p v-if="!reviewerQueues.correctionResubmitted.length" class="muted" role="status">No loaded correction resubmissions recorded by the API.</p>
        </section>
        <section class="reviewer-queue" aria-labelledby="review-queue-title">
          <h3 id="review-queue-title">ለግምገማ ዝግጁ / Review ready <span>{{ reviewerQueues.review.length }}</span></h3>
          <p class="muted">Submitted records with both identity and document verification marked verified.</p>
          <button v-for="item in reviewerQueues.review" :key="item.id" type="button" class="queue-record" @click="selected(item)">
            <strong>{{ item.reference_code }}</strong>
            <span>{{ item.appointment_scope_type || 'Scope unavailable' }} #{{ item.appointment_scope_id ?? '—' }}</span>
            <span>Submitted: {{ item.submitted_at ? formatProxyEventDate(item.submitted_at) : 'Not returned' }} · {{ proxySubmissionAge(item.submitted_at) }}</span>
          </button>
          <p v-if="!reviewerQueues.review.length" class="muted" role="status">No loaded records ready for independent review.</p>
        </section>
        <section class="reviewer-queue" aria-labelledby="decision-queue-title">
          <h3 id="decision-queue-title">የውሳኔ ማስተናገጃ / Decision pending <span>{{ reviewerQueues.decision.length }}</span></h3>
          <p class="muted">Reviewed records awaiting an authorized approval or rejection decision.</p>
          <button v-for="item in reviewerQueues.decision" :key="item.id" type="button" class="queue-record" @click="selected(item)">
            <strong>{{ item.reference_code }}</strong>
            <span>{{ item.appointment_scope_type || 'Scope unavailable' }} #{{ item.appointment_scope_id ?? '—' }}</span>
            <span>Submitted: {{ item.submitted_at ? formatProxyEventDate(item.submitted_at) : 'Not returned' }} · {{ proxySubmissionAge(item.submitted_at) }}</span>
          </button>
          <p v-if="!reviewerQueues.decision.length" class="muted" role="status">No loaded records awaiting a decision.</p>
        </section>
      </div>
    </section>

    <section class="workspace-grid">
      <aside class="panel">
        <h2>{{ reviewMode ? 'Review queue' : 'My authorizations' }}</h2>
        <label class="register-control">ፍለጋ / Search loaded records
          <input v-model="registerSearch" type="search" maxlength="120"
            placeholder="ማጣቀሻ፣ የባለአክሲዮን ቁጥር፣ የወኪል ስም / Reference, shareholder ID, representative"
            aria-label="በተጫኑ የውክልና መዝገቦች ውስጥ ፈልግ / Search currently loaded proxy authorizations" />
        </label>
        <label class="register-control">ሁኔታ / Status
          <select v-model="registerStatus" aria-label="በተጫኑ የውክልና መዝገቦች ሁኔታ አጣራ / Filter loaded proxy authorizations by status">
            <option value="all">ሁሉም / All statuses</option>
            <option value="draft">ረቂቅ / Draft</option>
            <option value="submitted">ቀርቧል / Submitted</option>
            <option value="correction_requested">ማስተካከያ ተጠይቋል / Correction requested</option>
            <option value="reviewed">ተገምግሟል / Reviewed</option>
            <option value="approved">ጸድቋል / Approved</option>
            <option value="rejected">ውድቅ ተደርጓል / Rejected</option>
            <option value="suspended">ታግዷል / Suspended</option>
            <option value="revoked">ተሽሯል / Revoked</option>
            <option value="expired">ጊዜው አብቅቷል / Expired</option>
          </select>
        </label>
        <label class="register-control">የተሾመበት ወሰን / Appointment scope
          <select v-model="registerScope" aria-label="Filter loaded proxy authorizations by appointment scope">
            <option value="all">ሁሉም / All scopes</option>
            <option value="meeting">ጉባኤ / Meeting</option>
            <option value="election">ምርጫ / Election</option>
          </select>
        </label>
        <label class="register-control">የውክልና ወሰን / Authority scope
          <select v-model="registerAuthorityScope" aria-label="Filter loaded proxy authorizations by authority scope">
            <option value="all">ሁሉም / All scopes</option>
            <option value="general">አጠቃላይ / General</option>
            <option value="limited">የተገደበ / Limited</option>
          </select>
        </label>
        <label class="register-control">የተፈቀደ ተግባር / Permitted activity
          <select v-model="registerActivity" aria-label="Filter loaded proxy authorizations by permitted activity">
            <option value="all">ሁሉም / All activities</option>
            <option value="attend_meeting">በስብሰባ መገኘት / Attend meeting</option>
            <option value="vote">ድምፅ መስጠት / Vote</option>
          </select>
        </label>
        <label class="register-control">የስብሰባ / ምርጫ መለያ / Meeting or election ID
          <input v-model="registerAppointmentId" type="number" min="1" step="1" inputmode="numeric" aria-label="Filter loaded proxy authorizations by exact meeting or election ID" placeholder="Exact meeting or election ID">
        </label>
        <label class="register-control">የማንነት ማረጋገጫ / Identity verification
          <select v-model="registerIdentityVerification" aria-label="Filter loaded proxy authorizations by identity verification">
            <option value="all">ሁሉም / All states</option>
            <option value="pending">በመጠባበቅ ላይ / Pending</option>
            <option value="verified">ተረጋግጧል / Verified</option>
            <option value="failed">አልተሳካም / Failed</option>
          </select>
        </label>
        <label class="register-control">የሰነድ ማረጋገጫ / Document verification
          <select v-model="registerDocumentVerification" aria-label="Filter loaded proxy authorizations by document verification">
            <option value="all">ሁሉም / All states</option>
            <option value="pending">በመጠባበቅ ላይ / Pending</option>
            <option value="verified">ተረጋግጧል / Verified</option>
            <option value="failed">አልተሳካም / Failed</option>
          </select>
        </label>
        <label class="register-control">የሥልጣን መጀመሪያ ከ / Effective start date from
          <input v-model="registerEffectiveFrom" type="date" aria-label="Filter proxy authorizations by effective start date from">
        </label>
        <label class="register-control">የሥልጣን መጀመሪያ እስከ / Effective start date to
          <input v-model="registerEffectiveTo" type="date" aria-label="Filter proxy authorizations by effective start date to">
        </label>
        <label class="register-control">የሥልጣን ማብቂያ ከ / Expiry date from
          <input v-model="registerExpiryFrom" type="date" aria-label="Filter proxy authorizations by expiry date from">
        </label>
        <label class="register-control">የሥልጣን ማብቂያ እስከ / Expiry date to
          <input v-model="registerExpiryTo" type="date" aria-label="Filter proxy authorizations by expiry date to">
        </label>
        <label class="register-control">የማመልከቻ ማቅረቢያ ቀን ከ / Submission date from
          <input v-model="registerSubmittedFrom" type="date" aria-label="Filter proxy authorizations by submission date from">
        </label>
        <label class="register-control">የማመልከቻ ማቅረቢያ ቀን እስከ / Submission date to
          <input v-model="registerSubmittedTo" type="date" aria-label="Filter proxy authorizations by submission date to">
        </label>
        <div class="register-summary" aria-live="polite">
          <span>{{ filteredRows.length }} / {{ rows.length }} የተጫኑ መዝገቦች / loaded records</span>
          <button v-if="registerSearch || registerStatus !== 'all' || registerScope !== 'all' || registerAuthorityScope !== 'all' || registerActivity !== 'all' || registerAppointmentId || registerIdentityVerification !== 'all' || registerDocumentVerification !== 'all' || registerEffectiveFrom || registerEffectiveTo || registerExpiryFrom || registerExpiryTo || registerSubmittedFrom || registerSubmittedTo" type="button"
            class="clear-register-filters" @click="registerSearch = ''; registerStatus = 'all'; registerScope = 'all'; registerAuthorityScope = 'all'; registerActivity = 'all'; registerAppointmentId = ''; registerIdentityVerification = 'all'; registerDocumentVerification = 'all'; registerEffectiveFrom = ''; registerEffectiveTo = ''; registerExpiryFrom = ''; registerExpiryTo = ''; registerSubmittedFrom = ''; registerSubmittedTo = ''">
            አጣራዎችን አጽዳ / Clear filters
          </button>
        </div>
        <p class="muted register-scope">ፍለጋና ማጣሪያው በአሁኑ ጊዜ በAPI በተጫኑ መዝገቦች ላይ ብቻ ይሠራል። ይህ ሙሉ ዳታቤዝ ፍለጋ ወይም በሰርቨር በኩል የሚደረግ ገጽ መከፋፈል አይደለም። / Filters apply only to records currently loaded from the API; this is not full-dataset search or server-side pagination.</p>
        <p v-if="loading" role="status">በመጫን ላይ… / Loading…</p>
        <p v-else-if="rows.length === 0">ምንም የውክልና መዝገብ አልተገኘም። / No proxy authorizations found.</p>
        <p v-else-if="filteredRows.length === 0" role="status">በተጫኑት መዝገቦች ውስጥ ከዚህ ፍለጋና ማጣሪያ ጋር የሚዛመድ የለም። / No loaded records match these filters.</p>
        <button v-for="row in filteredRows" :key="row.id" type="button" class="proxy-choice"
          :aria-pressed="selectedId === row.id" @click="selected(row)">
          <strong>{{ row.reference_code }}</strong>
          <span>Shareholder #{{ row.shareholder_id }} · {{ row.status }}</span>
          <span>{{ row.representative_name_am || row.representative_name_en || 'Representative pending' }}</span>
        </button>
      </aside>

      <section v-if="selectedId" class="panel detail">
        <template v-for="row in rows.filter((item) => item.id === selectedId)" :key="row.id">
          <h2>{{ row.reference_code }}</h2>
          <p>Status: <strong>{{ row.status }}</strong></p>
          <p>Identity verification: {{ row.identity_verification_status }} · Document verification: {{ row.document_verification_status }}</p>
          <section v-if="['approved', 'rejected'].includes(row.status)" class="decision-notice section-block" aria-label="Proxy decision summary">
            <p class="eyebrow">የውክልና ውሳኔ / Proxy authorization decision</p>
            <h3>{{ row.status === 'approved' ? 'ጸድቋል / Approved' : 'ውድቅ ተደርጓል / Rejected' }}</h3>
            <p>የማጣቀሻ ቁጥር / Reference: <strong>{{ row.reference_code }}</strong></p>
            <dl class="decision-summary-fields">
              <div><dt>ባለአክሲዮን / Shareholder record</dt><dd>#{{ row.shareholder_id }}</dd></div>
              <div><dt>ወኪል / Representative</dt><dd>{{ row.representative_name_am || row.representative_name_en || 'በAPI አልተመለሰም / Not returned by API' }}</dd></div>
              <div><dt>የቀጠሮ ወሰን / Appointment scope</dt><dd>{{ row.appointment_scope_type || 'Not recorded' }} #{{ row.appointment_scope_id ?? '—' }}</dd></div>
              <div><dt>የሥልጣን ወሰን / Authority scope</dt><dd>{{ row.authority_scope }}</dd></div>
              <div><dt>የተፈቀዱ ተግባራት / Permitted activities</dt><dd>{{ Array.isArray(row.permitted_activities) ? row.permitted_activities.join(', ') : row.permitted_activities || 'Not returned by API' }}</dd></div>
              <div><dt>የሚፈጸምበት ጊዜ / Validity</dt><dd>{{ row.effective_from }} – {{ row.effective_until || 'No expiry recorded' }}</dd></div>
              <div v-if="row.restrictions"><dt>ገደቦች / Restrictions</dt><dd>{{ row.restrictions }}</dd></div>
            </dl>
            <p>የውሳኔ ምክንያት / Decision reason: {{ proxyOutcomeReason(row) || 'በAPI አልተመለሰም / Not returned by API' }}</p>
            <p>የውሳኔ ቀን / Decision date: {{ proxyOutcomeDate(row) ? formatProxyEventDate(proxyOutcomeDate(row)!) : 'በAPI አልተመለሰም / Not returned by API' }}</p>
            <p>ሁኔታ / Current status: <strong>{{ formatProxyEventStatus(row.status) }}</strong></p>
            <p class="muted">ይህ ማጠቃለያ በAPI የተመለሰውን ውሳኔና የኦዲት ታሪክ ያቀርባል። የማህበሩን ሕጋዊ ማረጋገጫ፣ ፊርማ ወይም ማኅተም አይተካም። / This notice reflects the API-returned decision and audit history. It does not replace corporate legal certification, a signature or a seal.</p>
            <button type="button" @click="printDecisionNotice">አትም / Print decision summary</button>
          </section>
          <section v-else-if="['correction_requested', 'suspended', 'revoked'].includes(row.status)" class="decision-notice section-block" aria-label="Proxy lifecycle notice">
            <h3>{{ formatProxyEventStatus(row.status) }}</h3>
            <p>ምክንያት / Reason: {{ proxyOutcomeReason(row) || 'በAPI አልተመለሰም / Not returned by API' }}</p>
            <p v-if="proxyOutcomeDate(row)">ቀን / Date: {{ formatProxyEventDate(proxyOutcomeDate(row)!) }}</p>
          </section>
          <p>Authority: {{ row.authority_scope }} · Target: {{ row.appointment_scope_type || 'legacy unscoped' }} #{{ row.appointment_scope_id || 'not recorded' }} · Permissions: {{ Array.isArray(row.permitted_activities) ? row.permitted_activities.join(', ') : row.permitted_activities || 'none' }} · Effective {{ row.effective_from }} to {{ row.effective_until || 'no expiry recorded' }}</p>
          <p class="muted">Proxy authorization and technical entitlement reservation are managed here. Ballot activation is a separate control and remains disabled until authority, proxy rules and the electorate are independently verified.</p>
          <p v-if="row.restrictions">ገደቦች / Restrictions: {{ row.restrictions }}</p>
          <p v-if="row.decision_reason">Latest reason: {{ row.decision_reason }}</p>
          <section v-if="row.documents?.length" class="section-block" aria-label="Proxy evidence documents">
            <h3>የማስረጃ ሰነዶች / Evidence documents</h3>
            <article v-for="document in row.documents" :key="document.id" class="document-row">
              <span>{{ document.document_type }} · {{ document.original_name || ('file #' + document.file_id) }} · {{ document.verification_status }}</span>
              <div class="actions">
                <button type="button" :disabled="saving" @click="previewEvidence(row.id, document.id, document.original_name)">Preview evidence</button>
                <button type="button" :disabled="saving" @click="downloadEvidence(row.id, document.id, document.original_name)">Download private evidence</button>
              </div>
              <div class="actions" v-if="reviewMode && row.status === 'submitted'">
                <button type="button" :disabled="saving || row.status !== 'submitted' || document.verification_status === 'verified'" @click="runAction(() => verifyProxyDocuments(row.id, document.id, 'verified', reason), 'Evidence document verified.')">Verify document</button>
                <button type="button" :disabled="saving || row.status !== 'submitted' || document.verification_status === 'failed'" @click="runAction(() => verifyProxyDocuments(row.id, document.id, 'failed', reason), 'Evidence document marked failed.')">Mark failed</button>
              </div>
              <button v-else-if="!reviewMode && ['draft','correction_requested'].includes(row.status)" type="button"
                :disabled="saving" @click="runAction(() => removeProxyDocument(row.id, document.id), 'Evidence document removed. You can upload a replacement.')">
                ሰነዱን አስወግድ / Remove document
              </button>
            </article>
          </section>

          <section v-if="row.appointment_scope_type === 'election'" class="section-block" aria-label="Election proxy voting eligibility">
            <h3>Election voting eligibility · separate from attendance</h3>
            <div v-if="reviewMode">
              <label>Election ID
                <input v-model="electionId" type="number" min="1" inputmode="numeric" />
              </label>
              <button type="button" :disabled="saving || row.status !== 'approved' || !hasVotePermission(row) || !electionId || Number(electionId) !== row.appointment_scope_id"
                @click="checkElectionEligibility(row.id)">Check election voting eligibility</button>
            </div>
            <p v-if="!hasVotePermission(row)" class="muted">This appointment does not explicitly grant the vote permission.</p>
            <div v-if="electionEligibility" role="status">
              <p>Technical eligibility: <strong>{{ electionEligibility.status }}</strong> · Ballot activation: {{ electionEligibility.ballot_activation }}</p>
              <p>Legal/electorate activation: <strong>{{ electionEligibility.activation_status || 'not evaluated' }}</strong></p>
              <p v-if="electionEligibility.status === 'conflict'" role="alert">Channel conflict: this shareholder already has a reserved or consumed entitlement. A second proxy, personal, or physical channel cannot be assigned.</p>
              <ul v-if="electionEligibility.reasons.length" aria-label="Technical eligibility reasons">
                <li v-for="item in electionEligibility.reasons" :key="item">{{ item }}</li>
              </ul>
              <ul v-if="electionEligibility.activation_reasons?.length" aria-label="Ballot activation blockers">
                <li v-for="item in electionEligibility.activation_reasons" :key="item">{{ item }}</li>
              </ul>
              <button v-if="electionEligibility.eligible && electionEligibility.status === 'eligible'" type="button" :disabled="saving"
                @click="reserveElectionEntitlement(row.id)">Reserve single-channel proxy entitlement</button>
            </div>
            <small>Technical eligibility permits only a single-channel entitlement reservation. It does not activate a ballot or permit vote casting; legal/electorate activation remains a separate gate.</small>
            <section v-if="electionClaims.length" class="section-block" aria-label="Election entitlement channel claims">
              <h4>Election entitlement ledger · channel conflicts and revocation</h4>
              <ul class="event-list">
                <li v-for="claim in electionClaims" :key="claim.id">
                  <strong>Claim #{{ claim.id }} · {{ claim.channel }} · {{ claim.status }}</strong>
                  <span>Reserved by #{{ claim.reserved_by }} at {{ claim.reserved_at }}<template v-if="claim.consumed_at"> · Consumed by #{{ claim.consumed_by ?? 'unknown' }} at {{ claim.consumed_at }}</template><template v-if="claim.revoked_at"> · Revoked by #{{ claim.revoked_by ?? 'unknown' }} at {{ claim.revoked_at }}</template></span>
                  <span v-if="claim.revocation_reason">Revocation reason: {{ claim.revocation_reason }}</span>
                  <ol v-if="claim.events?.length" class="event-list" aria-label="Entitlement event history">
                    <li v-for="event in claim.events" :key="event.id">
                      <strong>{{ event.event_type }} · {{ event.from_status || '—' }} → {{ event.to_status || '—' }}</strong>
                      <span>Actor #{{ event.actor_id ?? 'system' }} · {{ event.reason || 'No reason recorded' }}</span>
                      <time :datetime="event.occurred_at">{{ event.occurred_at }}</time>
                    </li>
                  </ol>
                </li>
              </ul>
            </section>
          </section>

          <section v-if="row.events?.length" class="section-block" aria-label="Proxy audit history">
            <h3>የለውጥ ታሪክ / Audit history</h3>
            <ol class="event-list">
              <li v-for="event in row.events" :key="event.id">
                <strong>{{ event.event_type }}</strong>
                <span>{{ formatProxyEventStatus(event.from_status) }} → {{ formatProxyEventStatus(event.to_status) }} · {{ formatProxyEventActor(event.actor_id) }}</span>
                <span v-if="proxyEventReason(event)">Reason: {{ proxyEventReason(event) }}</span>
                <time :datetime="event.occurred_at">{{ formatProxyEventDate(event.occurred_at) }}</time>
              </li>
            </ol>
          </section>

          <div v-if="!reviewMode && ['draft','correction_requested'].includes(row.status)" class="section-block">
            <h3>የሚያያዙ ሰነዶች</h3>
            <label>የተፈረመ የውክልና ሰነድ
              <input type="file" accept=".pdf,.jpg,.jpeg,.png" @change="setSignedFile" />
            </label>
            <button type="button" :disabled="saving || !signedFile" @click="attach('signed_instrument', signedFile)">የተፈረመ የውክልና ሰነድ ጫን</button>
            <label>የተወካዩ መታወቂያ ሰነድ
              <input type="file" accept=".pdf,.jpg,.jpeg,.png" @change="setIdentityFile" />
            </label>
            <button type="button" :disabled="saving || !identityFile" @click="attach('representative_identity', identityFile)">የመታወቂያ ሰነድ ጫን</button>
            <button type="button" :disabled="saving" @click="openSubmissionPreview">ቅድመ እይታ / Preview before submission</button>
            <section v-if="previewOpen" class="submission-preview" aria-label="Read-only proxy submission preview">
              <h3>የውክልና ቅድመ እይታ / Proxy authorization preview</h3>
              <p class="preview-warning" role="status">ቅድመ እይታ ብቻ ነው፤ ገና አልቀረበም ወይም አልጸደቀም። / Preview only — not submitted and not approved.</p>
              <dl class="preview-grid">
                <div><dt>ባለአክሲዮን / Principal shareholder</dt><dd>{{ principalShareholder?.full_name || '—' }}</dd></div>
                <div><dt>ተወካይ / Representative</dt><dd>{{ row.representative_name_am || row.representative_name_en || '—' }}</dd></div>
                <div><dt>የቀጠሮ ወሰን / Appointment</dt><dd>{{ row.appointment_scope_type }} #{{ row.appointment_scope_id }}</dd></div>
                <div><dt>የሥልጣን ወሰን / Authority</dt><dd>{{ row.authority_scope }}</dd></div>
                <div><dt>የተፈቀደ ተግባር / Permitted activity</dt><dd>{{ Array.isArray(row.permitted_activities) ? row.permitted_activities.join(', ') : row.permitted_activities || '—' }}</dd></div>
                <div><dt>የሚፀናበት ጊዜ / Validity</dt><dd>{{ row.effective_from }} – {{ row.effective_until || 'No expiry specified' }}</dd></div>
                <div class="preview-wide"><dt>ገደቦች / Restrictions</dt><dd>{{ row.restrictions || 'None recorded' }}</dd></div>
                <div class="preview-wide"><dt>ማስረጃ / Evidence</dt><dd>{{ (row.documents || []).map((document) => document.original_name || document.document_type).join(', ') || 'No evidence attached' }}</dd></div>
              </dl>
              <label class="declaration-check">
                <input v-model="declarationConfirmed" type="checkbox">
                <span>የቀረበውን መረጃ አረጋግጫለሁ፤ ለግምገማ እንዲቀርብ እፈቅዳለሁ። / I confirm these details are accurate and authorize submission for review.</span>
              </label>
              <div class="actions">
                <button type="button" :disabled="saving" @click="previewOpen = false; declarationConfirmed = false">አርትዕ ተመለስ / Return to edit</button>
                <button type="button" :disabled="saving || !declarationConfirmed" @click="submitAfterDeclaration(row.id)">አረጋግጥና አስገባ / Confirm and submit</button>
              </div>
            </section>
          </div>

          <div v-if="reviewMode" class="section-block">
            <h3>Reviewer controls</h3>
            <label>Decision reason / reviewer note
              <textarea v-model="reason" rows="3" maxlength="2000" />
            </label>
            <div class="actions">
              <button type="button" :disabled="saving || row.status !== 'submitted' || row.identity_verification_status === 'verified'" @click="runAction(() => verifyProxyIdentity(row.id, 'verified', reason), 'Identity verification recorded.')">Verify identity</button>
              <button type="button" :disabled="saving || row.status !== 'submitted' || row.identity_verification_status === 'failed'" @click="runAction(() => verifyProxyIdentity(row.id, 'failed', reason), 'Identity verification failure recorded.')">Mark identity failed</button>
              <button type="button" :disabled="saving || row.status !== 'submitted' || row.identity_verification_status !== 'verified' || row.document_verification_status !== 'verified' || !reason.trim()" @click="runAction(() => reviewProxyAuthorization(row.id, 'reviewed', reason), 'Review completed.')">ግምገማን አጠናቅቅ / Complete review</button>
              <button type="button" :disabled="saving || row.status !== 'submitted' || !reason.trim()" @click="runAction(() => reviewProxyAuthorization(row.id, 'correction_requested', reason), 'Correction requested.')">ማስተካከያ ጠይቅ / Request correction</button>
              <button type="button" :disabled="saving || row.status !== 'reviewed' || !reason.trim()" @click="runAction(() => decideProxyAuthorization(row.id, 'approved', reason), 'Proxy authorization approved.')">Approve</button>
              <button type="button" :disabled="saving || row.status !== 'reviewed' || !reason.trim()" @click="runAction(() => decideProxyAuthorization(row.id, 'rejected', reason), 'Proxy authorization rejected.')">Reject</button>
              <button type="button" :disabled="saving || row.status !== 'approved' || !reason.trim()" @click="runAction(() => changeProxyAuthorizationState(row.id, 'suspend', reason), 'Authorization suspended.')">Suspend</button>
              <button type="button" :disabled="saving || !['approved','suspended'].includes(row.status) || !reason.trim()" @click="runAction(() => changeProxyAuthorizationState(row.id, 'revoke', reason), 'Authorization revoked.')">Revoke</button>
            </div>
            <template v-if="row.appointment_scope_type === 'meeting'">
              <label>ለተመደበበት ጠቅላላ ጉባኤ ብቻ መድብ / Assign only to the designated General Assembly meeting
                <select v-model="meetingId" :disabled="saving || row.status !== 'approved'">
                  <option value="">Select the designated scheduled meeting</option>
                  <option v-for="meeting in meetings.filter((item) => item.meeting_kind === 'general_assembly' && item.status === 'scheduled' && String(item.id) === String(row.appointment_scope_id))" :key="meeting.id" :value="String(meeting.id)">
                    {{ meeting.title_am || meeting.title_en || meeting.meeting_code }} · {{ meeting.starts_at }}
                  </option>
                </select>
              </label>
              <p v-if="!meetings.some((item) => item.meeting_kind === 'general_assembly' && item.status === 'scheduled' && String(item.id) === String(row.appointment_scope_id))" class="muted" role="status">
                ለዚህ ውክልና የተመደበው የታቀደ ጠቅላላ ጉባኤ አልተገኘም። / The designated scheduled General Assembly meeting is unavailable.
              </p>
              <button type="button" :disabled="saving || row.status !== 'approved' || !meetingId || String(row.appointment_scope_id) !== meetingId" @click="confirmMeetingAssignment(row)">ለጉባኤ መድብ / Assign to meeting</button>
            </template>
            <p v-else class="muted" role="status">ይህ ውክልና ለምርጫ የተመደበ ነው፤ ወደ ጉባኤ መመደብ አይቻልም። / This authorization is election-scoped and cannot be assigned to a meeting.</p>
          </div>
        </template>
      </section>
    </section>
  </main>
</template>

<style scoped>
.evidence-preview-backdrop { position: fixed; inset: 0; z-index: 1000; display: grid; place-items: center; padding: 1rem; background: rgb(0 0 0 / .68); }
.evidence-preview-panel { display: grid; gap: .85rem; width: min(100%, 72rem); max-height: min(92vh, 60rem); overflow: auto; padding: 1rem; border-radius: .75rem; background: var(--color-surface, #fff); color: var(--color-text, #1d2939); }
.evidence-preview-heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 1rem; }
.evidence-preview-heading h2, .evidence-preview-heading p { margin: 0; }
.evidence-preview-panel iframe { width: 100%; height: min(70vh, 48rem); border: 1px solid var(--color-border, #d0d5dd); }
.evidence-preview-panel img { display: block; max-width: 100%; max-height: 70vh; width: auto; height: auto; margin: 0 auto; object-fit: contain; }
@media (max-width: 40rem) { .evidence-preview-backdrop { padding: .35rem; } .evidence-preview-panel { max-height: 98vh; padding: .65rem; } }
.shareholder-dashboard { display: grid; gap: .85rem; max-width: 76rem; margin: 0 auto; padding: 1rem; border: 1px solid var(--color-border, #d0d5dd); border-radius: .75rem; }
.dashboard-heading { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .75rem; }
.dashboard-heading h2 { margin: 0; }
.dashboard-heading .eyebrow { margin: 0 0 .25rem; }
.dashboard-total { margin: 0; color: var(--color-text-muted, #667085); }
.dashboard-total strong { color: var(--color-text, inherit); font-size: 1.35rem; }
.dashboard-scope { margin: 0; font-size: .9rem; }
.dashboard-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 10rem), 1fr)); gap: .65rem; }
.dashboard-card { display: grid; align-content: start; gap: .35rem; min-width: 0; padding: .8rem; border: 1px solid var(--color-border, #d0d5dd); border-radius: .55rem; }
.dashboard-card span { font-size: .9rem; color: var(--color-text-muted, #667085); }
.dashboard-card strong { font-size: 1.6rem; font-variant-numeric: tabular-nums; }
.dashboard-card small { color: var(--color-text-muted, #667085); }
.reviewer-queues { display: grid; gap: .85rem; max-width: 76rem; margin: 0 auto; padding: 1rem; border: 1px solid var(--color-border, #d0d5dd); border-radius: .75rem; }
.dashboard-filter { appearance: none; color: inherit; background: transparent; font: inherit; text-align: left; cursor: pointer; }
.dashboard-filter:hover { border-color: var(--color-primary, currentColor); }
.dashboard-filter:focus-visible { outline: 2px solid var(--color-focus, currentColor); outline-offset: 2px; }
.reviewer-queue-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr)); gap: .75rem; }
.reviewer-queue { display: grid; align-content: start; gap: .5rem; min-width: 0; padding: .8rem; border: 1px solid var(--color-border, #d0d5dd); border-radius: .55rem; }
.reviewer-queue h3 { display: flex; align-items: center; justify-content: space-between; gap: .5rem; margin: 0; font-size: 1rem; }
.reviewer-queue h3 span { flex: 0 0 auto; font-variant-numeric: tabular-nums; }
.reviewer-queue > p { margin: 0; font-size: .875rem; }
.queue-record { display: grid; gap: .25rem; width: 100%; text-align: left; }
.queue-record span { color: var(--color-text-muted, #667085); font-size: .82rem; overflow-wrap: anywhere; }
.proxy-workspace { display: grid; gap: 1.25rem; max-width: 76rem; margin: 0 auto; padding: 1.25rem; }
header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .75rem; }
header h1 { flex-basis: 100%; margin: 0; }
.eyebrow, .muted { color: var(--color-text-muted, #667085); }
.panel { border: 1px solid var(--color-border, #d0d5dd); border-radius: .75rem; padding: 1rem; min-width: 0; }
.scope-fieldset { display: grid; gap: .6rem; border: 1px solid var(--color-border, #d0d5dd); border-radius: .5rem; padding: .75rem; }
.scope-option { display: flex; align-items: center; gap: .5rem; }
.scope-option input { width: auto; }
.form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr)); gap: .85rem; }
.form-section-title { grid-column: 1 / -1; margin: .5rem 0 0; padding-top: .65rem; border-top: 1px solid var(--color-border, #d0d5dd); }
.form-errors { grid-column: 1 / -1; margin: 0; padding: .75rem .75rem .75rem 2rem; }
.submission-preview, .submission-receipt { display: grid; gap: .75rem; padding: 1rem; border: 1px solid var(--color-border, #98a2b3); border-radius: .6rem; }
@media print {
  .proxy-workspace > *:not(.submission-receipt) { display: none !important; }
  .submission-receipt { border: 0; padding: 0; }
  .submission-receipt button { display: none !important; }
}
@media print {
  .proxy-workspace:has(.decision-notice) > *:not(.workspace-grid) { display: none !important; }
  .proxy-workspace:has(.decision-notice) .workspace-grid > *:not(.detail) { display: none !important; }
  .proxy-workspace:has(.decision-notice) .detail > *:not(.decision-notice) { display: none !important; }
  .decision-notice { border: 0; padding: 0; }
  .decision-notice button { display: none !important; }
}
.decision-summary-fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr)); gap: .75rem; margin: .5rem 0; }
.decision-summary-fields div { min-width: 0; }
.decision-summary-fields dt { color: var(--color-text-muted, #667085); font-size: .875rem; }
.decision-summary-fields dd { margin: .2rem 0 0; overflow-wrap: anywhere; }
.preview-warning { font-weight: 700; }
.preview-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr)); gap: .75rem; margin: 0; }
.preview-grid div { min-width: 0; }
.preview-grid dt { color: var(--color-text-muted, #667085); font-size: .875rem; }
.preview-grid dd { margin: .2rem 0 0; overflow-wrap: anywhere; }
.preview-wide { grid-column: 1 / -1; }
.declaration-check { display: flex; align-items: flex-start; gap: .6rem; }
.declaration-check input { width: auto; margin-top: .25rem; }
label { display: grid; gap: .35rem; font-weight: 600; }
input, select, textarea { width: 100%; min-width: 0; padding: .65rem; border: 1px solid var(--color-border, #98a2b3); border-radius: .4rem; font: inherit; }
button { padding: .65rem .9rem; border: 1px solid var(--color-border, #98a2b3); border-radius: .4rem; cursor: pointer; }
button:disabled { opacity: .55; cursor: not-allowed; }
.workspace-grid { display: grid; grid-template-columns: minmax(15rem, .8fr) minmax(0, 1.5fr); gap: 1rem; align-items: start; }
.register-control { margin-top: .65rem; }
.register-summary { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .5rem; margin-top: .65rem; font-size: .9rem; }
.clear-register-filters { padding: .4rem .65rem; font-size: .875rem; }
.register-scope { font-size: .85rem; }
.proxy-choice { display: grid; width: 100%; text-align: left; margin: .4rem 0; gap: .25rem; }
.proxy-choice span { font-size: .875rem; color: var(--color-text-muted, #667085); }
.section-block { display: grid; gap: .75rem; margin-top: 1.25rem; padding-top: 1rem; border-top: 1px solid var(--color-border, #d0d5dd); }
.actions { display: flex; flex-wrap: wrap; gap: .5rem; }
.document-row { display: grid; gap: .5rem; padding: .65rem 0; border-bottom: 1px solid var(--color-border, #d0d5dd); }
.event-list { display: grid; gap: .65rem; padding-left: 1.25rem; }
.event-list li { display: grid; gap: .2rem; }
.event-list time { color: var(--color-text-muted, #667085); font-size: .85rem; }
.notice { color: #067647; }
.error { color: #b42318; }
@media (max-width: 760px) { .workspace-grid { grid-template-columns: 1fr; } }
</style>
