# ARNA Design Specification v2.0 — Light Fusion

- **Document ID:** ARNA-DESIGN-A1-003
- **Version:** 2.0
- **Status:** **FROZEN — A1**
- **Freeze date:** 2026-12-06
- **Repository:** `akefadaka-git/arna-app`
- **Scope:** Shared visual identity, design tokens, application shells, navigation, interaction, responsive behavior and accessibility across all five ARNA frontend surfaces.

## 1. Frozen decisions

| Dimension | Decision |
|---|---|
| Visual identity | **Fusion** — architectural luxury, restrained futuristic intelligence and organic elegance |
| Theme | **Light only** — canonical and exclusive product theme |
| Ambition | **World-class** — distinctive, accessible, responsive, secure and enterprise-grade |

These decisions supersede earlier proposals and implementation documents that describe dark/system theme selection or the older aubergine/crimson palette. No dark mode, operating-system theme switching, or user theme selector is part of this specification.

## 2. Identity architecture

**Corporate identity**
- English: **Maale Arna Share Company**
- Amharic: **ማሌ ዓርና አክሲዮን ማኅበር**

**Product identity**
- Full name: **Maale Arna Smart System**
- Short English: **ARNA**
- Short Amharic: **ዓርና**
- Motto: **One platform · One design language · All experiences**

The corporate identity identifies the organization that owns the software. ARNA identifies the software platform. Keep the two distinct in the brand lockup, application metadata, public website and authenticated shells. Preserve the approved emblem; do not create an unapproved substitute mark or favicon format.

## 3. Visual direction

Fusion is a coherent design language, not a mixture of unrelated styles.

- **Architectural luxury:** disciplined geometry, deliberate negative space, balanced proportions, precise alignment and restrained metallic accents.
- **Futuristic intelligence:** structured data hierarchy, contextual actions, precise charts and subtle state feedback.
- **Organic elegance:** warm ivory canvas, natural neutral balance, human-centered typography and calm transitions.

Avoid generic SaaS templates, heavy gradients, excessive glass effects, decorative animation, ornamental patterns and crowded dashboards. The interface should communicate hierarchy before decoration.

## 4. Canonical light fusion palette

The following values are the canonical product UI palette. Components consume semantic roles; they must not hardcode palette values or reintroduce legacy palette families.

| Token | Value | Intended use |
|---|---|---|
| Enterprise blue | `#123D68` | Brand anchor, strong navigation, inverse surface |
| Action blue | `#1769AA` | Primary action, links, focus and selected state |
| Antique gold | `#D4A017` | Restrained premium accent |
| Gold strong | `#78570B` | Accessible gold text/icon foreground |
| Gold soft | `#F8EDCC` | Subtle accent surface |
| Warm ivory | `#FFFDF7` | Canonical page canvas |
| Living green | `#216747` | Positive/success foreground |
| Intelligence teal | `#0F9D9A` | Meaningful intelligence/data accent |
| Basalt text | `#263445` | Primary text |
| Secondary text | `#64748B` | Secondary text |
| Cloud surface | `#F3F6FA` | Raised/subtle neutral surface |
| White | `#FFFFFF` | Cards, dialogs and raised work surfaces |
| Danger | `#B4233A` | Destructive/error state |
| Danger soft | `#FCEDEF` | Error surface |

### Semantic rules

- Ivory is the page canvas; white is the raised card/dialog/menu surface.
- Enterprise blue anchors identity and major navigation.
- Action blue is the primary interactive color.
- Gold is an accent, not a default primary button color.
- Green, teal, warning, info and danger retain distinct semantic meaning.
- Text and interactive states must meet WCAG 2.2 AA contrast.
- Remove the old aubergine and crimson primitive families and the gold numbered scale from the active token system. Do not preserve aliases that allow components to keep consuming the old palette.
- The five application entry points share one semantic token layer.

## 5. Typography and localization

- Amharic: **Noto Sans Ethiopic**.
- English: **Inter**.
- Amharic-first default locale; English is a first-class supported locale.
- Define a shared scale for display, page, section, body, label, caption and numeric data.
- Tune Amharic line-height and wrapping independently; do not assume Latin font metrics apply.
- Locale changes update visible text, accessible names, document language and direction where applicable.
- Dates, currency and numeric data must be readable and consistently formatted.

## 6. Shared authenticated shell

All authenticated applications share the same shell and component contracts.

### Header
- Left: ARNA emblem and product lockup, with corporate identity.
- Center: route-aware breadcrumbs and permission-aware global search, including `Ctrl+K`.
- Right: notifications/activity, locale control, authorized platform links and account/security menu.
- Keep the motto in the expanded brand lockup; omit it from compact layouts when necessary.
- Do not hardcode cross-platform destinations in user-menu items.

### Sidebar
- Persistent and collapsible on desktop/tablet.
- Mobile navigation drawer reuses the same navigation model.
- Platform links appear as a separate, clearly labelled group after application navigation.
- Application navigation visibility is not a substitute for backend authorization.

### Footer
- Shared corporate/legal/support footer content.
- A separate authorized-platform link group may appear in the footer.
- Keep footer links readable and responsive; do not crowd or duplicate the primary navigation.

