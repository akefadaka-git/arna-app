# ARNA Universal Dashboard App — v2 Consumer Contract

**Contract:** ARNA-UDM-APP-002  
**Version:** 2.0.0  
**Implementation branch:** `feat/universal-dashboard-w0-w1-app-current-main`  
**Base:** `a1bcafe76d179f5d13278017b9603952f97cc285`  
**API contract owner:** `arna-api`; schema is consumed, never independently redefined.

## 1. Typed client contract

The App must consume the API-owned v2 JSON Schema and generate or mechanically verify TypeScript types. The client models global, executive, platform, application, domain, department, functional and `audience_view` nodes with explicit parent links, app/domain/DB identity, audience and public/private projection. Board (DB03) is an Executive audience view, not a business-domain peer. It must reject unknown major versions and unknown widget types fail-closed.

The five builds share one runtime and typed client:
- Workspace: `app:workspace`
- Shareholder Portal: `app:shareholder-portal`
- Administration: `app:admin`
- Finance: `app:finance`
- Public Site: `app:public-site`

## 2. Route and state behavior

- Global, Executive, Platform, application and domain routes are explicit; breadcrumbs derive from API-authorized parent links.
- Existing launcher, Workspace feature dashboard, Executive Overview and Admin overview remain intact until replacements pass acceptance.
- No client role label, route guard, app tile, saved layout or node metadata grants access.
- Every route deep link re-resolves authorization with the API. Hidden and nonexistent nodes render the same safe unavailable state.
- Abort and discard stale requests on user, token, role, tenant, entity, app, audience or route changes.
- Render loading, empty, partial, stale, unavailable, forbidden and retryable error states without fabricated zeros.
- Public Site uses a distinct public client path and never hydrates private state/cache.

## 3. Widget and design-system integration

Use current-main Light Fusion components, BaseIcon, Noto Sans Ethiopic/Inter/JetBrains Mono, existing metric/chart primitives and shared responsive tokens. Do not wholesale port stale NextGen/dark-theme branches. Financial charts must preserve negative values and signed variance; chart-adapter selection remains an explicit engineering evaluation.

## 4. Management UI

The UI may edit approved node metadata, layout and manifest lifecycle only after the API exposes separately authorized management endpoints. It cannot create or grant permissions, alter role pivots, override domain policies, publish public data without the public-content publication workflow, or elevate the current principal. Until canonical management permissions are registered and separately approved, management actions are hidden/disabled.

## 5. W0/W1 acceptance

- API and App contract fixtures are byte/schema compatible at exact paired SHAs.
- All five builds compile and typecheck.
- Parent graph and breadcrumbs are correct; no orphan/deep-link bypass.
- Widget visibility and payloads match API authorization; no hidden metadata leakage.
- Public payloads contain public-published allowlisted data only.
- Identity/scope changes discard stale data.
- Keyboard, screen-reader, reduced-motion, contrast and 320px-to-desktop responsive acceptance.
- Amharic-first and English localization; E.C. first with G.C. support.
- Signed finance values and accessible chart summaries.
- No merge, release or deployment is implied by passing these checks.
