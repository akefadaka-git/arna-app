import { api } from '@/core/api/client';
import { DashboardApiError, normalizeDashboardApiError } from './dashboard-api';
import { validateDashboardCompositionV2, validateDashboardNodeDiscoveryV2 } from './runtime-contract-validator-v2.mjs';
import type { DashboardCompositionV2, DashboardNodeDiscoveryV2 } from './contracts-v2';

export async function fetchDashboardNodesV2(options: { signal: AbortSignal }): Promise<DashboardNodeDiscoveryV2> {
  try {
    const data = await api.get<DashboardNodeDiscoveryV2>('/api/dashboard/v2/nodes', { signal: options.signal });
    validateDashboardNodeDiscoveryV2(data);
    return data;
  } catch (error) {
    throw normalizeDashboardApiError(error);
  }
}

export async function fetchDashboardCompositionV2(nodeId: string, options: { signal: AbortSignal }): Promise<DashboardCompositionV2> {
  try {
    const data = await api.get<DashboardCompositionV2>(
      `/api/dashboard/v2/nodes/${encodeURIComponent(nodeId)}/composition`,
      { signal: options.signal },
    );
    validateDashboardCompositionV2(data, nodeId);
    return data;
  } catch (error) {
    if (error instanceof DashboardApiError) throw error;
    throw normalizeDashboardApiError(error);
  }
}
