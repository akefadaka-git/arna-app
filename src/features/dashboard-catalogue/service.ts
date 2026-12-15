import { getDashboardRegistry } from './api';
import type { InjectionKey } from 'vue';

export const dashboardRegistryRequestKey: InjectionKey<typeof getDashboardRegistry> = Symbol('dashboardRegistryRequest');

export { getDashboardRegistry };
export type { DashboardRegistryEntry, DashboardRegistryResponse } from './api';
