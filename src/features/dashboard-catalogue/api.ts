import { api } from '@/core/api/client';

export interface DashboardRegistryEntry {
  readonly id: 'DB02';
  readonly key: 'executive';
  readonly label_key: string;
  readonly description_key: string;
  readonly delivery_status: 'partial';
  readonly path: '/executive-overview';
}

export interface DashboardRegistryResponse {
  readonly catalogue_version: string;
  readonly generated_at: string;
  readonly dashboards: readonly DashboardRegistryEntry[];
}

export function getDashboardRegistry(options?: { signal?: AbortSignal }): Promise<DashboardRegistryResponse> {
  return api.get<DashboardRegistryResponse>('/api/dashboard/v1/registry', options);
}
