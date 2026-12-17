import { api } from '@/core/api/client';

export interface GovernanceElection {
  readonly id: number;
  readonly code: string;
  readonly title_am: string | null;
  readonly title_en: string | null;
  readonly election_scope: string;
  readonly election_type: string;
  readonly status: string;
  readonly version: number;
  readonly timezone: string;
  readonly created_at: string;
  readonly updated_at: string;
  readonly rule_set_version?: string | null;
  readonly rule_set_digest?: string | null;
  readonly authority_reference?: string | null;
}

export interface ElectionPage {
  readonly data: readonly GovernanceElection[];
  readonly current_page: number;
  readonly last_page: number;
  readonly per_page: number;
  readonly total: number;
}

export interface ElectionTransition {
  readonly id: number;
  readonly from_status: string | null;
  readonly to_status: string;
  readonly action: string;
  readonly reason: string | null;
  readonly created_at: string;
}

export interface ElectionDetail {
  readonly election: GovernanceElection;
  readonly transitions: readonly ElectionTransition[];
}

export interface ElectionAuthorityEvidence {
  readonly id: number;
  readonly instrument_type: string;
  readonly instrument_reference: string;
  readonly instrument_date: string | null;
  readonly document_id: number;
  readonly content_sha256: string;
  readonly status: string;
  readonly recorded_by: number;
  readonly reviewed_by: number | null;
  readonly reviewed_at: string | null;
  readonly review_reason: string | null;
  readonly verified_by: number | null;
  readonly verified_at: string | null;
  readonly verification_reason: string | null;
}

export interface ElectionCommitteeMember {
  readonly id: number;
  readonly person_id: number;
  readonly user_id: number;
  readonly member_role: string;
  readonly ex_officio: boolean;
  readonly status: string;
  readonly appointed_at: string;
  readonly appointment_reference: string;
  readonly appointment_evidence_id: number;
  readonly appointed_by: number;
  readonly revoked_by: number | null;
  readonly revoked_at: string | null;
  readonly revocation_reason: string | null;
}

export interface ElectionSourceSnapshot {
  readonly id: number;
  readonly version: number;
  readonly record_date_time_utc: string;
  readonly record_date_timezone: string;
  readonly database_timezone: string;
  readonly captured_at_utc: string;
  readonly source_digest: string;
  readonly manifest_digest: string;
  readonly shareholder_count: number;
  readonly holding_count: number;
  readonly ledger_entry_count: number;
  readonly snapshot_state: string;
  readonly electorate_state: string;
  readonly prepared_by: number;
  readonly prepared_at_utc: string;
  readonly reconciliations?: readonly {
    readonly id: number;
    readonly status?: string;
    readonly reason?: string | null;
  }[];
}

export interface ElectionSourceSnapshotDetail {
  readonly snapshot: ElectionSourceSnapshot;
  readonly holders: readonly Record<string, unknown>[];
  readonly holdings: readonly Record<string, unknown>[];
  readonly source_entries: readonly Record<string, unknown>[];
  readonly reconciliations: readonly Record<string, unknown>[];
}

export interface ElectionProxyEntitlementEvent {
  readonly id: number;
  readonly event_type?: string;
  readonly from_status?: string | null;
  readonly to_status?: string | null;
  readonly reason?: string | null;
  readonly created_at?: string;
  readonly actor_id?: number;
}

export interface ElectionProxyEntitlement {
  readonly id: number;
  readonly election_id: number;
  readonly shareholder_id: number;
  readonly channel: string;
  readonly proxy_authorization_id: number | null;
  readonly source_snapshot_id: number | null;
  readonly status: string;
  readonly reserved_by: number | null;
  readonly reserved_at: string | null;
  readonly consumed_by: number | null;
  readonly consumed_at: string | null;
  readonly revoked_by: number | null;
  readonly revoked_at: string | null;
  readonly revocation_reason: string | null;
  readonly events: readonly ElectionProxyEntitlementEvent[];
}

