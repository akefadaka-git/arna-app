# ARNA Dashboard App Integration Plan

**Document ID:** ARNA-DASH-APP-INTEGRATION-001  
**Version:** 1.0.0  
**Status:** App integration baseline; A2 current-main domain refresh remains open  
**Date:** 2026-12-12  
**Repository:** `akefadaka-git/arna-app`  
**Exact source main:** `229e397e8a82814d8198c9226108b90e66b159ab`  
**Canonical API plan:** `arna-api/docs/dashboard/ARNA-DASHBOARD-MASTER-IMPLEMENTATION-PLAN-001-v1.0.0.md`

## 1. Purpose

This document defines how the ARNA App renders and navigates the Global, platform, domain, department and functional dashboard hierarchy. It is the App-side companion to the API-owned master plan. The App must not duplicate the authoritative dashboard family catalogue or make backend authorization decisions.

## 2. App architecture

The five application outputs remain separate experiences sharing ARNA design tokens, identity, localization and component conventions:

1. Workspace
2. Shareholder Portal
3. Administration
4. Finance
5. Public corporate site

The cross-application launcher opens authorized application hosts. The Workspace `/dashboard` is an in-application feature launcher. The Executive Overview is a separate business dashboard. The Administration `/admin` page is a platform-scoped control-plane overview. The future Global dashboard is a distinct enterprise-level surface.

## 3. Current route/page inventory

### 3.1 Workspace

Current route source: `src/router/routes-workspace.ts`.

| Route | Current page/purpose | Dashboard role |
|---|---|---|
| `/dashboard` | Permission-filtered feature tiles | Launcher only; not enterprise KPIs |
| `/executive-overview` | Executive Finance/People overview | Partial DB02 |
| `/launcher` | Cross-application launcher | App discovery, not a domain dashboard |
| `/communications` | Communication hub | D21 functional page |
| `/announcements` | Announcements | D21 functional page |
| `/files`, `/files/:id` | File list/detail | D20 adjacent file capability |
| `/shareholders`, detail/new/edit, `/shareholders/classes` | Shareholder and share-class records | D10 functional pages |
| `/wallets`, detail, statement | Wallet pages | D14 functional pages |
| `/loans`, detail, schedule, statement, `/loan-products` | Loan pages | D13 functional pages |
| `/people`, `/people/:publicId` | People directory/profile | D09 functional pages |
| `/governance`, bodies, people, attendance, proxies, meetings, attendance-finance | Governance pages | D03 functional pages |
| `/tasks` | Task workspace | D08 functional page |
| `/calendar`, `/appointments` | Calendar and appointment workspace | D22 functional pages |
| `/finance` | Finance workspace | D11 functional workspace |
| `/account` | Account center | Cross-platform account capability |

### 3.2 Shareholder Portal

Current route source: `src/router/routes-portal.ts`.

- Portal home and account center.
- My holdings and certificates.
- My wallet and loans.
- My candidacy and candidate cases.
- My proxy authorizations.

The portal is an own-record self-service surface. It must not expose board, other shareholder or enterprise-level metrics unless a separate approved audience and data policy explicitly permits them.

### 3.3 Administration

Current route source: `src/router/routes-admin.ts`.

| Route | Current function | Permission boundary |
|---|---|---|
| `/admin` | Platform overview | `platform.overview.read` plus Admin application access |
| `/admin/platforms` | Application registry | `platform.applications.read` |
| `/admin/domains` | Domain inventory | `platform.domains.read` |
| `/admin/tasks` | Tenant-scoped task operations | `task.view` |
| `/admin/audit-security` | Audit and security event review | `audit.view` or `security-event.view` |
| `/admin/elections` and candidate routes | Election operations | Governance election permissions |
| `/admin/public-content` | Public content review | `public-content.review` |
| `/admin/corporate-site` | Corporate site content | `public-content.review` |
| `/admin/public-site-layout` | Public layout manager | `public-content.review` |
| `/account` | Account center | Existing account/session rules |

The current `/admin` overview reads `GET /api/admin/platform/overview` and displays nine platform-level counts. This is not DB01 Global enterprise intelligence. The domain inventory explicitly reports ownership unverified and DNS/TLS/hosting not observed; do not render these as healthy/failed live probes.

### 3.4 Finance and Public applications

Finance uses the existing Finance workspace contracts and host/application boundary. It must become a dedicated DB14/DB15 dashboard through API-owned read-only projections, not by copying calculations into Vue components.

The public corporate site is a published-content experience. Private dashboards, tenant data, shareholder records, internal KPIs and Admin controls must never be rendered on public routes.

## 4. Dashboard family rendering plan

