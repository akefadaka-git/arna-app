import type {
  DashboardFamilyCompositionResponse,
  DashboardFamilyDiscoveryResponse,
} from './contracts';
import {
  validateDashboardApiErrorResponse,
  validateDashboardFamilyCompositionResponse,
  validateDashboardFamilyDiscoveryResponse,
} from './runtime-contract-validator.mjs';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? import.meta.env.VITE_API_URL ?? '';

export class DashboardApiError extends Error {
  constructor(message: string, readonly code: string, readonly requestId: string | null = null) {
    super(message);
    this.name = 'DashboardApiError';
  }
}

async function request<T>(
  path: string,
  options: { tenantId: number | null; token: string | null; signal: AbortSignal },
): Promise<T> {
  const headers = new Headers({ Accept: 'application/json' });
  if (options.tenantId !== null) headers.set('X-Tenant-ID', String(options.tenantId));
  if (options.token) headers.set('Authorization', `Bearer ${options.token}`);
  const base = API_BASE_URL ? API_BASE_URL.replace(/\/$/, '') : '';
  const response = await fetch(`${base}${path}`, {
    method: 'GET', credentials: 'include', headers, signal: options.signal, cache: 'no-store',
  });
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new DashboardApiError('The dashboard service returned an unreadable response.', 'INVALID_RESPONSE');
  }
  if (!response.ok) {
    try {
      validateDashboardApiErrorResponse(payload);
      return payload as T;
    } catch {
      throw new DashboardApiError('The dashboard request could not be completed.', `HTTP_${response.status}`);
    }
  }
  return payload as T;
}

export async function fetchDashboardFamilies(options: {
  tenantId: number | null; token: string | null; signal: AbortSignal;
}): Promise<DashboardFamilyDiscoveryResponse> {
  const response = await request<DashboardFamilyDiscoveryResponse>('/api/dashboard/v1/families', options);
  if (response.success) validateDashboardFamilyDiscoveryResponse(response);
  else validateDashboardApiErrorResponse(response);
  return response;
}

export async function fetchDashboardFamilyComposition(
  familyId: string,
  options: { tenantId: number | null; token: string | null; signal: AbortSignal },
): Promise<DashboardFamilyCompositionResponse> {
  const response = await request<DashboardFamilyCompositionResponse>(
    `/api/dashboard/v1/families/${encodeURIComponent(familyId)}/composition`, options,
  );
  if (response.success) validateDashboardFamilyCompositionResponse(response, familyId);
  else validateDashboardApiErrorResponse(response);
  return response;
}
