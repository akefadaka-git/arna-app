# ARNA App branch and PR reconciliation — live snapshot

**Snapshot:** 2026-12-30 UTC  
**Repository:** `akefadaka-git/arna-app`  
**Default branch:** `main`  
**App main SHA:** `749bb1dae400635160b8dd0811f1e3a998ed6da7`  
**API main SHA observed:** `87adbca747f0fc72ebdac35f0b457333f062f550`  
**Implementation branch:** `feat/arna-platform-master-implementation-a1`

## Census result

The live GitHub REST pagination was read to completion (three 100-item pages per endpoint; final pages were short/empty as applicable). This snapshot supersedes the 2026-12-29 register totals for live counts.

| Measure | 2026-12-29 PR #294 snapshot | Live 2026-12-30 |
|---|---:|---:|
| Current branch refs | 219 | **223** |
| PR records | 289 | **292** |
| Open PRs | 141 | **144** |
| Merged PRs | 115 | **115** |
| Closed, not merged | 33 | **33** |
| Open draft PRs | 125 | **127** |

The exact four branch refs added since the PR #294 branch CSV snapshot are: `feat/arna-platform-master-implementation-a1`, `governance/branch-pr-lifecycle-register-20261229`, `reconcile/shareholder-a3-2-current-main-20261229`, and `reconcile/udme-w0-app-main-20261229`. No branch names from the 219-row snapshot are absent from the live 223-ref listing. Exact branch/PR membership is recorded in the two current CSV snapshots below. The 292 PR records reconcile arithmetically: 144 open + 115 merged + 33 closed-unmerged.

## Current branch classification

| Classification | Count | Meaning |
|---|---:|---|
| Mainline | 1 | `main` |
| Active open-PR candidate | 143 | Current branch head is represented by one or more open PRs |
| Merged-PR branch retained | 2 | A merged PR head still exists as a branch ref |
| Closed-unmerged PR review | 23 | Branch still exists but its linked PR(s) are closed unmerged; do not assume deletion |
| Unlinked documentation/evidence review | 14 | No PR currently uses the branch as head; docs/reconcile/test/evidence-style name |
| Unlinked retained review | 40 | No PR currently uses the branch as head; retained pending ancestry and content review |
| **Total** | **223** | |

There are **54 branch refs with no current PR head relationship** (14 documentation/evidence-style and 40 other retained refs). They are not classified as safe to delete. A PR whose head branch is absent from the current branch listing is historical PR metadata, not proof of an extant branch.

## PR-to-branch integrity findings

- 292 PR records were captured, including all open and closed PRs.
- 114 PR records reference a head branch name not present in the live branch listing. This commonly occurs after merge or branch removal; it is retained as historical PR data and is not a branch-deletion instruction.
- Eight live branch refs have more than one PR record referencing the same head branch. Important examples:
  - `feat/shareholder-lifecycle-communications-a3-2`: PRs #271 (merged) and #259 (open); same head SHA, but PR base targets differ. Preserve the current open integration relationship and do not treat the merged PR as making the open PR redundant.
  - `feat/a3-4-board-election-shareholder-workspace-reconciled`: PRs #149 and #270 are both open on the same head SHA, with different base targets. Preserve dependency chain.
  - `work/a3.2-welcome-launcher-20261217`: PR #269 merged and #266 open on the same head SHA but different bases.
  - `feat/form-04-final-candidate-list-approval`: PR #267 merged and #264 open on the same head SHA but different bases.
  - `feat/governance-meetings-ui`: PR #7 open and PR #160 merged share the live head SHA; older PR #157 has a different SHA.
  - `a4/combobox-hit-area-ci`: PR #131 open matches the live branch SHA; older PR #132 is closed-unmerged with an older head SHA.
- No current branch with an open PR relationship lacks a matching live head SHA for all its open PRs. Historical/closed PR references can have different head SHAs.
- The live `fix/authorization-matrix-20261215` branch differs from its closed-unmerged PR #244 head; `ops/rebase-runner-2026-12-12` differs from its merged PR #212 head. Both remain review-only.
- The `main` ref naturally differs from historical PR #99's recorded head; do not interpret that as a mainline integrity failure.

