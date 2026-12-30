# ARNA UDME W1.2 — Family Runtime App Scope Freeze

**Document ID:** ARNA-UDME-W1.2-FAMILY-APP-SCOPE-001  
**Decision:** Owner-approved scope; documentation freeze candidate  
**Approval:** User approval recorded 2026-12-30; option A — family-runtime W1.2  
**App base SHA:** `a6b97f6a8cb7b3e7388198a19e2403aa59a39d4c`  
**Paired API base SHA:** `c6b3768fcbceef292ae9f275bd6b040ecfd2dc94`  
**API contract:** `1.0.0`  
**Manifest schema:** `1.1.0`  
**Related API freeze:** `docs/dashboard/UDME-W1.2-FAMILY-RUNTIME-SCOPE-FREEZE-2026-12-30.md` in `arna-api`  
**Status:** Scope freeze only. No W1.2 implementation is authorized until both repository documents are frozen and cross-verified.

## 1. Decision and contract boundary

W1.2 advances only the accepted W1.1 family-based runtime contract. The App consumes API runtime contract `1.0.0` and manifest schema `1.1.0`; these are distinct version identifiers.

A separate v2-native W1 design specification exists in the API repository. This App scope does not implement or consume v2-native node discovery, registry, DTOs, endpoints, hierarchy or renderer. It does not adapt the family contract to v2. The two tracks remain separate.

W1.2 is split into:
- **W1.2-S:** this App scope freeze and its paired API scope freeze.
- **W1.2-A:** API family runtime implementation, permitted only after both scope documents are frozen.
- **W1.2-C:** App family runtime consumer implementation, permitted only after both scope documents are frozen.
- **W1.2-X:** paired exact-SHA integration, security, regression and acceptance evidence.

This document authorizes documentation freeze only. It does not authorize coding, navigation changes, route activation, production configuration or deployment.

## 2. Frozen deliverables

### W12-APP-01 — Typed runtime API client

Implement a typed client for the approved authenticated, read-only family-runtime API. Pin response validation to API contract `1.0.0` and manifest schema `1.1.0`. Reject unsupported or malformed responses safely. The client must not accept arbitrary provider selectors or authority-bearing tenant/entity/currency overrides.

### W12-APP-02 — Contract and response validation

Validate the family response envelope, manifest version, widget structures, typed result/status shape and safe diagnostics before presentation. Unknown or malformed structures fail closed; they must not be reinterpreted as success or populated with fabricated values.

### W12-APP-03 — Permission-aware presentation

Render only the family and widgets actually returned by the API after server-side authorization. The App must not infer, recompute, cache or grant authorization. It must not enumerate hidden widgets, synthesize unauthorized metadata, or assume family access grants widget access.

### W12-APP-04 — Runtime states and session handling

Provide clear loading, empty, partial, stale/unavailable, forbidden and safe error states consistent with the API response contract. Handle expired/revoked sessions and authentication failure through existing application session conventions. Clear in-memory private runtime state on logout, session invalidation and relevant account/context switch.

### W12-APP-05 — Privacy-safe client behavior

Keep sensitive runtime payloads in memory only for the active view/request lifecycle. Do not persist them in localStorage, IndexedDB, service-worker caches, browser shared caches, analytics, crash payloads or logs. Do not place tokens or sensitive context in URLs. Respect API `private, no-store` response semantics; do not introduce a client cache that defeats them.

### W12-APP-06 — Paired integration and App evidence

Add client, response-validator, state, session, privacy and API-pair tests. The integration gate must pin the exact API SHA and exact App SHA and assert API contract `1.0.0` / manifest schema `1.1.0`.

## 3. App responsibility boundary

The API is authoritative for family registry, effective context, tenant/entity/currency resolution, authorization, provider selection and invocation, filtering, aggregation, lineage and sanitized outcomes.

The App is only a typed consumer and presentation layer:
- Fetch the authorized family runtime through the authenticated API client.
- Validate the response against the frozen contract.
- Render only server-returned family/widget data and safe status metadata.
- Keep presentation-only state local and ephemeral.
- Display empty, partial, stale, unavailable, forbidden and error states distinctly.
- Respect session expiry/revocation and clear private state when access changes.

The App must **not**:
- Perform client-side authorization or infer permission from locally stored roles.
- Resolve or override tenant, legal entity, currency, principal, provider or effective scope.
- Select or invoke protected providers directly.
- Fetch protected provider data outside the approved API boundary.
- Calculate authoritative business metrics, consolidate entities/currencies, or aggregate server-owned data.
- Convert missing/unknown values to zero, healthy, empty-success or other fabricated states.
- Persist sensitive runtime payloads or tokens.
- Expose hidden family/widget metadata, provider identities, lineage or denial reasons.
- Treat navigation guards as a security boundary.

## 4. Contract and route compatibility

- API runtime contract remains exactly `1.0.0`.
- Manifest schema remains exactly `1.1.0`.
- Family entry and widget permission remain independent server-enforced gates.
- App runtime validation must align with the W1.1 family DTOs and API W1.2 API scope document.
- Do not introduce v2-native DTOs, routes, node IDs, discovery, hierarchy or renderer behavior.
- Preserve existing Workspace, Executive Overview, Admin, Finance and Shareholder Portal routes and their current behavior.
- No family route, navigation item, launcher, route-guard replacement or public dashboard route is silently introduced by the scope freeze. Any W1.2 runtime integration point must be narrowly controlled and feature-gated until paired acceptance.

## 5. Privacy and isolation invariants

