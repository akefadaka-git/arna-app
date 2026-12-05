import { api } from '@/core/api/client';

export interface SyntheticElectionCreated {
  readonly election_id: number;
  readonly status: 'open' | string;
  readonly synthetic_only: true;
}

export interface SyntheticElectionTally {
  readonly ballot_count: number;
  readonly votes: Readonly<Record<number, number>>;
}

export function createSyntheticElection(
  syntheticVoters: readonly string[],
  candidateIds: readonly number[],
): Promise<SyntheticElectionCreated> {
  return api.post<SyntheticElectionCreated>('/api/testing/governance/elections', {
    synthetic_voters: syntheticVoters,
    candidate_ids: candidateIds,
  });
}

export function issueSyntheticCredential(electionId: number, syntheticVoterRef: string): Promise<{ readonly credential: string }> {
  return api.post<{ readonly credential: string }>(`/api/testing/governance/elections/${electionId}/credentials`, {
    synthetic_voter_ref: syntheticVoterRef,
  });
}

export function castSyntheticBallot(
  electionId: number,
  credential: string,
  candidateId: number,
  idempotencyKey: string,
): Promise<{ readonly receipt: string }> {
  return api.post<{ readonly receipt: string }>(`/api/testing/governance/elections/${electionId}/ballots`, {
    credential,
    candidate_id: candidateId,
    idempotency_key: idempotencyKey,
  });
}

export function closeSyntheticElection(electionId: number): Promise<{ readonly status: 'closed' | string }> {
  return api.post<{ readonly status: 'closed' | string }>(`/api/testing/governance/elections/${electionId}/close`);
}

export function getSyntheticElectionTally(electionId: number): Promise<SyntheticElectionTally> {
  return api.get<SyntheticElectionTally>(`/api/testing/governance/elections/${electionId}/tally`);
}
