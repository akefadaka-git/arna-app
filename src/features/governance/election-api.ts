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
  readonly electorate_state: 'blocked_unverified' | string;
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
  readonly channel: 'proxy' | 'personal' | 'physical' | string;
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

/** api.get unwraps the canonical success envelope and returns its data member. */
export async function listGovernanceElections(perPage = 25, page = 1): Promise<ElectionPage> {
  return api.get<ElectionPage>('/api/governance/elections', {
    params: { per_page: perPage, page },
  });
}

/** Detail and lifecycle history use the client's metadata-preserving GET. */
export async function getGovernanceElection(id: number): Promise<ElectionDetail> {
  const response = await api.getWithMeta<GovernanceElection>(`/api/governance/elections/${id}`);
  const meta = response.meta as { transitions?: readonly ElectionTransition[] } | undefined;
  return { election: response.data, transitions: meta?.transitions ?? [] };
}

export function listElectionAuthorityEvidence(electionId: number): Promise<readonly ElectionAuthorityEvidence[]> {
  return api.get<readonly ElectionAuthorityEvidence[]>(`/api/governance/elections/${electionId}/authority-evidence`);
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
  return api.get<ElectionSourceSnapshotDetail>(`/api/governance/elections/${electionId}/shareholder-source-snapshots/${snapshotId}`);
}

export function listElectionProxyEntitlements(electionId: number): Promise<readonly ElectionProxyEntitlement[]> {
  return api.get<readonly ElectionProxyEntitlement[]>(`/api/governance/elections/${electionId}/proxy-entitlements`);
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
  readonly status: 'available' | 'issued' | 'returned_unused' | 'spoiled' | string;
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
  readonly online_voting: 'disabled' | string;
}

export function listElectionManualBallots(electionId: number): Promise<ElectionManualBallotInventory> {
  return api.get<ElectionManualBallotInventory>(`/api/governance/elections/${electionId}/manual-ballots`);
}

export function allocateElectionManualBallots(electionId: number, serialPrefix: string, quantity: number): Promise<{ readonly count: number }> {
  return api.post<{ readonly count: number }>(`/api/governance/elections/${electionId}/manual-ballots/allocate`, {
    serial_prefix: serialPrefix,
    quantity,
  });
}

export function issueElectionManualBallot(electionId: number, ballotId: number, station: string, custodianId: number): Promise<unknown> {
  return api.post(`/api/governance/elections/${electionId}/manual-ballots/${ballotId}/issue`, {
    polling_station_code: station,
    custodian_id: custodianId,
  });
}

export function returnElectionManualBallot(electionId: number, ballotId: number, reason: string): Promise<unknown> {
  return api.post(`/api/governance/elections/${electionId}/manual-ballots/${ballotId}/return`, { reason });
}

export function spoilElectionManualBallot(electionId: number, ballotId: number, reason: string): Promise<unknown> {
  return api.post(`/api/governance/elections/${electionId}/manual-ballots/${ballotId}/spoil`, { reason });
}

export function replaceElectionManualBallot(electionId: number, ballotId: number, station: string, custodianId: number, reason: string): Promise<unknown> {
  return api.post(`/api/governance/elections/${electionId}/manual-ballots/${ballotId}/replace`, {
    polling_station_code: station,
    custodian_id: custodianId,
    reason,
  });
}


export interface OnlineVotingTestCredential {
  readonly credential: string;
  readonly expires: string | null;
  readonly warning: string;
}

export interface OnlineVotingTestCastReceipt {
  readonly ballot_id: number;
  readonly receipt: string;
  readonly cast_at: string;
}

export async function issueOnlineVotingTestCredential(
  electionId: number,
  shareholderId: number,
): Promise<OnlineVotingTestCredential> {
  return api.post<OnlineVotingTestCredential>(`/api/governance/test/elections/${electionId}/online-voting/credentials`, {
    shareholder_id: shareholderId,
  });
}

export async function castOnlineVotingTestBallot(
  electionId: number,
  credential: string,
  selections: readonly number[],
  idempotencyKey: string,
): Promise<OnlineVotingTestCastReceipt> {
  return api.post<OnlineVotingTestCastReceipt>(
    `/api/governance/test/elections/${electionId}/online-voting/cast`,
    { credential, selections },
    { headers: { 'Idempotency-Key': idempotencyKey } },
  );
}

export async function verifyOnlineVotingTestReceipt(
  electionId: number,
  receipt: string,
): Promise<{ readonly valid: boolean; readonly cast_at: string }> {
  return api.post<{ readonly valid: boolean; readonly cast_at: string }>(
    `/api/governance/test/elections/${electionId}/online-voting/receipts/verify`,
    { receipt },
  );
}
