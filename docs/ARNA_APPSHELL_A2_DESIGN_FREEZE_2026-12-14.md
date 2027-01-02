# ARNA Unified AppShell — A2 Design Specification Freeze

- **Document ID:** ARNA-APPSHELL-A2-001
- **Version:** 1.0
- **Status:** **FROZEN — A2 DESIGN AUTHORITY**
- **Freeze date:** 2026-12-14
- **Repository:** `akefadaka-git/arna-app`
- **Design baseline:** `main` — `c9fc44b2b7be7665bd63b3e7ea8e0fef3919e2c1`
- **Concurrent validated candidate:** PR #237 head `57daba7da1ba109ec014f5cb436afb733749e200` (not merged at freeze time)
- **Governing visual authority:** `docs/ARNA_DESIGN_SPEC_V2.0_LIGHT_FUSION.md`
- **Brand authority:** `docs/ARNA_BRAND_IDENTITY_CONTRACT_A3.md`
- **Token authority:** `src/styles/tokens.css`
- **Scope:** Five ARNA frontend experiences and their shared brand, shell, localization, calendar, responsive, interaction and accessibility contracts.

## 1. Purpose and precedence

This A2 document freezes the integrated AppShell design and acceptance contract before further AppShell implementation. It does not replace the frozen A1 Light Fusion specification, the approved brand identity, the canonical token source, existing API contracts, or application ownership boundaries.

Authority order:

1. Explicit owner-approved product and brand decisions.
2. `ARNA_DESIGN_SPEC_V2.0_LIGHT_FUSION.md` — frozen A1 visual identity and light-only theme.
3. `ARNA_BRAND_IDENTITY_CONTRACT_A3.md` — canonical user-facing names and approved image assets.
4. `src/styles/tokens.css` and shared primitive/composite/pattern contracts.
5. Existing authentication, tenant, authorization, API, route and application-boundary contracts.
6. This A2 document for integrated AppShell behavior and 10/10 acceptance criteria.
7. A3 implementation plans, which may implement this contract but may not silently redefine it.

Where an older candidate or implementation note conflicts with this freeze, this A2 document governs the AppShell programme unless a separately reviewed change request is approved. No existing working behavior may be removed merely to satisfy visual simplification.

## 2. Frozen product and brand identity

- User-facing application name: **ዓርና**.
- Canonical technical/product namespace: **ARNA**.
- Full application identity: **ዓርና ኢንተርፕራይዝ ስማርት ሲስተም**.
- Legal corporate identity: **Maale Arna Share Company / ማሌ ዓርና አክሲዮን ማኅበር**.
- Motto: **One platform · One design language · All experiences**.
- Application labels follow the approved brand contract: Workspace, Shareholder Portal, Administration, Finance and Public Corporate Website, with their approved Amharic equivalents.
- Corporate identity and product identity remain distinct.
- Use the approved `public/logo.png` and `public/favicon.png`; do not redraw, recolor, crop, stretch or substitute the corporate emblem.
- Application-specific marks may identify the five products but never replace the corporate logo.

## 3. Visual system — Light Fusion governs; NEXUS is its interaction model

### 3.1 Binding visual decisions

- Preserve the **Light Fusion** visual identity and its canonical semantic palette.
- Light is the only product theme. No dark mode, system-theme switching, or user theme selector is authorized by this specification.
- Continue using the existing `--arna-*` semantic token system. No parallel token set, palette family, compatibility alias, or hardcoded design value may be introduced.
- Amharic typography uses Noto Sans Ethiopic; English uses Inter.
- Preserve the established spacing, radii, elevation, typography, focus, motion, reduced-motion and forced-colors contracts.
- Architectural precision, restrained premium accents, calm surfaces and information hierarchy take priority over decoration.
- Do not introduce generic SaaS gradients, excessive glass effects, ornamental patterns, decorative animation, or visual clutter.
- Cultural distinctiveness is expressed primarily through Amharic-first language, Ethiopian calendar-native workflows, correct Ethiopic typography and local business semantics—not ornamental decoration.

### 3.2 NEXUS definition

**NEXUS is the controlled interaction and intelligence model within Light Fusion, not a second design system.**

It comprises:
- Unified navigation and application access.
- Existing command-search surface, keyboard interaction and contextual search results.
- Context-aware application state and user preferences.
- Shared notification and activity conventions.
- Personalization that does not alter authorization or domain ownership.
- Future ARNA AI integration, subject to a separate API, privacy, permission and human-confirmation design review.

