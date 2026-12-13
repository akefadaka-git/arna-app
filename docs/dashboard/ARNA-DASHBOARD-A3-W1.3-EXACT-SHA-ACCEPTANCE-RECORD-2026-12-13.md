# ARNA Dashboard A3 W1.3 — Exact-SHA Acceptance Record

Date: 2026-12-13
Repository: `akefadaka-git/arna-app`
Branch: `feat/dashboard-a3-w0-w1-app-2026-12-13`
Accepted App candidate SHA: `2f5a87c2b416ce380fcf7330ea72bdccb46a44fb`
Pull request: [#214](https://github.com/akefadaka-git/arna-app/pull/214) (open; draft; not merged)
API dependency: W1.2 accepted SHA `1cc05caea37ec38fae76002905c0bfa9e73c6fe1`, [API PR #325](https://github.com/akefadaka-git/arna-api/pull/325).

## Acceptance decision

**W1.3 App runtime-family consumer is accepted for progression to the next planned integration phase.** This is development-stage acceptance only. It does not authorize merge, release, production deployment, production configuration changes, or production migrations/seeding.

## Exact-SHA verification

The PR head was confirmed as `2f5a87c2b416ce380fcf7330ea72bdccb46a44fb` before evidence publication. All seven discovered workflow runs completed successfully. The two push-event jobs checked out the exact candidate SHA. The five pull-request-event jobs report the same PR head SHA in GitHub run metadata; their checkout uses GitHub's synthetic merge commit, and the Frontend verification log explicitly verifies that the PR head SHA is an ancestor of that tested merge commit.

| Workflow | Run | Event | Result |
|---|---:|---|---|
| Frontend verification | [49049015518](https://github.com/akefadaka-git/arna-app/actions/runs/49049015518) | push | Success; exact candidate checkout |
| Executive Overview frontend/security | [49049015487](https://github.com/akefadaka-git/arna-app/actions/runs/49049015487) | push | Success; exact candidate target SHA |
| Frontend verification | [49049019562](https://github.com/akefadaka-git/arna-app/actions/runs/49049019562) | pull_request | Success; PR head ancestry verified |
| Public corporate website A4 | [49049019566](https://github.com/akefadaka-git/arna-app/actions/runs/49049019566) | pull_request | Success |
| Finance API-to-App integration | [49049019571](https://github.com/akefadaka-git/arna-app/actions/runs/49049019571) | pull_request | Success |
| Executive Overview frontend/security | [49049019563](https://github.com/akefadaka-git/arna-app/actions/runs/49049019563) | pull_request | Success; target SHA checked |
| Isolated MySQL browser SSO | [49049019545](https://github.com/akefadaka-git/arna-app/actions/runs/49049019545) | pull_request | Success |

All seven jobs reported zero failed steps. The PR-event jobs completed 16/16, 22/22, 14/14, 26/26 and 66/66 steps respectively. The push security job completed 14/14 steps; the push frontend job completed 65/65 steps.

## W1.3 contract test repair and evidence

The earlier frontend failure on the prior candidate was caused by a workflow invocation of a missing `test:admin-integration-center-contract` npm script. The implementation branch contains the Admin Applications and Domains registry pages, not that separate Integration Center feature. The gate was repaired to run the implemented registry contract instead.

On this accepted candidate:
- `test:admin-platform-registry-contract`: **3/3 passed, 0 failed, 0 skipped**.
- The tests cover permission-scoped admin registry routes, the canonical read-only applications endpoint and bounded filters, and truthful/unobserved infrastructure capability states for domain inventory.
- The Frontend PR run completed type-check and all five static production builds.
- Frontend browser suites completed successfully, including the visual review and accessibility/browser checks; the frontend job log reports successful artifact uploads for the exact PR head build ancestry.
- Public website browser/CMS/WCAG checks passed (17 browser tests).
- Finance API-to-App integration passed (1 integration test).
- Isolated MySQL browser SSO passed (2 browser tests).
- Executive Overview browser groups passed (17 and 9 tests).

## Skipped-step reconciliation

No PR-event job had any skipped workflow step. The four skipped steps in push-only Frontend run `49049015518` are deliberately guarded by `if: github.event_name != 'push' || github.ref == 'refs/heads/main'`:
1. Five-domain Finance host, shared shell and application-access contracts.
2. Authenticated platform links and public navigation boundary.
3. Launcher search, category filtering and empty states.
4. Sequential authenticated-host browser checks for Workspace, Administration, Finance and Shareholder Portal.

These are intentionally excluded from a feature-branch push event; the corresponding pull-request Frontend run `49049019562` executes the PR-gated checks and has no skipped workflow steps.

The Frontend PR log also contains an explicit conditional message: **“Skipping Admin Integration Center contract: this exact target SHA predates the feature contract.”** This is a test-script feature-presence guard, not a skipped Actions step or a failed test. The distinct implemented Admin Applications/Domains registry contract was executed and passed 3/3. No claim is made that the separate Admin Integration Center feature was tested or delivered by this W1.3 candidate.

The MySQL Finance and browser-SSO logs include optional zoneinfo import warnings for absent files (including `iso3166.tab`, `leap-seconds.list`, `leapseconds`, `tzdata.zi`, `zone.tab`, and `zone1970.tab`). These are environment import warnings, not skipped workflow/test steps; both MySQL-backed workflows succeeded.

## W1.3 delivered boundary

- Typed read-only clients for `GET /api/dashboard/v1/families` and `GET /api/dashboard/v1/families/{familyId}/composition`.
- Reuses the existing shared API transport and its authenticated session, tenant, locale, request-ID and normalized error behavior.
- Validates API payloads against the versioned W1.2 runtime contracts.
- Adds private Workspace family discovery and composition routes at `/dashboards` and `/dashboards/:familyId`, preserving the existing `/dashboard` launcher route.
- Covers loading, empty, partial, unavailable, stale, forbidden and retryable error states.
- Cancels stale requests and clears prior data when family, tenant or authenticated-user context changes.
- Does not add client-side tenant/entity/currency scope selection, fabricated values, or client-side aggregation.
- Preserves the five independent static builds and existing role/permission gates; server authorization remains authoritative.

## Limitations and next phase

- The separate Admin Integration Center contract remains outside this candidate and was explicitly feature-presence-skipped as described above.
- Acceptance is for W1.3 consumer integration only; it is not evidence that provider-backed dashboard business data is populated. The W1.2 Executive Overview provider remains intentionally unconfigured until the next provider-adapter phase.
- PR #214 remains draft/open/unmerged. No production deployment or production database action was performed.
- Proceed to the next planned provider-adapter/integration phase under a new exact-SHA evidence gate.
