# ARNA Election Lifecycle — App/API Integration Contract (Isolated A3)

- Date: 2026-12-05
- Branch: `feat/a3-isolated-election-lifecycle-2026-12-05`
- Baseline: verified proxy App SHA `7cb058728662862563ba08e12c3eae0140561ac1`
- Status: synthetic-only UI integration; no production voting activation

## Preservation

Do not change App PR #169 or API PR #277. This work is on a new branch from the verified App proxy baseline and must integrate against the separate API A3 branch.

## Required UI workspaces

1. Election setup and versioned rule/evidence summary.
2. Authority review and independent verification queue.
3. Election schedule and lifecycle transition history.
4. Electorate snapshot capture, digest and reconciliation status.
5. Candidate nomination, evidence, eligibility and final slate.
6. Voter eligibility and entitlement channel selection, with proxy authority detail.
7. Synthetic ballot credential issuance and anonymous ballot casting.
8. Physical issue/return/custody register with dual-control hand-offs.
9. Teller tally workspace, spoiled/unused counts and reconciliation.
10. Recount request, independent recount and discrepancy resolution.
11. Result approval, certification and aggregate publication.
12. Read-only audit timeline and explicit blocker/status explanations.

## UI safety requirements

- Display a persistent `SYNTHETIC ELECTION — NOT FOR PRODUCTION` indicator on every test route and receipt.
- No live shareholder import or production tenant selector in synthetic mode.
- No ballot choice in voter/proxy/entitlement detail screens, logs, or receipts.
- No identity details in the anonymous ballot confirmation or tally inputs.
- Ballot controls are absent or disabled unless the API reports all activation gates passed for the synthetic fixture.
- Show technical readiness separately from legal/corporate activation.
- Make stale versions, duplicate-channel conflicts, blocked electorate, missing evidence, recusal and approval separation visible.
- Localize all operator and shareholder-facing text using the app's established Amharic/English conventions.
- Keyboard navigation, screen-reader labels, focus management, responsive layouts and safe error states are mandatory.

## API contract discipline

Use the API's canonical election, snapshot, proxy and candidate services. Do not invent routes or request shapes before inspecting and implementing their controllers/validators. All mutating actions require explicit permission, expected aggregate version, reason/evidence where required, and idempotency for credential issuance and ballot submission.

## Acceptance

- API contract tests for every action and failure state.
- Browser E2E on a seeded synthetic election only.
- Assert no production election or shareholder data appears.
- Assert no voter-to-choice relationship is exposed by UI state, network response, browser storage, telemetry or receipt.
- Five-platform builds, accessibility checks, and exact-SHA App workflows pass.
- App SHA and API SHA are recorded together in a compatibility matrix.
