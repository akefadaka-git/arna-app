# ARNA Dashboard A3-W1.1 Exact-SHA Acceptance Record — App

**Date:** 2026-12-13  
**Repository:** `akefadaka-git/arna-app`  
**Branch:** `feat/dashboard-a3-w0-w1-app-2026-12-13`  
**PR:** [#214](https://github.com/akefadaka-git/arna-app/pull/214) — open, draft, unmerged  
**Accepted App candidate SHA:** `eccd2633dfc8241c274ad5150b9f1299eda9edcb`  
**Paired API contract SHA:** `9c16d860dadc15629a9beb93b7d04cda223f3008`  
**Contract version:** `1.0.0`

## Exact-SHA frontend verification

- [Push exact-head run 49044311652](https://github.com/akefadaka-git/arna-app/actions/runs/49044311652) — **success**. The workflow expected and checked out `eccd2633dfc8241c274ad5150b9f1299eda9edcb`.
  - Node contract/unit suites: 33 suites, 280 tests passed, zero failures, zero test skips.
  - Browser suites: 96 tests passed.
  - Five-platform build and build-boundary checks passed.
  - New dashboard-family runtime contract test passed.
- [PR verification run 49044318130](https://github.com/akefadaka-git/arna-app/actions/runs/49044318130) — **success**. The PR merge candidate `469f85e248ba2bed4db29104eb36d05d5faf3109` was checked out and its ancestry check verified the exact PR head `eccd2633dfc8241c274ad5150b9f1299eda9edcb`.
  - Node contract/unit suites: 36 suites, 301 tests passed, zero failures, zero test skips.
  - Browser suites: 110 tests passed.
  - Five-platform build and PR-only downstream gates passed.
  - No workflow steps were skipped.

## Conditional push skips

The push-event run intentionally skipped these four steps because their workflow conditions reserve them for PR/main events:

1. Verify five-domain Finance host, shared shell and application-access contracts.
2. Verify authenticated platform links and public navigation boundary.
3. Verify launcher search, category filtering and empty states.
4. Verify authenticated hosts sequentially: Workspace, Administration, Finance, Shareholder Portal.

These were not counted as passing in the push run. All four executed in the PR verification run, which completed successfully. No Node or browser tests were skipped.

## Supporting App integration gates

All passed against the same PR head:

- Isolated MySQL browser SSO: [49044318122](https://github.com/akefadaka-git/arna-app/actions/runs/49044318122).
- Public build, CMS and WCAG browser checks: [49044318151](https://github.com/akefadaka-git/arna-app/actions/runs/49044318151).
- Finance API-to-App integration: [49044318123](https://github.com/akefadaka-git/arna-app/actions/runs/49044318123).
- Executive Overview frontend security: [49044318299](https://github.com/akefadaka-git/arna-app/actions/runs/49044318299).

## Artifacts

- Five-platform build from exact-head push: artifact [16645904904](https://github.com/akefadaka-git/arna-app/actions/runs/49044311652/artifacts/16645904904), SHA-256 `ec99ba6f2d63b986928ff55825234bac7b6154b4a650df09640e286d8a71f1fe`.
- Visual review from exact-head push: artifact [16646013583](https://github.com/akefadaka-git/arna-app/actions/runs/49044311652/artifacts/16646013583), SHA-256 `c2124e284c06ea5a6341a0de1ab534232c78428f8c73f5f7bb0233a0e3ef85a8`.
- Five-platform build from PR verification: artifact [16646413036](https://github.com/akefadaka-git/arna-app/actions/runs/49044318130/artifacts/16646413036), SHA-256 `3927c0cab84c7599fcc9ebf599b3e05311415cb95091d560c0aa93630a605649`.
- Visual review from PR verification: artifact [16646219598](https://github.com/akefadaka-git/arna-app/actions/runs/49044318130/artifacts/16646219598), SHA-256 `ff66db1a1a9034860bbf3cb2a4ad4568c33ab1cbc1a5435f52865cb5599df773`.

## Failure correction history

Superseded App runs `49042954712`, `49042960412`, and the first retry `49044245335` exposed fixture defects in the runtime-contract tests. The duplicate-widget fixture now carries a valid value, and the missing-value rejection uses a separate malformed fixture. The final exact-head and PR runs above passed.

## Acceptance boundary

**W1.1 App consumer-contract acceptance: PASS** for the exact App/API pair above. This does not authorize PR merge, production release, or deployment. PR #214 remains open and unmerged.