The App consumes server-owned registry metadata and composition responses. It must not hardcode a second DB01–DB30 catalogue.

Required App building blocks:
- Dashboard directory/route and family metadata client.
- Shared dashboard page shell and responsive grid.
- Version-aware widget renderer with strict discriminated contracts.
- Widget loading, empty, unavailable, partial and forbidden states.
- Filter controls for authorized tenant/entity/date scopes.
- Drilldown links to existing domain routes.
- Role-personalized layout only where the server authorizes it.
- Amharic-first labels, English locale and Ethiopian-calendar date formatting.
- Clear sensitive state on identity/permission/tenant changes; abort stale requests.
- Keyboard, screen-reader and responsive browser coverage.

Unknown widget types, invalid schema versions, unavailable widgets with payload data and hidden-family metadata must be rejected or omitted safely.

## 5. App-specific implementation sequence

| Step | App work | Dependency |
|---|---|---|
| APP-A2.1 | Refresh all route files, route guards, shell navigation and page-to-API contracts at exact current main | Current main SHA above |
| APP-A2.2 | Reconcile route list with API route/policy inventory and all five build entry points | API A2 crosswalk |
| APP-A3.1 | Add dashboard directory route and server-registry client | API registry contract accepted |
| APP-A3.2 | Preserve existing Workspace launcher and Executive route; adapt DB02 only after API composition A4 | API DB02 exact-SHA contract |
| APP-A3.3 | Add platform Admin dashboard modules for registry, domains and authorized control-plane metrics | API platform endpoints and permission contracts |
| APP-A3.4 | Add domain dashboard shells/widgets incrementally | Domain API provider contracts |
| APP-A3.5 | Add department/team views | Approved organization ownership and scope |
| APP-A3.6 | Add Global dashboard shell last | Certified cross-domain API composition and KPI catalogue |
| APP-A4 | Verify all relevant routes, builds, browser flows, accessibility, authorization transitions and API/App exact-SHA pairs | Exact code SHA and Actions evidence |

## 6. Existing PR reconciliation

| PR | State | Evidence / action |
|---|---|---|
| #198 | Merged | Admin operations overview; exact head `f9b7c8b8e1a307ad0fa691ac6e1a6053a249af45`; five exact-head workflows succeeded |
| #202 | Merged | Admin task operations; exact head `e114b03deef56624113d88145d5160a9694e1d5e`; five workflows and all inspected job steps succeeded |
| #203 | Merged | Domain inventory UI; current main contains the page |
| #162 | Open/draft | Dashboard registry UI branch is 31 ahead / 1,153 behind current main; do not merge wholesale |
| #191 | Open/draft | Current head `8355cf5d521c759f39488dc01ab0440bf41d8557`; one commit ahead, but its diff adds a duplicate `admin/platforms` route already in current main; four workflows returned `action_required`; do not merge as-is |

### 6.1 Duplicate route blocker

Current main already contains one route named `admin-platform-applications` at `admin/platforms`. PR #191 adds a second identical path/name/component/permission. The branch must not be merged until the duplicate is removed and all current-head workflows produce real passing jobs.

## 7. Security and data-state requirements

- Frontend route visibility is UX only; API permission enforcement is mandatory.
- Never rely on a tenant ID or entity ID sent by the browser as authorization.
- Do not cache cross-user/private dashboard responses in shared browser or intermediary caches.
- Clear all sensitive values immediately when identity, role, permission or tenant context changes.
- Do not show a stale prior-tenant value while a new request is pending.
- Do not interpret forbidden, unavailable, not configured or stale as zero.
- Do not infer a domain's KPI from an adjacent API or route.
- Do not expose private dashboards through public-site rendering.
- Drilldowns must be independently authorized by their destination API.

## 8. A2 status

The dashboard route and PR inventory has been refreshed against App main `229e397e8a82814d8198c9226108b90e66b159ab`. The December 2 recursive manifest is not a current-main manifest. The full D01–D30 route/model/table/migration/permission crosswalk must be refreshed before A2 is closed.

No implementation PR is created or merged by this document. A3 begins only after the API-owned source crosswalk and exact contracts are accepted.

## 9. References

- App main: https://github.com/akefadaka-git/arna-app/commit/229e397e8a82814d8198c9226108b90e66b159ab
- API main: https://github.com/akefadaka-git/arna-api/commit/e8e4c4a68b3e67c9f4bf2dfb4bfdde214cc39f2f
- Canonical API master plan: https://github.com/akefadaka-git/arna-api/blob/docs/dashboard-a1-a2-master-plan-2026-12-12/docs/dashboard/ARNA-DASHBOARD-MASTER-IMPLEMENTATION-PLAN-001-v1.0.0.md
- API A1/A2 audit: https://github.com/akefadaka-git/arna-api/blob/docs/dashboard-a1-a2-master-plan-2026-12-12/docs/dashboard/ARNA-DASHBOARD-A1-A2-REPOSITORY-AUDIT-2026-12-12.md


