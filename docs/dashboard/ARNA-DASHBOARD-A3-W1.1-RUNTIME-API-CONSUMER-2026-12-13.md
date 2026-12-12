# ARNA Dashboard Runtime API v1 — App Contract Consumer

The App consumes the API contract frozen in `arna-api/arna_core/src/Dashboard/Contracts/dashboard-family-runtime-v1.openapi.json`.

- Discovery: `GET /api/dashboard/v1/families`
- Composition: `GET /api/dashboard/v1/families/{familyId}/composition`
- Contract version: `1.0.0`
- Success/error envelopes, widget status unions, freshness and lineage types are mirrored in `src/features/dashboard-runtime/contracts.ts`.
- `runtime-contract-validator.mjs` rejects malformed envelopes, unknown states, forbidden-widget placeholders, duplicate widget IDs, unsanitized provider errors and mismatched family IDs.
- This package does not add an API fetch client, route, renderer, cache or provider-specific UI. Those belong to later W1 packages.
