import type {
  DashboardFamilyCompositionResponse,
  DashboardFamilyDiscoveryResponse,
} from './contracts';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? import.meta.env.VITE_API_URL ?? '';

export class DashboardApiError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly requestId: string | null = null,
  ) {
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
    method: 'GET',
    credentials: 'include',
    headers,
    signal: options.signal,
    cache: 'no-store',
  });

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new DashboardApiError('The dashboard service returned an unreadable response.', 'INVALID_RESPONSE');
  }

  if (!response.ok) {
    const error = payload && typeof payload === 'object' && 'error' in payload
      ? (payload as { error?: { code?: string; message?: string; request_id?: string } }).error
      : undefined;
    throw new DashboardApiError(
      typeof error?.message === 'string' ? error.message : 'The dashboard request could not be completed.',
      typeof error?.code === 'string' ? error.code : `HTTP_${response.status}`,
      typeof error?.request_id === 'string' ? error.request_id : null,
    );
  }

  return payload as T;
}

export function fetchDashboardFamilies(options: {
  tenantId: number | null;
  token: string | null;
  signal: AbortSignal;
}): Promise<DashboardFamilyDiscoveryResponse> {
  return request('/api/dashboard/v1/families', options);
}

export function fetchDashboardFamilyComposition(
  familyId: string,
  options: { tenantId: number | null; token: string | null; signal: AbortSignal },
): Promise<DashboardFamilyCompositionResponse> {
  return request(`/api/dashboard/v1/families/${encodeURIComponent(familyId)}/composition`, options);
}