Do not create a second command palette. Extend the existing native-dialog command search and its keyboard/focus behavior. The authenticated launcher catalogue remains API-authoritative; only active, frontend-ready and authorized applications may be shown.

## 4. Five-application architecture and boundaries

| Experience | Shell authority | Required identity and boundary |
|---|---|---|
| Workspace | Shared authenticated AppShell via AuthenticatedLayout | Operational work, executive overview and enterprise workflows |
| Shareholder Portal | Shared authenticated AppShell via PortalLayout | Shareholder self-service and personal corporate records |
| Administration | Shared authenticated AppShell via AdminLayout | Platform administration, governance and permission-scoped operations |
| Finance | Shared authenticated AppShell via FinanceLayout | Financial operations, ledger, journal, reconciliation and reporting |
| Public Corporate Website | Separate PublicSiteLayout | Anonymous public navigation, public CMS content, verification and legal information |

### Shared across all five

- Corporate emblem and ARNA brand identity.
- Canonical Light Fusion tokens, theme and typography.
- Consistent icon, spacing, focus and motion conventions.
- Amharic-first and English-supported content conventions.
- Ethiopian-first date presentation rules where dates are shown.
- Shared quality, responsive and accessibility standards.
- Consistent application identity assets and release provenance.

### Authenticated-only

- AppShell header, authenticated sidebar, account center, notifications, tenant context, command search and launcher access.
- Backend-authorized application links from the authenticated launcher API only.
- No authenticated navigation or private application host links in the public website.

### Public-only

- PublicSiteLayout, public CMS navigation, public locale switcher, public footer and anonymous routes.
- Public layout remains separate from authenticated router, session bootstrap, tenant context and private navigation.
- CMS navigation is validated and filtered; authenticated application hosts remain excluded.

The five application entry points and output directories remain independent. Shared components do not collapse the applications into one route tree or one authorization domain.

## 5. Shared authenticated AppShell contract

### 5.1 Header

The header must be compact, responsive and predictable while preserving the current slot and event contracts.

- One primary band for ARNA brand/application identity and utility actions.
- One optional context band for tenant/application context and breadcrumbs.
- Search opens the existing command-search dialog; it does not occupy a permanent full-width row.
- The corporate motto belongs on expanded brand surfaces, not as a permanently repeated header row.
- Notifications, language, authorized platform access and account/security actions remain discoverable.
- Header content may wrap or collapse at narrow widths; it must not clip menus, dropdowns, focus rings or actions.
- Preserve non-sticky behavior unless a separately approved route-specific requirement justifies sticky behavior.
- Do not remove company identity or application identity to reduce height.

### 5.2 Sidebar and mobile navigation

- Desktop and tablet navigation use the same permission-filtered navigation model.
- Preserve active-route indication, parent expansion for active child routes, collapsed navigation behavior and clear labels.
- The mobile drawer reuses the same navigation model; do not create a separate menu tree.
- Drawer behavior must cover open, close button, Escape, backdrop/outside interaction, route-change dismissal, focus containment/restoration and scroll behavior.
- Application access is sourced from the authenticated API launcher catalogue and is never inferred from visible navigation.
- Public navigation remains separate.

### 5.3 Account center

Every authenticated application must provide consistent access to:
- Profile.
- Preferences.
- Security and active sessions.
- Notification preferences.
- Organization/tenant context where permitted.
- Help/support.
- Sign out.

Logout must be visible, operable and session-safe. It must clear sensitive in-memory state and rely on existing authentication/session services. No new authentication or account API contract is implied.

### 5.4 Notifications and activity

- Show counts and records only from authorized, tenant-scoped API responses.
- Loading, empty, error, stale and unread states must be explicit.
- Clear or disregard stale responses after logout, tenant switch or auth-context change.
- No client-side aggregation or permission inference.
- Do not add polling or endpoints outside existing approved service contracts.

### 5.5 Command search and launcher

- Preserve Ctrl/Cmd+K, arrow navigation, Enter activation, Escape closure and focus restoration.
- Search route destinations and authorized launcher entries only.
- Validate destinations against the existing platform destination allow-list.
- Exclude public website and API hosts from authenticated application switching.
- Display loading, empty, no-results and error/retry states.
- No arbitrary URL, open redirect, unapproved host or mutating command action.

## 6. Amharic-first language contract

