import { api } from '@/core/api/client';

export interface ElectionRecord {
  readonly id: number;
  readonly tenant_id: number;
  readonly code: string;
  readonly title_am: string | null;
  readonly title_en: string | null;
  readonly election_scope: string;
  readonly election_type: string;
  readonly status: string;
  readonly version: number;
  readonly timezone: string;
  readonly scheduled_start_at: string | null;
  readonly scheduled_end_at: string | null;
}

export interface ElectionPage {
  readonly data: readonly ElectionRecord[];
  readonly current_page: number;
  readonly last_page: number;
  readonly per_page: number;
  readonly total: number;
}

export interface BallotBox {
  readonly id: number;
  readonly tenant_id: number;
  readonly election_id: number;
  readonly state: 'open' | 'closure_pending' | 'closed';
  readonly version: number;
  readonly current_custodian_user_id: number;
  readonly seal_reference: string;
  readonly closure_counts: string | Record<string, number> | null;
  readonly closure_proposed_by: number | null;
  readonly closed_by: number | null;
  readonly closed_at: string | null;
}

export interface CustodyEvent {
  readonly id: number;
  readonly sequence: number;
  readonly event_type: string;
  readonly actor_user_id: number;
  readonly from_custodian_user_id: number | null;
  readonly to_custodian_user_id: number | null;
  readonly seal_reference: string | null;
  readonly count_snapshot: string | Record<string, number> | null;
  readonly previous_hash: string | null;
  readonly event_hash: string;
  readonly occurred_at: string;
}

export interface BallotBoxDetail {
  readonly box: BallotBox;
  readonly custody_events: readonly CustodyEvent[];
}

export interface BallotReconciliation {
  issued: number;
  cast: number;
  spoiled: number;
  unused: number;
  returned: number;
  valid: number;
  invalid: number;
  challenged: number;
}

export interface CandidateTallyInput {
  candidate_id: number;
  votes: number;
  voting_weight: string;
}

export interface TallyRecord {
  readonly id: number;
  readonly tenant_id: number;
  readonly election_id: number;
  readonly revision: number;
  readonly record_type: 'tally' | 'recount';
  readonly parent_record_id: number | null;
  readonly state: 'pending_review' | 'approved';
  readonly reconciliation: string | BallotReconciliation;
  readonly candidate_tallies: string | readonly CandidateTallyInput[];
  readonly ballot_set_digest: string;
  readonly tally_sheet_reference: string;
  readonly teller_signature_reference: string;
  readonly prepared_by: number;
  readonly approved_by: number | null;
  readonly preparation_reason: string;
  readonly record_digest: string;
  readonly prepared_at: string;
  readonly approved_at: string | null;
}

export interface CertifiedElectionResult {
  readonly election_id: number;
  readonly revision: number;
  readonly record_type: 'tally' | 'recount';
  readonly reconciliation: BallotReconciliation;
  readonly candidate_tallies: readonly CandidateTallyInput[];
  readonly certification: {
    readonly state: 'certified';
    readonly certified_at: string;
    readonly certificate_digest: string;
    readonly evidence_reference: string;
  };
  readonly notice: string;
}

export async function listElections(): Promise<ElectionPage> {
  return api.get<ElectionPage>('/api/governance/elections?per_page=100');
}

export async function getBallotBox(electionId: number): Promise<BallotBoxDetail> {
  return api.get<BallotBoxDetail>(`/api/governance/elections/${electionId}/ballot-box`);
}

export async function openBallotBox(electionId: number, input: {
  custodian_user_id: number;
  seal_reference: string;
}): Promise<BallotBox> {
  return api.post<BallotBox>(`/api/governance/elections/${electionId}/ballot-box/open`, input);
}

export async function transferBallotBoxCustody(electionId: number, input: {
  from_custodian_user_id: number;
  to_custodian_user_id: number;
  seal_reference: string;
}): Promise<BallotBox> {
  return api.post<BallotBox>(`/api/governance/elections/${electionId}/ballot-box/custody-transfers`, input);
}

export async function proposeBallotBoxClosure(electionId: number, input: {
  counts: Pick<BallotReconciliation, 'issued' | 'cast' | 'spoiled' | 'unused' | 'returned'>;
  reason: string;
}): Promise<BallotBox> {
  return api.post<BallotBox>(`/api/governance/elections/${electionId}/ballot-box/closure-proposals`, input);
}

export async function confirmBallotBoxClosure(electionId: number, reason: string): Promise<BallotBox> {
  return api.post<BallotBox>(`/api/governance/elections/${electionId}/ballot-box/closure-confirmation`, { reason });
}

export async function listElectionTallies(electionId: number): Promise<readonly TallyRecord[]> {
  return api.get<readonly TallyRecord[]>(`/api/governance/elections/${electionId}/tallies`);
}

export async function prepareElectionTally(electionId: number, input: {
  reconciliation: BallotReconciliation;
  candidate_tallies: readonly CandidateTallyInput[];
  tally_sheet_reference: string;
  teller_signature_reference: string;
  reason: string;
}): Promise<TallyRecord> {
  return api.post<TallyRecord>(`/api/governance/elections/${electionId}/tallies`, input);
}

export async function approveElectionTally(electionId: number, tallyId: number, reason: string): Promise<TallyRecord> {
  return api.post<TallyRecord>(`/api/governance/elections/${electionId}/tallies/${tallyId}/approve`, { reason });
}

export async function prepareElectionRecount(electionId: number, tallyId: number, input: {
  reconciliation: BallotReconciliation;
  candidate_tallies: readonly CandidateTallyInput[];
  tally_sheet_reference: string;
  teller_signature_reference: string;
  reason: string;
}): Promise<TallyRecord> {
  return api.post<TallyRecord>(`/api/governance/elections/${electionId}/tallies/${tallyId}/recounts`, input);
}

export async function certifyElectionResult(electionId: number, input: {
  tally_record_id: number;
  evidence_reference: string;
  reason: string;
}): Promise<unknown> {
  return api.post<unknown>(`/api/governance/elections/${electionId}/certifications`, input);
}

export async function getCertifiedElectionResult(electionId: number): Promise<CertifiedElectionResult> {
  return api.get<CertifiedElectionResult>(`/api/governance/elections/${electionId}/results`);
}
