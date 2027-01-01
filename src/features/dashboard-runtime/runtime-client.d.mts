import type {
  DashboardFamilyCompositionData,
  DashboardFamilyDiscoveryData,
} from './contracts';

export interface DashboardRuntimeRequestOptions {
  readonly signal?: AbortSignal;
}

export interface DashboardRuntimeTransport {
  get<T = unknown>(
    path: string,
    options?: { readonly signal?: AbortSignal },
  ): Promise<T>;
}

export interface DashboardRuntimeClient {
  discoverFamilies(
    options?: DashboardRuntimeRequestOptions,
  ): Promise<DashboardFamilyDiscoveryData>;
  getFamilyComposition(
    familyId: string,
    options?: DashboardRuntimeRequestOptions,
  ): Promise<DashboardFamilyCompositionData>;
}

export declare function createDashboardRuntimeClient(
  transport: DashboardRuntimeTransport,
): DashboardRuntimeClient;