export interface ElectionManualBallotCustodyEvent {
  readonly id: number;
  readonly event_type: string;
  readonly from_status: string | null;
  readonly to_status: string | null;
  readonly polling_station_code: string | null;
  readonly from_custodian_id: number | null;
  readonly to_custodian_id: number | null;
  readonly actor_id: number;
  readonly reason: string | null;
  readonly replacement_ballot_id: number | null;
  readonly occurred_at: string;
}

export interface ElectionManualBallot {
  readonly id: number;
  readonly ballot_serial: string;
  readonly serial_prefix: string;
  readonly serial_sequence: number;
  readonly status: string;
  readonly polling_station_code: string | null;
  readonly current_custodian_id: number | null;
  readonly issued_at: string | null;
  readonly returned_at: string | null;
  readonly spoiled_at: string | null;
  readonly spoiled_reason: string | null;
  readonly replacement_for_ballot_id: number | null;
  readonly custody_events: readonly ElectionManualBallotCustodyEvent[];
}

export interface ElectionManualBallotInventory {
  readonly ballots: readonly ElectionManualBallot[];
  readonly online_voting: string;
}

/** api.get unwraps the standard success envelope and returns its data member. */
export function listGovernanceElections(perPage = 25, page = 1): Promise<ElectionPage> {
  return api.get<ElectionPage>('/api/governance/elections', {
    params: { per_page: perPage, page },
  });
}

/** Detail preserves response metadata because lifecycle history is returned in meta.transitions. */
export async function getGovernanceElection(id: number): Promise<ElectionDetail> {
  const response = await api.getWithMeta<GovernanceElection>(`/api/governance/elections/${id}`);
  const meta = response.meta as { transitions?: readonly ElectionTransition[] } | undefined;
  return { election: response.data, transitions: meta?.transitions ?? [] };
}

export function listElectionAuthorityEvidence(electionId: number): Promise<readonly ElectionAuthorityEvidence[]> {
  return api.get<readonly ElectionAuthorityEvidence[]>(`/api/governance/elections/${electionId}/authority-evidence`);
}

export interface RecordElectionAuthorityEvidencePayload {
  readonly instrument_type: string;
  readonly instrument_reference: string;
  readonly instrument_date?: string;
  readonly document_id: number;
}

export function recordElectionAuthorityEvidence(
  electionId: number,
  payload: RecordElectionAuthorityEvidencePayload,
): Promise<ElectionAuthorityEvidence> {
  return api.post<ElectionAuthorityEvidence>(`/api/governance/elections/${electionId}/authority-evidence`, payload);
}

export function reviewElectionAuthorityEvidence(
  electionId: number,
  evidenceId: number,
  decision: 'reviewed' | 'rejected',
  reason: string,
): Promise<ElectionAuthorityEvidence> {
  return api.patch<ElectionAuthorityEvidence>(
    `/api/governance/elections/${electionId}/authority-evidence/${evidenceId}/review`,
    { decision, reason },
  );
}

export function verifyElectionAuthorityEvidence(
  electionId: number,
  evidenceId: number,
  reason: string,
): Promise<GovernanceElection> {
  return api.post<GovernanceElection>(
    `/api/governance/elections/${electionId}/authority-evidence/${evidenceId}/verify`,
    { reason },
  );
}

export function transitionGovernanceElection(
  electionId: number,
  payload: Readonly<Record<string, unknown>>,
): Promise<GovernanceElection> {
  return api.post<GovernanceElection>(`/api/governance/elections/${electionId}/transitions`, payload);
}

export function listElectionCommitteeMembers(electionId: number): Promise<readonly ElectionCommitteeMember[]> {
  return api.get<readonly ElectionCommitteeMember[]>(`/api/governance/elections/${electionId}/committee/members`);
}

export function listElectionSourceSnapshots(electionId: number): Promise<readonly ElectionSourceSnapshot[]> {
  return api.get<readonly ElectionSourceSnapshot[]>(`/api/governance/elections/${electionId}/shareholder-source-snapshots`);
}

