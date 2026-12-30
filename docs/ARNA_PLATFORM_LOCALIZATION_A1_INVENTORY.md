# ARNA Platform Localization — A1 Route and String Inventory

**Baseline:** `c9fc44b2b7be7665bd63b3e7ea8e0fef3919e2c1` (current `main` at branch creation)  
**Branch:** `feat/platform-localization-mainline`  
**Scope:** all five static applications in this repository: Workspace, Shareholder Portal, Administration, Finance, and Public Corporate Website.  
**Status:** A1 route inventory and primary registry mapping are current-mainline verified. The refreshed source sweep and shared translation foundation contract passed on the PR verification revision. Candidate classification and English-only literal detection remain implementation work.

## 1. Architecture and route inventory

The repository uses one Vue 3/Vite package and five independent static builds. The package manifest identifies:
- `workspace-entry/` → `dist/` → `app.maalearna.com.et`
- `portal-entry/` → `dist-portal/` → `portal.maalearna.com.et`
- `admin-entry/` → `dist-admin/` → `admin.maalearna.com.et`
- `finance-entry/` → `dist-finance/` → `finance.maalearna.com.et`
- `public-entry/` → `dist-public/` → `www.maalearna.com.et`

All five builds share `src/App.vue`, theme/design tokens, the locale store and API client where applicable. Finance is an independent route scope; public has its own router and does not use the authenticated bootstrap.

### 1.1 Shared routes — `src/router/routes-base.ts`

| Path | Route name | Surface |
|---|---|---|
| `/change-password` | `first-login-password-change` | Auth |
| `/login` | `login` | Auth |
| `/register` | `register` | Auth |
| `/forgot-password` | `forgot-password` | Auth |
| `/reset-password/:token` | `reset-password` | Auth |
| `/verify-email/resend` | `verify-email-resend` | Auth |
| `/verify-email/:id/:hash` | `verify-email` | Auth |
| `/file-share/:token/:scope` | `public-file-share` | Shared public |
| `/verify` | `public-document-verification` | Shared public |
| `/legal` | `legal` | Legal |
| `/legal/:slug` | `legal-document` | Legal |
| `/not-found` | `not-found` | Error |
| `/maintenance` | `maintenance` | Error |
| `/access-denied` | `access-denied` | Error |
| `/server-error` | `server-error` | Error |
| `/:pathMatch(.*)*` | `catch-all` | Error |

### 1.2 Workspace — `src/router/routes-workspace.ts` (35 routes)

| Path | Route name |
|---|---|
| `dashboard` | `dashboard` |
| `executive-overview` | `executive-overview` |
| `launcher` | `launcher` |
| `communications` | `communications` |
| `announcements` | `announcements` |
| `files` | `files` |
| `files/:id` | `file-detail` |
| `shareholders` | `shareholders` |
| `shareholders/new` | `shareholder-new` |
| `shareholders/classes` | `share-classes` |
| `shareholders/:id` | `shareholder-detail` |
| `shareholders/:id/edit` | `shareholder-edit` |
| `wallets` | `wallets` |
| `wallets/:id` | `wallet-detail` |
| `wallets/:id/statement` | `wallet-statement` |
| `loans` | `loans` |
| `loans/:id` | `loan-detail` |
| `loans/:id/schedule` | `loan-schedule` |
| `loans/:id/statement` | `loan-statement` |
| `loan-products` | `loan-products` |
| `people` | `people` |
| `people/:publicId` | `people-profile` |
| `governance` | `governance-overview` |
| `governance/meetings` | `governance-meetings` |
| `governance/attendance` | `governance-attendance` |
| `governance/proxies` | `governance-proxy-authorizations` |
| `governance/bodies` | `governance-bodies` |
| `governance/bodies/:id` | `governance-body-detail` |
| `governance/people` | `governance-people` |
| `governance/people/:bodyId/:membershipId` | `governance-person-profile` |
| `governance/attendance-finance` | `governance-attendance-finance` |
| `appointments` | `appointments` |
| `tasks` | `tasks` |
| `calendar` | `calendar` |
| `account` | `account-center` |

