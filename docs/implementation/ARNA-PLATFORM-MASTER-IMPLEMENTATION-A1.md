# ARNA Platform Master Implementation A1

**Status:** A1 implementation programme opened; implementation branch created.  
**Product:** Maale Arna Smart System (ARNA / ዓርና)  
**Repositories:** `akefadaka-git/arna-app` and `akefadaka-git/arna-api`  
**Frontend base:** `main` at `749bb1dae400635160b8dd0811f1e3a998ed6da7`  
**API baseline observed:** `main` at `87adbca747f0fc72ebdac35f0b457333f062f550`  
**Implementation branch:** `feat/arna-platform-master-implementation-a1`  
**Target applications:** Workspace, Shareholders, Admin, Finance, Public.

## 1. Mission and delivery rules

Deliver a coherent, production-grade ARNA experience across all five independently built applications. Reuse one governed design system and shared component ecosystem while preserving domain boundaries, application-specific navigation, least-privilege authorization, and independent public-site isolation.

The 10/10 objective is an acceptance target, not a subjective claim. No page is complete merely because a route or visual shell exists. A page is complete only when its user journey, permissions, API contract, localization, responsive states, accessibility, performance, and automated verification are evidenced.

Implementation, verification, merge authorization, and production deployment are separate stages. No production deployment, production database operation, migration execution, seeding, or live data mutation is included in this plan.

## 2. Baseline facts and constraints

- The frontend repository has five static build outputs: `dist/`, `dist-portal/`, `dist-admin/`, `dist-finance/`, and `dist-public/`.
- The frontend uses Vue 3, TypeScript, Vite, Vue Router, Pinia, Axios, and Lucide Vue icons.
- Existing shared component families are under `src/components/primitives`, `composites`, `patterns`, and `visual`.
- The route system already has separate workspace, portal, admin, and finance route trees; the public application has its own entry/router boundary.
- Existing domain API clients are present for account, appointments, auth, calendar, communications, executive overview, files, finance, governance, loans, locale, notifications, organization, people, public content/site, shareholders, tasks, and wallet.
- API remains authoritative for identity, tenant scoping, authorization, financial calculations, validation, and business state transitions.
- API main observed at `87adbca747f0fc72ebdac35f0b457333f062f550`; every integration must pin and verify the exact API commit used.
- Open PRs and branch donors are not production truth. Selective reuse requires ancestry, dependency, exact-SHA and acceptance review.
- Public routes must remain anonymous-safe and must not import authenticated stores, private records, or operator controls.
- Preserve Amharic-first UX, English support, Ethiopian calendar display where applicable, Gregorian interoperability for API contracts, and Africa/Addis_Ababa time semantics.

## 3. Platform page inventory and target coverage

The inventory below distinguishes existing route foundations from target product coverage. Exact route names and API endpoint contracts must be reconciled against current main and the exact API main/accepted PR before implementing each workflow.

### 3.1 Workspace — operator and enterprise workbench

**Existing route foundations:** dashboard, executive overview, launcher, communications/announcements, files, shareholder directory and forms/details, wallet and statements, loans and products/schedules/statements, people, organization, governance bodies/meetings/attendance/proxies, appointments, tasks, and calendar.

**Target page families:**
1. Workspace home and role-aware dashboard.
2. Executive overview / command centre.
3. Application launcher and favorites.
4. People directory, employee profile, create/edit, department/team views.
5. Shareholder register, shareholder profile, create/edit, share-class and holding details.
6. Wallet directory, wallet detail, ledger/statement, payment/transaction history.
7. Loan portfolio, loan detail, application/review, schedule, repayment history, products.
8. Files workspace, folders, file detail/preview, upload, sharing, retention and access history.
9. Communications inbox, announcements, message detail, compose, audience/recipient targeting.
10. Governance overview, board/committee directory, body detail, meetings, agenda, attendance, minutes, resolutions, proxies and settlement.
11. Calendar, event detail, recurring events and reminders.
12. Task board, task detail, assignment, approvals and activity history.
13. Appointments, booking, availability and appointment detail.
14. Organization structure, departments, roles, membership and reporting lines.
15. Account/profile, preferences, language, notifications, sessions and security settings.

### 3.2 Shareholders — private self-service portal