- Default locale: `am`.
- Supported alternative: `en`.
- Amharic is the first-run and default experience across all five applications.
- English is a complete first-class alternative, not a partial fallback.
- Shared translation service and typed catalogues are authoritative for shared shell labels.
- Feature strings must be migrated in bounded, test-backed batches; shell localization alone does not equal platform localization completion.
- Every visible label, accessible name, tooltip, validation/error message, empty/loading state, notification, title and user-facing document/export must respect the active locale.
- Locale changes must preserve the current route and avoid discarding unsaved form/workflow state.
- Update document `lang`, text direction where applicable, date/number/currency formatting and accessible names consistently.
- Missing translations must be detectable in tests and must not silently expose source keys or unrelated-language text.

## 7. Ethiopian-calendar-first date contract

- Default calendar system: **Ethiopian calendar (E.C.)**.
- Supported alternative: **Gregorian calendar (G.C.)**.
- Default timezone: `Africa/Addis_Ababa`.
- Store canonical timestamps/date-only values independently from display preferences.
- Perform conversions and formatting through shared calendar/date utilities; do not implement separate per-feature conversion algorithms.
- E.C. is the primary date in default UI, date pickers, dashboards, activity, schedules and reports.
- G.C. may be selected as the display preference and must be available for equivalent date entry/filtering where supported.
- Dual-date presentation may show the E.C. primary value with its G.C. equivalent where the business context benefits; do not duplicate dates indiscriminately.
- Handle Ethiopian 13th month/Pagume, leap-year boundaries, E.C./G.C. year transitions, date-only values and timezone boundaries.
- Currency, amounts, identifiers and audit references must remain unambiguous; numeral localization must never alter stored values or machine identifiers.
- Exports, printed documents and report metadata must clearly identify the calendar system used.

## 8. Dynamic behavior and personalization

Dynamic means useful state-aware behavior, not decorative movement.

Required:
- Role- and permission-aware navigation and dashboards.
- User-controlled dashboard widget ordering/visibility where the underlying feature supports it.
- Contextual quick actions that preserve domain authorization.
- Clear loading, skeleton, empty, error, retry, success and disabled states.
- Responsive layout adaptation across phone, tablet, laptop and desktop.
- Recent items and saved views only where supported by existing APIs and user privacy policy.
- Motion uses canonical tokens and respects reduced-motion and forced-colors preferences.

Future ARNA AI:
- One consistent ARNA AI identity across applications.
- Context is restricted to the current user, tenant, application and authorized records.
- Clearly separate read, recommend, draft and execute capabilities.
- Sensitive or consequential actions require explicit confirmation and the existing permission checks.
- No AI-generated balance, ledger entry, approval, shareholder record or business fact may be presented as authoritative without source-backed data.
- AI implementation is a separately scoped A3 change and is not a prerequisite for A2 design freeze.

## 9. Responsive and accessibility contract

Minimum browser viewport matrix:
- 320 × 740
- 360 × 800
- 390 × 844
- 640 × 900
- 768 × 1024
- 1024 × 900
- 1280 × 900
- 1440 × 960

Requirements:
- No horizontal page overflow at supported widths.
- No clipped header actions, dropdowns, menus, drawer content or dialogs.
- Amharic text must wrap without clipping, overlap or excessive truncation.
- Touch targets and controls must be usable on mobile.
- Keyboard-only operation and visible focus.
- Skip-to-content and semantic landmarks.
- WCAG 2.2 AA target, with zero serious/critical automated violations on acceptance routes.
- Screen-reader names and state announcements for menus, dialogs, toggles and dynamic feedback.
- Reduced-motion and forced-colors behavior.
- Automated Axe checks supplement, not replace, manual keyboard and assistive-technology review.

## 10. 10/10 acceptance scorecard and weights

A score of 10 is awarded only when the criterion is implemented, independently exercised and supported by exact-SHA evidence. A design claim, source comment or static contract alone is not a 10.

| Criterion | Weight |
|---|---:|
| Brand identity and Light Fusion fidelity | 10% |
| Shared shell architecture and application boundaries | 10% |
| Header, navigation and command-search usability | 10% |
| Account center, logout and notification behavior | 10% |
| Amharic-first completeness and English parity | 10% |
| E.C.-first calendar correctness and G.C. parity | 10% |
| Dynamic workflows, contextual actions and personalization | 10% |
| Responsive behavior and device ergonomics | 10% |
| Accessibility and inclusive interaction | 10% |
| Performance, reliability, security and test evidence | 10% |

