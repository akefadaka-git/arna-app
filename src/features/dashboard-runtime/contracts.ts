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
  readonly schema_version: '1.0.0';
  readonly family_id: string;
  readonly audiences: readonly string[];
  readonly widgets: readonly DashboardWidgetManifest[];
}

export const DASHBOARD_MANIFEST_SCHEMA_VERSION = '1.0.0' as const;