### 1.3 Shareholder Portal — `src/router/routes-portal.ts` (9 routes)

| Path | Route name |
|---|---|
| `my/holdings` | `portal-my-holdings` |
| `my/certificates` | `portal-my-certificates` |
| `my/wallet` | `portal-my-wallet` |
| `my/loans` | `portal-my-loans` |
| `my/candidacy` | `portal-my-candidacy` |
| `my/candidate-cases` | `portal-my-candidate-cases` |
| `my/proxies` | `portal-my-proxies` |
| `my/loans/:id` | `portal-my-loan-detail` |
| `account` | `portal-account-center` |

### 1.4 Administration — `src/router/routes-admin.ts` (14 routes)

| Path | Route name |
|---|---|
| `admin` | `admin-home` |
| `admin/elections` | `admin-elections` |
| `admin/elections/:electionId/candidates` | `admin-election-candidates` |
| `admin/elections/:electionId/candidate-cases` | `admin-election-candidate-cases` |
| `admin/public-content` | `admin-public-content` |
| `admin/corporate-site` | `admin-corporate-site` |
| `admin/public-site-layout` | `admin-public-site-layout` |
| `admin/tasks` | `admin-task-operations` |
| `admin/audit-security` | `admin-audit-security` |
| `admin/platforms` | `admin-platform-applications` |
| `admin/domains` | `admin-platform-domains` |
| `admin/integrations` | `admin-integrations` |
| `admin/integrations/tenant` | `admin-tenant-integrations` |
| `launcher` (redirect) | `admin-account-center` |

### 1.5 Finance — `src/router/routes-finance.ts` (2 routes)

| Path | Route name |
|---|---|
| `/` | Finance dashboard (unnamed child) |
| `finance` | `finance-workspace` |
| `account` | `finance-account-center` |

The finance router has two named routes plus the unnamed dashboard child; the route tree contains three child views.

### 1.6 Public Corporate Website — `public-entry/main.ts` (11 routes)

| Path | Route name |
|---|---|
| `/` | `public-home` |
| `/applications` | `application-directory` |
| `/contribute` | `public-content-contribution` |
| `/verify` | `public-document-verification` |
| `/legal` | `public-legal-center` |
| `/legal/:slug` | `public-legal-document` |
| `/:locale(am|en)/media/:collection(gallery|slides|videos)` | `public-media-collection` |
| `/:locale(am|en)/media` | `public-media-directory` |
| `/:locale(am|en)/:collection(news|announcements|blog)` | `public-editorial-directory` |
| `/:locale(am|en)/content/:type/:slug` | `public-corporate-entry` |
| `/:locale(am|en)/:slug` | `public-corporate-page` |

Public-site routes already encode `am|en` in several URL patterns and fetch CMS content with the locale. Root, applications, contribution, verification and legal routes need explicit review because they do not all derive locale from the same route parameter.

## 2. Existing locale infrastructure and root causes

- `src/stores/locale.ts`: Pinia locale state supports `am` and `en`, persists to `arna.locale`, defaults to Amharic.
- `src/App.vue`: synchronizes the locale store to `document.documentElement.lang` and direction.
- `src/core/api/client.ts`: propagates the active document language to API requests through `Accept-Language`.
- `package.json`: Vue 3, Pinia and Vue Router are present; no Vue I18n package or `createI18n` registration exists.
- Frontend label modules are mostly static Amharic objects. The Finance workspace has a separate English label object and a local computed switch, proving a one-off pattern rather than a shared service.
- Public CMS pages have locale-aware API retrieval, but static route chrome and public utility pages have independent localization logic.

The defect is therefore not primarily a locale persistence issue. The locale state changes, but most components do not read locale-aware message resources.

## 3. String and translation registry inventory

### 3.1 Shared shell, navigation and global chrome
- `src/router/shell-labels.ts`: `aranaBrandLabels`, `aranaFooterLabels`, `arnaShellLabels`, user-menu and navigation registries for Workspace, Portal and Finance.
- Consumers to migrate: AppShell, AppHeader, AppSidebar, AppFooter, launcher, portal layout, finance layout, admin layout, breadcrumbs, user menu, notification menu and language selector.
- Confirmed gap: several shell/nav/footer registries are Amharic-only or have mixed locale coverage.

