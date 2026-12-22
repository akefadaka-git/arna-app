# ARNA Universal Dashboard App Integration Plan — v2.0.0

**Document ID:** ARNA-UDM-APP-002  
**Version:** 2.0.0  
**Date:** 2026-12-22 (EAT)  
**Status:** Refreshed App integration plan; documentation only  
**Repository:** `akefadaka-git/arna-app`  
**Exact App main base:** `a1bcafe76d179f5d13278017b9603952f97cc285`  
**Canonical API master plan:** `arna-api/docs/dashboard/ARNA-UNIVERSAL-DASHBOARD-MASTER-PLAN-002-v2.0.0.md`  
**Canonical API main base:** `f9b123b13b0d1115861af71329930658c04f4fe2`

## 1. Owner-directed hierarchy

The App renders the owner-directed hierarchy:

**DB01 Global master → DB02 Executive → DB08 Platform → Application Dashboard → Domain Dashboard → Department/Functional views.**

This is one linked navigation/composition graph, not a collection of disconnected landing pages. Every application and domain receives a specific dashboard projection with its own data, widgets, labels, permissions, scope and drill-downs. The current user's visible graph is determined by API authorization. No App route, launcher tile, role label or dashboard configuration grants data access.

The Public Site participates as an application node in the same Universal Dashboard Management Engine (UDME), but only through explicit public projections. Public visitors never receive private Global, Executive, Platform, tenant, Finance, shareholder, employee or security payloads.

Board and other governing views are audience-specific Executive experiences. The Workspace feature dashboard remains distinct from the cross-application launcher. DB08 Platform remains distinct from DB01 Global.

## 2. Five application outputs

The App repository builds five separate application experiences that must share the universal dashboard client, design tokens, typography, localization, icon registry and component conventions:

1. **Workspace** — personal/team work, tasks, approvals, calendar, notifications and authorized domain entry points.
2. **Shareholder Portal** — own holdings, certificates, own wallet/loans, candidacy and proxy self-service; never peer or enterprise metrics without separate approved policy.
3. **Administration** — Platform DB, application registry, domain inventory, access/security and operational administration.
4. **Finance** — finance/accounting application dashboard with entity-scoped and permission-filtered financial widgets.
5. **Public Site** — public-facing application dashboard/projection using published content and allowlisted non-sensitive public metrics only.

The application dashboard is generated from a stable application registry node `app:<slug>`. It is not a separate hard-coded dashboard implementation per app. Domain dashboards are children of the owning app node(s), with explicit cross-app ownership when necessary.

## 3. Current App baseline and route distinction

Exact current App main: `a1bcafe76d179f5d13278017b9603952f97cc285`.

Current surfaces remain separate:
- Workspace `/dashboard`: permission-filtered feature launcher, not Global KPIs.
- Workspace `/launcher`: cross-application discovery.
- Workspace `/executive-overview`: partial Executive Overview.
- Administration `/admin`: platform control-plane overview, not DB01.
- Administration `/admin/platforms` and `/admin/domains`: registry/inventory surfaces.
- Finance: existing finance workspace.
- Shareholder Portal: own-record self-service.
- Public Site: published corporate website.

Do not rename or conflate these surfaces to simulate the new hierarchy. Introduce explicit dashboard routes and breadcrumbs while preserving existing destinations and permission checks.

## 4. Selected App W0/W1 source donor

