export type DashboardNodeType = 'global' | 'executive' | 'platform' | 'application' | 'domain' | 'department' | 'functional' | 'audience_view';
export type DashboardLifecycleState = 'draft' | 'active' | 'suspended' | 'retired';
export type DashboardClassification = 'public' | 'internal' | 'confidential' | 'restricted';
export type DashboardAudience = 'authenticated' | 'public';
export type DashboardProjectionScope = 'global-authorized' | 'platform' | 'tenant' | 'legal-entity' | 'own-record' | 'public-published';

export interface DashboardNodeV2 {
  readonly node_id: string;
  readonly node_type: DashboardNodeType;
  readonly parent_node_id: string | null;
  readonly label_key: string;
  readonly application_id: string | null;
  readonly application_slug: string | null;
  readonly domain_id: `D${string}` | null;
  readonly dashboard_family_id: `DB${string}` | null;
  readonly audience_profile_ids: readonly string[];
  readonly entry_permission: string | null;
  readonly lifecycle_state: DashboardLifecycleState;
  readonly sort_order?: number;
  readonly feature_flag?: string | null;
  readonly metadata_version: number;
}

export interface DashboardProjectionV2 {
  readonly projection_id: string;
  readonly classification: DashboardClassification;
  readonly public_safe: boolean;
  readonly audience: DashboardAudience;
  readonly scope: DashboardProjectionScope;
  readonly public_allowlist_id: string | null;
}

export interface DashboardWidgetV2 {
  readonly widget_id: string;
  readonly provider_key: string;
  readonly schema_version: string;
  readonly domain_id: string | null;
  readonly permission: string | null;
  readonly audience_profile_ids: readonly string[];
  readonly classification: DashboardClassification;
  readonly scope: {
    readonly tenant: 'trusted-context' | 'platform' | 'public';
    readonly entity: 'authorized-set' | 'single-authorized' | 'not-applicable';
    readonly currency?: 'single' | 'explicit-conversion' | 'not-applicable';
    readonly resource: 'policy-filtered' | 'own-record' | 'aggregate-only' | 'not-applicable';
  };
  readonly visualization: 'metric' | 'bar' | 'line' | 'donut' | 'table' | 'trend' | 'queue' | 'status' | 'custom';
  readonly lineage: {
    readonly source_domain: string;
    readonly source_key: string;
    readonly source_table_refs?: readonly string[];
    readonly calculation_version: string;
  };
  readonly freshness: {
    readonly observed_at: string | null;
    readonly generated_at: string;
    readonly max_age_seconds: number;
    readonly stale_behavior?: 'mark-stale' | 'omit' | 'unavailable';
  };
  readonly drilldown: { readonly route_id: string | null; readonly requires_independent_authorization: true };
  readonly enabled?: boolean;
}

export interface UniversalDashboardManifestV2 {
  readonly manifest_id: string;
  readonly manifest_version: string;
  readonly compatibility: {
    readonly minimum_client_contract: string;
    readonly maximum_client_contract: string;
    readonly legacy_v1_adapter?: boolean;
  };
  readonly widgets: readonly DashboardWidgetV2[];
  readonly layout: {
    readonly mode: 'responsive-grid' | 'single-column' | 'table';
    readonly breakpoints: Readonly<Record<string, number>>;
    readonly role_templates_allowed?: boolean;
    readonly user_layouts_allowed?: boolean;
  };
  readonly cache_policy: {
    readonly visibility: 'private-no-store' | 'private-scoped' | 'public-cacheable';
    readonly max_age_seconds: number;
    readonly vary_by: readonly ('principal' | 'tenant' | 'entity' | 'audience' | 'application' | 'widget' | 'period' | 'schema-version')[];
  };
  readonly lifecycle?: 'draft' | 'published' | 'suspended' | 'retired';
  readonly published_at?: string | null;
  readonly rollback_manifest_version?: string | null;
}

export interface UniversalDashboardNodeEnvelopeV2 {
  readonly contract_version: '2.0.0';
  readonly node: DashboardNodeV2;
  readonly manifest: UniversalDashboardManifestV2;
  readonly projection: DashboardProjectionV2;
}

export interface DashboardNodeDiscoveryV2 {
  readonly contract_version: '2.0.0';
  readonly generated_at: string;
  readonly nodes: readonly DashboardNodeV2[];
}

export type DashboardWidgetStatusV2 = 'available' | 'empty' | 'not_applicable' | 'stale' | 'unavailable' | 'error';
export interface DashboardCompositionV2 {
  readonly contract_version: '2.0.0';
  readonly node_id: string;
  readonly manifest_version: string;
  readonly generated_at: string;
  readonly status: 'complete' | 'partial' | 'unavailable';
  readonly widgets: readonly {
    readonly widget_id: string;
    readonly status: DashboardWidgetStatusV2;
    readonly value?: unknown;
    readonly observed_at: string | null;
    readonly generated_at: string;
    readonly lineage: DashboardWidgetV2['lineage'];
  }[];
}