export function getElectionSourceSnapshotDetail(
  electionId: number,
  snapshotId: number,
): Promise<ElectionSourceSnapshotDetail> {
  return api.get<ElectionSourceSnapshotDetail>(
    `/api/governance/elections/${electionId}/shareholder-source-snapshots/${snapshotId}`,
  );
}

export function listElectionProxyEntitlements(electionId: number): Promise<readonly ElectionProxyEntitlement[]> {
  return api.get<readonly ElectionProxyEntitlement[]>(`/api/governance/elections/${electionId}/proxy-entitlements`);
}

export function listElectionManualBallots(electionId: number): Promise<ElectionManualBallotInventory> {
  return api.get<ElectionManualBallotInventory>(`/api/governance/elections/${electionId}/manual-ballots`);
}


export interface ElectionNominationWindow {
  readonly id: number;
  readonly election_id: number;
  readonly status: 'draft' | 'open' | 'closed' | string;
  readonly opens_at: string;
  readonly closes_at: string;
  readonly rule_set_version: string;
  readonly rule_set_digest: string;
  readonly authority_reference: string;
  readonly version: number;
  readonly opened_at: string | null;
  readonly closed_at: string | null;
  readonly closure_reason: string | null;
}

export interface ElectionNominationReceipt {
  readonly id: number;
  readonly candidate_id: number;
  readonly nominated_by_shareholder_id: number;
  readonly status: string;
  readonly self_nomination: boolean;
  readonly submission_channel: string;
  readonly source_reference: string;
  readonly submitted_at: string;
  readonly application_number?: string | null;
  readonly committee_status?: 'received' | 'evidence_required' | 'ineligible' | 'approved_for_election' | string;
  readonly committee_received_at?: string | null;
  readonly committee_received_by_name?: string | null;
}

export interface ElectionCandidate {
  readonly id: number;
  readonly can_record_receipt?: boolean;
  readonly person_id: number;
  readonly candidate_phone?: string | null;
  readonly candidate_address?: string | null;
  readonly education_level?: string | null;
  readonly work_experience?: string | null;
  readonly candidate_signature?: string | null;
  readonly candidate_signed_date?: string | null;
  readonly candidate_confirmed_at?: string | null;
  readonly status: string;
  readonly consent_status: string | null;
  readonly declarations: Readonly<Record<string, unknown>> | null;
  readonly version: number;
  readonly person?: {
    readonly public_id?: string | null;
    readonly first_name_am?: string | null;
    readonly father_name_am?: string | null;
    readonly grandfather_name_am?: string | null;
    readonly first_name_en?: string | null;
    readonly father_name_en?: string | null;
    readonly grandfather_name_en?: string | null;
  } | null;
  readonly nominations: readonly {
    readonly id: number;
    readonly nominated_by_shareholder_id: number;
    readonly status: string;
    readonly nominator?: {
      readonly id: number;
      readonly person?: {
        readonly first_name_am?: string | null;
        readonly father_name_am?: string | null;
        readonly grandfather_name_am?: string | null;
        readonly first_name_en?: string | null;
        readonly father_name_en?: string | null;
        readonly grandfather_name_en?: string | null;
      } | null;
    } | null;
    readonly self_nomination: boolean;
    readonly statement?: string | null;
    readonly submitted_at: string | null;
    readonly application_number?: string | null;
    readonly nominator_phone?: string | null;
    readonly nominator_signature?: string | null;
    readonly nominator_signed_date?: string | null;
    readonly nominator_signed_at?: string | null;
    readonly committee_status?: string;
    readonly committee_received_at?: string | null;
    readonly committee_received_by_user_id?: number | null;
    readonly committee_received_by_name?: string | null;
    readonly committee_remarks?: string | null;
    readonly committee_head_name?: string | null;
    readonly committee_signature?: string | null;
    readonly committee_signed_date?: string | null;
    readonly committee_signed_at?: string | null;
  }[];
  readonly evidence: readonly { readonly id: number; readonly evidence_type: string; readonly attached_at: string }[];
  readonly decisions: readonly {
    readonly id: number;
    readonly outcome: string;
    readonly rationale?: string;
    readonly evidence_references?: readonly number[];
    readonly decided_at: string;
  }[];
}

