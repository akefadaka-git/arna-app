# Election Workspace A2 Reconciliation

**Status:** A2 App integration assessment  
**Baseline:** `main` at `036aa684a19829ed9935ec0b9e87cdb4725a645e`  
**Related API baseline:** `arna-api main` at `5b0b428db4d816fdd848cc3e08dfb33c6fb2abe3`  
**Change class:** Documentation only.

## Current-main disposition

The current App main has shareholder proxy authorization capability, including the shareholder portal route `/my/proxies` and the proxy authorization view/API client. The election administration workspace and the election-specific screens inspected in historical PR work are not integrated into current App main.

The API is materially ahead of the App for election-domain capabilities. The App must integrate against the canonical API domain at `arna_core/src/Domains/Governance/`; it must not revive the historical `mases_core` namespace or copy stale route assumptions.

## Reusable App foundation

- Existing portal proxy experience and proxy API client are reusable starting points.
- Existing application router, workspace/admin shell, authentication and tenant context should be extended rather than replaced.
- Existing design system, typed client conventions, localization and test harness should be reused.
- The Shareholder portal remains the shareholder-facing entry point; governance administration belongs in an authenticated workspace/admin experience.

## Missing current-main election experience

The following election-specific views/clients/routes were absent from current main during A2 inspection and require selective implementation:

- Election list and election detail/workspace.
- Authority evidence and committee appointment/revocation/review.
- Committee membership, conflicts and recusals.
- Nomination window management and candidate application/review/decision.
- Shareholder source snapshot detail, digest and reconciliation.
- Proxy election review/entitlement detail integrated with the existing portal.
- Physical ballot stock and custody workspace.
- Production ballot, count, objections, certification and handover screens (blocked until backend/legal/security gates exist).

## Historical PRs: reuse selectively, not wholesale

- **App #149** contains useful election list/source-snapshot UI, API clients and navigation ideas. Its branch was 11 commits ahead and 1,074 behind current main at A2 inspection. It is not merge-ready; cherry-pick or reimplement reviewed components after API contract verification.
- **App #168** contains an election workspace page, API client, authority/committee/snapshot/proxy display and physical ballot-stock controls, plus a synthetic browser test. Its branch was 81 commits ahead and 381 behind current main at A2 inspection. It is not merge-ready; its browser workflows pin stale API revisions and must be refreshed.
- The synthetic voting panel is test-only. It is not a production voting interface.
- Do not restore the historical PR branches wholesale or merge their stale dependencies.

## A3 implementation contract

The API–App integration contract is maintained in the API repository at `docs/governance/elections/INTEGRATION-CONTRACT.md`. In summary:

1. API owns policy, authorization, lifecycle, decisions, versions, evidence and audit state.
2. App renders server-authoritative data and submits typed commands; it does not calculate legal eligibility, quorum, vote weights or results.
3. Snapshot `blocked_unverified` remains visibly blocked; technical reconstruction is not statutory approval.
4. Proxy entitlement is not a second independent vote.
5. Physical stock custody is not vote capture.
6. No production ballot/count/certification UI until corresponding API workflows and governing rules are approved.
7. All writes handle authorization, evidence, idempotency and optimistic concurrency as applicable.

## A3 work order

1. Create a clean App integration branch from the current main SHA and selectively port/rebuild the read-only election workspace from reviewed historical components.
2. Verify each endpoint and DTO against the exact current API SHA; do not rely on stale PR route definitions.
3. Implement list/detail, authority/committee, source snapshot and proxy review first.
4. Implement candidate and committee workflows only after route-level permission and request/response contracts are tested.
5. Keep electorate approval, production voting, count, objections and certification explicitly unavailable until their API/legal/security gates pass.
6. Run frontend static checks, unit/component/browser tests and paired API/App contract acceptance at exact SHAs.

## Non-goals

This A2 record makes no runtime, schema, routing or production-data change. It does not merge PR #149 or #168, activate voting, apply migrations or authorize deployment.


## A2 refresh — 15 December 2026

This document's old pinned baseline has been refreshed to the actual current App main `de04b2836080d8385a8d67da431b6e0d1d2b7b20` and API main `dfed6d4e7c97e1913f6b374bdec39d0f56fd8681`.

The older PR #186 claims that candidate self-service and candidate appeals are missing are obsolete. App PR #188 delivered persisted nomination/candidate review workflows, #189 delivered the authenticated candidate self-service portal, and #190 delivered candidate objections/appeals UI. API PR #302–#304 delivered the corresponding current-main route/service increments.

The read-only election workspace remains in App #185. E3.1 now extends its authority panel with API-backed evidence recording, independent review/verification and versioned lifecycle transitions. The current exact routes and permission gates are recorded in `A3-UI-SPEC-AND-ROUTE-API-MATRIX.md`. PermissionGate is UX only; API authorization is authoritative.

Voter-register approval/freeze, proxy reservation, production ballot capture, counting and certification remain blocked or missing. Synthetic voting is test-only.
