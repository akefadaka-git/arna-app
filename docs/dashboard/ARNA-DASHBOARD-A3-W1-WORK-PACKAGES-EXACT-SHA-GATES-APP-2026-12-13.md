# ARNA Dashboard A3-W1 Work Packages and Exact-SHA Acceptance Plan — App

**Status:** W1 plan established; implementation not yet started.  
**Branch:** `feat/dashboard-a3-w0-w1-app-2026-12-13`  
**PR:** #214 (draft; must remain unmerged).  
**W0 client contract baseline:** `8da519128a6fa045f217a12b8c9cabdb697f6b51`  
**Current pre-plan branch head:** `6f1c450e1cdad213df22c9af83490386b834a4ab`  
**Paired API W0 baseline:** `4b6e8595ea2c118a8cf3bd7fbc1f70eaa9d4178d`

## Scope and invariants

Consume the API registry/composition contract; do not duplicate aggregation, authorization, tenant resolution or currency/entity consolidation in Vue. Workspace `/dashboard` remains a feature launcher. Preserve existing Executive Overview, Admin, Finance and Shareholder Portal routes and access controls. No public authenticated dashboard links. Do not add production configuration, merge, deploy or alter data.

### W1.1 — API contract consumer alignment (blocked on API freeze)
- Review accepted API OpenAPI/schema and fixtures.
- Add typed response envelope, widget status, freshness, lineage and error types.
- Add compatibility tests against versioned API fixtures.
- Do not guess endpoint path, payload envelope or forbidden-widget semantics before API W1.1 is accepted.

**Gate:** typecheck, schema/fixture parity, positive/negative contract tests, API/App version compatibility and exact paired-SHA evidence.

### W1.2 — Runtime client and state model
- Implement authenticated API client for the frozen endpoint.
- Handle loading, empty, unavailable, stale, partial, forbidden and retryable error states distinctly.
- Prevent sensitive dashboard payloads from entering local/shared caches, browser storage or logs.
- Cancel or ignore stale responses on route/context changes.

**Gate:** client unit tests, request/response validation, stale-response tests, no-store handling, sanitized error/log tests and permission-change tests.

### W1.3 — Family composition renderer
- Render server-composed family/widget order and typed state.
- Keep provider-specific rendering behind typed widget adapters; unknown widget types fail closed to a safe unavailable state.
- Never coerce missing, forbidden or unavailable values to zero.
- Do not perform cross-tenant/entity/currency aggregation in the client.

**Gate:** renderer contract tests, unknown-widget tests, per-widget status tests, deterministic ordering and no client-side aggregation assertions.

### W1.4 — Route and navigation integration
- Add the authenticated `/dashboards/:familyId` (or final API-approved route) only after contract acceptance.
- Keep Workspace launcher and existing Executive/Admin routes intact.
- Route guards are UX only; API authorization remains authoritative.
- No public route exposure or authenticated links in public navigation.

**Gate:** route collision/guard tests, role and revocation UX tests, public/private boundary tests, regression tests for all existing platform surfaces.

### W1.5 — Responsive, accessibility and localization
- Responsive desktop/tablet/mobile layout using existing ARNA design tokens.
- Keyboard/focus/labels/contrast/announced loading and error states.
- Amharic-first labels and Ethiopian-calendar display while preserving locale-neutral typed API values.

**Gate:** Playwright responsive tests, accessibility checks, localization/calendar tests and screenshot/visual regression where stable fixtures exist.

### W1.6 — Integrated exact-SHA acceptance
- Build all five platform outputs and run full frontend contract/unit suite.
- Test against the exact accepted API SHA using controlled fixtures or a disposable test API; no production data.
- Verify Workspace, Executive Overview, Admin, Finance and Portal regressions.
- Inspect all workflow jobs/steps and record exact paired SHAs, run IDs, browser results and skips.

**Gate:** all required App CI, browser, accessibility, route/security, API contract and five-build checks pass on the exact App SHA and exact paired API SHA.

## Exact-SHA protocol
- Every run checks out and asserts the explicit App SHA; integration runs also check out and assert the explicit API SHA.
- Record run URL/ID, expected and actual SHAs, workflow/job/step conclusions, browser/test totals, skips and artifacts.
- A later commit invalidates prior candidate evidence.
- Use free GitHub Actions only. No paid browser automation.
- PR #214 remains open and unmerged pending separate merge authorization.