Scoring scale:
- **0–2:** absent or broken.
- **3–4:** partial implementation; major defects.
- **5–6:** usable foundation; material gaps remain.
- **7–8:** strong implementation; remaining defects are bounded.
- **9:** complete implementation with minor polish or evidence gaps.
- **10:** all acceptance tests pass across all five applications, both locales, E.C./G.C. behavior and the complete viewport matrix; visual evidence is reviewed; no unresolved P0/P1 defects.

Overall score is the weighted sum. Any unresolved P0 security, tenant-isolation, data-integrity or authentication defect blocks a 10/10 score regardless of the arithmetic.

## 11. Required A4 evidence before 10/10 acceptance

- Exact checked-out SHA assertion and parent/base ancestry.
- Type-check and successful builds for all five independent outputs.
- Mounted, real-route browser evidence for Workspace, Portal, Administration, Finance and Public.
- Screenshots for every application at mobile, tablet and desktop, in Amharic and English.
- Open-state screenshots and interaction tests for mobile drawer, command search, account menu, launcher and notifications.
- Public homepage, CMS page, public navigation, legal and verification route evidence.
- Realistic authorized test data for dashboards; fixture placeholders are not accepted as dashboard visual evidence.
- E.C./G.C. conversion, date entry, boundary and formatting tests.
- Keyboard, focus, Axe/WCAG 2.2 AA, reduced-motion and forced-colors evidence.
- No horizontal overflow or clipped interaction surfaces.
- Complete logs, skipped-test reasons, JUnit/browser reports and artifact inspection.
- Independent review of all five application experiences.
- No merge or deployment implied by A2 freeze or audit.

## 12. Explicit exclusions and change control

This A2 freeze does not authorize:
- Framework replacement, shell rewrite or a new parallel design system.
- Dark mode or theme switching.
- New brand marks, palettes, logo variants or favicon substitutions.
- Authentication, SSO, tenant, authorization, API, database, CMS or production-data changes.
- Hardcoded application access or public exposure of authenticated platform links.
- Unbounded AI access or autonomous consequential actions.
- Merge, release, production deployment or Plesk operations.

Any change to a frozen decision requires a focused change request with rationale, affected contracts, migration plan, tests and owner approval. Implementation should proceed in small additive batches after this A2 freeze and the A2 audit gap register are accepted.


## 13. Post-merge A2 evidence refresh — 2026-12-15

This addendum supersedes the stale source-state statements in Sections 1–2 where they refer to the pre-merge localization candidate.

- **Verified mainline SHA:** `ad8fbc684d4c0400c28d690999c83c078555cb17`.
- **Localization PR #237:** merged into main before this verification; its shared Amharic/English shell and feature-label changes are now part of the baseline.
- **Frontend workflow:** [run 49405792686](https://github.com/akefadaka-git/arna-app/actions/runs/49405792686), terminal conclusion `success`, exact checked-out SHA matched main.
- All five independent outputs built successfully: `dist/`, `dist-portal/`, `dist-admin/`, `dist-finance/`, and `dist-public/`.
- Browser, authenticated-host, Finance, OTP/SSO, Calendar, D08 Tasks, appointments, Governance Meetings, public browser/accessibility, responsive rendering and mounted component interaction gates completed successfully.
- Four conditional skips were reconciled: three duplicate shared-shell screenshot captures on Admin, Finance and Portal (the common capture runs on Workspace); and the Admin Integration Center contract, which was introduced after this baseline SHA. The latter remains an explicit coverage gap and is not counted as passed.
- Visual-review evidence: 30 responsive images across the five application contexts and 32 AppHeader/command-search images across two locales and eight viewport widths. The authenticated application captures still use mounted placeholder child routes; they are shell evidence, not real dashboard-content acceptance. Public-site visual screenshots are not included.
- Localization inventory artifact: 425 source files scanned; 3,439 heuristic Amharic literal candidates across 117 files. These are candidates for classification, not confirmed untranslated defects.
- Accessibility evidence: no automated violations in the mounted launcher scan; gradient-backed contrast checks were incomplete for automated background resolution. The accompanying manual contrast audit measured listed footer copyright/link/version text at ratios above 4.5:1 on the tested white/ivory surfaces.

This refresh establishes the A2 frontend baseline evidence on the merged mainline SHA. It does not close the real-content dashboard visual evidence gap, the Admin Integration Center contract gap, or authorize AppShell implementation, PR merge, release or deployment. A3 work remains subject to a separate implementation scope and exact-SHA verification.