## Workspace slice: source-of-truth and donor decision

The current `main` already contains the Executive Overview vertical slice foundation:
- Workspace route `/executive-overview`, permission-gated by `dashboard.executive.view` and the approved audience roles `ceo`, `president`, `finance_manager`.
- Workspace navigation metadata contains a matching permission/role-gated Executive Overview leaf.
- Typed frontend client calls `GET /api/dashboard/v1/overview` through the shared authenticated API client.
- The view handles loading, empty, partial, forbidden, unavailable and retry states; it clears prior tenant/identity data and uses AbortController plus request sequencing to prevent stale responses.
- Amharic and English labels and Ethiopian-calendar-aware date formatting are present.
- API main registers the route behind Sanctum authentication, password-change enforcement, tenant membership, `dashboard.executive.view`, and throttling. The controller rechecks the approved audience and current tenant/domain permissions, returning aggregate workforce and authorized finance widgets only.

**Donor decisions:**
- PR #115 is merged; its Executive Overview current-main integration is already represented in the current codebase. Do not cherry-pick its old head.
- PR #214 is an older dashboard runtime/manifest consumer on a historical base and an older paired API SHA. Its old exact-head evidence is not current acceptance. Do not wholesale import it into this first slice.
- PR #295 is the current-main UDME v2 W0 contract candidate (App `3097202dd66f84bc13062b08f1acb65ec190b367`, paired API PR #446 SHA `abefc1ca16a30db090cac9036b47b7c0c4e8a614`). Its stated boundary is contract/identity only: no D01–D30 runtime adoption or W1. Do not make the Executive Overview depend on UDME runtime adoption.
- PR #291 (Calendar) and #290 (ARNA AI) are separate feature streams. They are not prerequisites for the Workspace Executive Overview slice and their historical base SHAs must be reconciled before any later integration.
- Existing shared `MetricWidget`, `ChartPanel`, PageHeader/Card/LoadingState, AppShell, bilingual labels and route guards should be reused where their contracts fit. No duplicate shell or component framework should be created.

## Workspace first-slice scope

The first application increment is deliberately bounded:
1. Shared dashboard page composition foundations that preserve current AppShell and the five existing static builds.
2. Executive Overview page visual refinement using existing reusable visual primitives/patterns; no invented data or unsupported trend charts.
3. Navigation parity and permission/role consistency with the existing route metadata and backend.
4. Responsive metric cards, clear data provenance/as-of timestamps, partial-data treatment and accessible status semantics.
5. Amharic-first and English labels, with existing locale and Ethiopian calendar helpers retained.
6. Exact API pair pin, typed response contract and existing tenant/user race protections retained.
7. Unit/contract/browser tests and the applicable frontend security/build evidence.

No API implementation change is currently required for the existing read-only Executive Overview endpoint. If frontend work discovers a contract gap, stop and document it rather than silently changing the API or synthesizing values.

## Inventory artifacts

- `docs/governance/ARNA-APP-LIVE-BRANCH-INVENTORY-2026-12-30.csv`: all 223 current branch names, exact live head SHAs, linked PR numbers, selected PR state/base/head SHA and integrity notes.
- `docs/governance/ARNA-APP-PULL-REQUEST-INVENTORY-2026-12-30.csv`: all 292 PR records with state, draft flag, head/base refs and SHAs, lifecycle timestamps and URL.

## Safety and disposition

This is an inventory/reconciliation, not an authorization to delete branches, close PRs, merge PRs, run production operations or deploy. No branch has been deleted, no PR has been closed/merged, no production database or hosting configuration has been changed. Workflow inventory showed no queued or in-progress Actions runs at the start of this work; no workflow has been triggered by this inventory operation.

**Semantic patch review status:** exact branch/PR inventory and head/base linkage are now captured, but not every one of the 223 branches has undergone a file-by-file semantic diff against current main. The 54 unlinked refs and non-main PR dependency chains remain review-only. The Workspace first slice uses current main and selective evidence, not wholesale branch merging.