export interface MyElectionCandidacy {
  readonly person_id: number;
  readonly election: Pick<GovernanceElection, 'id' | 'code' | 'title_am' | 'title_en' | 'election_scope' | 'election_type' | 'status'>;
  readonly nomination_window: ElectionNominationWindow | null;
  readonly candidacy: ElectionCandidate | null;
  readonly can_self_nominate: boolean;
}

export function listElectionCandidates(electionId: number): Promise<readonly ElectionCandidate[]> {
  return api.get<readonly ElectionCandidate[]>(`/api/governance/elections/${electionId}/candidates`);
}

export function getElectionNominationWindow(electionId: number): Promise<ElectionNominationWindow | null> {
  return api.get<ElectionNominationWindow | null>(`/api/governance/elections/${electionId}/nomination-window`);
}

export function configureElectionNominationWindow(
  electionId: number,
  payload: { opens_at: string; closes_at: string; rule_set_version: string; rule_set_digest: string; authority_reference: string },
): Promise<ElectionNominationWindow> {
  return api.post<ElectionNominationWindow>(`/api/governance/elections/${electionId}/nomination-window`, payload);
}

export function openElectionNominationWindow(electionId: number, expectedVersion: number): Promise<ElectionNominationWindow> {
  return api.post<ElectionNominationWindow>(`/api/governance/elections/${electionId}/nomination-window/open`, { expected_version: expectedVersion });
}

export function closeElectionNominationWindow(electionId: number, expectedVersion: number, reason: string): Promise<ElectionNominationWindow> {
  return api.post<ElectionNominationWindow>(`/api/governance/elections/${electionId}/nomination-window/close`, { expected_version: expectedVersion, reason });
}

export interface NominationFormPerson {
  readonly id?: number;
  readonly person_id?: number;
  readonly shareholder_id?: number;
  readonly public_id?: string | null;
  readonly first_name_am?: string | null;
  readonly father_name_am?: string | null;
  readonly grandfather_name_am?: string | null;
  readonly first_name_en?: string | null;
  readonly father_name_en?: string | null;
  readonly grandfather_name_en?: string | null;
  readonly phone?: string | null;
  readonly address?: string | null;
}

export interface NominationFormContext {
  readonly can_select_nominator: boolean;
  readonly nominator: NominationFormPerson | null;
}

export interface DirectorNominationFormPayload {
  readonly candidate_person_id: number;
  readonly nominator_shareholder_id?: number;
  readonly candidate_phone?: string;
  readonly candidate_address?: string;
  readonly education_level?: string;
  readonly work_experience?: string;
  readonly candidate_signature: string;
  readonly candidate_signed_date: string;
  readonly nominator_phone: string;
  readonly nominator_signature: string;
  readonly nominator_signed_date: string;
  readonly idempotency_key: string;
}

export function getNominationFormContext(electionId: number): Promise<NominationFormContext> {
  return api.get<NominationFormContext>(`/api/governance/elections/${electionId}/nomination-form-context`);
}

export function searchNominationCandidates(electionId: number, q: string): Promise<readonly NominationFormPerson[]> {
  return api.get<readonly NominationFormPerson[]>(`/api/governance/elections/${electionId}/nomination-candidates/search`, { params: { q } });
}

export function searchNominationShareholders(electionId: number, q: string): Promise<readonly NominationFormPerson[]> {
  return api.get<readonly NominationFormPerson[]>(`/api/governance/elections/${electionId}/nomination-shareholders/search`, { params: { q } });
}

export function submitElectionNomination(
  electionId: number,
  payload: DirectorNominationFormPayload | { candidate_person_id: number; idempotency_key: string; statement?: string },
): Promise<ElectionNominationReceipt> {
  return api.post<ElectionNominationReceipt>(`/api/governance/elections/${electionId}/nominations`, payload);
}

