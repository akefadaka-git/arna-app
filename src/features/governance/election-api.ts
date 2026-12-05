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

export interface ElectionDetail {
  readonly election: GovernanceElection;
  readonly transitions: readonly {
    readonly id: number;
    readonly from_status: string | null;
    readonly to_status: string;
    readonly action: string;
    readonly reason: string | null;
    readonly created_at: string;
  }[];
}

/** API returns a success envelope; list data is a Laravel paginator nested inside it. */
export async function listGovernanceElections(perPage = 25): Promise<ElectionPage> {
  const response = await api.get<{ success: true; data: ElectionPage }>(
    '/api/governance/elections',
    { params: { per_page: perPage } },
  );
  return response.data;
}

/** Detail is read-only in the first UI slice; mutations remain behind separate approvals. */
export async function getGovernanceElection(id: number): Promise<ElectionDetail> {
  const response = await api.get<{
    success: true;
    data: GovernanceElection;
    meta?: { transitions?: ElectionDetail['transitions'] };
  }>(`/api/governance/elections/${id}`);
  return { election: response.data, transitions: response.meta?.transitions ?? [] };
}