### 3.2 Authentication, legal and error pages
- `src/router/auth-labels.ts`: login, registration, forgot/reset password, verification and resend-verification forms.
- `src/router/legal-labels.ts`: Legal Center hub, legal document metadata and status labels.
- `src/router/pages/ErrorRoute.vue` and shared route wrappers: error, maintenance, access-denied and server-error copy.
- First-login password change and public file-share labels must be included in component-level scan.

### 3.3 Workspace feature label registries
- `src/features/dashboard/labels.ts`
- `src/features/executive-overview/labels.ts`
- `src/features/files/labels.ts`
- `src/features/shareholders/labels.ts`
- `src/features/wallet/labels.ts`
- `src/features/loans/labels.ts`
- `src/features/governance/labels.ts`
- `src/features/tasks/labels.ts`
- `src/features/appointments/labels.ts`
- `src/features/communications/` (announcements, communications and CMS-owned copy)
- `src/features/people/`
- `src/features/calendar/`
- `src/features/account/`
- `src/features/notifications/`

### 3.4 Portal feature label registry
- `src/features/portal/labels.ts`: portal home, own shareholdings, certificates, wallet, loans and loan detail.
- Portal candidacy, candidate cases, proxy authorizations and account center require their own component-string inventory; not all are represented by this one label module.

### 3.5 Administration feature surfaces
- Admin dashboard/overview route wrappers.
- Election workspace, candidate list and candidate-case review.
- Public content/CMS review, corporate-site editor and public-site layout manager.
- Task operations, audit/security, platform applications, domains and integrations.
- Admin currently has no single central admin label registry identified in the route module; each component and wrapper must be scanned.

### 3.6 Finance feature surfaces
- `src/features/finance/labels.ts`: Finance workspace registry has Amharic and English objects.
- `FinanceWorkspaceView.vue` chooses English labels with a local locale computed.
- `FinanceDashboardView.vue`, FinanceLayout and account center need the same shared translation contract; the existing local switch must be removed during migration.

### 3.7 Public-site surfaces
- `src/public-site/PublicHome.vue`, `CorporateDynamicHome.vue`, `ApplicationDirectory.vue`, `PublicContributionRoute.vue`, `PublicVerificationRoute.vue`.
- `CorporatePageRoute.vue`, `CorporateEntryRoute.vue`, `CorporateContentDirectoryRoute.vue`.
- CMS content, SEO titles/descriptions, media metadata, legal and verification copy.
- CMS-authored bilingual content is data and must be displayed in the selected language; it must not be overwritten by static UI translations.

## 4. String classes to inventory and migrate

Every rendered string must be classified as one of:
1. Static interface chrome: brand-adjacent labels, navigation, page headings, buttons, links.
2. Form content: field labels, help text, placeholders, required markers, validation and submission feedback.
3. Data presentation: column headers, status labels, badges, filters, date/number/currency formats.
4. Interaction states: loading, empty, error, confirmation, success, permission-denied and retry states.
5. Accessibility and metadata: aria-label/title, tooltips, screen-reader announcements, document title, SEO metadata.
6. Dynamic domain content: API/CMS values, enum labels, notification text and server validation errors.
7. User-entered or legally authoritative content: names, uploaded documents, legal text and shareholder records. Preserve source data; only select an available localized representation.

## 5. Localization ownership and migration rules

- Static UI strings belong in the shared message catalogue, grouped by domain and surface.
- Domain-specific message groups may be split into feature files, but must be registered in the same locale service and have identical key coverage in `am` and `en`.
- Public CMS content remains locale-selected server data; the static public shell uses the shared translator.
- API validation/domain errors need stable error codes mapped to frontend translations; do not translate by brittle matching of English/Amharic prose.
- Ethiopian calendar and currency formatting remain formatters, not string dictionaries. They must accept the active locale as an explicit input.
- Corporate-approved names and brand strings remain canonical; translate surrounding descriptive UI.
- Never silently fall back to Amharic while the selected locale is English. Missing English keys must fail the localization contract in CI and show a controlled visible fallback in development.