export function updateElectionNominationCommitteeStatus(
  electionId: number,
  submissionId: number,
  payload: {
    committee_status: 'received' | 'evidence_required' | 'not_accepted' | 'ineligible' | 'approved_for_election';
    committee_remarks?: string;
    committee_head_name?: string;
    committee_signature: string;
    committee_signed_date: string;
  },
): Promise<ElectionNominationReceipt> {
  return api.patch<ElectionNominationReceipt>(
    `/api/governance/elections/${electionId}/nominations/${submissionId}/committee-status`,
    payload,
  );
}

export function correctElectionNomination(
  electionId: number, submissionId: number, statement: string, reason: string,
): Promise<{ id: number; candidate_id: number; status: string }> {
  return api.patch(`/api/governance/elections/${electionId}/nominations/${submissionId}`, { statement, reason });
}

export function withdrawElectionNomination(electionId: number, submissionId: number, reason: string): Promise<{ id: number; status: string }> {
  return api.post(`/api/governance/elections/${electionId}/nominations/${submissionId}/withdraw`, { reason });
}

export function recordElectionCandidateConsent(electionId: number, candidateId: number, evidenceFileIds: readonly number[]): Promise<ElectionCandidate> {
  return api.post<ElectionCandidate>(`/api/governance/elections/${electionId}/candidates/${candidateId}/consent`, { method: 'documented', evidence_file_ids: evidenceFileIds });
}

export function recordElectionCandidateDeclarations(
  electionId: number, candidateId: number, declarations: Readonly<Record<string, unknown>>, evidenceFileIds: readonly number[],
): Promise<ElectionCandidate> {
  return api.post<ElectionCandidate>(`/api/governance/elections/${electionId}/candidates/${candidateId}/declarations`, { method: 'documented', declarations, evidence_file_ids: evidenceFileIds });
}

export function attachElectionCandidateEvidence(
  electionId: number, candidateId: number, fileId: number, evidenceType: 'identity' | 'qualification' | 'declaration' | 'consent' | 'other',
): Promise<{ id: number; evidence_type: string; attached_at: string }> {
  return api.post(`/api/governance/elections/${electionId}/candidates/${candidateId}/evidence`, { file_id: fileId, evidence_type: evidenceType });
}

export function decideElectionCandidateEligibility(
  electionId: number, candidateId: number,
  payload: { expected_version: number; outcome: 'eligible' | 'ineligible' | 'deferred_unresolved'; rationale: string; evidence_ids: number[] },
): Promise<ElectionCandidate> {
  return api.post<ElectionCandidate>(`/api/governance/elections/${electionId}/candidates/${candidateId}/eligibility-decision`, payload);
}

/** Identity-scoped shareholder portal data; the API returns only the caller's own Person records. */
export function getMyElectionCandidacies(): Promise<readonly MyElectionCandidacy[]> {
  return api.get<readonly MyElectionCandidacy[]>('/api/governance/elections/my/candidacies');
}

export function submitMyElectionNomination(
  electionId: number,
  personId: number,
  idempotencyKey: string,
  statement?: string,
): Promise<ElectionNominationReceipt> {
  return api.post<ElectionNominationReceipt>(`/api/governance/elections/${electionId}/nominations`, {
    candidate_person_id: personId,
    idempotency_key: idempotencyKey,
    ...(statement ? { statement } : {}),
  });
}

export function recordMyElectionConsent(electionId: number, candidateId: number): Promise<ElectionCandidate> {
  return api.post<ElectionCandidate>(`/api/governance/elections/${electionId}/candidates/${candidateId}/consent`, { method: 'direct' });
}

export function recordMyElectionDeclarations(
  electionId: number,
  candidateId: number,
  declarations: Readonly<Record<string, unknown>>,
): Promise<ElectionCandidate> {
  return api.post<ElectionCandidate>(`/api/governance/elections/${electionId}/candidates/${candidateId}/declarations`, {
    method: 'direct',
    declarations,
  });
}


