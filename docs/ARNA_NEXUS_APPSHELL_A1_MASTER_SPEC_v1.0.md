# ARNA NEXUS AppShell — A1 Master Specification v1.0

- Status: A1 design specification, proposed freeze
- Date: 2026-12-13
- Repository: `akefadaka-git/arna-app`
- Baseline main SHA: `c96a8f1c488a4971c7249f5f120bd8fd4abd8823`
- Source visual baseline SHA: `229e397e8a82814d8198c9226108b90e66b159ab`
- Product: Maale Arna Smart System (ARNA / ዓርና)
- Design authority: `docs/ARNA_DESIGN_SPEC_V2.0_LIGHT_FUSION.md`

## 1. Purpose and governing decision

ARNA NEXUS is a controlled visual and interaction evolution of the existing ARNA platform shell. It is not a replacement shell, a parallel design system, a new brand, or a second theme.

The current ARNA architecture and Light Fusion design language remain authoritative. NEXUS improves the clarity, density, responsiveness, graphic sophistication and intelligence of the existing shared experience while preserving its established component contracts and security boundaries.

**Design principle:** One platform · One design language · All experiences.

## 2. Non-negotiable constraints

1. Preserve the existing interconnected specialized-app architecture and shared platform foundation.
2. Preserve the central ARNA ONE launcher and independent application access.
3. Preserve one universal ARNA AI direction; do not create competing app-specific AI identities.
4. Preserve the hybrid distribution model: public experiences remain anonymous; Administration and Finance remain private authenticated applications.
5. Preserve the five application experiences: Workspace, Administration, Public Website, Finance and Shareholder Portal.
6. Preserve the Light Fusion visual authority: warm ivory, corporate blue, antique gold, restrained architectural geometry, readable typography and deliberate whitespace.
7. Do not introduce a dark theme, competing palette, parallel NEXUS token namespace, replacement logo, or unapproved brand treatment.
8. Do not expose authenticated platform links in public navigation or public content.
9. Do not weaken server-side authorization, tenant isolation, role/permission checks, session handling, or route guards for visual convenience.
10. Preserve existing public-site separation and authenticated application boundaries.
11. Respect reduced-motion, keyboard, screen-reader, forced-colors and WCAG 2.2 AA requirements.
12. Use existing dependencies and visual primitives where practical. No paid UI, animation, icon, analytics or design-service dependency.
13. No production deployment or merge is implied by this specification.

## 3. Existing architecture to preserve

The current `src/layouts/AppShell/` family contains 39 files across the shared shell, header, header navigation, sidebar, mobile drawer, footer, brand, footer content, calendar context/preferences, language selector, launcher grid/tile, maintenance banner, notifications bell, page title, skip link, tenant switcher, user menu, abstract background and platform-access links.

AppShell remains the composition root. It receives navigation, user-menu and localization configuration from its consumers, composes shared controls, and owns shell-level open/close state. Business data fetching, authorization decisions and API policy remain in their existing stores/services/features.

The Public Website retains its separate anonymous layout. NEXUS must not collapse it into the authenticated shell.

## 4. NEXUS experience architecture

NEXUS is a set of refinements across the existing shell layers:

### 4.1 Identity and orientation
- Preserve ARNA / ዓርና identity and company naming.
- Make active application and current workspace context easier to understand.
- Retain breadcrumbs and route titles.
- Keep company identity visually distinct from product/app identity.

### 4.2 Header and command access
- Reduce unnecessary vertical density without removing meaningful identity or controls.
- Establish a clear hierarchy between brand, application context, route navigation and global actions.
- Evolve existing search/navigation affordances toward a unified command surface.
- Maintain keyboard-accessible search and route navigation.
- Keep tenant, language, calendar, notifications, user and security controls discoverable.
- Any future AI entry point must use the shared ARNA AI model and respect active tenant, application permissions and server-side authorization.

### 4.3 Sidebar and navigation
- Preserve the current navigation item/group contracts and permission filtering.
- Preserve route-aware active state and grouped navigation.
- Evaluate a compact icon-rail mode for tablet/desktop only after defining accessible group expansion, labels, tooltips, focus order and keyboard behavior.
- Do not simply turn on the existing `collapsed` prop: current collapsed behavior suppresses group children and is not a complete compact-navigation interaction.
- Continue using the shared mobile drawer and the same navigation tree.

### 4.4 Launcher
- Retain API-driven, permission-aware application discovery.
- Retain bilingual names/descriptions, search, category grouping, display order, loading, error, empty and no-results states.
- Retain application availability checks.
- Keep Public Website outside the authenticated launcher.
- Improve desktop composition and card balance without changing API ownership or app access.
- Add favorites/recent items only if supported by a clear persistence and permission model; do not imply that these capabilities already exist.
- Deduplicate concurrent cold-start fetches at the service/store boundary.

### 4.5 Notifications
- Preserve the existing API adapter and store responsibilities.
- Keep unread count, inbox pagination, mark-one-read and mark-all-read behavior.
- Refresh unread count after tenant changes and define a bounded refresh strategy.
- Preserve tenant-scoped in-memory state and clear it on tenant changes.
- Keep resource navigation constrained to known internal routes and validated identifiers.
- Do not treat API-provided resource references as arbitrary URLs.

