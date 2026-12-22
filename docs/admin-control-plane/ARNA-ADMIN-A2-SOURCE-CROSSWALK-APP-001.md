# ARNA Universal Admin — App A2 Current-Main Source Crosswalk

**Document ID:** ARNA-ADMIN-A2-XWALK-APP-001  
**Status:** A2 source inventory closed for captured App tree; W0/W1 implementation not started  
**Date:** 2026-12-22 EAT  
**Repository:** `akefadaka-git/arna-app`  
**Exact source baseline:** `a1bcafe76d179f5d13278017b9603952f97cc285`  
**Tree:** 861 entries; recursive tree response was not truncated.

## 1. Existing App architecture mapped to UDME

| Surface | Current-main source | Reuse / boundary |
|---|---|---|
| Admin shell | `src/layouts/AdminLayout/AdminLayout.vue`; `src/layouts/AdminLayout/index.ts` | Reuse as Admin application shell; integrate hierarchical navigation without replacing shared shell. |
| Admin route tree | `src/router/routes-admin.ts`; `src/router/index.ts`; `src/router/guards.ts` | Existing authenticated route boundary and page permissions. Extend with named route registry; route guard is not server authorization. |
| Admin overview | `src/router/pages/AdminOverviewRoute.vue`; `src/features/admin-dashboard/AdminOperationsOverview.vue` | Existing overview surfaces; reconcile responsibilities before replacing/merging. |
| Platform/application registry | `src/router/pages/AdminApplicationsRoute.vue` | Existing page for platform applications. |
| Domain inventory | `src/router/pages/AdminDomainsRoute.vue` | Existing domain inventory page. |
| Integrations | `src/router/pages/AdminIntegrationsRoute.vue`; `AdminTenantIntegrationsRoute.vue` | Existing platform and tenant integration surfaces. |
| Audit/security | `src/router/pages/AdminAuditSecurityRoute.vue` | Existing audit/security page. |
| Public content/site | `AdminPublicContentRoute.vue`, `AdminCorporateSiteRoute.vue`, `AdminPublicLayoutManagerRoute.vue`; `src/features/public-content/**`; `src/features/public-site/admin-api.ts` | Existing CMS editing and publication surfaces; preserve workflow and approval authority. |
| Task operations | `src/router/pages/AdminTaskOperationsRoute.vue` | Existing task operations. |
| Identity / access | `src/components/patterns/PermissionGate/**`; route guard and tenant store | Reuse frontend UX controls; backend remains authoritative. A complete universal identity console is not present on main. |
| Shared navigation | `src/layouts/shared/navigation.ts`; `src/core/localization/navigation.ts`; `src/layouts/AppShell/AppHeaderNavigation/**` | Existing navigation foundations; UDME hierarchy needs typed node mapping and grouped navigation model. |
| Tenant context | `src/layouts/AppShell/TenantSwitcher/**`; `src/stores/tenant.ts` | Reuse for tenant context; request sequence/cache context must include active tenant. |
| Dashboard visual components | `src/components/visual/MetricWidget.vue`; `ChartPanel.vue`; `VisualPanel.vue`; `AbstractBackdrop.vue`; `MotionReveal.vue` | Reuse as presentation primitives, not as universal data providers or a completed analytics system. |
| Dashboard feature | `src/features/dashboard/DashboardView.vue`; `labels.ts` | Existing dashboard feature; reconcile with UDME renderer rather than creating a second competing dashboard engine. |
| Permission presentation | `src/components/patterns/PermissionGate/PermissionGate.vue` | Client-side affordance only; never replaces API enforcement. |
| Public site navigation/rendering | `src/public-site/**` | Public visitor projection only; no private dashboard discovery or admin data. |
| Localization | `src/core/localization/**`; page labels and domain locales | Amharic-first and English; contract labels use localization keys, not server-supplied display HTML. |
| Build outputs | five app targets configured by current repository build scripts | W1 must verify all five outputs against one exact API contract version. |
| Tests | `tests/admin-*-contract.test.mjs`; `tests/shared-navigation-contract.test.mjs`; `tests/visual-panel-integration-contract.test.mjs`; public CMS and route tests | Extend existing contract checks; no duplicate test harness. |

## 2. Current Admin routes and permission metadata

The current route tree includes:
- `/admin` — platform overview; `platform.overview.read`
- `/admin/elections` and candidate subroutes — governance election permissions
- `/admin/public-content`, `/admin/corporate-site`, `/admin/public-site-layout` — `public-content.review`
- `/admin/tasks` — `task.view`
- `/admin/audit-security` — audit/security view permissions
- `/admin/platforms` — `platform.applications.read`
- `/admin/domains` — `platform.domains.read`
- `/admin/integrations` — `platform.integrations.read`
- `/admin/integrations/tenant` — integration connection/webhook/delivery view permissions
- Account and launcher destinations are separate from the admin resource registry.

The route tree also declares authenticated application access at the Admin shell. New routes must use confirmed backend permission slugs only. Do not invent slugs or treat navigation visibility as authorization.

## 3. Current-main App gaps

1. No universal typed dashboard node graph or parent-child breadcrumb registry.
2. No single shared UDME renderer across Global, Executive, Platform, application and domain surfaces.
3. Existing metric/chart components are presentation primitives, not a complete data-contract-aware visualization runtime.
4. Existing admin pages are separate route-level surfaces; their navigation/resource ownership has not been normalized into a universal registry.
5. Traffic analytics provider and telemetry source are not established in this source map.
6. Public-site route/content components must be isolated from private dashboard discovery and composition.
7. Route metadata, frontend permission gates and backend authorization require a generated/verified permission contract to prevent drift.

## 4. A2 closure decision

App A2 source inventory is complete for the captured recursive tree and mapped to the API crosswalk. The existing shell, route tree, admin pages, navigation, tenant context, visual primitives, public-site boundary and tests are identified. This does not claim a universal renderer, traffic analytics or complete identity console exists on current main.

## 5. Evidence

- App main commit: https://github.com/akefadaka-git/arna-app/commit/a1bcafe76d179f5d13278017b9603952f97cc285
- Recursive tree: https://api.github.com/repos/akefadaka-git/arna-app/git/trees/a1bcafe76d179f5d13278017b9603952f97cc285?recursive=1
- Admin routes: https://github.com/akefadaka-git/arna-app/blob/a1bcafe76d179f5d13278017b9603952f97cc285/src/router/routes-admin.ts
- Admin overview: https://github.com/akefadaka-git/arna-app/blob/a1bcafe76d179f5d13278017b9603952f97cc285/src/router/pages/AdminOverviewRoute.vue
