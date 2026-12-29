# Branch and Pull Request Lifecycle Register — arna-app

- Snapshot date: 2026-12-29 (UTC)
- Repository: akefadaka-git/arna-app
- Default branch: main
- Source: complete connected GitHub branch listing and PR history; 219 current refs and 289 PR records.
- Scope: inventory only; no branch deletion, PR merge/closure, or application-code change.

## Branch classifications

| Classification | Count |
|---|---:|
| mainline | 1 |
| active candidate | 184 |
| documentation/evidence | 5 |
| superseded | 27 |
| merged | 2 |
| deletion candidate | 0 |
| **Total current refs** | **219** |

## Pull-request lifecycle

| State | Count |
|---|---:|
| Open | 141 |
| Merged | 115 |
| Closed, not merged | 33 |
| Open drafts (subset of open) | 125 |
| **Total PR records** | **289 |

## Classification rules and cautions
1. main is the repository default branch.
2. A current branch linked to an open PR is active candidate; one linked to a merged PR is merged; one linked only to a closed, unmerged PR is superseded.
3. docs/audit/evidence/verification prefixes are documentation/evidence where no PR state takes precedence.
4. Explicit owner-approved-delete/dispatch-owner-delete/retire-unsafe names are deletion candidates only. This is not authorization to delete.
5. Unlinked maintenance/CI/test/backup refs are provisional superseded (low confidence). Other unlinked refs are conservatively retained as provisional active candidates (low confidence).
6. Where several PRs use one head branch, latest open PR takes precedence, then latest merged, then latest closed-unmerged.
7. PR lifecycle does not prove current branch ancestry. Deleted source branches are absent from current refs and remain represented only in the PR history CSV.
8. Before deletion, verify exact head SHA, ancestry to main, open PR references, workflow usage and owner intent. No deletion action is included.

## Files
- branch-pr-lifecycle-register-arna-app-2026-12-29.csv: one row per current branch.
- pull-request-lifecycle-register-arna-app-2026-12-29.csv: one row per PR with head/base refs and lifecycle timestamps.

Ancestry and merge-base file-path review for all 48 formerly low-confidence refs is complete against main `749bb1dae400635160b8dd0811f1e3a998ed6da7`. This is a point-in-time classification review, not a deletion authorization; content-level patch equivalence and owner disposition remain distinct gates.

## Snapshot cut-off

The branch and PR inventories were captured immediately before this register branch and draft PR were created. Therefore this snapshot intentionally excludes its own register branch and PR. At publication, one additional branch ref and one additional open draft PR were created in this repository; include those when calculating live post-publication totals. The historical source-branch names absent from the current ref listing are not asserted to be deleted: they may have been deleted, renamed, or originated from another head context.


## Completed low-confidence ancestry review — 2026-12-29

- Comparison base: `main` at `749bb1dae400635160b8dd0811f1e3a998ed6da7`.
- Scope: all 48 low-confidence branch refs in the CSV, each compared against current main and each branch's merge base. File-path overlap was calculated by comparing the main-side and branch-side changed-file sets from that merge base.
- Result: 42 diverged, 1 ahead-only, and 5 behind-only. The five behind-only refs have zero unique commits and empty branch-side file diffs from their merge bases; they are classified superseded, not deleted.
- Superseded refs: `feat/arna-ecc-a3-p0`, `feature/a3-3-integration-center-admin-ui`, `fix/arna-card-native-action-a3`, `integration/ui-candidates-current-main`, `reconcile/calendar-post-merge-pair-2026-12-13`.
- Documentation/evidence refs were separated where the unique branch work is contract, verification, test-evidence or documentation-only. All other refs with unique commits remain active candidates, including divergent branches with substantial code-only paths.
- File-path overlap is not proof that file contents are equivalent. No branch deletion, PR closure, PR merge or production operation is authorized by this review.
- PR #270 base dependency, PR #290 head dependency, PR #89 head dependency, and other discovered open-PR base/head dependencies remain protected from cleanup.

### Classification interpretation

A superseded label means the branch has no unique commits relative to current main at the comparison snapshot. It does not mean deletion is approved. Active candidate means unique branch commits remain and work must be semantically reconciled or explicitly dispositioned. Documentation/evidence means the unique work is documentation, contract, verification or test evidence rather than a production feature implementation.
