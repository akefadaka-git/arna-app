import type {
  DashboardApiErrorResponse,
  DashboardFamilyCompositionResponse,
  DashboardFamilyDiscoveryResponse,
} from './contracts';

export declare function validateDashboardFamilyDiscoveryResponse(
  response: DashboardFamilyDiscoveryResponse,
): DashboardFamilyDiscoveryResponse;

export declare function validateDashboardFamilyCompositionResponse<TValue = unknown>(
  response: DashboardFamilyCompositionResponse<TValue>,
  expectedFamilyId?: string,
): DashboardFamilyCompositionResponse<TValue>;

export declare function validateDashboardApiErrorResponse(
  response: DashboardApiErrorResponse,
): DashboardApiErrorResponse;