## 6. A1 findings and exit criteria

**Confirmed root cause:** there is no shared frontend translation runtime, and the majority of static label registries contain only Amharic values. The locale store and API language header are functioning as separate concerns.

**A1 source route inventory:** 16 shared routes, 35 Workspace routes, 9 Portal routes, 14 Admin routes, 3 Finance child views, and 11 Public routes. These are route-table entries, not a count of unique screens; shared routes are mounted by more than one authenticated build. Route coverage is closed at the declared route-table level.

**Prior A1 closeout evidence (historical baseline `e20e202e7f1491341c6faf8088b728c4db2e76de`, exact candidate SHA `c91e674ac5a71a2216066f6e0823637c8a9a726d`):**
- Nine exact-SHA GitHub Actions runs completed successfully: `49249348762`, `49249348652`, `49249405117`, `49249405296`, `49249405318`, `49249405190`, `49249405246`, `49249405225`, and `49249405124`.
- `tests/localization-foundation-contract.test.mjs`: 3 passed, 0 failed, 0 skipped.
- `npm run audit:localization-strings`: scanned 423 source files; reported 3,262 Ethiopic-script candidate lines across 116 files.
- Generated artifact: `arna-localization-inventory-c91e674ac5a71a2216066f6e0823637c8a9a726d`, artifact ID `16732913888`, containing Markdown and JSON reports. The archive was downloaded and both files inspected.
- `vue-tsc --noEmit` and the Workspace, Portal, Admin, Finance and Public production builds passed in the frontend verification jobs.
- All exact-SHA job conclusions were successful. Conditional skip notes: the push-triggered frontend run skipped three host/launcher-specific steps; those steps executed successfully on the pull-request frontend run. Browser suites also reported a small number of explicitly skipped tests (for environment/conditional coverage); no workflow job failed. The other workflow jobs completed their configured steps successfully.

**Current-mainline refresh (PR #237):**
- Exact branch head: `4c2f7f51d2d588aa3905b6745a2e0e337affb3a5`; frontend push verification run: `49260905191`.
- Shared localization foundation contract passed; the source inventory audit and artifact upload completed successfully.
- `npm run audit:localization-strings` scanned 424 source files and reported 3,273 Ethiopic-script candidate lines across 116 files: 2,653 script/comment candidates and 620 template/attribute candidates.
- Uploaded exact-SHA artifact: `16738165886` (`arna-localization-inventory-4c2f7f51d2d588aa3905b6745a2e0e337affb3a5`), containing JSON and Markdown inventories.
- Highest-count files include Loans labels (308), Shareholders labels (201), Governance proxy view (190), Wallet labels (190), Legal content (179), Files labels (140), Auth labels (138), Calendar workspace (124), Governance labels (113), and Portal labels (107). These counts are candidate lines, not confirmed untranslated UI strings.

**A1 scope boundary:** the scanner is a line-level Ethiopic-script candidate finder, not a Vue AST/SFC semantic extractor. Its 3,262 lines include possible comments, brand strings, examples and non-rendered data. It does not identify English-only hardcoded strings. Therefore A1 is closed for route-table coverage, primary registry mapping and reproducible source-level candidate inventory; it does not certify that every rendered string has been semantically classified. Route-to-component-to-message-key mapping and English-only raw-string detection are explicit A2/A3 implementation controls.

## 7. A1 → A2/A3 implementation sequence

1. Establish the shared typed translation API and paired `am`/`en` message catalogues.
2. Migrate shared shell/navigation first so every app gets consistent language switching.
3. Migrate shared authentication, legal, error and account surfaces.
4. Migrate Workspace, Portal, Admin and Finance domain messages by route ownership.
5. Migrate Public static UI separately from locale-specific CMS content.
6. Add AST-based missing-key and raw-user-facing-string checks, then browser tests for all five builds and both locales.

