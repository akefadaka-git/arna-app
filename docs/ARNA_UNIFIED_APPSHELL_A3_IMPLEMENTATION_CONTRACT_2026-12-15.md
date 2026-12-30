# ARNA Unified AppShell — A3 implementation contract

- **Document ID:** ARNA-UNIFIED-SHELL-A3-001
- **Version:** 1.0
- **Status:** OWNER-DIRECTED IMPLEMENTATION BASELINE
- **Date:** 2026-12-15
- **Repository:** `akefadaka-git/arna-app`
- **Base SHA:** `89d8c95b6d3c63196fab5214d74e8e797112f757`
- **Governing visual authority:** `docs/ARNA_DESIGN_SPEC_V2.0_LIGHT_FUSION.md`
- **Existing A2 inputs:** `docs/ARNA_APPSHELL_A2_DESIGN_FREEZE_2026-12-14.md`, `docs/ARNA_APPSHELL_A2_FIVE_APPLICATION_AUDIT_2026-12-14.md`
- **Scope:** Workspace, Shareholder Portal, Administration, Finance and Public Corporate Website.

## 1. Owner direction and precedence

The owner has directed that the Public AppShell follow the same structural architecture as the authenticated AppShell, and that every ARNA shell use shared components, enhanced ARNA brand identity, consistent layouts, advanced capabilities and the same navigation/interaction language.

This directive amends the earlier A2 distinction that treated PublicSiteLayout as a wholly separate shell structure. It does **not** remove the public/authenticated security boundary.

Precedence remains:
1. Owner-approved product and brand decisions.
2. Frozen Light Fusion v2.0 identity and canonical semantic token source.
3. Existing authentication, authorization, tenant, route, CMS and application boundary contracts.
4. This A3 owner-directed parity amendment for shell structure and shared component behavior.
5. A3 implementation details, which may not silently weaken any higher authority.

## 2. Core architectural decision

**One ARNA shell architecture; two security contexts; five application experiences.**

All five experiences share a common shell composition contract and the same reusable shell primitives. The four authenticated applications continue to use the authenticated AppShell and their existing independent route trees/build outputs. The public website uses the same structural shell frame and shared visual/navigation components with an anonymous public configuration.

The public shell is not to import authenticated session bootstrap, auth/tenant stores, private route trees, the authenticated launcher catalogue, or private notification/account controls.

### 2.1 Canonical shell structure

Every shell follows this semantic order and composition:

1. Skip-to-content link.
2. Optional announcement/maintenance/status banner.
3. Shared header frame:
   - approved ARNA brand lockup;
   - experience/application identity;
   - primary navigation/search region;
   - contextual breadcrumbs where applicable;
   - utility/action region appropriate to the security context.
4. Shared responsive navigation behavior:
   - persistent desktop/tablet sidebar where configured;
   - mobile navigation drawer using the same navigation model;
   - active route, group disclosure, focus and keyboard conventions.
5. Main content region:
   - optional contextual/page header;
   - route/page content;
   - optional contextual panels and approved dynamic page sections.
6. Shared footer frame and brand/legal metadata.
7. Shared overlay/portal conventions for dialogs, menus, drawers and command search.

The public shell may omit authenticated-only controls and may use a public content-first composition, but must retain the same header/body/sidebar/main/footer hierarchy, responsive breakpoints, component contracts and visual rhythm.

### 2.2 Shared component strategy

Create or extend reusable, typed components rather than duplicating styles and markup in public/authenticated files. The implementation should converge on:

- a common shell frame/layout primitive;
- a common header frame;
- a common brand lockup and identity block;
- shared navigation item/group models and navigation rendering;
- shared sidebar and mobile-drawer presentation patterns;
- shared breadcrumb and command-search presentation primitives;
- shared footer frame and footer content patterns;
- shared responsive, focus, overlay and interaction utilities.

Existing `AppHeader`, `AppSidebar`, `AppMobileDrawer`, `AppFooter`, `AranaBrand`, `AppHeaderNavigation` and base/composite components are preferred extension points. Do not create duplicate command palettes, duplicate token namespaces or parallel generic component libraries. Reuse must not introduce authenticated dependencies into the public bundle.

### 2.3 Typed navigation contract

The shared navigation presentation model must support:
- stable item/group identifiers;
- Amharic and English labels;
- optional icon and descriptive text;
- internal route or validated external destination;
- active/current state;
- optional children and disclosure;
- visibility supplied by the owning context;
- optional badge/status metadata where source-backed;
- accessible name and keyboard semantics.

Authorization and destination policy are resolved by the owning context before rendering:
- Authenticated navigation is filtered using existing API/permission-derived contracts. Backend authorization remains authoritative.
- Public navigation is sourced from published public configuration and public route policy. Authenticated hosts, API hosts, private routes and unsafe schemes are rejected.
- Shared components render the supplied model; they do not infer permissions or grant access.

