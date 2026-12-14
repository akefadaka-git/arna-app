# ARNA Unified AppShell — A2 Five-Application Audit and Gap Register

- **Document ID:** ARNA-APPSHELL-A2-002
- **Version:** 1.0
- **Status:** **A2 AUDIT COMPLETE — VISUAL EVIDENCE GAPS RECORDED**
- **Audit date:** 2026-12-14
- **Repository:** `akefadaka-git/arna-app`
- **Mainline audit baseline:** `c9fc44b2b7be7665bd63b3e7ea8e0fef3919e2c1`
- **Validated PR candidate:** #237, head `57daba7da1ba109ec014f5cb436afb733749e200`
- **Frozen design authority:** `docs/ARNA_APPSHELL_A2_DESIGN_FREEZE_2026-12-14.md`
- **Audit scope:** Workspace, Shareholder Portal, Administration, Finance and Public Corporate Website.

## 1. Executive result

**Current AppShell maturity: 7.4/10 (measured engineering/design estimate).**

The shared platform architecture is strong and the five builds have meaningful functional and accessibility coverage. The principal limitation is not a missing design-system foundation. It is the gap between a mature shared component foundation and a consistently polished, fully evidenced, real-content experience across every application.

The audit confirms:
- Four authenticated experiences compose the shared AppShell through their existing layouts.
- The Public Corporate Website correctly uses a separate anonymous layout and route table.
- All five applications retain independent entry points/build outputs.
- The canonical Light Fusion token and brand foundations exist.
- Amharic-first/E.C.-first foundations exist; English and G.C. are supported alternatives.
- The current authenticated header is denser than the newly frozen A2 target.
- Current authenticated shell screenshots use mounted placeholder child routes, not representative live dashboards.
- The public browser suite is functional and broad, but no public visual screenshot was included in the reviewed visual artifact.
- AppShell-specific open mobile-drawer evidence is missing.
- The generated localization candidate inventory still requires human classification and migration.

This is an evidence-based A2 audit, not a claim that the platform is production-ready or already 10/10.

## 2. Baseline and evidence provenance

### 2.1 Source baselines

| Source | Exact revision | Interpretation |
|---|---|---|
| `main` | `c9fc44b2b7be7665bd63b3e7ea8e0fef3919e2c1` | Authoritative code baseline at audit |
| PR #237 | `57daba7da1ba109ec014f5cb436afb733749e200` | Unmerged shared localization candidate used for additional verification |
| API paired with PR #237 | `c95f98e58b38a5cec900e00b97d31b0b6dd992ad` | Exact API revision used by Finance integration check |

PR #237 remains open and is not treated as merged mainline functionality in this audit.

### 2.2 Exact-SHA CI evidence

PR #237 head `57daba7da1ba109ec014f5cb436afb733749e200` has **8/8 check runs completed successfully** at the time of final inspection.

