import { api } from '@/core/api/client';
import { isDashboardCompositionResponse } from '@/features/dashboard-catalogue/contracts';
import type {
  DashboardCompositionResponse,
  DashboardWidgetResult,
} from '@/features/dashboard-catalogue/contracts';

export interface ExecutiveOverviewFinanceValue {
  readonly total_debits: string;
  readonly total_credits: string;
  readonly difference: string;
  readonly is_balanced: boolean;
}

export interface ExecutiveFinanceEntity {
  readonly entity: {
    readonly code: string;
    readonly name_am: string;
    readonly name_en: string;
  };
  readonly as_of: string;
  readonly currency: string;
  readonly value: ExecutiveOverviewFinanceValue;
}

export interface ExecutiveFinanceWidgetData {
  readonly entities: readonly ExecutiveFinanceEntity[];
}

export interface ExecutiveWorkforceWidgetData {
  readonly active: number;
}

/** Backward-compatible, strongly typed Finance widget contract exports. */
export type ExecutiveOverviewFinanceWidget =
  DashboardWidgetResult<ExecutiveFinanceWidgetData> & {
    readonly id: 'finance.trial_balance';
    readonly status: 'available';
    readonly data: ExecutiveFinanceWidgetData;
  };

export type ExecutiveOverviewWorkforceWidget =
  DashboardWidgetResult<ExecutiveWorkforceWidgetData> & {
    readonly id: 'people.workforce.active';
    readonly status: 'available';
    readonly data: ExecutiveWorkforceWidgetData;
  };

export type ExecutiveWidgetData =
  | ExecutiveFinanceWidgetData
  | ExecutiveWorkforceWidgetData;

export type ExecutiveDashboardWidget =
  | ExecutiveOverviewFinanceWidget
  | ExecutiveOverviewWorkforceWidget
  | (DashboardWidgetResult<never> & { readonly status: 'unavailable' });

export type ExecutiveOverviewResponse = DashboardCompositionResponse<ExecutiveWidgetData>;

/** Validate both the shared envelope and this dashboard's widget-specific data. */
function isExecutiveOverviewResponse(value: unknown): value is ExecutiveOverviewResponse {
  if (
    !isDashboardCompositionResponse(value)
    || value.family_id !== 'DB02'
    || value.audience_key !== 'executive'
  ) return false;

  return value.widgets.every((widget) => {
    if (widget.status === 'unavailable') return widget.data === null;

    if (widget.id === 'finance.trial_balance') {
      if (typeof widget.data !== 'object' || widget.data === null) return false;
      const data = widget.data as Record<string, unknown>;
      return Array.isArray(data.entities) && data.entities.every((item: unknown) => {
        if (typeof item !== 'object' || item === null) return false;
        const entity = item as Record<string, unknown>;
        if (
          typeof entity.as_of !== 'string'
          || typeof entity.currency !== 'string'
          || typeof entity.entity !== 'object'
          || entity.entity === null
          || typeof entity.value !== 'object'
          || entity.value === null
        ) return false;
        const identity = entity.entity as Record<string, unknown>;
        const valueData = entity.value as Record<string, unknown>;
        return typeof identity.code === 'string'
          && typeof identity.name_am === 'string'
          && typeof identity.name_en === 'string'
          && typeof valueData.total_debits === 'string'
          && typeof valueData.total_credits === 'string'
          && typeof valueData.difference === 'string'
          && typeof valueData.is_balanced === 'boolean';
      });
    }

    if (widget.id === 'people.workforce.active') {
      return typeof widget.data === 'object'
        && widget.data !== null
        && typeof (widget.data as Record<string, unknown>).active === 'number';
    }

    return false;
  });
}

export async function getExecutiveOverview(options?: { signal?: AbortSignal }): Promise<ExecutiveOverviewResponse> {
  const response: unknown = await api.get<unknown>('/api/dashboard/v1/DB02/composition', options);

  if (!isExecutiveOverviewResponse(response)) {
    throw new Error('The dashboard composition response is invalid or incompatible.');
  }

  return response;
}
