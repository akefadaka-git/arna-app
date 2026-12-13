# ARNA NEXUS AppShell — A3.2 AppHeader and Command Search Work Package

- **Status:** A3.2 work package prepared; implementation not started
- **Parent candidate:** PR #220 head `334ab13e44cbadc1d0efb19d67a6b17a52444554`
- **A3.1 baseline:** main `183c207e28d70434bc18cd9607575eb87dcb867b`
- **Design authority:** `docs/ARNA_DESIGN_SPEC_V2.0_LIGHT_FUSION.md`
- **Token authority:** `src/styles/tokens.css` (frozen Light Fusion v2.0.0)
- **Scope:** authenticated AppHeader frame, shell-owned header composition, existing AppHeaderNavigation search dialog, authorized launcher catalogue integration
- **Non-goals:** merge, deployment, backend permission changes, API contract changes, token changes, public-site header changes, new paid dependencies

## 1. A4 handoff from A3.1

PR #220's implementation diff is limited to four visual primitives, two test files, and four A3.1 audit/verification documents (11 files total; 211 additions, 8 deletions). The source changes do not alter AppShell public props/slots/events, routing, backend behavior, authentication, tenant authorization, or the public/authenticated boundary.

Exact-SHA evidence recorded on PR #220:
- Source candidate `507885f0e53a2d22808b0b6c907668ef7ffca08c`, push run [49048156542](https://github.com/akefadaka-git/arna-app/actions/runs/49048156542): success; four push-only checks were conditionally skipped.
- PR head `334ab13e44cbadc1d0efb19d67a6b17a52444554`, PR run [49048179210](https://github.com/akefadaka-git/arna-app/actions/runs/49048179210): success; all 62 steps passed, zero skipped; expected merge-checkout SHA `70db4e0551121c3f92a5b058d85068570d7ff814` matched.
- Security run [49048179190](https://github.com/akefadaka-git/arna-app/actions/runs/49048179190): success, 14 steps.
- Visual artifact [16648084197](https://api.github.com/repos/akefadaka-git/arna-app/actions/artifacts/16648084197): 30 PNGs, SHA-256 `a9cb8b84a0afe160b0206aeb407076697ce5bed1ae68b314abd1524f2c84ffe7`.
- Visual evidence includes Amharic/English library, launcher and authenticated shell renders at 390/768/1440px. Authenticated shell images use mounted-route fixtures, not production dashboard data; the open mobile drawer state is not represented.

### Independent A4 review disposition

**Conditional technical pass; do not merge yet.** The reviewed source changes are additive and appropriately scoped, and the available CI/visual evidence is strong. One non-runtime test-quality finding remains before an unconditional A4 approval:

- `tests/visual-foundation-token-contract.test.mjs` combines component-local custom-property declarations from all visual primitive files into one declaration set. This can let a local property declared in component A incorrectly satisfy a reference in component B. Refine the test to validate each component's references against the global token stylesheet plus declarations local to that same component. Add a regression fixture/assertion proving cross-component local declarations do not satisfy one another.

Documentation cleanup is also recommended: the A3.1 foundation audit and earlier verification records retain historical “in progress/pending” wording alongside the final passed status. Preserve history, but add a clear final status/closure note so readers do not mistake superseded intermediate text for current state.

No independent GitHub review submission is represented by this work package. PR #220 remains draft and unmerged pending the contract-test correction and its exact-SHA rerun.

## 2. Current AppHeader architecture

The A3.2 implementation must preserve the existing component ownership model:

- `AppHeader.vue` is a generic slot-based frame. It owns the banner landmark, brand/identity/tagline/nav/actions regions, mobile-menu trigger contract, and responsive layout. It does not own stores, route data, user identity, or navigation decisions.
- `AppShell.vue` owns composition and shell state: it supplies the brand, company identity, motto, route-aware navigation/search, notifications, locale selector, tenant switcher, and user menu.
- `AppHeaderNavigation.vue` already provides a native-dialog navigation search experience, localized labels, a `Ctrl/Cmd+K` global shortcut, keyboard handling, result selection, and focus restoration. Do not build a second competing command palette.
- `LauncherGrid.vue` provides a separate launcher-page search and category filter. Its search is local to the launcher grid and should remain independent from the header dialog's input state.
- `GET /api/launcher` and the tenant-scoped launcher store are the authority for cross-application availability. The client must not infer or manufacture access.

Current composition has a multi-row identity/header treatment and the header search indexes the navigation tree passed to AppHeaderNavigation. The frozen design specification calls for route-aware breadcrumbs and permission-aware global search, including Ctrl+K. A3.2 closes that experience gap while improving header hierarchy and density without changing the ownership boundaries.

## 3. A3.2 objectives

1. Improve AppHeader hierarchy and reduce unnecessary vertical density at desktop, tablet, and mobile widths.
2. Preserve the approved Light Fusion identity, company/product distinction, brand lockup, Amharic motto, and readable spacing.
3. Retain all existing actions and their accessible names: notifications, language, calendar preference where currently composed, tenant switcher, user/account menu, and mobile navigation.
4. Evolve the existing AppHeaderNavigation dialog into the single authenticated command/search surface.
5. Expand search from navigation-only destinations to a unified, typed, permission-safe index of:
   - currently available internal navigation destinations;
   - currently authorized and frontend-ready platform applications from the launcher API;
   - explicitly registered safe commands only if a later acceptance-approved command registry is introduced.
6. Keep route navigation, cross-host application launch, and future state-changing commands as distinct result/action types with distinct handling.
7. Preserve public website anonymity and exclude public-site navigation from the authenticated command surface.

## 4. Header implementation boundaries

### AppHeader frame
- Keep AppHeader slot-based; do not add store or router imports.
- Preserve existing props/events unless a concrete compatibility requirement is demonstrated.
- Recompose its CSS grid/flex hierarchy using existing semantic tokens only.
- Keep the current sticky default/behavior unchanged unless a separately reviewed requirement and visual fixture prove otherwise.
- Do not adopt inert target shell-dimension tokens in this work package.
- Preserve visible mobile menu access and native-dialog drawer behavior.
- Avoid clipping long Amharic/English labels, tenant names, and action controls; horizontal overflow must be intentional and keyboard/touch reachable where applicable.
- Do not remove brand identity or important controls merely to reduce height. Compact/condense by hierarchy, spacing, and responsive placement.

### AppShell composition
- Keep tenant, locale, notifications, and user-menu state in their existing stores/services.
- Keep all authorized platform links derived from the authenticated launcher API.
- Do not hardcode app destinations in header/user-menu configuration.
- Do not move authorization into the UI; visibility filtering is not a security boundary.
- Preserve focus return when closing overlays and when route navigation completes.

## 5. Unified command/search contract

### Search result model
Introduce a discriminated, typed result model (or an equivalent exhaustive type-safe representation) with at least:
- `route`: an internal route name/path that is present in the current authorized navigation model;
- `application`: a platform application returned by the current tenant's authenticated launcher catalogue and validated by the existing platform-link destination policy;
- `command`: deferred/opt-in registry entry, only for explicitly registered actions with their own permission and execution contract.

Each result must provide stable identity, localized primary/secondary labels, result category, and an action target. Do not accept arbitrary URL strings from search text or API fields as executable navigation.

### Index construction and filtering
- Build the route index from the current `navItems` tree after the same permission/role filtering used by the shell navigation.
- Build the application index only from the current authenticated launcher store snapshot; include only API-authorized, active, frontend-ready entries.
- Reuse existing bilingual label resolution and current locale; do not duplicate or fork the label catalog.
- Exclude public website and API hosts. Do not expose inaccessible Admin, Finance, Workspace, or Portal entries.
- Recompute or invalidate results on tenant switch, logout/user change, permission snapshot change, and locale change. Discard stale asynchronous results.
- Search should match localized labels and approved descriptive metadata; avoid exposing hidden route identifiers or internal permission names as user-facing snippets.
- Empty, no-results, loading, and error states must be explicit and localized. A failed launcher refresh must not be presented as an empty successful catalogue.

### Keyboard and dialog behavior
- Preserve `Ctrl+K` and `Cmd+K`; do not intercept when the user is composing text (IME), the event is already prevented, or a browser/editor context should retain the shortcut.
- Native dialog Escape/cancel closes the dialog and restores focus to the invoking search trigger.
- ArrowUp/ArrowDown move the active result; Home/End behavior may be added if consistent with the component's listbox model.
- Enter activates only the active, currently valid result.
- Tab order remains predictable; no keyboard trap; dialog has a visible title and labelled input/results.
- Announce result count/state changes appropriately without flooding screen readers.
- Do not use positive tabindex values.
- Support touch, pointer, and screen-reader operation without relying on keyboard shortcuts.

### Command execution boundary
A3.2's default acceptance scope is navigation/search, not arbitrary operations. Do not add state-changing commands (approve, pay, delete, create, submit, change tenant, etc.) merely because the surface is called a command palette. If commands are proposed, require a separate typed registry, explicit permission check, confirmation semantics for consequential actions, server-side authorization, audit expectations, and focused tests before implementation.

## 6. Focused test and visual fixture plan

### Unit/contract tests
- Result model is exhaustive and rejects unknown result kinds.
- Route results originate only from the currently supplied navigation tree.
- Application results originate only from the authorized launcher store snapshot.
- Public/API hosts and arbitrary external URLs are rejected.
- Tenant/user/permission changes invalidate stale results.
- Locale changes update labels without stale mixed-language output.
- Search normalization handles Amharic and English input without mutating source labels.
- No-results/loading/error states remain distinguishable.
- Shortcut handling preserves IME composition and editable-control/browser contexts.
- Escape closes and restores focus; arrow keys and Enter select only the active valid result.
- Existing launcher-grid search/category behavior remains unchanged.

### Browser and accessibility tests
- AppHeader and command dialog at 320, 360, 390, 640, 768, 1024, 1280, and 1440px.
- Amharic and English; long company/tenant names; zoom/text scaling; narrow viewport overflow.
- Open/closed dialog; keyboard-only flow; touch/pointer; screen-reader accessible names and announcements.
- WCAG 2.2 AA serious/critical axe scan; visible focus; reduced motion; forced colors.
- Drawer open state included in visual artifacts at mobile widths.
- All five builds remain intact; public website browser checks prove no authenticated search or platform links are rendered.

### Performance and resilience
- Search index derivation is bounded and memoized where useful; avoid a second network fetch for the same launcher snapshot.
- Do not introduce a paid search service, telemetry service, or runtime dependency.
- Large route trees must not block input; measure local filtering and keep keyboard response immediate.
- Launcher API failure must preserve route search while showing a distinct application-catalogue error state.

## 7. A3.2 implementation sequence

1. **A3.2.0 — Contract freeze:** record the result type, source-of-truth boundaries, keyboard behavior, and explicit non-goals.
2. **A3.2.1 — Header visual refinement:** revise only frame/composition layout and token consumption; add focused CSS/contract tests and mobile drawer fixtures.
3. **A3.2.2 — Unified search index:** add typed route/application result projection using current authorized shell inputs and launcher snapshot; no new endpoint.
4. **A3.2.3 — Dialog interaction:** refine result grouping, localized state, keyboard navigation, focus handling, and accessible announcements.
5. **A3.2.4 — Cross-host/security regression:** tenant/user/permission invalidation, allowed-host checks, public-boundary assertions, and failure isolation.
6. **A4 — Exact-SHA verification:** type-check, all five builds, full relevant contract/browser tests, responsive screenshots, WCAG 2.2 AA, reduced-motion/forced-colors, artifact hashes, skipped-step inspection, and checked-out SHA assertion.
7. **Independent review:** review source diff, command permission model, visual artifacts, and exact-SHA evidence before merge consideration.

## 8. Acceptance gates

A3.2 is complete only when:
- Header hierarchy is measurably less vertically wasteful without loss of controls or identity.
- No header overflow/clipping occurs at required widths or with long bilingual labels.
- Existing AppHeader slot/prop/event contracts remain compatible.
- Exactly one authenticated search dialog exists; Ctrl/Cmd+K opens it from supported contexts.
- Route and application results are distinct and sourced from their respective authoritative inputs.
- Search never reveals unauthorized destinations or public authenticated shortcuts.
- Tenant/user/permission changes cannot leave stale application results.
- Keyboard, focus restoration, screen-reader announcements, reduced-motion, and forced-colors pass.
- The mobile open-drawer state is included in visual evidence.
- All five application builds and required CI gates pass on the exact candidate SHA.
- No merge, deployment, production migration, or backend permission change is implied.

## 9. Immediate next steps

1. Correct the A3.1 token-contract test's component-local declaration scope and add a regression test; rerun the full PR-event workflow on a fresh exact SHA.
2. Resolve the A4 review gate for PR #220 without merging it.
3. Begin A3.2.0 contract freeze and implementation on a branch based on the reviewed A3.1 candidate (or its corrected successor), not on an unrelated main snapshot.
4. Keep this work package documentation-only until the A3.1 review gate is closed.