- Authenticated API access only.
- Server-resolved tenant/entity/currency context; App cannot override it.
- Family entry permission and each widget permission are independent server-side gates.
- App renders only authorized response content.
- No client-side tenant/entity consolidation or aggregation.
- No sensitive response persistence in browser storage, service-worker cache, shared cache, analytics or logs.
- No token or sensitive context in URLs.
- Private runtime state is cleared on logout, session invalidation and context changes.
- Late/out-of-order responses must not overwrite a newer session or active view.
- API private no-store semantics must be preserved.

## 6. Explicit exclusions

W1.2 does **not** include:
- Production family manifest population or activation; domain nodes/widgets/providers.
- D01–D30 or any attempt to define the canonical 24-domain catalogue.
- Owner permission grants, automatic role expansion, or role/permission catalogue changes.
- Production DB migrations, seeders, data writes, or App-side DB access.
- Financial, dividend, shareholder, ledger, currency-conversion or authoritative business calculations/aggregation.
- Cross-tenant analytics or client-side consolidation.
- Provider invocation outside the API boundary; provider writes or workflow execution.
- Public dashboards, anonymous access or public navigation.
- Replacement of Workspace, Executive Overview, Admin, Finance or Shareholder Portal.
- v2-native W1 endpoints, schemas, registry, node hierarchy or universal v2 renderer.
- Production configuration/secrets changes, deployment, release activation or operational cutover.

The constitutional 24-domain catalogue remains owner-governed and unpopulated. D01–D30 is non-canonical. No domain nodes are exposed or populated by W1.2.

## 7. Acceptance gates — exact-SHA evidence required

### App source and contract
- TypeScript type-check, lint and relevant frontend builds pass.
- Contract and response validators accept valid API 1.0.0 / schema 1.1.0 fixtures and reject unsupported/malformed versions and fields.
- Client tests cover request construction, authentication handling, safe errors, response validation and status presentation.
- Existing App route and navigation behavior remains unchanged outside the explicitly accepted integration boundary.

### Security and privacy
- App does not make authorization decisions; tests demonstrate hidden widgets are not synthesized or displayed.
- Client cannot override tenant/entity/currency or provider authority.
- Unauthorized widget metadata and lineage are absent from the API response and remain absent in UI state.
- Logout, expiry, revocation and context changes clear private runtime state.
- Out-of-order requests cannot overwrite newer active view/session context.
- No sensitive runtime payloads or tokens in browser persistence, service-worker/shared caches, URLs, analytics or logs.
- API private no-store semantics are preserved.
- Security-negative tests may not be skipped without a documented, separately verified equivalent gate.

### Paired integration and regression
- App/API integration pins exact API SHA and exact App SHA.
- Paired test asserts contract `1.0.0` and schema `1.1.0`; no v2 contract is substituted.
- Frontend verification, required builds and relevant dependency security audit pass.
- Executive Overview, Admin, Finance, Shareholder Portal and Workspace regressions pass.
- Inspect every required workflow, job, log, test report and artifact. Classify skips explicitly; no queued/running required check counts as pass.
- Any source change invalidates affected exact-SHA evidence; rerun only affected checks after inspecting active runs.

### Production boundary
- App does not connect directly to production DB or invoke production migrations/seeders.
- No deployment, production configuration changes, or release activation.

## 8. Stop conditions

Stop the affected work immediately if:
- App-side authorization, tenant/entity/currency resolution, aggregation or provider execution is introduced.
- UI reveals hidden family/widget metadata, provider details, lineage or denial reasons.
- Sensitive runtime data is persisted or exposed through shared cache/logs/URLs.
- API 1.0.0 / schema 1.1.0 compatibility is broken without separate approval.
- Existing Workspace, Executive Overview, Admin, Finance or Shareholder Portal behavior regresses.
- Public/anonymous access or production activation is introduced.
- Domain catalogue governance is bypassed or domain nodes are populated/exposed.
- Production DB writes/migrations/seeders or App-side DB access become necessary.
- A required security/integration gate fails without an evidence-backed correction.

Correct only the demonstrated defect. Re-run only affected checks; do not create duplicate or superseding workflows.

## 9. Implementation authorization gate and sequence

**No implementation may begin until all conditions are met:**
1. This App scope document is committed to its documentation-only branch.
2. The paired API scope document is committed to its documentation-only branch.
3. Both documents are cross-checked for identical phase, contract versions, paired base SHAs, exclusions, security invariants and acceptance gates.
4. Both document commits are visible and their exact SHAs are recorded.
5. The owner is informed that the two-repository scope freeze is complete.

After that gate, implementation still proceeds as separately tracked API and App work: API foundation and enforcement; App typed consumer; paired exact-SHA integration; acceptance evidence. The scope freeze itself does not authorize production activation, migrations, seeders, grants or deployment.

## 10. Baseline evidence

- App W1.1 accepted main baseline: `a6b97f6a8cb7b3e7388198a19e2403aa59a39d4c`.
- API W1.1 accepted main baseline: `c6b3768fcbceef292ae9f275bd6b040ecfd2dc94`.
- W1.1 family API contract: `1.0.0`; manifest schema: `1.1.0`.
- W1.1 App/API contract documents are retained unchanged.
- A separate v2-native W1 specification exists in API history/mainline. It is outside this W1.2 family-runtime scope and is not the App's W1.2 contract.

**Freeze decision:** Owner-approved family-runtime W1.2 scope. Documentation only. Implementation remains blocked until the matching API and App scope documents are both committed and cross-verified.
