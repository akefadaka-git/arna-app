import { api } from '@/core/api/client';
import { createDashboardRuntimeClient } from './runtime-client.mjs';

import type { ApiRequestOptions } from '@/core/api/client';

const transport = {
  get<T>(path: string, options?: Pick<ApiRequestOptions, 'signal'>): Promise<T> {
    return api.get<T>(path, options);
  },
};

/**
 * Stateless authenticated consumer for API contract 1.0.0 / manifest 1.1.0.
 * It does not choose tenant, entity, currency, audience, permission or provider.
 */
export const dashboardRuntimeApi = createDashboardRuntimeClient(transport);

export { createDashboardRuntimeClient };
