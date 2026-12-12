# ARNA Dashboard A3-W0/W1 Implementation Freeze — App

**Status:** A3-W0 client contract implemented / exact-SHA acceptance passed / A3-W1 not started  
**Lifecycle:** A2 closed for repository/source audit. App A3 work is prepared only.  
**Base:** `main` at `229e397e8a82814d8198c9226108b90e66b159ab`  
**Branch:** `feat/dashboard-a3-w0-w1-app-2026-12-13`  
**Depends on:** API W0 contract freeze and W1 endpoint contract acceptance.

## 1. Frozen App scope
- Consume the API family registry and composition contract; do not duplicate business aggregation or authorization logic in Vue.
- Add a dashboard-family route only after API endpoint, payload version and access semantics are stable.
- Keep Workspace `/dashboard` as a feature launcher; do not repurpose it as the enterprise metrics dashboard.
- Preserve the existing Executive Overview and Admin platform overview routes and their independent access controls.
- Use route guards only as UX affordances. The API remains the security boundary.
- Render typed loading, empty, partial, unavailable, stale and forbidden states; never translate missing/inaccessible values into zero.
- Preserve responsive desktop/tablet/mobile layouts, Amharic-first labels, Ethiopian-calendar presentation and current ARNA design tokens.
- Do not introduce cross-tenant/entity/currency totals in client code.

## 2. Exact-SHA App gates
For every candidate App SHA:
1. CI must check out the exact candidate SHA and assert `git rev-parse HEAD` equals the expected SHA.
2. Frontend lint/type/build and full frontend unit/contract suite.
3. Dashboard registry/composition API contract tests against versioned fixtures or a controlled API test environment.
4. Route ownership and route-guard tests; verify no duplicate route names or path collisions.
5. Permission UX tests for hidden, forbidden, revoked and partially authorized widgets, while confirming API enforcement remains authoritative.
6. Browser tests for desktop, tablet and mobile responsive behavior.
7. Accessibility checks for keyboard navigation, focus order, labels, contrast and loading/error announcements.
8. Localization/calendar formatting tests for Amharic-first and Ethiopian-calendar presentation.
9. No-store/private-data handling tests; no sensitive dashboard payloads in local/shared caches or browser logs.
10. Regression tests for existing Workspace launcher, Executive Overview, Admin overview, Finance host and Portal routes.
11. Build checks for all deployed App surfaces required by the current release matrix.
12. Inspect every workflow job and step, including skipped/cancelled steps and test skip reasons.

A pass is valid only for the exact candidate SHA. A later commit invalidates the previous candidate's gate evidence.

## 3. Sequencing / dependency gates
- App W0 is contract alignment and UI state model only; no endpoint assumption may be implemented before API contract review.
- App W1 integration begins only after API W0 schema and API W1 route contract are accepted.
- Route registration is the final W1 integration step, after API compatibility and browser tests pass.
- Keep App integration commits separate from API implementation commits; record the exact API SHA/contract version used by each App candidate.
- No App merge, release or production deployment is authorized by this freeze.

## 4. Branch discipline
- App implementation starts only on `feat/dashboard-a3-w0-w1-app-2026-12-13`, based on the audited App main SHA above, or a replacement branch based on a newly confirmed main.
- Do not merge/rebase the legacy `feat/dashboard-a3-registry-composition` branch wholesale: it diverges (31 commits ahead / 1,153 behind the audited App main) and needs selective review.
- No public authenticated dashboard links; preserve public/private route boundaries.
- Do not change production configuration or deployment behavior.

## 5. Baseline evidence
- App A2 route/page/API ownership matrix: `docs/dashboard/ARNA-DASHBOARD-APP-INTEGRATION-PLAN-001-v1.0.0.md`.
- App A2 documentation head: `57b1132c773ea2a6ab0f648ec6ebe23217fbbad2`.
- App main base used for this isolated branch: `229e397e8a82814d8198c9226108b90e66b159ab`.
- API W0/W1 contract dependency: `feat/dashboard-a3-w0-w1-api-2026-12-13`.
- Baseline API runs `49016327731`, `49016327678`, `49016327705`, `49016327718` passed on API SHA `367f7f63c7ce9af049cc546f4901dacb74c46a2c`; they are not App A3 test evidence.


## 6. W0 implementation and acceptance evidence
- Type contract: `src/features/dashboard-runtime/contracts.ts`.
- Runtime metadata validator: `src/features/dashboard-runtime/manifest-validator.mjs`.
- Focused Node tests: `tests/dashboard-family-manifest-contract.test.mjs`.
- Package test command: `npm run test:dashboard-family-manifest-contract`.
- Frontend CI runs this contract test on every candidate commit.
- Frozen App W0 candidate SHA: `8da519128a6fa045f217a12b8c9cabdb697f6b51`.
- Current branch head after workflow hardening and evidence closure: `241ba2b7121294531e58c4f8da1d73c0dbc0b054`; the workflow/evidence commits do not change the frozen W0 candidate under test.
- Draft PR: https://github.com/akefadaka-git/arna-app/pull/214.
- Exact paired MySQL browser SSO run: https://github.com/akefadaka-git/arna-app/actions/runs/49040918296 (run 49040918296).
- Actual checkout verified in job logs and exact-SHA assertions: App `8da519128a6fa045f217a12b8c9cabdb697f6b51`; API `4b6e8595ea2c118a8cf3bd7fbc1f70eaa9d4178d`.
- Job conclusion: success. All 43 reported steps, including checkout, exact-SHA assertion, isolated MySQL provisioning, five production builds/preview hosts, browser verification, cleanup and artifact upload, completed successfully; no skipped steps.
- Browser acceptance: Playwright reported `2 passed` (8.8s), zero failed. Gate covers browser login, five-host builds, cross-platform SSO, authorization and revocation.
- API paired-candidate PHPUnit residual skips: **38 total** (27 MySQL concurrency/locking, 8 MySQL schema/trigger/constraint, 2 seeder/bootstrap prerequisite, 1 tenant-subdomain test). These are not browser-run skips and remain visible coverage debt; see the API evidence record and run 49037288015.
- Diagnostic artifact: [arna-auth-sso-browser-d9a6c4a22ca55a91717ccd48e2246944039ba77f](https://github.com/akefadaka-git/arna-app/actions/runs/49040918296/artifacts/16645570461); SHA-256 `cbe53f5cae5a33010e6b483e15f0a057a1710aae7a288a13af2e6997d4b4afcb`; retained by GitHub through 2026-12-19.
- An earlier PR-event run tested App `25fc59e...`; it is not used as evidence for the frozen candidate. The push-event run above closes that SHA discrepancy.
- **W0 App acceptance: PASS for the frozen App/API pair above.** W1 remains unstarted and depends on API W0 acceptance plus the API W1 endpoint contract.
- No merge, production deployment, production migration/seeding or permission grant is authorized by this evidence record.