Relevant workflow runs:
- [Frontend verification — run 49323816970](https://github.com/akefadaka-git/arna-app/actions/runs/49323816970)
- [Public corporate website A4 verification — run 49323816674](https://github.com/akefadaka-git/arna-app/actions/runs/49323816674)
- [Finance API-to-App integration — run 49323816659](https://github.com/akefadaka-git/arna-app/actions/runs/49323816659)

The frontend workflow:
- Asserted the exact checked-out App SHA.
- Built all five independent application outputs.
- Verified brand identity and five application identity assets.
- Ran responsive AppShell and launcher checks.
- Ran the public browser contract suite: **17 passed**.
- Ran the visual-library browser review: **1 passed**.
- Ran Finance workspace browser checks: **5 passed**.
- Ran calendar browser checks: **8 passed**.
- Ran task workspace browser checks: **3 passed**.
- Ran appointment browser checks: **5 passed**.
- Ran governance meeting browser checks: **4 passed**.
- Ran authenticated shell host gates for Workspace, Administration, Finance and Shareholder Portal.
- Ran the open command-search capture at eight viewport widths in both locales.
- Reported no serious/critical Axe violations in the reviewed AppShell launcher scan.

The shell-host test intentionally captures the shared header once on Workspace. Its Admin, Finance and Portal runs report one expected skip each for the duplicate shared-header capture test; these are not failed checks. They do not establish that each host has a separately captured open mobile drawer.

The Public workflow independently asserted its exact source SHA, built the public output, and passed its 17-test browser suite. The Finance integration run paired the exact App and API SHAs, initialized an isolated MySQL-backed API, and passed its Finance document-link integration test.

### 2.3 Visual evidence actually inspected

Reviewed artifact:
- [Visual review artifact — run 49323816970](https://github.com/akefadaka-git/arna-app/actions/runs/49323816970)
- Artifact: `arna-visual-review-7e08ec9cd54c364ec52ab32a8f3f61d76f26ae35`
- 30 image files.

Evidence includes:
- Workspace, Portal, Administration and Finance shell screenshots at 390, 768 and 1440 px.
- Shared header and open command-search screenshots across eight widths and both locales.
- Launcher and visual-library screenshots.

**Important evidence limitation:** the four authenticated shell screenshots mount the actual shell/layout components around a synthetic child page titled “ARNA [application] mounted route”. They prove shell composition and responsive chrome, but they do not prove the visual quality of the actual Workspace dashboard, Portal home, Administration dashboard or Finance landing page. The public release artifact is a built package, not a public-site screenshot set.

## 3. Application-by-application findings

Scores assess the shell and its current evidence, not the entire feature domain or production service.

### 3.1 Workspace — 7.4/10

**Strengths**
- Shared authenticated AppShell composition is in place.
- Workspace is the primary shared-shell host and the test fixture captures the shell and common header.
- Executive Overview, dashboard and operational route contracts exist.
- Search, account center, notification and authorized launcher contracts are covered by the broader verification suite.
- Footer runtime layout has a specific desktop geometry assertion.

**Gaps**
- The screenshot child content is a placeholder, not the real executive dashboard.
- The four-row authenticated header on current main is visually dense and exceeds the A2 compact target.
- The AppShell-specific mobile drawer open/close/focus lifecycle is not evidenced in the current shell screenshot suite.
- The shell needs a realistic role/tenant fixture to assess actual navigation density and contextual actions.

**Priority:** P1 — capture real Workspace dashboard and open-drawer states; implement compact header only after the A2 freeze.

### 3.2 Shareholder Portal — 7.2/10

**Strengths**
- Portal is an independent application with a dedicated PortalLayout and route tree.
- It reuses the shared AppShell without inheriting Workspace routes.
- Portal-specific navigation and account-menu extension points exist.
- Shareholder, certificate, loan, proxy and governance route contracts are present.
- The host shell passes the exact-SHA browser gate.

**Gaps**
- Current shell screenshots show placeholder content rather than shareholder home, holdings, certificates or personal financial records.
- Portal-specific navigation hierarchy and first-use experience have not been visually evaluated with realistic shareholder permissions/data.
- No separate portal open-drawer capture or role-variation screenshot is present.
- Portal localization still depends on the remaining feature-label migration, not only the shared shell catalogue.

**Priority:** P1 — capture the real portal landing page, holdings/certificates states and permission-filtered navigation.

### 3.3 Administration — 7.3/10

**Strengths**
- Independent AdminLayout and application entry point.
- Shared AppShell and permission-filtered navigation model.
- Permission-scoped administration overview and task-operation contracts.
- CMS lifecycle and editorial controls have dedicated browser/contract coverage.
- Host shell passes its exact-SHA browser gate.

**Gaps**
- Current screenshot uses a placeholder child page rather than the actual Administration operations dashboard.
- The breadth of administrative navigation needs role-based density review; the shell should not expose an undifferentiated tree to every admin role.
- No AppShell-specific open mobile drawer evidence.
- Security/audit alerts, platform status and pending actions need a realistic, authorized dashboard composition review.

**Priority:** P1 — capture Admin owner/operator/read-only role states and real operations overview.

### 3.4 Finance — 7.5/10

**Strengths**
- Independent FinanceLayout, Finance entry point and build.
- Shared authenticated AppShell and permission-aware access conventions.
- Finance workspace route, API, ledger, source-mapping and tenant contracts are covered.
- Exact App/API paired integration passed against an isolated MySQL instance.
- Finance journal, trial balance, mapping and document-link behavior have stronger integration evidence than a static shell screenshot alone.

**Gaps**
- The shell screenshot still uses placeholder child content, not a real finance dashboard.
- No real financial KPI, journal, reconciliation or approval states were visually inspected as a cohesive landing page.
- Financial density, amount formatting, E.C./G.C. reporting labels and chart accessibility need a real data review.
- No AppShell-specific mobile drawer evidence.

**Priority:** P1 — capture a realistic finance overview and journal/reconciliation workflow in both locales and calendar preferences.

### 3.5 Public Corporate Website — 7.7/10

**Strengths**
- Correctly separate PublicSiteLayout, independent public router and anonymous entry point.
- Does not import authenticated session bootstrap or private route tree.
- Public header filters authenticated application hosts.
- Public locale switching, mobile navigation, Escape/outside-click closure and focus restoration are covered.
- Public home, CMS pages, content entries, legal, verification and contribution routes are covered.
- Seven viewport widths are tested for overflow.
- Public browser suite reports 17 passed, with serious/critical Axe scans on selected routes.
- CMS-approved content and fallback states are tested without inventing unpublished corporate sections.

**Gaps**
- No public-site visual screenshot was included in the reviewed 30-image artifact.
- Public header uses its own styling and responsive rules; its visual relationship to Light Fusion should be reviewed on real published content.
- The public menu, footer, sidebar and CMS content need screenshot review at mobile/tablet/desktop, not only browser assertions.
- The public site has no E.C. preference control in its shared shell contract; date-bearing public content must still format dates consistently.

**Priority:** P1 — add public visual captures for Amharic/English home, CMS page, legal and verification states.

## 4. Measured scorecard

### 4.1 Application scores

| Application | Score | Principal reason |
|---|---:|---|
| Workspace | 7.4 | Strong shared shell; real dashboard visual evidence missing |
| Shareholder Portal | 7.2 | Correct separate app; portal-specific real-content evidence missing |
| Administration | 7.3 | Strong permission/operations contracts; real admin landing visual evidence missing |
| Finance | 7.5 | Stronger real API/MySQL integration evidence; real finance dashboard visual evidence missing |
| Public Website | 7.7 | Strong independent public boundary and browser contracts; visual capture missing |
| **Five-app mean** | **7.42 → 7.4** | Evidence-based baseline |

### 4.2 Cross-platform dimensions

| Dimension | Score | Evidence-based assessment |
|---|---:|---|
| Brand identity and Light Fusion fidelity | 8.5 | Canonical logo, tokens, fonts and five app marks; public visual alignment still needs review |
| Shared shell architecture and boundaries | 9.0 | Four authenticated shells share AppShell; Public remains isolated |
| Header, navigation and command search | 6.5 | Functionality exists; current four-row header is too dense against the A2 target |
| Account center and logout | 7.5 | Shared account routes/actions and exact-SHA account pair checks exist; full role/interaction matrix remains |
| Amharic-first and English parity | 7.0 | Shared localization candidate passes; feature-level coverage remains incomplete |
| E.C.-first and G.C. support | 8.0 | Shared calendar utility and browser contracts exist; cross-application real-report verification remains |
| Dynamic workflows and personalization | 6.5 | Launcher/search/notifications/workflows exist; adaptive real-data dashboard and unified AI are not complete |
| Responsive behavior | 8.3 | Seven-width shell/public checks and eight-width header captures exist; mobile drawer evidence remains |
| Accessibility | 8.6 | Axe/WCAG checks, keyboard and public focus behavior are covered; manual AT review remains |
| Performance, security and test reliability | 8.0 | Exact-SHA five-build, SSO, tenant and Finance integration gates pass; production telemetry and full route-level evidence remain |

The five-application mean is the headline score. The dimension scores are diagnostic and are not a second independent overall score.

## 5. Gap register — ordered by priority

### P1 — Must close before the 10/10 visual acceptance gate

| ID | Gap | Measured baseline | Required closure / evidence |
|---|---|---|---|
| A2-01 | Header density | Four visual rows on current main; A2 target is one primary band plus one optional context band | Compact header without losing brand, actions, tenant context or breadcrumbs; capture at 320–1440 px |
| A2-02 | Real authenticated-page visuals | 12 shell images across four apps at 390/768/1440; child page is placeholder | Capture real Workspace, Portal, Admin and Finance landing/dashboard routes with authorized fixtures |
| A2-03 | Public visual evidence | 0 public screenshots in reviewed visual artifact | Capture Public home, CMS page, legal and verification at mobile/tablet/desktop in Amharic and English |
| A2-04 | AppShell mobile drawer | Generic Drawer interactions are tested; AppShell-integrated drawer open state is not captured in the reviewed shell suite | Test open/close, Escape, backdrop, route dismissal, focus containment/restoration and scroll behavior |
| A2-05 | Feature-level localization | Candidate inventory: 425 files scanned, 3,352 Ethiopic-script candidate lines in 117 files | Classify actual UI strings; migrate in test-backed batches; achieve zero unintended untranslated visible strings in all five apps |
| A2-06 | Calendar parity in real workflows | Shared E.C./G.C. utility and calendar browser checks exist | Validate real dates, date pickers, reports, exports, Pagume and year transitions in all five applications |
| A2-07 | Role-specific navigation density | Permission filtering exists; current screenshots do not show representative role permutations | Capture at least representative owner/operator/read-only or shareholder role states and assert only permitted entries appear |
| A2-08 | Real dashboard intelligence | Dashboard and workflow routes exist; fixture shell screenshot has no live business data | Use source-backed API fixtures and show contextual actions, useful empty/loading/error states and no invented metrics |

### P2 — Quality and differentiation improvements

| ID | Gap | Required closure |
|---|---|---|
| A2-09 | Cross-app visual rhythm | Align page-title spacing, content width, card density, table/action hierarchy and contextual panels without flattening domain differences |
| A2-10 | Unified account-center polish | Verify profile/preferences/security/logout interactions and tenant/session invalidation consistently on all four authenticated hosts |
| A2-11 | Public Light Fusion alignment | Compare public header, navigation, footer, forms and content components against shared brand/token rules; keep public-specific layout boundary |
| A2-12 | Context-aware personalization | Add saved views/widget personalization only where persistence/API support exists and permissions remain authoritative |
| A2-13 | AI readiness | Specify ARNA AI read/recommend/draft/execute permission model, auditability and confirmation rules before implementation |
| A2-14 | Manual accessibility | Keyboard and screen-reader review in Amharic and English; automated Axe results alone are insufficient |
| A2-15 | Performance baseline | Record per-build bundle sizes, route chunking, image/font loading and Core Web Vitals on representative devices |

### P3 — Optional refinements after P1/P2

- Fine-grained motion tuning within existing motion tokens.
- Additional application-specific empty-state illustrations.
- Saved workspace presets and user-controlled density only after usability testing.
- Additional date/numeral presentation preferences that do not alter canonical data.

## 6. No-regression invariants

All A3 work must preserve:
- The Light Fusion light-only theme and canonical `--arna-*` token substrate.
- Approved corporate emblem, `logo.png` and `favicon.png`.
- Amharic default locale and E.C. default calendar.
- Four independent authenticated application builds and the independent public build.
- Shared AppShell composition contracts and PublicSiteLayout separation.
- Existing Sanctum, SSO, tenant, permission, API and domain-service contracts.
- API-authoritative application launcher and server-side authorization.
- Public-site exclusion of private application links.
- Reduced-motion, forced-colors, keyboard and focus behavior.
- Existing Finance, shareholder, governance, account, notification and public CMS behavior.
- Exact-SHA verification and free GitHub Actions.

No API, database, production data, SSO, authentication, CMS, merge or deployment change is authorized by this audit.

## 7. A3 implementation order

1. Close the evidence gaps first: add real route fixtures and capture all five applications, including open drawer states.
2. Implement A2-01 compact header as a focused shared-shell change with slot/event contract tests.
3. Complete the shared drawer lifecycle tests and role-based navigation visual matrix.
4. Continue the generated localization inventory in reviewed, bounded batches.
5. Verify E.C./G.C. behavior against real feature forms, reports and exports.
6. Harmonize real dashboards and contextual action patterns across the four authenticated apps.
7. Add public-site visual review without merging it into the authenticated AppShell.
8. Run the complete exact-SHA five-build, browser, accessibility and integration gate; inspect logs, skips, screenshots and artifacts.
9. Independent review before merge/deployment preparation.

## 8. A2 disposition

- **A2 design specification:** Frozen in `ARNA_APPSHELL_A2_DESIGN_FREEZE_2026-12-14.md`.
- **A2 source and functional audit:** Completed for the five application shells.
- **A2 visual audit:** Completed for the available authenticated shell screenshots; Public visual screenshot evidence and real authenticated dashboard visuals remain explicit gaps.
- **Overall measured maturity:** **7.4/10**.
- **Implementation readiness:** Ready to begin bounded A3 work after this freeze.
- **10/10 acceptance:** Not achieved.
- **Production deployment readiness:** Not assessed or authorized.

The next implementation unit is **A3.1 — Compact authenticated AppHeader + AppShell drawer evidence**, beginning with the shared header and AppShell browser fixtures. Do not start a broad visual rewrite or introduce a second design system.


## 10. Post-merge mainline evidence refresh — 2026-12-15

The original audit baseline was `c9fc44b2b7be7665bd63b3e7ea8e0fef3919e2c1`. It is superseded for current-mainline verification by:

- **Main SHA:** `ad8fbc684d4c0400c28d690999c83c078555cb17`.
- **PR #237:** merged; the shared bilingual localization foundation is present in main.
- **Exact-SHA frontend workflow:** [49405792686](https://github.com/akefadaka-git/arna-app/actions/runs/49405792686) — success, all five outputs built, browser and responsive/accessibility gates completed.
- **Visual evidence:** 30 responsive screenshots and 32 AppHeader/command-search screenshots were generated and inspected. Three duplicate authenticated-host screenshot tests were conditionally skipped because the shared shell capture runs on Workspace. The Admin Integration Center contract was also skipped because its test script postdates the baseline SHA.
- **Localization scan:** 425 files, 3,439 heuristic candidates in 117 files. Candidate counts are not confirmed defect counts; classification and migration remain open.
- **Accessibility qualification:** the launcher Axe scan reported no violations; contrast evaluation was incomplete for gradient-backed elements. The manual footer contrast audit measured the listed tested text/link combinations above 4.5:1.
- **Real-content evidence remains incomplete:** authenticated host captures mount placeholder child routes, not realistic Workspace, Portal, Administration or Finance dashboards. A public visual screenshot set is also absent. The successful shell/browser workflow therefore does not establish visual acceptance of real dashboard content.

### Updated A2 decision

The frontend A2 evidence baseline is reconciled on `ad8fbc684d4c0400c28d690999c83c078555cb17`. The original 7.4/10 maturity estimate remains a conservative evidence-based baseline; the newer workflow validates shell/build behavior but does not close real dashboard content, public visual review, full feature-localization classification or the Admin Integration Center test gap. Do not increase the maturity score solely because the workflow passed.

This is a documentation/evidence refresh only. It does not authorize A3 source changes, PR #239 merge, API/database/authentication/SSO/tenant/permission changes, or deployment.