**Existing route foundations:** portal home, holdings, certificates, wallet, loans, loan detail, candidacy, candidate cases and proxies; shared account center.

**Target page families:**
1. Portal home with personal summary and alerts.
2. Identity/profile and account linking/registration status.
3. Share holdings, holding detail and ownership history.
4. Certificates, certificate detail, verification and downloadable statements.
5. Capital/share subscription, payment status and subscription history (only where supported by accepted API contracts).
6. Personal wallet, balance, transaction ledger and statement.
7. Loans, product eligibility, application, loan detail, repayment schedule and repayment history.
8. Dividend history, dividend detail, tax/withholding breakdown, payment status and downloadable statements.
9. Annual, half-year and quarterly shareholder reports.
10. Governance elections, candidacy, candidate case, eligibility evidence and case status.
11. Proxy authorizations, grant/revoke status and proxy history.
12. Personal communications, announcements, notifications and support requests.
13. Account center, security, sessions, language and accessibility preferences.

### 3.3 Admin — platform and enterprise control plane

**Existing route foundations:** admin dashboard/overview, elections/candidate administration, public content/corporate site/layout, task operations, audit/security, platform/domain registry, integrations/tenant integrations and identity access.

**Target page families:**
1. Admin home / operations overview and health.
2. Global user and identity directory, user detail, invite/create/edit and lifecycle.
3. Role catalogue, permission catalogue, role-permission matrix and access review.
4. Tenant directory, tenant detail, membership, tenant settings and lifecycle.
5. Platform/application registry, application detail and environment status.
6. Domain registry, domain detail, host mapping and availability.
7. Integration catalogue, provider configuration, tenant connectors, health, retries and audit.
8. Security operations, audit explorer, access events, session revocation and incident review.
9. Policy/configuration registry, versioning, approvals and effective dates.
10. UDME global, executive, platform, application, department and domain dashboards—only after its versioned catalogue and API gate are accepted.
11. Election administration, candidate intake, eligibility, objections/appeals, case evidence and audit.
12. Public CMS content list/detail/editor, media collections, page layout/modules, publication workflow and legal publication.
13. Task operations, queues, SLA and operational exception management.
14. Notification templates, delivery health and channel settings.
15. Admin account, operator profile, security and preferences.

### 3.4 Finance — accounting and financial control application

**Existing route foundations:** finance dashboard, finance workspace and account center. Existing finance API client already models entities, accounts, periods, journals, trial balance, source mappings, dimensions and document links.

**Target page families:**
1. Finance home, financial health and pending approvals.
2. Legal entities, entity profile and approval state.
3. Chart of accounts, account detail, account hierarchy and posting controls.
4. Fiscal calendars, periods, open/close controls and period history.
5. Journal list, journal draft, journal detail, posting, reversal and approval history.
6. General ledger, account activity and transaction drill-down.
7. Trial balance, balance checks and period comparison.
8. Income statement, balance sheet, cash-flow and management reports (only when API data supports each report).
9. Bank/cash accounts, statement import, matching and reconciliation.
10. Receivables, payables, payment batches and settlement status.
11. Budget setup, budget lines, actual-vs-budget and approvals.
12. Share capital, subscriptions and capital movement reconciliation.
13. Dividend calculation/distribution, payment batches, tax/withholding and remittance evidence—preserving the approved legal/accounting formula and approval gates.
14. Tax records, supporting documents and statutory reports.
15. Cost centres, departments, projects, funds and accounting dimensions.
16. Source-domain mappings, document links, audit trail and reconciliation exceptions.
17. Finance approvals, controls, period close and audit evidence.

### 3.5 Public — anonymous corporate website

**Existing route foundations:** home, applications, contribute, verification, legal index/document, localized media collections, localized collection/content/slug pages and catch-all.

**Target page families:**
1. Public home with modular content and responsive hero.
2. About Maale Arna / corporate profile.
3. Vision, mission, values and company history.
4. Corporate governance, leadership and organizational profile (published information only).
5. Business areas, services and public programmes.
6. News, announcements, press releases and article detail.
7. Media library, image/video collections and media detail.
8. Public documents, downloads and publication archive.
9. Legal centre, policy index and versioned legal document.
10. Applications / shareholder and service access information.
11. Contribution / public engagement journey with secure server-side processing.
12. Public verification journey and result.
13. Contact, locations and inquiry form.
14. Careers/opportunities when an approved content/API source exists.
15. Search, sitemap, accessibility and localized not-found pages.

