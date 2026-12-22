import type { DashboardCompositionV2, DashboardNodeDiscoveryV2 } from './contracts-v2';

export function validateDashboardNodeDiscoveryV2(value: unknown): asserts value is DashboardNodeDiscoveryV2;
export function validateDashboardCompositionV2(value: unknown, nodeId: string): asserts value is DashboardCompositionV2;