The desktop sidebar, mobile drawer, header navigation and breadcrumbs must derive from compatible route/navigation definitions. Do not maintain separate hand-authored mobile and desktop navigation trees.

## 3. Brand identity and Light Fusion

- Preserve the approved emblem and canonical `public/logo.png` and `public/favicon.png`.
- Preserve the distinction between **Maale Arna Share Company** (corporate identity) and **Maale Arna Smart System / ARNA / ዓርና** (product identity).
- Keep the motto: **One platform · One design language · All experiences**.
- Keep Light Fusion as the only theme; no dark/system theme selector.
- Use only canonical `--arna-*` semantic tokens for visual values.
- Use Noto Sans Ethiopic for Amharic and Inter for English.
- Apply the same logo sizing, clear-space, lockup hierarchy, typography, icon family, border/elevation, focus, motion and responsive behavior across all shells.
- Improve the brand lockup with responsive product/company identity and application context; never stretch, redraw or substitute the approved emblem.
- Avoid excessive gradients, generic glassmorphism, decorative motion and visual clutter.

## 4. Shared layout and navigation behavior

### Header
- Use one shared responsive header component/frame.
- Preserve the existing authenticated three-region/compact-header direction and command-search behavior where validated.
- Public header uses the same structure and spacing, with public navigation and public-safe actions only.
- Keep brand and experience identity visible at narrow widths without overlap or clipping.
- Breadcrumbs are contextual and may be omitted on public landing pages where they add no value.
- Sticky behavior is configurable only through validated layout configuration and must respect focus/skip-link stacking.

### Sidebar and mobile navigation
- Use the same navigation visual language, active indicator, group disclosure, spacing, icon sizing, focus ring and hit-area standards.
- Desktop/tablet sidebar may be collapsible where appropriate.
- Public sidebar groups come from published public navigation configuration.
- Mobile navigation uses the same item model and disclosure semantics as desktop.
- Drawer requirements include open/close, Escape, backdrop/outside interaction, route-change dismissal, focus management/restoration, scroll locking and reduced-motion behavior.
- External public links must be clearly distinguished and safely opened; internal routes remain router-managed.

### Footer
- Use the shared footer frame, grid rhythm, typography, responsive stacking and divider treatment.
- Public footer retains CMS-managed public links, legal/verification links, social links and public corporate copyright.
- Authenticated footer retains approved platform links and authenticated support/corporate content.
- Do not expose private platform destinations in the public footer.

### Page layout
- Share content container, spacing, responsive grid, page-title, contextual panel and empty/loading/error state primitives.
- Allow application-specific page composition and information density.
- Public CMS component rendering remains schema-validated and content-publication-aware.
- Dynamic layout configuration must validate, version, cache and safely fall back to the built-in shell.

## 5. Advanced experience capabilities

Implement only when supported by existing data contracts and with explicit authorization boundaries.

1. **Unified navigation and command search:** preserve the existing native-dialog command search, keyboard controls, focus restoration and validated destinations. Authenticated search may include API-authorized applications; public search may include only public pages/content.
2. **Application launcher:** authenticated-only; API catalogue remains authoritative, tenant/user changes invalidate stale results.
3. **Contextual actions:** route- and role-aware quick actions; backend remains the authorization authority.
4. **Personalized workspace:** saved layouts, widget visibility/order and density preferences where supported. Preferences never change permissions.
5. **Activity and notifications:** authenticated-only, tenant-scoped and source-backed; explicit loading/empty/error/unread states.
6. **ARNA AI entry point:** shared visual identity and contextual placement may be prepared, but live AI actions require a separate API/privacy/security review. No invented answers or unauthorized context.
7. **Public discovery:** public content search, language-aware navigation, SEO metadata, accessible content sections and CMS-driven layouts.
8. **Interaction quality:** skeletons, progress, empty states, inline validation, recoverable errors, undo where safe, consistent toast feedback and subtle state transitions.

No new API endpoints, database migrations, CMS publication, authentication changes or production data operations are implied by the shell UI work.

## 6. Public/authenticated security boundary

| Capability | Authenticated shells | Public shell |
|---|---|---|
| Session/account controls | Yes | Never |
| Tenant switcher | Where authorized | Never |
| Private launcher | API-authorized only | Never |
| Notifications/activity | Authorized API data | Never |
| Private command destinations | Authorized routes/catalogue | Never |
| Public CMS navigation | May link to public site under approved policy | Published public links only |
| Public content search | Optional public-only results | Public-only results |
| AI context | Current user/tenant/permissions | Anonymous/public context only |
| Public legal/verification | Public destinations | Yes |

