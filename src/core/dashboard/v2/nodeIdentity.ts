export const DASHBOARD_NODE_TYPES = [
  'global',
  'executive',
  'platform',
  'application',
  'domain',
  'department',
  'functional',
] as const

export type DashboardNodeType = (typeof DASHBOARD_NODE_TYPES)[number]

export interface DashboardNodeIdentity {
  readonly id: string
  readonly type: DashboardNodeType
  readonly parentId: string | null
  readonly domainCatalogueId?: string
  readonly domainCatalogueVersion?: string
  readonly ownerDomainKey?: string
}

export type DashboardCompositionStatus =
  | 'ok'
  | 'empty'
  | 'partial'
  | 'stale'
  | 'unavailable'
  | 'timeout'
  | 'error'
  | 'forbidden'

export interface DashboardProviderLineage {
  readonly providerId: string
  readonly providerVersion: string
  readonly source: string
  readonly calculatedAt: string
  readonly freshnessSeconds: number | null
}

export interface DashboardWidgetResult<TData = unknown> {
  readonly widgetId: string
  readonly status: DashboardCompositionStatus
  readonly data: TData | null
  readonly lineage: DashboardProviderLineage | null
  readonly diagnosticCode?: string
}

export function isStableDashboardNodeId(value: string): boolean {
  return /^[a-z][a-z0-9_-]*:[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(value)
}

export function hasVersionedDomainCatalogue(
  node: DashboardNodeIdentity,
): boolean {
  if (node.type !== 'domain') {
    return (
      node.domainCatalogueId === undefined &&
      node.domainCatalogueVersion === undefined &&
      node.ownerDomainKey === undefined
    )
  }

  return Boolean(
    node.domainCatalogueId?.trim() &&
      node.domainCatalogueVersion?.trim() &&
      node.ownerDomainKey?.trim(),
  )
}