### 4.6 Graphic environment
- Extend the existing Light Fusion tokens and visual primitives; do not establish a parallel visual system.
- Use restrained geometry, layered surfaces, semantic elevation, subtle ambient accents and purposeful data visualization.
- Use existing visual-library primitives where suitable (panels, backdrops, charts, image frames, motion reveal and perspective surfaces).
- Reserve stronger visual effects for meaningful emphasis, data or application context.
- Avoid blanket glassmorphism, decorative gradients on every surface, excessive shadows, ornamental animation and generic SaaS styling.
- Define semantic motion duration/easing and surface/depth roles through the existing token governance before adding new motion patterns.

### 4.7 Responsive behavior
- Mobile below 640px: mobile drawer replaces persistent sidebar.
- Tablet/desktop at 640px and above: persistent sidebar; optimize available width rather than merely shrinking desktop.
- Retain tested widths: 320, 360, 390, 640, 768, 1024, 1280 and 1440px.
- Ensure no horizontal overflow, clipped controls or inaccessible navigation.
- Consider compact sidebar at tablet only after accessibility and grouped-navigation design are specified.
- Evaluate optional mobile bottom navigation only if information architecture and role/permission behavior justify it; it is not a pre-approved requirement.

## 5. Application expression

| Experience | Visual and interaction emphasis |
|---|---|
| Workspace | Operational clarity, task flow, calendar and actionable intelligence |
| Administration | Governance, configuration, access and control |
| Finance | Precision, reconciliation, trust and financial legibility |
| Shareholder Portal | Ownership, statements, participation and transparency |
| Public Website | Corporate storytelling, discoverability and anonymous access |

These are application expressions within one Light Fusion system, not separate themes or brands.

## 6. Existing design-system authority

The governing specification is `docs/ARNA_DESIGN_SPEC_V2.0_LIGHT_FUSION.md`. Existing semantic tokens are in `src/styles/tokens.css`, with theme and typography support in the current stylesheets.

Any token extension must:
- use the existing semantic `--arna-*` naming and ownership conventions;
- be justified by a concrete component or accessibility need;
- avoid duplicating existing color, spacing, elevation, typography or layout roles;
- define reduced-motion behavior where motion is introduced;
- retain Light Fusion as the sole supported visual theme in this scope.

Potential semantic needs to evaluate (not pre-existing token names or an instruction to add them blindly): motion timing/easing, visual depth/elevation, ambient accent treatment, overlay/scrim and graphic-grid treatment.

## 7. A3 implementation work packages

Implement sequentially in independently reviewable pull requests. Each package must branch from the then-current reconciled main and carry exact-SHA CI evidence.

| Package | Scope | Acceptance focus |
|---|---|---|
| A3.1 — foundation | Audit and extend existing semantic tokens; component visual primitives and graphic rules | No parallel theme/token system; Light Fusion parity; reduced-motion and forced-colors |
| A3.2 — header | Header hierarchy, compact composition and command/search affordance | Preserve props/events/slots, breadcrumbs, keyboard search and all existing controls |
| A3.3 — navigation | Sidebar refinement and optional compact mode | Permission filtering, grouped navigation, focus/keyboard, active routes and mobile drawer parity |
| A3.4 — launcher | Desktop/tablet/mobile composition and fetch deduplication | API order, permissions, bilingual states, public-site exclusion and cache semantics |
| A3.5 — notifications | Unread-count refresh lifecycle and interaction polish | Tenant isolation, read-state correctness, loading/error states and internal-route validation |
| A3.6 — contextual intelligence | Shared ARNA AI/command entry-point integration design and implementation only where existing platform contracts support it | Tenant/permission awareness, no authorization bypass, keyboard access |
| A3.7 — visual expression | Integrate existing graphic library primitives into appropriate shell and application surfaces | Purposeful visuals, performance, reduced motion and consistent tokens |
| A3.8 — app integration | Workspace, Administration, Finance and Shareholder Portal; Public Website compatibility review | One design language; public anonymous boundary retained |

Do not start multiple dependent packages in parallel. A3.1 establishes the shared foundation before A3.2–A3.8.

## 8. A4 acceptance and evidence requirements

Every A3 PR must provide:
- exact source SHA and matching GitHub Actions run IDs;
- checked-out SHA confirmation;
- type-check and all five application builds;
- responsive browser evidence at 320, 360, 390, 640, 768, 1024, 1280 and 1440px;
- screenshots for desktop, tablet and mobile, including open mobile drawer and key interactive states;
- Amharic and English coverage;
- keyboard-only navigation, focus visibility, screen-reader naming and semantic structure;
- WCAG 2.2 AA contrast and interaction checks;
- reduced-motion and forced-colors checks;
- tenant-switch, role/permission and application-access regression tests;
- notification lifecycle and launcher fetch-deduplication tests;
- no horizontal overflow, clipped controls, unauthorized links or cross-tenant state leakage;
- performance checks for added assets, transitions and graphics.

A successful older SHA is not evidence for a newer SHA. Skipped visual/browser tests must be recorded as incomplete, not passed.

## 9. Delivery and governance

- A1: this master specification and design constraints.
- A2: current-main source, dependency, contract, visual and CI reconciliation.
- A3: sequential implementation packages on dedicated branches/PRs.
- A4: exact-SHA automated and visual evidence.
- Independent review: only where required or at final predeployment gate.
- A5: deployment only after separate explicit authorization.

The assistant may prepare repository enhancements, PRs and verification evidence. Production deployment remains a user-controlled manual Plesk operation. No production migration, seeding or deployment is included here.

## 10. A1 decision

**Proposed freeze:** ARNA NEXUS is approved as a controlled evolution direction, subject to preserving all constraints above. A3.1 is the first implementation package. This document does not authorize merging or production deployment.
