# ARNA NEXUS AppShell — A2 Current Main Audit (2026-12-13)

- Status: Read-only source and visual reconciliation
- Repository: `akefadaka-git/arna-app`
- Branch audited: `main`
- Exact current-main SHA: `c96a8f1c488a4971c7249f5f120bd8fd4abd8823`
- Previous visual/source audit SHA: `229e397e8a82814d8198c9226108b90e66b159ab`
- Design authority: `docs/ARNA_DESIGN_SPEC_V2.0_LIGHT_FUSION.md`
- No application source files changed during this audit.

## 1. Executive result

The AppShell architecture is mature and should be preserved. The visual review demonstrates consistent Light Fusion identity, responsive composition and bilingual rendering. The main improvement opportunities are header density, tablet navigation efficiency, launcher desktop balance, notification refresh lifecycle and integration of existing visual primitives.

The 14 commits between the visual source SHA and current main modify only three workflow files:
- `.github/workflows/exact-sha-pr-ci.yml` (added)
- `.github/workflows/frontend-ci.yml` (modified)
- `.github/workflows/ops-rebase-admin-stack.yml` (added)

The compare result is `ahead`, 14 commits, 0 behind. No AppShell or application source files changed in that interval. Thus the 229e source screenshots remain representative of current AppShell source at c96a8f1, while the newer SHA has its own CI failure documented below.

## 2. Visual artifact inventory and inspection

Source visual SHA: `229e397e8a82814d8198c9226108b90e66b159ab`

