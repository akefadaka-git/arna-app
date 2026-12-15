import { api, NormalizedApiError } from '@/core/api/client';
import type { NormalizedApiErrorCategory } from '@/core/api/client';
import {
  validateDashboardFamilyCompositionResponse,
  validateDashboardFamilyDiscoveryResponse,
} from './runtime-contract-validator.mjs';
import type {
  DashboardFamilyCompositionData,
  DashboardFamilyDiscoveryData,
} from './contracts';

export class DashboardApiError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly requestId: string | null = null,
    readonly category: NormalizedApiErrorCategory | null = null,
  ) {
    super(message);
    this.name = 'DashboardApiError';
  }
}

export function normalizeDashboardApiError(error: unknown): DashboardApiError {
  if (error instanceof DashboardApiError) return error;
  if (error instanceof NormalizedApiError) {
    return new DashboardApiError(
      error.message,
      error.code,
      error.requestId ?? null,
      error.category,
    );
  }
  return new DashboardApiError(
    'The dashboard could not be reached. Check your connection and try again.',
    'NETWORK_ERROR',
    null,
    'network',
  );
}

export async function fetchDashboardFamilies(options: {
  signal: AbortSignal;
}): Promise<DashboardFamilyDiscoveryData> {
  const data = await api.get<DashboardFamilyDiscoveryData>(
    '/api/dashboard/v1/families',
    { signal: options.signal },
  );
  validateDashboardFamilyDiscoveryResponse({ success: true, data });
  return data;
}

export async function fetchDashboardFamilyComposition(
  familyId: string,
  options: { signal: AbortSignal },
): Promise<DashboardFamilyCompositionData> {
  const data = await api.get<DashboardFamilyCompositionData>(
    `/api/dashboard/v1/families/${encodeURIComponent(familyId)}/composition`,
    { signal: options.signal },
  );
  validateDashboardFamilyCompositionResponse({ success: true, data }, familyId);
  return data;
}