## 4. Shared design system and reusable visual ecosystem

### Foundations
- Canonical semantic color, surface, border, elevation, typography, spacing, radius, motion and focus tokens.
- Light Fusion / NEXUS visual direction with one brand identity across all applications.
- Amharic-capable font stack and verified font assets; Amharic-first copy and English parity.
- Responsive breakpoints, safe-area behavior, touch targets and compact/expanded navigation.
- Reduced-motion support, keyboard navigation, visible focus, semantic landmarks and contrast checks.
- Icon naming/usage conventions with Lucide Vue; no emoji as substitutes for functional icons.

### Reusable components
- Primitives: buttons, icon buttons, inputs, selects, textareas, checkboxes, radios, badges, chips, links, labels, avatars, dividers, progress, spinner and tooltips.
- Composites: forms/fields/sections, search/combobox, tabs, accordions, menus, popovers, drawers, modals, confirmation dialogs, date pickers, pagination, alerts and empty/loading/error states.
- Page patterns: PageHeader, Breadcrumbs, FilterBar, DataTable, DetailCard, Timeline, StatusBadge, PermissionGate, ErrorShell, FilePreview, FileUploader and DownloadButton.
- Visuals: metric widgets, chart panels, abstract backdrops, image frames, motion reveals, promo banners, text effects and visual panels.
- Domain widgets: KPI summaries, activity feed, approval queue, notification centre, data freshness, financial balance indicator, calendar/event cards, shareholder holding cards, document/evidence viewer and audit event rows.
- Every component must document props/events, states, responsive behavior, accessibility and usage examples. Avoid parallel components that duplicate existing accepted patterns.

### Page templates
Create or standardize typed templates for Dashboard, Directory, Detail, Create/Edit, Workflow/Approval, Report, Statement, Calendar, Communication, Settings, Management and Public Content. Templates may share layout and behavior but must not erase domain-specific authorization or workflow rules.

## 5. API integration programme

For every page family:
1. Identify the exact API route, HTTP method, request/response schema, validation rules, pagination/filter semantics and permission requirement from the API repository.
2. Record the API baseline or accepted PR SHA and the matching frontend contract SHA.
3. Add/extend typed API client/service functions; do not place endpoint strings and business logic in Vue components.
4. Model loading, empty, partial, stale, validation, forbidden, unauthenticated, conflict, rate-limit and server-error states.
5. Preserve tenant context and server-side authorization; frontend route guards are UX, not a security boundary.
6. Add idempotency and confirmation flows for sensitive mutations; never optimistically display a financial or governance state transition as authoritative.
7. Add contract tests and browser journey tests against an isolated test environment, with exact requested/checked-out SHA assertions.
8. Do not fabricate fallback records, balances, financial statements, eligibility, permissions or workflow outcomes.

### Domain integration order
- Identity, authentication, tenant context and shared account/session.
- People, organization and shareholder register.
- Shareholder portal, holdings, certificates, wallet and loans.
- Governance, elections, proxies and meeting lifecycles.
- Files, communications, notifications, calendar, tasks and appointments.
- Finance entities, accounting, journals, ledger, trial balance and dividend workflows.
- Admin identity/RBAC, tenant/platform/domain registry, integrations, audit/security and CMS.
- Public content, legal publication, media, contribution and verification.
- Cross-platform SSO, deep links, notification routing, locale/timezone and shared error correlation.

## 6. Twelve-week delivery timeline