export interface ElectionCandidateCaseWindow {
  readonly id: number;
  readonly election_id: number;
  readonly case_type: 'objection' | 'appeal';
  readonly status: 'draft' | 'open' | 'closed' | string;
  readonly opens_at: string;
  readonly closes_at: string;
  readonly rule_set_version: string;
  readonly rule_set_digest: string;
  readonly authority_reference: string;
  readonly version: number;
}

export interface ElectionCandidateCaseEvidence {
  readonly id: number;
  readonly file_id: number;
  readonly evidence_type: string;
  readonly metadata_digest: string;
  readonly attached_at: string;
}

export interface ElectionCandidateCaseDecision {
  readonly id: number;
  readonly outcome: 'upheld' | 'dismissed' | string;
  readonly rationale: string;
  readonly evidence_references: readonly number[] | string;
  readonly decided_by_user_id: number;
  readonly decided_at: string;
}

export interface ElectionCandidateCase {
  readonly id: number;
  readonly election_id: number;
  readonly candidate_id: number;
  readonly filer_person_id: number;
  readonly case_type: 'objection' | 'appeal';
  readonly status: string;
  readonly grounds: string;
  readonly filed_at: string;
  readonly version: number;
  readonly rule_set_version: string;
  readonly rule_set_digest: string;
  readonly authority_reference: string;
  readonly election_code?: string;
  readonly election_title_en?: string | null;
  readonly election_title_am?: string | null;
  readonly candidate_person_id?: number;
  readonly candidate_status?: string;
  readonly evidence?: readonly ElectionCandidateCaseEvidence[];
  readonly decisions?: readonly ElectionCandidateCaseDecision[];
}

export interface ElectionCandidateCasesResponse {
  readonly windows: readonly ElectionCandidateCaseWindow[];
  readonly cases: readonly ElectionCandidateCase[];
}

export function getMyElectionCandidateCases(): Promise<readonly ElectionCandidateCase[]> {
  return api.get<readonly ElectionCandidateCase[]>('/api/governance/elections/my/candidate-cases');
}

export function getMyElectionCandidateCaseWindows(electionId: number): Promise<readonly ElectionCandidateCaseWindow[]> {
  return api.get<readonly ElectionCandidateCaseWindow[]>(`/api/governance/elections/${electionId}/candidate-case-windows`);
}

export function listElectionCandidateCases(electionId: number): Promise<ElectionCandidateCasesResponse> {
  return api.get<ElectionCandidateCasesResponse>(`/api/governance/elections/${electionId}/candidate-cases`);
}

export function configureElectionCandidateCaseWindow(
  electionId: number,
  payload: { case_type: 'objection' | 'appeal'; opens_at: string; closes_at: string; rule_set_version: string; rule_set_digest: string; authority_reference: string },
): Promise<ElectionCandidateCaseWindow> {
  return api.post<ElectionCandidateCaseWindow>(`/api/governance/elections/${electionId}/candidate-case-windows`, payload);
}

export function transitionElectionCandidateCaseWindow(
  electionId: number, caseType: 'objection' | 'appeal', action: 'open' | 'close', expectedVersion: number, reason?: string,
): Promise<ElectionCandidateCaseWindow> {
  return api.post<ElectionCandidateCaseWindow>(
    `/api/governance/elections/${electionId}/candidate-case-windows/${caseType}/${action}`,
    { expected_version: expectedVersion, ...(reason ? { reason } : {}) },
  );
}

export function fileMyElectionCandidateAppeal(
  electionId: number, candidateId: number, idempotencyKey: string, grounds: string, evidenceFileIds: readonly number[],
): Promise<ElectionCandidateCase> {
  return api.post<ElectionCandidateCase>(
    `/api/governance/elections/${electionId}/candidates/${candidateId}/appeals`,
    { idempotency_key: idempotencyKey, grounds, evidence_file_ids: evidenceFileIds },
  );
}

