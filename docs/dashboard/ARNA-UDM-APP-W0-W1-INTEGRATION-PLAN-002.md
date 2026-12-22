# ARNA Universal Admin — App W0/W1 Integration Plan

**Document ID:** ARNA-UDM-APP-W0-W1-002  
**Status:** Plan established; implementation not started  
**Contract:** `ARNA-UDM-CONTRACT-2.0.0` (API-owned normative contract)  
**App baseline:** `a1bcafe76d179f5d13278017b9603952f97cc285`

## 1. Branch and integration boundary

Implementation branch: `feat/universal-admin-w0-w1-app-current-main`, created only from the exact App main baseline. Pair with API branch `feat/universal-admin-w0-w1-api-current-main`. No stale branch as base, no wholesale cherry-pick, no unrelated changes. Keep PR draft.

## 2. W0 — typed contract consumer

- Add TypeScript interfaces/types matching API v2 schema and checked-in fixtures.
- Add contract tests for node types, stable IDs, parent relationships, widget metadata, lineage, freshness and status enums.
- Map named route IDs to local Vue Router destinations; never navigate to arbitrary manifest URL.
- Define breadcrumb and grouped-navigation view models from authorized node discovery.
- Define explicit render-state mapping for loading, empty, partial, stale, unavailable, timeout, forbidden and error.
- Preserve existing router guards and PermissionGate as UX controls; API remains authoritative.
- Add tests for context switching, out-of-order responses, cancellation and no private metadata leakage.

W0 exit: API/App schema fixtures match exactly; unknown major version and unsafe widget/route metadata fail closed.

## 3. W1 — shared renderer

Proposed bounded feature root: `src/features/universal-dashboard/**`.

- API client: typed discovery, node detail and composition calls; attach request correlation and active app/tenant context.
- Composables: node discovery, composition lifecycle, cancellation and request-sequence protection.
- Renderer: one reusable node header, breadcrumb, child-navigation tree and widget grid.
- Widget adapters: metric, table, chart, timeline, status and hierarchy graph; use existing MetricWidget/ChartPanel/VisualPanel only as safe presentation primitives.
- Layout manager: responsive grid, approved role templates, user saved views where authorized.
- Navigation: group by resource type and parent; support global search, favorites, recent items and contextual related links.
- Accessibility: keyboard navigation, focus management, screen-reader labels, reduced motion, contrast and Ethiopic typography.
- Public site: separate public projection client and renderer; do not mount authenticated private dashboard discovery in public visitor builds.

## 4. Route integration

Mount the same renderer for:
- Global master dashboard (DB01)
- Executive dashboard (DB02)
- Platform dashboard (DB08)
- application dashboards
- domain and functional dashboards

Use stable named routes and permission-filtered API discovery. Preserve existing route names and page behavior during transition. The five application outputs share renderer code but do not share authorization context or private cache.

## 5. Acceptance

- Typecheck and unit/contract tests pass.
- All five application builds succeed.
- Exact API/App SHA pair is recorded.
- SSO, tenant and application context switching works.
- Unauthorized nodes/widgets and hidden metadata never render.
- Public output contains only allowlisted published projection data.
- Status/freshness/lineage is visible and never fabricated.
- Request cancellation prevents stale context overwrite.
- Keyboard, screen-reader, responsive, reduced-motion and Amharic/English checks pass.
- No merge, deploy or production mutation.

## 6. Exclusions

No API business rules duplicated in the browser; no permission grants; no traffic metrics invented; no arbitrary HTML/scripts/URLs in manifests; no second competing dashboard registry; no database migrations; no public access to private dashboard payloads.
