import {
  validateDashboardFamilyCompositionResponse,
  validateDashboardFamilyDiscoveryResponse,
} from './runtime-contract-validator.mjs';

const FAMILY_ID = /^db[0-9]{2}\.[a-z][a-z0-9-]*$/;

function assertFamilyId(familyId) {
  if (typeof familyId !== 'string' || !FAMILY_ID.test(familyId)) {
    throw new TypeError('Invalid dashboard family identifier.');
  }
}

/**
 * Creates the W1.2 family-runtime consumer over ARNA's shared API transport.
 * The transport unwraps the canonical success envelope; this module validates
 * the returned contract data before exposing it to callers.
 */
export function createDashboardRuntimeClient(transport) {
  if (!transport || typeof transport.get !== 'function') {
    throw new TypeError('A dashboard runtime GET transport is required.');
  }

  return Object.freeze({
    async discoverFamilies(options = {}) {
      const data = await transport.get('/api/dashboard/v1/families', options.signal
        ? { signal: options.signal }
        : undefined);
      validateDashboardFamilyDiscoveryResponse({ success: true, data });
      return data;
    },

    async getFamilyComposition(familyId, options = {}) {
      assertFamilyId(familyId);
      const path = `/api/dashboard/v1/families/${encodeURIComponent(familyId)}/composition`;
      const data = await transport.get(path, options.signal
        ? { signal: options.signal }
        : undefined);
      validateDashboardFamilyCompositionResponse({ success: true, data }, familyId);
      return data;
    },
  });
}