| Week | Workstream | Exit evidence |
|---|---|---|
| 1 | Branch/PR reconciliation; page-route-component/API inventory; architecture and security freeze | Reconciled donor register, page matrix, exact API contract baseline, acceptance matrix |
| 2 | Tokens, typography, localization, icon rules, theme and accessibility foundation | Token/font/theme contract tests; browser snapshots; Amharic/English review |
| 3 | Shared shells, navigation, dashboard templates, common states and visual widgets | Five application shells build; shell/navigation/browser contracts |
| 4 | Workspace people, organization, shareholder register, wallet/loan surfaces | Exact API pairs; CRUD and permission browser journeys |
| 5 | Workspace files, communications, governance, calendar, tasks and appointments | File security, governance lifecycle, calendar/task/appointment tests |
| 6 | Shareholder profile, holdings, certificates, wallet, loans and subscription surfaces | Portal ownership isolation; exact App/API pair tests |
| 7 | Dividends, reports, candidacy, candidate cases, proxies and shareholder communications | Financial statement correctness, governance authorization and portal browser journeys |
| 8 | Admin identity/RBAC, tenants, platforms, domains, integrations and audit/security | Role/application matrix, tenant isolation, provider health and audit tests |
| 9 | Finance accounting, ledger, reports, reconciliation, controls and dividend operations | Balanced ledger assertions, immutable journal lifecycle and finance browser suite |
| 10 | Public corporate content, media, legal, applications, contribute and verification | Anonymous isolation, localized route coverage, SEO/accessibility and build smoke |
| 11 | End-to-end cross-platform integration and operational hardening | SSO/deep-link, notification, locale, error-correlation, performance and security evidence |
| 12 | Full A4 verification, release packaging and final readiness review | Five exact build artifacts, full test matrix, accessibility/performance reports, release manifest |

## 7. Acceptance scorecard (10/10 target)

A page or platform cannot be marked complete unless all applicable categories pass:
- Business correctness and complete user journey.
- API contract and exact-SHA integration.
- Authorization, tenant isolation and data privacy.
- Visual consistency and responsive quality.
- Amharic/English localization and calendar/date correctness.
- Accessibility: keyboard, screen reader semantics, focus, contrast and reduced motion.
- Performance: route loading, asset weight, rendering and interaction responsiveness.
- Reliability: loading, empty, stale, offline/network, validation and server-error behavior.
- Automated unit/contract/browser coverage and reproducible builds.
- Documentation, telemetry/error correlation and supportability.

A numeric score must be backed by an evidence sheet. A missing or blocked category is reported as PARTIAL/UNRESOLVED, not rounded up to 10/10.

## 8. CI and change-management rules

- Inspect queued/running workflows before starting any new workflow; do not duplicate or supersede active runs.
- Run one deliberate verification batch at a time and wait for completion.
- Verify the exact candidate SHA, test logs, security output, build artifacts and API SHA pins.
- Preserve existing five-build output semantics and static-host deployment boundaries.
- Do not merge, delete branches, modify production data, run production migrations/seeders, or deploy as part of this implementation.
- Independent review is deferred until the consolidated release candidate is otherwise ready for deployment; it is not a routine development gate.
- Report exact branch, base/head SHA, PR, changed files, workflow IDs/results, API pair SHA, blockers and next action at each milestone.

## 9. Current blockers and dependencies

1. The previous branch census found a mismatch between the live branch reference count and the historical lifecycle CSV/Markdown totals. Reconcile before selecting or retiring donors.
2. Open PRs must be evaluated against current main and current API main, not historical green evidence alone.
3. UDME runtime/front-page adoption depends on the versioned domain catalogue and API W0 gate; PR #295 explicitly excludes D01–D30 runtime adoption.
4. Shareholder integration evidence from older API pins must be refreshed against the accepted/current API main SHA.
5. The full per-branch semantic comparison and exhaustive page-to-component import graph remain incomplete.
6. The API repository's current `AGENTS.md` requires Laravel Boost setup before application code changes. API source changes must follow that repository's setup and stage gates.

## 10. First implementation increments

1. Reconcile branch/PR inventory and identify safe donor commits without importing stale or conflicting route/component trees.
2. Freeze the page-route-component-API matrix and attach owners, acceptance criteria and dependencies.
3. Implement the shared page-template and design-system gaps on the current frontend main baseline.
4. Deliver the first vertical slice end-to-end: Workspace executive overview and navigation, with exact API contract, responsive visuals, localization, permissions and browser tests.
5. Continue platform slices in the order above, integrating and verifying each API domain before moving to the next.

**Current status:** programme and branch established; this document is the first A1 artifact. Application code changes, CI execution, PR creation, merge, deployment and production operations are not yet performed by this initial commit.
