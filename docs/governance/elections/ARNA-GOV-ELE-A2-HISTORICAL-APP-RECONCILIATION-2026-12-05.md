# ARNA Election A2 Reconciliation — Historical App Inventory

Date: 2026-12-05
Phase: A2 read-only reconciliation recorded on isolated A3 branch
Historical App PR #113 head inspected: ec2f305f842d120903a5c93314c31f32883d9a99
A3 branch base: verified proxy repair App SHA 7cb058728662862563ba08e12c3eae0140561ac1
Scope: reconcile existing election screens, route history, API client contracts and compatibility with canonical API main before ballot/tally UI work.

## 1. Historical App PR lineage and disposition

### App PR #31
- Status: open, unmerged; base is an older integration branch, not current main.
- Head: f4f53b6e3d4d2a30fada64b48903c5b91a65dd54.
- First election list/API contract, Amharic-first workspace route and navigation gate were implemented.
- Its own description says detailed election workspace, create form and committee operational views were not yet implemented; election-specific browser/component tests were not run.

### App PR #68
- Status: open, unmerged and stacked on PR #31.
- Head: 2129187191e2d9e32e20beff9ba1522a1d8a13a1.
- Expanded the frontend voting-method union to physical/electronic/proxy/hybrid while keeping each gated.
- This is a type/scope declaration only, not voting activation or ballot UI/API implementation.

### App PR #113
- Status: open, unmerged; current-main reconciliation branch.
- Head: ec2f305f842d120903a5c93314c31f32883d9a99.
- Ports election UI contracts from #31 and Governance meeting UI from #7 to a current-main line.
- Changed files include GovernanceElectionListView.vue, ElectionCommitteeWorkspace.vue, ShareholderCandidateReview.vue, api.ts, labels.ts, types.ts, workspace/portal routes and shell labels.
- PR description says election/committee/candidate surfaces depend on API PRs #151/#161 and current-main reconciliation; it explicitly states no electronic voting implementation and unresolved legal rules.
- Its body leaves exact-head frontend type-check/build, route, browser, accessibility and API smoke verification pending.
- The folder README is stale relative to the actual PR files: it says no router entry, API transport or interactive screen exists, while the PR changed files include those components, API client and route files. Update the README when porting.

## 2. UI assets and functions found in PR #113

- Election list: tenant-scoped list, authority pending/verified display, and explicit electronic-voting-disabled notice.
- Committee workspace: appointment, nomination/submission decisions, candidate decisions and recusal controls.
- Shareholder candidate review: nomination submission, objection submission, approved-candidate feedback and preference actions.
- Shared types and Amharic-first/English labels.
- Workspace and portal route integration was included in the reconciliation PR file list.
- No verified ballot issue/cast screen, secret-ballot confirmation flow, teller tally, recount, result certification or aggregate publication screen was established.

## 3. App/API contract incompatibilities

The historical PR #113 api.ts uses legacy routes including:
- /api/governance/elections/{id}/candidate-review
- /api/governance/elections/{id}/committee/queue
- /api/governance/elections/{id}/committee/submissions/{id}/decision
- /api/governance/elections/{id}/committee/candidates/{id}/decision
- /api/governance/elections/{id}/candidates/{id}/feedback
- /api/governance/elections/{id}/candidates/{id}/preference
- Legacy nomination route and payload contracts.

These do not match the current canonical API route inventory. Current API uses nomination-window and nominations routes, candidate list/consent/declarations/evidence/eligibility-decision routes, and committee/members appointment/revocation routes. The legacy candidate-review, committee queue, feedback and preference routes were not found in the current canonical routes inspected.

Therefore do not copy PR #113 api.ts unchanged. Port the useful UI components and labels, then rewrite the client adapters and component actions to match current API controllers, validation rules, permission slugs and response DTOs. Remove unsupported actions rather than silently mocking them.

## 4. Required App work before ballot/tally UI

1. Port election list, authority evidence, committee/security and candidate intake screens onto the isolated App A3 branch.
2. Add snapshot preview, immutable manifest digest, reconciliation history and explicit blocked_unverified state. Clearly distinguish technical reconciliation from legal electorate acceptance/freeze.
3. Refactor every API client call to the canonical API routes and DTOs; add route-to-action contract tests.
4. Show role/permission-specific actions and approval separation; surface conflicts, recusals, stale versions, evidence failures and duplicate entitlement channel claims.
5. Keep technical proxy eligibility separate from legal ballot activation.
6. Add persistent synthetic-election warning to all synthetic election routes; do not expose production election selector or live shareholder import in synthetic mode.
7. Only after API ballot/tally contracts and privacy threat model are accepted, add anonymous ballot and teller/recount UI. Never display a voter-to-choice association or put it in receipt, client storage, telemetry or logs.
8. Add browser E2E, accessibility, responsive, Amharic/English and five-platform verification against synthetic fixtures.

## 5. Explicit non-authorizations

No production ballot, live voter import, merge, deployment, or voting-method activation is authorized. Historical PRs #31, #68 and #113 remain reference material; do not merge them wholesale. Preserve the verified proxy PR #169 unchanged.