Primary App donor:
- Branch: `feat/dashboard-a3-w0-w1-app-2026-12-13`
- Exact head: `dfc47791eeaea5ea8cdf1faf63b6c5cacc031a68`
- PR: [#214](https://github.com/akefadaka-git/arna-app/pull/214)
- Current-main comparison: 68 commits ahead / 196 behind; 25 changed files.
- Historical paired API donor: `f6557f9f386b2bdf175dffb11c365a99ffa9386d`.

Reuse selectively:
- typed discovery/composition contracts;
- shared authenticated API transport;
- request-sequence and abort protection;
- loading, empty, partial, unavailable, stale, forbidden and retryable-error states;
- no client-side aggregation or fabricated values;
- route/runtime structure and focused contract tests.

Do not port its workflow files or package scripts wholesale without comparing current main. Do not merge the stale branch directly.

The earlier race-fix branch `feat/dashboard-a3-w1.4-runtime-race-fix-2026-12-13` at `a3720b4b5036b5e0bf2d2787192eaf58da0e642c` is a historical donor; PR #214 is the selected paired consumer branch.

## 5. API contract dependency

The selected App donor consumes API PR #325's manifest schema 1.1.0 and exact API SHA `f6557f9f386b2bdf175dffb11c365a99ffa9386d`. That candidate is not current-main integrated. API main is now `f9b123b13b0d1115861af71329930658c04f4fe2`.

The owner-approved universal hierarchy requires a new v2 contract containing node type, parent ID, application/domain identity, role/audience profile, public/private projection, widget permission, trusted scope, lineage, freshness and layout metadata. The App must consume the API-owned schema or generated TypeScript contract; it must not invent a separate hierarchy catalogue.

## 6. App integration architecture

1. **Dashboard API client:** typed discovery, node details, composition, saved layout and management operations. Read-only composition endpoints are separate from privileged management endpoints.
2. **Navigation graph resolver:** renders only API-authorized parent/child nodes and breadcrumbs; handles deep links and unavailable parents safely.
3. **Universal dashboard runtime:** one renderer shared across all five outputs, with route adapters per application.
4. **Widget registry:** maps allowlisted API widget types to approved UI components. Unknown widget types fail closed with a safe unavailable state.
5. **Responsive layout engine:** grid breakpoints, widget size constraints, ordering and accessible reflow.
6. **State manager:** aborts/discards stale responses after user, role, tenant, entity, app or route changes.
7. **Dashboard management UI:** authorized administrators manage application/domain mappings, layouts, audience templates and manifest lifecycle. UI actions call separately authorized API management endpoints.
8. **Public projection renderer:** only public-safe widget schemas and payloads; no shared private cache or privileged client state.
9. **Localization:** Amharic-first, English alternative, Ethiopian-calendar-first display, Gregorian support and currency/unit-aware formatting.
10. **Observability:** request IDs, provider status, freshness, render errors, timing and privacy-safe diagnostics.

## 7. Design system source of truth

Use current App main and merged work, not stale UI branches:
- Light Fusion design authority and semantic tokens.
- Shared buttons, cards, tables, forms, dialogs, progress and visual primitives.
- Existing MetricWidget and ChartPanel as initial adapters, not a completed enterprise chart system.
- BaseIcon central registry.
- Self-hosted Noto Sans Ethiopic, Inter and JetBrains Mono, merged through PR #197.
- Shared token/component hardening from merged PRs #200/#201.
- Existing abstract/media/motion components only where consistent with Light Fusion.

Do not port wholesale:
- `feat/arna-design-system-v2-complete` (14 ahead / 2,099 behind);
- `feat/arna-nextgen-ui-foundation` (419 ahead / 1,921 behind; 234 changed files);
- `feat/arna-ui-v2-a3-foundations` (68 ahead / 1,707 behind);
- `feat/arna-ui-file-by-file` (189 ahead / 1,921 behind).

The font foundation branch is already merged into main and is not a separate implementation dependency.

## 8. W0/W1 implementation sequence

### W0 — UI/API contract and route model
- Consume the API-owned v2 node and widget schemas.
- Build typed node, discovery, composition and error models.
- Add schema fixture tests shared with API.
- Define app-node mapping for Workspace, Shareholder Portal, Administration, Finance and Public Site.
- Define route IDs, parent breadcrumbs and application-specific deep links.
- Add public/private projection tests.
- Preserve existing launcher, Workspace feature dashboard, Executive Overview and Admin overview routes until replacements are explicitly accepted.

### W1 — Universal App renderer and management integration
- Add universal dashboard runtime and widget registry.
- Add role-aware Global entry projection and linked Executive/Platform/Application/Domain navigation.
- Add responsive layout and widget state handling.
- Add per-app route adapters across all five builds.
- Add public-only dashboard projection.
- Add authorized dashboard management UI and audit-friendly change flows.
- Add keyboard, screen-reader, reduced-motion, contrast and responsive acceptance.
- Pin exact API SHA and schema version in integration tests.

## 9. Exact-SHA historical evidence for App donor PR #214

All runs below completed successfully on App head `dfc47791eeaea5ea8cdf1faf63b6c5cacc031a68`:
- Frontend verification [49098868136](https://github.com/akefadaka-git/arna-app/actions/runs/49098868136).
- Finance API-to-App [49098868125](https://github.com/akefadaka-git/arna-app/actions/runs/49098868125), paired with API `f6557f9f386b2bdf175dffb11c365a99ffa9386d`.
- Executive Overview frontend [49098868109](https://github.com/akefadaka-git/arna-app/actions/runs/49098868109).
- Isolated MySQL browser SSO [49098868142](https://github.com/akefadaka-git/arna-app/actions/runs/49098868142), exact API/App pair recorded.
- Files API-to-App [49098868104](https://github.com/akefadaka-git/arna-app/actions/runs/49098868104).
- Public corporate site/WCAG [49098868115](https://github.com/akefadaka-git/arna-app/actions/runs/49098868115).

These runs prove historical donor-head checks only. They do not validate current App main, current API main, v2 hierarchy contracts or all five dashboard adapters.

## 10. Current-main implementation branch plan

Create the App integration branch only after API queue review and after the API v2 contract is pinned:
- `feat/universal-dashboard-w0-w1-app-current-main`
- Base: `a1bcafe76d179f5d13278017b9603952f97cc285`
- API counterpart: `feat/universal-dashboard-w0-w1-api-current-main`
- API base: `f9b123b13b0d1115861af71329930658c04f4fe2`

Selective port only. No merge to main, release or deployment without separate authorization. Keep PRs draft until exact-SHA gates pass.

## 11. Acceptance gates

- all five App builds compile;
- typecheck and contract tests pass;
- API/App v2 schema fixtures agree;
- user/role/tenant/entity changes discard stale responses;
- no unauthorized node or widget appears in discovery or deep links;
- no client-side metric aggregation;
- Global, Executive, Platform, each application and domain have correct parent links and breadcrumbs;
- Public Site receives only public projection data;
- Amharic and English text, Ethiopic glyphs, E.C./G.C. dates and mixed numerals render correctly;
- 320px mobile through wide desktop;
- keyboard and screen-reader operation, reduced motion and WCAG 2.2 AA;
- charts expose accessible summaries and preserve negative financial values;
- API/App exact-SHA pair and browser SSO prove the same contract version;
- no deployment or production mutation is implied by acceptance.

## 12. Status

- Current App main baseline refreshed: complete.
- Relevant dashboard/design branch comparison: complete for identified candidates.
- App donor selected: PR #214, exact head recorded.
- Universal hierarchy UI integration: not implemented on current main.
- Public dashboard integration: not implemented.
- W0/W1 current-main branch: not yet created.
- Validation: no new workflow started.
- Merge/deployment: not authorized.

This document changes planning only. It does not modify application code, route behavior, permissions, production configuration or data.
