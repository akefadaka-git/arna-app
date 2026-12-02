import { api } from '@/core/api/client';
import { isDashboardCompositionResponse } from '@/features/dashboard-catalogue/contracts';
import type {
  DashboardCompositionResponse,
  DashboardWidgetResult,
} from '@/features/dashboard-catalogue/contracts';

export interface ExecutiveFinanceEntity {
  readonly entity: {
    readonly code: string;
    readonly name_am: string;
    readonly name_en: string;
  };
  readonly as_of: string;
  readonly currency: string;
  readonly value: {
    readonly total_debits: string;
    readonly total_credits: string;
    readonly difference: string;
    readonly is_balanced: boolean;
  };
}

export interface ExecutiveFinanceWidgetData {
  readonly entities: readonly ExecutiveFinanceEntity[];
}

export interface ExecutiveWorkforceWidgetData {
  readonly active: number;
}

export type ExecutiveWidgetData =
  | ExecutiveFinanceWidgetData
  | ExecutiveWorkforceWidgetData;

export type ExecutiveDashboardWidget = DashboardWidgetResult<ExecutiveWidgetData>;

export type ExecutiveOverviewResponse = DashboardCompositionResponse<ExecutiveWidgetData>;

export async function getExecutiveOverview(options?: { signal?: AbortSignal }): Promise<ExecutiveOverviewResponse> {
  const response: unknown = await api.get<unknown>('/api/dashboard/v1/DB02/composition', options);

  if (!isDashboardCompositionResponse(response) || response.family_id !== 'DB02' || response.audience_key !== 'executive') {
    throw new Error('The dashboard composition response is invalid or incompatible.');
  }

  return response as ExecutiveOverviewResponse;
}