export function fileMyElectionCandidateObjection(
  electionId: number, candidateId: number, idempotencyKey: string, grounds: string, evidenceFileIds: readonly number[],
): Promise<ElectionCandidateCase> {
  return api.post<ElectionCandidateCase>(
    `/api/governance/elections/${electionId}/candidates/${candidateId}/objections`,
    { idempotency_key: idempotencyKey, grounds, evidence_file_ids: evidenceFileIds },
  );
}

export function reviewElectionCandidateCase(
  electionId: number, caseId: number, expectedVersion: number,
): Promise<ElectionCandidateCase> {
  return api.post<ElectionCandidateCase>(
    `/api/governance/elections/${electionId}/candidate-cases/${caseId}/review`,
    { expected_version: expectedVersion },
  );
}

export function decideElectionCandidateCase(
  electionId: number, caseId: number,
  payload: { expected_version: number; outcome: 'upheld' | 'dismissed'; rationale: string; evidence_ids: number[] },
): Promise<ElectionCandidateCase> {
  return api.post<ElectionCandidateCase>(
    `/api/governance/elections/${electionId}/candidate-cases/${caseId}/decision`, payload,
  );
}


export interface FinalCandidateListApproval {
  readonly id: number;
  readonly version: number;
  readonly decision: 'approved' | 'returned' | 'deferred';
  readonly meeting_date: string;
  readonly minutes_reference: string;
  readonly resolution_number: string;
  readonly authority_reference: string;
  readonly nomination_closure_reference: string;
  readonly eligibility_reference: string;
  readonly cases_reference: string;
  readonly candidate_ids: readonly number[];
  readonly candidate_snapshot: Readonly<Record<string, unknown>>;
  readonly candidate_snapshot_digest: string;
  readonly attestations: Readonly<Record<string, boolean>>;
  readonly rationale: string;
  readonly recorded_by_user_id: number;
  readonly recorded_at: string;
}

export interface FinalCandidateListRegisterRow {
  readonly candidate_id: number;
  readonly person_id: number;
  readonly candidate_version: number;
  readonly candidate_status: string;
  readonly person_public_id: string | null;
  readonly first_name_am: string | null;
  readonly father_name_am: string | null;
  readonly grandfather_name_am: string | null;
  readonly application_number: string | null;
  readonly eligibility_decision_id: number | null;
  readonly eligibility_outcome: string | null;
  readonly eligibility_rationale: string | null;
  readonly eligibility_version: number | null;
  readonly eligibility_decided_at: string | null;
  readonly included: boolean;
  readonly exclusion_reason: string | null;
}

export interface FinalCandidateListApprovalState {
  readonly approval: FinalCandidateListApproval | null;
  readonly eligible_candidates: readonly FinalCandidateListRegisterRow[];
  readonly excluded_candidates: readonly FinalCandidateListRegisterRow[];
  readonly latest_version: number;
}

export interface RecordFinalCandidateListApprovalPayload {
  readonly expected_version: number;
  readonly decision: 'approved' | 'returned' | 'deferred';
  readonly meeting_date: string;
  readonly minutes_reference: string;
  readonly resolution_number: string;
  readonly authority_reference: string;
  readonly nomination_closure_reference: string;
  readonly eligibility_reference: string;
  readonly cases_reference: string;
  readonly candidate_ids: readonly number[];
  readonly attestations: {
    readonly eligibility_verified: boolean;
    readonly cases_resolved: boolean;
    readonly recusals_checked: boolean;
    readonly authority_verified: boolean;
  };
  readonly rationale: string;
}

export function getElectionFinalCandidateListApproval(electionId: number): Promise<FinalCandidateListApprovalState> {
  return api.get<FinalCandidateListApprovalState>('/api/governance/elections/' + electionId + '/final-candidate-list-approval');
}

export function recordElectionFinalCandidateListApproval(
  electionId: number,
  payload: RecordFinalCandidateListApprovalPayload,
): Promise<FinalCandidateListApproval> {
  return api.post<FinalCandidateListApproval>('/api/governance/elections/' + electionId + '/final-candidate-list-approval', payload);
}