Do not weaken CORS, SSO, route guards, tenant isolation, API authorization or public route boundaries to make the shells look or behave alike.

## 7. Implementation phases

### A3.1 — Shared shell architecture and component contracts
- Inventory current shell consumers and public/authenticated component dependencies.
- Define typed shared shell/navigation contracts.
- Extract shared structural frame and header/sidebar/footer primitives using existing components.
- Preserve all five independent app entries and route trees.
- Add component contract tests before migrating consumers.

### A3.2 — Public shell parity
- Migrate PublicSiteLayout to the common shell structure.
- Reuse shared header, brand, navigation, sidebar/mobile navigation, footer, page container and overlay primitives.
- Keep CMS/public route and locale lifecycle behavior.
- Preserve anonymous bundle/security isolation.
- Add public screenshots and browser coverage for home, CMS page, legal and verification routes.

### A3.3 — Authenticated shell refinement
- Reconcile and selectively integrate validated compact header, account identity/tenant card and command-search work.
- Keep all four authenticated hosts on the same AppShell component.
- Improve role/tenant-aware navigation density and contextual page layout.
- Add real route and mobile-drawer evidence for each host.

### A3.4 — Shared brand, layout and interaction adoption
- Apply the common brand lockup, page header, content grid, navigation, footer and state components across Workspace, Portal, Administration, Finance and Public.
- Retain domain-specific content and information hierarchy.
- Complete Amharic/English visual parity.

### A3.5 — Advanced features
- Add approved contextual actions, personalization and public discovery.
- Prepare consistent ARNA AI entry-point integration only after its separate security/API gate.
- Add observable loading/error/performance states.

### A4 — Exact-SHA evidence and independent review
- Assert exact checked-out SHA and base ancestry.
- Type-check and build all five outputs.
- Run focused component contracts, full frontend suite and all relevant workflows.
- Inspect every job, step, skip reason, log, JUnit and artifact.
- Capture all five experiences at 320, 360, 390, 640, 768, 1024, 1280 and 1440 px in Amharic and English where applicable.
- Include public and authenticated real-route screenshots, open/closed mobile navigation, open search, menus, overlays, loading, empty and error states.
- Run WCAG 2.2 AA automated checks and manual keyboard/assistive-technology review.
- Verify no public bundle/session leakage and no unauthorized destinations.
- Record Core Web Vitals from representative production-like runs.

### A5 — Deployment readiness
- Merge only after all required exact-SHA gates and independent review pass.
- Produce all five release outputs and verify their contents.
- Provide manual Plesk deployment and rollback instructions.
- Production deployment remains a separate owner-controlled action.

## 8. Verification matrix

| Dimension | Required evidence |
|---|---|
| Structure parity | Component/DOM contract confirms common header, body/sidebar/main/footer structure |
| Component reuse | Public and authenticated shells import the approved shared primitives |
| Brand | Correct approved logo, product/company identity and responsive lockup |
| Navigation parity | Same item model, active state, focus, disclosure and mobile drawer behavior |
| Public isolation | No auth store/bootstrap, tenant switcher, private launcher, private route or private notification import |
| Auth isolation | API/permission-derived visibility; no public policy used as an authorization substitute |
| Localization | Amharic/English parity, correct document language, no clipping or untranslated shell labels |
| Responsiveness | Eight required viewport widths; no horizontal overflow or clipped controls |
| Accessibility | WCAG 2.2 AA target, keyboard behavior, focus management, reduced motion and forced colors |
| Reliability | Race-safe locale/layout loading, robust CMS fallback, no uncaught runtime errors |
| Performance | Five output builds, bundle budgets and measured Core Web Vitals |
| Regression | Existing auth, SSO, tenant, CMS, legal, verification and app-specific contracts remain green |

## 9. Baseline and governance

- Current main baseline at A3 start: `89d8c95b6d3c63196fab5214d74e8e797112f757`.
- Branch: `feat/arna-unified-shell-parity-a3-20261215`.
- This work is isolated to `akefadaka-git/arna-app`.
- Existing open PRs #236, #238, #245 and #247 are reconciliation inputs; none is assumed merged or silently absorbed.
- Do not merge directly to main, force-update main, deploy, alter API/database/CMS production state or change unrelated projects.
- User preference: exact-SHA evidence, free GitHub Actions, concise progress report and explicit blockers/next step.

## 10. Definition of done

The programme is complete only when all five application experiences share the approved shell structure and reusable component contracts, the public shell remains anonymous and secure, navigation and interaction patterns are consistent, brand identity and Light Fusion are coherent, advanced features are source-backed and permission-safe, and A4 evidence passes on the exact candidate SHA.

A 10/10 score is awarded only after independent visual, functional, accessibility, security and performance acceptance. No provisional design estimate is a release certification.