Workflow: [Frontend verification run 49010616026](https://github.com/akefadaka-git/arna-app/actions/runs/49010616026)

Artifact:
- Name: `arna-visual-review-229e397e8a82814d8198c9226108b90e66b159ab`
- Artifact ID: `16631169963`
- Size: 3.99 MB
- SHA-256: `68e80cd9301417f9ac47abae0a0f4b58e9a466fbf6ca53ce7319de738c357455`
- Created 2026-12-12; listed expiry 2026-12-26.

Inspected 30 PNG screenshots:
- Four authenticated host shell families: Workspace, Administration, Finance and Shareholder Portal at 1440, 768 and 390px.
- Launcher mounted inside AppShell in Amharic and English at desktop, tablet and mobile.
- Standalone launcher grid in Amharic and English at desktop, tablet and mobile.
- Visual-library render family across mobile, tablet and desktop in both languages.

The four host screenshots use mounted-route test content. They validate shell composition and responsiveness, not every live dashboard or domain page. The archive does not establish an open mobile-drawer screenshot state.

### Visual findings

**Desktop (1440px)**
- Consistent ARNA brand, warm ivory surfaces, corporate blue, antique-gold accent and restrained geometric treatment.
- Header composition spans multiple rows and consumes notable vertical space.
- Sidebar and footer preserve platform context.
- Launcher categories work, but the desktop card field is left-weighted and underuses available content width.

**Tablet (768px)**
- Persistent sidebar remains approximately 208px wide and retains labels.
- Header remains multi-row.
- Sidebar consumes a material portion of available width.
- Compact mode is a potential improvement, but the current component's collapsed behavior is not a complete accessible icon-rail solution.

**Mobile (390px)**
- Persistent sidebar is removed and mobile menu toggle is shown.
- Brand, company identity, search/tagline and breadcrumb regions remain visible.
- Launcher tiles stack vertically and remain readable.
- Open drawer behavior is not represented in this screenshot set.

**Overall**
- Light Fusion identity: strong.
- Responsive shell: good.
- Bilingual rendering: good.
- Header density: improvement opportunity.
- Tablet space efficiency: improvement opportunity.
- Launcher desktop balance: improvement opportunity.
- Graphic sophistication: existing primitives are available but not fully expressed in shell chrome.
- Futuristic identity: moderate; improve through composition, layering and interaction, not a new theme.

## 3. AppShell family inventory

39 files across these families:
AppShell; AppHeader; AppHeaderNavigation; AppSidebar; AppMobileDrawer; AppFooter; AranaBrand; AranaFooterContent; CalendarContext; CalendarPreferenceControl; LanguageSelector; LauncherGrid; LauncherTile; MaintenanceBanner; NotificationsBell; PageTitle; SkipToContent; TenantSwitcher; UserMenu; AbstractBackground; PlatformAccessLinks; barrel export.

External dependencies and contracts include:
- tenant, launcher and locale stores;
- launcher service and locale API;
- notifications feature/API/store;
- shell route labels;
- BaseButton and BaseIcon;
- Vue, Vue Router and Pinia;
- authentication/permission helpers.

## 4. Component contracts

### 4.1 AppShell
Source: [AppShell.vue at visual source SHA](https://github.com/akefadaka-git/arna-app/blob/229e397e8a82814d8198c9226108b90e66b159ab/src/layouts/AppShell/AppShell.vue)

- Composition root for header, sidebar, mobile drawer, footer, launcher and notifications.
- Consumer supplies navigation items, user-menu items and localization labels.
- Brand/identity and other regions retain slots.
- Owns notification-center and mobile-drawer open state.
- Uses tenant and locale stores and existing feature services.
- Tenant cache invalidation is coordinated through bootstrap/store lifecycle; do not relocate authorization or data policy into presentational components.

**Documentation discrepancy:** AppShell documentation describes header sticky behavior as default, but AppHeader's default is `sticky: false`, AppShell does not pass `sticky`, and the browser contract asserts the header is not sticky. Actual runtime behavior is non-sticky. Correct documentation, not runtime behavior, unless a separate design decision is approved.

### 4.2 AppHeader
Source: [AppHeader.vue](https://github.com/akefadaka-git/arna-app/blob/229e397e8a82814d8198c9226108b90e66b159ab/src/layouts/AppShell/AppHeader/AppHeader.vue)

- Props: `sticky`, `mobileMenuLabel`.
- Event: `open-mobile-menu`.
- Slots: `brand`, `identity`, `tagline`, `nav`, `actions`, `mobile-menu-trigger`.
- Depends on Vue, BaseButton and BaseIcon.
- Layout-frame responsibility only; no store or route ownership.

NEXUS must preserve all props, event and slots. Refine hierarchy and density without removing company identity, search, breadcrumbs or global actions.

### 4.3 AppSidebar
Source: [AppSidebar.vue](https://github.com/akefadaka-git/arna-app/blob/229e397e8a82814d8198c9226108b90e66b159ab/src/layouts/AppShell/AppSidebar/AppSidebar.vue)

- Props: `items`, `labels`, optional `collapsed`.
- Navigation model: `NavLeaf`, `NavGroup`, `NavItem`.
- Vue Router route-aware active state.
- Uses auth store and permission/role helpers.
- Filters navigation by permissions and roles; supports grouped navigation and local expansion.

AppShell does not currently pass `collapsed`. Existing collapsed behavior suppresses group children and disables normal group expansion. Do not simply enable it for tablet. A future compact rail requires explicit accessible group interaction, labels/tooltips, focus management and keyboard behavior.

### 4.4 AppMobileDrawer
Source: AppMobileDrawer component family.

- Controlled `open` prop and `update:open` event.
- Native dialog modal behavior.
- Reuses AppSidebar and receives the same navigation tree.
- Slot available for mobile-only controls.

Breakpoint contract: below 640px uses drawer; 640px and above uses persistent sidebar. Include open-drawer screenshot and keyboard/modal regression in future A4 evidence.

### 4.5 Launcher
Sources:
- [LauncherGrid.vue](https://github.com/akefadaka-git/arna-app/blob/229e397e8a82814d8198c9226108b90e66b159ab/src/layouts/AppShell/LauncherGrid/LauncherGrid.vue)
- [LauncherTile.vue](https://github.com/akefadaka-git/arna-app/blob/229e397e8a82814d8198c9226108b90e66b159ab/src/layouts/AppShell/LauncherTile/LauncherTile.vue)
- [launcher store](https://github.com/akefadaka-git/arna-app/blob/229e397e8a82814d8198c9226108b90e66b159ab/src/stores/launcher.ts)
- [launcher service](https://github.com/akefadaka-git/arna-app/blob/229e397e8a82814d8198c9226108b90e66b159ab/src/features/launcher/service.ts)

Responsibilities:
- LauncherRoute wires fetch state and route lifecycle.
- LauncherGrid handles loading, error, empty, search, categories and grouping.
- LauncherTile renders bilingual identity, availability and destination.
- Pinia store owns accessible application cache and five-minute TTL.
- Service owns API fetch and stale-session response protection.

Current behavior includes API order preservation, search across slug/name/description/domain, category grouping, bilingual labels, loading/error/empty/no-results states and `is_active`/`is_frontend_ready` availability checks. The backend remains authoritative for accessible applications. Public Website remains excluded from authenticated launcher tiles.

**Potential duplicate request:** AppShell and LauncherRoute each call `useLauncherFetchState().ensureLoaded()`. Each composable call creates independent refs; the store is shared, but the service has no shared in-flight promise. A cold launcher mount may issue duplicate GET requests before the first response populates the store. Treat as a risk to reproduce and test, not as a confirmed production incident. Deduplicate at the service/store boundary.

**Comment mismatch:** LauncherRoute's historical comment describes 404-as-empty while the current service treats 404 as a visible error. Preserve the safer visible-error behavior and update the stale comment.

### 4.6 Notifications
Sources:
- [NotificationsBell.vue](https://github.com/akefadaka-git/arna-app/blob/229e397e8a82814d8198c9226108b90e66b159ab/src/layouts/AppShell/NotificationsBell/NotificationsBell.vue)
- [NotificationsCenter.vue](https://github.com/akefadaka-git/arna-app/blob/229e397e8a82814d8198c9226108b90e66b159ab/src/features/notifications/NotificationsCenter.vue)
- [notifications API](https://github.com/akefadaka-git/arna-app/blob/229e397e8a82814d8198c9226108b90e66b159ab/src/features/notifications/api.ts)
- [notifications store](https://github.com/akefadaka-git/arna-app/blob/229e397e8a82814d8198c9226108b90e66b159ab/src/stores/notifications.ts)

Current chain:
AppShell owns center open state; NotificationsBell shows unread count/badge; NotificationsCenter owns inbox interactions; API adapter handles inbox/unread/read actions; Pinia store owns tenant-scoped in-memory state with 60-second cache TTL.

API capabilities include fetch inbox, unread count, mark one read and mark all read. Resource navigation is constrained to known internal routes and validated identifiers; do not introduce arbitrary API-provided URL navigation.

**Refresh gap:** Bell fetches unread count on mount but has no tenant-change watcher or periodic refresh. Bootstrap clears notification store on tenant changes. Center refreshes when opened and watches tenant/locale while open. If center is closed during tenant switch, bell may remain at zero until center is opened and refreshed. Implement tenant-aware count refresh and bounded refresh policy while preserving tenant isolation.

## 5. Current-main CI evidence and blocker

Current main SHA: `c96a8f1c488a4971c7249f5f120bd8fd4abd8823`.

Frontend verification:
[Run 49045087702](https://github.com/akefadaka-git/arna-app/actions/runs/49045087702)

- Job: `type-check-and-build`
- Job ID: `150860416365`
- Conclusion: failure.
- All five builds completed before the failing contract command.
- Failure: workflow executes `npm run test:admin-integration-center-contract`, but package.json has no script with that name (`npm error Missing script`).
- Subsequent Chromium, host browser, accessibility and visual steps were skipped.
- This is a current-main CI workflow/script-contract blocker, not evidence of an AppShell source regression.
- Do not report the newer SHA as fully CI-verified.

The prior visual-source SHA run:
[Run 49010616026](https://github.com/akefadaka-git/arna-app/actions/runs/49010616026)
completed successfully with 61/61 steps, including type-check/build, responsive shell, launcher, accessibility, reduced-motion, forced-colors and visual artifact generation. This is valid evidence for SHA `229e397e8a82814d8198c9226108b90e66b159ab` only.

A separate main workflow run `49045087825` ("Rebuild stacked Admin branches") also concluded failure; it is outside the AppShell visual contract and must be inspected in its own operational workstream.

## 6. Existing responsive and accessibility test baseline

Browser/contract coverage at the previous visual source SHA includes:
- AppShell widths: 320, 360, 390, 768, 1024, 1280, 1440px.
- Launcher grid widths include 640px.
- Authenticated hosts: Workspace, Administration, Finance, Shareholder Portal.
- Launcher bilingual browser coverage.
- Accessibility scan for serious/critical findings.
- Reduced-motion and forced-colors behavior.
- Notifications locale/security contract.
- Header breadcrumb and accessible route-search contract.
- Launcher responsive and interaction contracts.

Current-main run failed before the later browser stages, so these checks must be rerun at an exact current/new implementation SHA.

## 7. Findings and priorities

| Priority | Finding | Required treatment |
|---|---|---|
| P0 | Current main CI references missing npm script | Reconcile test script/workflow contract before using CI as a gate |
| P1 | Notification unread count may stale after tenant switch | Add tenant-aware refresh and lifecycle tests |
| P1 | Potential duplicate cold-start launcher requests | Reproduce, then deduplicate shared fetch |
| P1 | Header vertical density | Refine while preserving public component contract |
| P1 | Tablet sidebar width and labels | Design accessible compact mode; don't activate current collapsed prop blindly |
| P1 | Launcher desktop content balance | Improve responsive composition without changing data/access rules |
| P2 | Header sticky documentation mismatch | Correct documentation |
| P2 | Launcher 404 comment mismatch | Correct documentation; retain visible error semantics |
| P2 | Open mobile drawer screenshot missing | Add visual acceptance state |
| P2 | Existing visual primitives not fully expressed in shell | Integrate selectively under Light Fusion tokens |

## 8. A2 closure statement

The requested visual artifact retrieval, screenshot inspection, component-level dependency reconciliation and contract review are complete. The source comparison establishes that AppShell code did not change between the screenshot SHA and current main.

A2 is closed as a read-only assessment with the following caveat: current main SHA `c96a8f1c488a4971c7249f5f120bd8fd4abd8823` is not fully CI-green because the frontend workflow invokes a missing npm script. The previous SHA's green CI must not be substituted for current-main evidence.

Recommended next sequence:
1. Repair and verify the current-main CI script/workflow contract on a dedicated exact-SHA branch.
2. Start NEXUS A3.1 token/graphic foundation only after current-main baseline is reconciled.
3. Proceed sequentially through header, navigation, launcher, notifications, shared AI/context and visual integration.
4. Keep merge and production deployment behind separate authorization gates.
