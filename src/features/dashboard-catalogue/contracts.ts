export type DashboardWidgetStatus = 'available' | 'unavailable';

export interface DashboardWidgetError {
  readonly code:
    | 'PROVIDER_UNAVAILABLE'
    | 'WIDGET_FORBIDDEN'
    | 'CONTRACT_VERSION_MISMATCH'
    | 'PROVIDER_FAILED';
}

export interface DashboardWidgetResult<TData = Record<string, unknown>> {
  readonly id: string;
  readonly status: DashboardWidgetStatus;
  readonly contract_version?: string;
  readonly schema_version?: string;
  readonly generated_at?: string;
  readonly data: TData | null;
  readonly error?: DashboardWidgetError;
}

export interface DashboardCompositionResponse<TData = Record<string, unknown>> {
  readonly family_id: string;
  readonly audience_key: string;
  readonly generated_at: string;
  readonly contract_version: '1.0.0';
  readonly widgets: readonly DashboardWidgetResult<TData>[];
}

/** Validate the network boundary instead of trusting a compile-time generic. */
export function isDashboardCompositionResponse(
  value: unknown,
): value is DashboardCompositionResponse<Record<string, unknown>> {
  if (typeof value !== 'object' || value === null) return false;

  const candidate = value as Record<string, unknown>;
  if (
    candidate.contract_version !== '1.0.0'
    || typeof candidate.family_id !== 'string'
    || typeof candidate.audience_key !== 'string'
    || typeof candidate.generated_at !== 'string'
    || !Array.isArray(candidate.widgets)
  ) return false;

  return candidate.widgets.every((item: unknown) => {
    if (typeof item !== 'object' || item === null) return false;

    const widget = item as Record<string, unknown>;
    if (typeof widget.id !== 'string' || widget.id.length === 0) return false;
    if (widget.status !== 'available' && widget.status !== 'unavailable') return false;

    if (widget.status === 'available') {
      return typeof widget.contract_version === 'string'
        && typeof widget.schema_version === 'string'
        && typeof widget.generated_at === 'string'
        && widget.data !== null
        && typeof widget.data === 'object'
        && !Array.isArray(widget.data);
    }

    if (widget.data !== null || typeof widget.error !== 'object' || widget.error === null) {
      return false;
    }

    const error = widget.error as Record<string, unknown>;
    return [
      'PROVIDER_UNAVAILABLE',
      'WIDGET_FORBIDDEN',
      'CONTRACT_VERSION_MISMATCH',
      'PROVIDER_FAILED',
    ].includes(String(error.code));
  });
}