### Authorized platform access

- Authenticated platform links are sourced only from the authenticated `GET /api/launcher` response.
- The API is authoritative and returns only applications the signed-in user may access.
- Render active, frontend-ready applications only.
- Reconcile/reload the list when the active tenant changes; discard a response if the user, tenant or access snapshot changed while the request was in flight.
- Validate destinations against the Maale Arna platform domain and exclude the public website and API host.
- Display links in the authenticated header, sidebar/mobile drawer and footer.
- Never hardcode Workspace, Portal, Administration or Finance shortcuts into public navigation or user-menu definitions.

## 7. Public website navigation boundary

The public website header contains public navigation only.

- Render CMS-approved public pages/sections and public utility links.
- Do not render authenticated application links to Workspace, Shareholder Portal, Administration or Finance.
- Do not render the authenticated platform launcher in the public header.
- Filter known authenticated platform hosts from CMS navigation data.
- Keep public website navigation separate from authenticated shell navigation.
- Public website pages remain public and do not expose authenticated account controls.

## 8. Application experiences

| Surface | Experience emphasis |
|---|---|
| Workspace | Operational clarity, task execution and modular navigation |
| Finance | Precision, reconciliation, approvals and financial data hierarchy |
| Shareholder Portal | Trust, holdings, certificates and governance participation |
| Administration | Access control, configuration, policy and auditability |
| Public Website | Corporate storytelling, public trust and content hierarchy |

All five surfaces share the same identity, light palette, typography, components, accessibility and interaction language. Their information density and workflows remain purpose-specific.

## 9. Components and interaction states

Use shared primitives and patterns for buttons, inputs, cards, tables, dialogs, menus, alerts, badges, status indicators, timelines, empty states and loading states.

Every interactive component must define:
- default, hover, focus-visible, active, selected, disabled and error states as applicable;
- keyboard and screen-reader behavior;
- loading and completion feedback;
- responsive behavior;
- reduced-motion and forced-colors behavior.

Data tables must preserve meaningful semantics and readable density. Charts must expose units, context and trends rather than function as decoration.

## 10. Responsive and accessibility requirements

Validate at minimum:
- 375 px mobile;
- 640 px small tablet;
- 1024 px desktop;
- 1440 px wide desktop.

Also validate long Amharic labels, long English names, narrow browser widths and text scaling. Avoid horizontal page overflow.

Target **WCAG 2.2 AA**:
- full keyboard operation and visible focus;
- correct landmarks and heading hierarchy;
- accessible names for icon-only controls;
- correctly labelled dialogs and menus;
- errors associated with their fields;
- reduced-motion support;
- forced-colors support;
- no color-only communication of state.

## 11. Acceptance gates

1. Canonical company/product identity in Amharic and English.
2. One canonical light fusion palette; no active legacy palette families.
3. No dark/system theme selectors, dark mappings or dark first-paint metadata.
4. All five entry points use the shared theme layer.
5. Public header contains public navigation only.
6. Authenticated header, sidebar/mobile drawer and footer show only API-authorized platform links.
7. No static cross-platform shortcuts remain in account-menu definitions.
8. User/tenant changes cannot leave stale platform links visible.
9. Amharic and English visual QA passes.
10. Responsive and WCAG 2.2 AA checks pass.
11. All five production build outputs remain intact.
12. Exact-SHA frontend CI and independent A4 review pass before deployment consideration.

## 12. Phase authority

- **A1 — Freeze:** this document is the frozen design baseline.
- **A2 — Reconcile:** read-only implementation reconciliation is complete; implementation gaps are recorded.
- **A3 — Implement:** changes follow this specification on existing authorized branches.
- **A4 — Evidence/review:** verify exact SHA, all five builds, tests, security boundaries and visual regressions.
- **A5 — Deployment readiness:** no deployment is implied by this specification or by code commits.

This specification changes the frontend visual and navigation experience only. It does not authorize backend permission changes, data migrations, production data mutation, SSO changes or deployment actions.


## 13. Governance precedence clarification — 2026-12-14

This section records the governing-document reconciliation without changing the frozen visual decisions in v2.0.

- This specification is the sole active authority for ARNA frontend visual identity, theme, palette, typography, shell, navigation, responsive behavior and accessibility. Its **Light only** decision supersedes the conflicting light/dark/system-theme language in the older Master Strategy v1.2 and any earlier implementation guidance.
- The Master Strategy v1.2 remains authoritative for programme scope, phase sequencing, owner approvals, risk acceptance, merge and release controls. It does not override the visual decisions frozen here.
- A1 design freeze and A2 read-only repository reconciliation are distinct milestones. The A2 freeze statement in this document records completion of the original read-only reconciliation baseline; subsequent follow-up findings, CI evidence and governance actions remain tracked in the dated A2 reconciliation register and do not imply that unverified runtime, accessibility or production checks passed.
- This clarification does not authorize A3 implementation, backend/API changes, permission changes, migrations, production data mutation, merges or deployment. Such actions remain subject to the separate approval gates and controls in the Master Strategy.
