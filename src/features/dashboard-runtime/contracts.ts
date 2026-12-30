export type DashboardTenantScope = 'required' | 'platform';
export type DashboardDimensionScope = 'required' | 'optional' | 'not_applicable';
export type DashboardEmptyState = 'empty' | 'unavailable' | 'not_applicable';

export interface DashboardWidgetManifest {
  readonly id: string;
  readonly provider: string;
  readonly permission: string;
  readonly audiences: readonly string[];
  readonly scope: {
    readonly tenant: DashboardTenantScope;
    readonly legal_entity: DashboardDimensionScope;
    readonly currency: DashboardDimensionScope;
  };
  readonly freshness: { readonly max_age_seconds: number };
  readonly cache: { readonly mode: 'private_no_store' };
  readonly empty_state: DashboardEmptyState;
  readonly lineage: {
    readonly domain: string;
    readonly source_key: string;
    readonly calculation_version: string;
  };
}

export interface DashboardFamilyManifest {
  readonly schema_version: '1.1.0';
  readonly family_id: string;
  readonly entry_permission: string;
  readonly audiences: readonly string[];
  readonly widgets: readonly DashboardWidgetManifest[];
}

export const DASHBOARD_MANIFEST_SCHEMA_VERSION = '1.1.0' as const;

export type DashboardWidgetRuntimeStatus =
  | 'available'
  | 'empty'
  | 'not_applicable'
  | 'stale'
  | 'unavailable'
  | 'error';

export type DashboardFamilyRuntimeStatus = 'complete' | 'partial' | 'unavailable';

export type DashboardProviderErrorCode =
  | 'PROVIDER_NOT_CONFIGURED'
  | 'PROVIDER_TIMEOUT'
  | 'PROVIDER_FAILED';

export interface DashboardFamilyDiscoveryItem {
  readonly family_id: string;
  readonly visible_widget_count: number;
}

export interface DashboardFamilyDiscoveryData {
  readonly contract_version: '1.0.0';
  readonly generated_at: string;
  readonly families: readonly DashboardFamilyDiscoveryItem[];
}

export interface DashboardWidgetRuntimeResult<TValue = unknown> {
  readonly id: string;
  readonly status: DashboardWidgetRuntimeStatus;
  readonly value?: TValue;
  readonly freshness: {
    readonly max_age_seconds: number;
    readonly observed_at: string | null;
    readonly is_stale: boolean;
  };
  readonly lineage: {
    readonly domain: string;
    readonly source_key: string;
    readonly calculation_version: string;
  };
  readonly error_code?: DashboardProviderErrorCode;
}

export interface DashboardFamilyCompositionData<TValue = unknown> {
  readonly contract_version: '1.0.0';
  readonly family_id: string;
  readonly generated_at: string;
  readonly status: DashboardFamilyRuntimeStatus;
  readonly widgets: readonly DashboardWidgetRuntimeResult<TValue>[];
}

export interface DashboardApiSuccess<TData> {
  readonly success: true;
  readonly data: TData;
}

export interface DashboardApiError {
  readonly code: string;
  readonly message: string;
  readonly request_id: string;
  readonly timestamp: string;
}

export interface DashboardApiErrorResponse {
  readonly success: false;
  readonly error: DashboardApiError;
}

export type DashboardFamilyDiscoveryResponse =
  | DashboardApiSuccess<DashboardFamilyDiscoveryData>
  | DashboardApiErrorResponse;

export type DashboardFamilyCompositionResponse<TValue = unknown> =
  | DashboardApiSuccess<DashboardFamilyCompositionData<TValue>>
  | DashboardApiErrorResponse;

export const DASHBOARD_RUNTIME_CONTRACT_VERSION = '1.0.0' as const;