## 10. Current-main recursive manifest refresh (December 12)

The App recursive Git tree was fetched from exact current main `229e397e8a82814d8198c9226108b90e66b159ab`; GitHub reports `truncated=false`, 803 entries and 630 blob objects. The complete path/object-SHA manifest is committed at `docs/dashboard/manifests/arna-app-main-229e397e8a82814d8198c9226108b90e66b159ab.tsv`.

The route/page source is concentrated in `src/router/routes-*.ts`, `src/router/pages/`, and feature-specific directories. This confirms the path manifest but does not yet constitute a complete route-guard, page-to-API, widget, and domain ownership crosswalk. A2 remains OPEN/PARTIAL until the API and App source evidence is reconciled together.


## 11. App route/page/API ownership crosswalk

Baseline: App 229e397e8a82814d8198c9226108b90e66b159ab.

| Scope | Route/page | API owner | Authorization | Dashboard status |
|---|---|---|---|---|
| Workspace landing | /dashboard -> DashboardView; /launcher -> LauncherRoute | Application launcher, not metrics API | app.app.access; feature permissions | Launcher only, not DB04 metrics or DB01. |
| Executive | /executive-overview -> ExecutiveOverviewView | executive-overview/api.ts -> GET /api/dashboard/v1/overview -> ExecutiveOverviewController | dashboard.executive.view, frozen audience, widget-level Finance/People checks | DB02 partial. |
| Task | /tasks -> TaskWorkspaceView; Admin /admin/tasks -> AdminTaskOperationsRoute | tasks/api.ts -> /api/tasks | task.view plus API write permissions, tenant membership | D08 partial. |
| Calendar | /calendar -> CalendarWorkspaceView; /appointments -> AppointmentWorkspaceView | calendar/api.ts and appointments/api.ts -> /api/calendar/* | calendar.view/create/update/reserve, tenant membership | DB30 partial. |
| Governance | governance bodies, meetings, attendance, proxies, elections and candidate cases | governance/api.ts plus attendance/election/proxy/settlement adapters | governance.*; Finance permissions for settlement; API authority checks | DB03/05/21/22 feature pages, no unified Board dashboard. |
| Shareholder workspace | shareholder list/detail/create/edit/classes | shareholders/api.ts -> /api/shareholders/* | shareholder.*, share_class.view and object policy | D10 pages; DB20 dashboard absent. |
| Shareholder portal | holdings, certificates, wallet, loans, candidacy, proxies | Shareholder, Wallet, Loan and Governance self-service APIs | app.portal.access; backend own/representative policies; route permission omitted where API uses OR policy | Cross-domain self-service, not Global dashboard. |
| Finance | independent Finance host, dashboard and workspace | finance/api.ts -> /api/finance/*; settlement adapter | app.finance.access, finance.* and entity policy | DB14/15 partial. |
| People | /people and /people/:publicId | people/api.ts -> /api/people/* | tenant membership; people.manage on protected mutations | D09 directory/profile only. |
| Files/Documents | /files, detail, public file share | files/api.ts -> /api/files/* and public share endpoints | file permissions, tenant/object policy, share-token validation | File UI; no Documents workflow UI/API. |
| Communications | announcements and notifications | communications/api.ts, notifications/api.ts | tenant member; distinct announcement manage/approve/publish checks | D21 partial. |
| Admin platform | /admin, /admin/platforms, /admin/domains, /admin/audit-security | platform overview, app registry, domain inventory, audit/security endpoints | app.admin.access and page-level platform/audit/security permissions; platform overview platform-scoped | DB08/09 partial. |
| Public corporate site | public-site/public-content routes | public content/layout APIs | public reads; Admin CMS writes require public-content.review | Public publishing, not private dashboard. |

Route composition uses routes-base.ts, one authenticated scope tree (workspace/portal/Admin/Finance), then catch-all. Scope roots enforce application access; child routes add confirmed page permissions. Vue guards are UX only; API middleware/policies/tenant/entity/object checks remain authoritative. No /dashboards route exists. Organization & Structure has API/model evidence but no App management route and remains unassigned.

Exact App source owners: src/router/routes-workspace.ts, routes-admin.ts, routes-finance.ts, routes-portal.ts, routes-base.ts, guards.ts; feature API modules under src/features for executive-overview, tasks, calendar, appointments, governance, shareholders, wallet, loans, people, files, communications, notifications and finance.
