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
