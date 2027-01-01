# ARNA Workspace domain coverage audit

**App branch:** `feat/arna-platform-master-implementation-a1`  
**Audit baseline SHA:** `4c19f61dd19980c8872c85f017391bedbc8f94ae`  
**API contract pin:** `87adbca747f0fc72ebdac35f0b457333f062f550`  
**Scope:** authenticated Workspace route tree and its feature API adapters, compared with the pinned API route registrations and policies. This is a source/contract audit, not production verification.

## Coverage matrix

| Workspace domain | Frontend coverage | Pinned API surface | Audit result |
|---|---|---|---|
| People | Directory/profile, tenant-scoped reads, create/update and linked records | `/api/people` list/store/show/update, relationships, account link and documents | API prefix corrected. Directory filter is current-page-only, not server-wide search. |
| Communications | Notification inbox, read/read-all, announcement list/create/submit/approve/publish | `/api/notifications`, `/api/announcements` | Supported scope matches. Conversation/chat remains excluded; no conversation API exists. |
| Organization | Units and assignments with independent unit/assignment view/manage controls | `/api/organization/units`, `/api/organization/units/{id}/assignments`, `/api/organization/assignments/{id}` | Supported slice only. Dedicated browser acceptance added in this change. Donor-only department catalogue, executive appointments, employee transfers, project teams and umbrella permission `organization.management.access` are not in the pinned API. |
| Files | File list/detail, upload/download, versions, trash/restore, folders, tags, favorites and secure shares | `/api/files` and `/api/public/file-shares/{token}` | Adapter covers registered route family; tenant and capability checks remain API-authoritative. |
| Shareholders | Workspace list/detail/edit, share classes, holdings, certificates and mutation dialogs | `/api/shareholders` list/store/show/update, classes, holdings, certificates, `/me`, dividend statements | Dedicated browser acceptance added for own-only individual detail and tenant-invisible 404. Dividend statements remain a separate Portal decision; no speculative Workspace dividend screen added. |
| Wallet | List/open/detail/statement; obligations, payments, allocations, reversals and adjustments | `/api/wallets` list/open/show/`me`, child writes, statement | Dedicated browser acceptance added for own-only detail and separately authorized statement. Detail no longer requires statement permission merely to render the own wallet. |
| Loans | Product catalogue, list/application/detail, approval/rejection/disbursement, repayment, collateral, schedule, statement and reconciliation | Loan module routes include self-service and reconciliation | Reconciliation page, route and detail navigation are implemented and validated on the prior exact SHA; API verdict and decimal strings remain authoritative. |
| Calendar and appointments | Calendars/events, E.C. date handling, recurrence/occurrences, resources/reservations and appointment lifecycle | `/api/calendar` events, occurrences, appointments, resources and reservations | Registered endpoint coverage aligns with adapters. |
| Tasks | Task list/create/status/progress, post-creation assignment and dependency management | `/api/tasks` list/deadlines/create/show/update/assign/dependencies | Post-creation assignment and dependency add/remove browser coverage is present. |
| Governance | Overview, bodies, people/memberships, meetings, attendance, proxy authorizations and attendance finance | Governance routes include elections, source snapshots, voter registers, manual ballots, nomination and candidate-case lifecycle | Election administration remains under Admin; candidate self-service remains under Portal. Keep these route boundaries explicit. |

## Pinned API authorization findings

### Organization

- The outer route group applies authenticated session, password-change and tenant-membership middleware.
- Unit list/show require `organization.unit.view`; unit create/update/archive require `organization.unit.manage`.
- Assignment list requires **both** `organization.assignment.view` and a unit the caller may view (`organization.unit.view`). The controller checks these independently.
- Assignment create/update require `organization.assignment.manage`. Creation is allowed against a known active unit ID without granting unit-list or assignment-list access; the API also verifies that the person has active tenant access.
- The frontend now avoids calling the assignment-list endpoint when the caller lacks unit-view permission, while preserving assignment-manage creation against an explicitly supplied unit ID.
- The API does not support the donor's broader organization model. No unsupported departments, executive appointment, transfer, team-project or umbrella-access routes are simulated.

### Wallet

- `GET /api/wallets` requires `wallet.view`; own-only detail is resolved through the controller/policy OR of `wallet.view` and `wallet.view_own`.
- Statement authorization is a separate OR: `wallet.statement.view` or `wallet.statement.view_own`. Detail access does not imply statement access.
- Mutations remain individually gated: `wallet.adjust`, `wallet.obligation.create`, `wallet.payment.record`, `wallet.allocation.create`, and `wallet.allocation.reverse`.
- The prior detail composite always fetched the statement in parallel with the wallet. That caused a 403 on an otherwise authorized `wallet.view_own` detail when the caller did not also have statement permission. The detail now fetches the statement only when the caller has `wallet.statement.view` or `wallet.statement.view_own`; the statement button is hidden otherwise. No API permission has been widened.

### Shareholder

- Workspace list requires `shareholder.view`; it is not granted by `shareholder.view_own`.
- Detail reads allow the API policy's three paths: `shareholder.view`, a directly linked individual plus `shareholder.view_own`, or structural representative access. The API policy also fails closed across tenant boundaries.
- The id-addressed detail route is intentionally authenticated but has no client-side permission meta: the representative path has no permission slug. Every detail/holdings/certificate request remains API-authorized; the client must not replace the server policy with a narrower two-permission route gate.
- Create/update and child writes remain distinct: `shareholder.create`, `shareholder.update`, `share_holding.entry`, `certificate.issue`, and `certificate.cancel`.
- Workspace detail uses the id-addressed route and lets the API policy authorize the target. It does not replace that contract with the self-service `/me` identity endpoint.
- Dividend statements are available in the API but are not silently added to the Workspace detail page; Portal scope requires a separate decision.

## Cross-repository API pin discrepancy

The exact-SHA pair artifacts produced by the current PR workflows (for example, role-matrix run `52779805961` and account-pair run `52779805910`) embed API SHA `073273b793808e69cdf7e4d56792645fb265155b`, not the Workspace audit pin `87adbca747f0fc72ebdac35f0b457333f062f550`. Those two API commits are **diverged** (175 commits ahead / 105 behind; merge base `10481421bfa5b63eb12b48da3bbb98b136233bac`). Therefore those pair artifacts are not evidence for the pinned API contract reviewed here. This change's route/policy audit uses the explicit `87adbca...` source snapshot; a separate exact-pair run against that pin is required before cross-repository integration acceptance.

## Browser and contract evidence

Previously validated at app SHA `4c19f61dd19980c8872c85f017391bedbc8f94ae`:
- Task workspace lifecycle browser suite: 4/4 passed.
- Loan reconciliation browser suite: 3/3 passed; contract suite passed.
- People browser suite: 3/3 passed.
- Communications/Announcements browser suite: 4/4 passed.
- AppShell bilingual Axe reports returned zero violations.

This change adds and wires:
- `test:workspace-domain-permissions-contract` — static route/permission boundary assertions.
- `test:organization-management-browser` — unit read-only, unit manage create, assignment-manage create without list permissions, and assignment-view/unit-view combination.
- `test:wallet-workspace-browser` — own wallet detail without statement permission; separate own statement permission and route.
- `test:shareholder-workspace-browser` — own-linked individual detail, hidden admin writes, and tenant-invisible not-found.
- The three browser suites run sequentially in one frontend CI step on the same exact SHA. Organization, Wallet and Shareholder detail Axe scans require zero violations. Browser diagnostics are uploaded when present.

## Remaining gaps / release boundaries

1. Dedicated Organization, Wallet and Shareholder browser suites must pass on the new exact PR SHA; inspect each test result and Axe output.
2. The broader Workspace still needs isolated acceptance for remaining route families and their permission boundaries; passing these three domains does not certify every Workspace module.
3. Decide separately whether dividend statements should appear in the Shareholder Portal; do not infer that from the API endpoint alone.
4. The supported Organization slice remains units and assignments only; additional donor features require an API-backed design and implementation before they can be included.
5. Keep PR #296 draft until the broader Workspace audit and exact-SHA evidence are accepted.

## Governance and deployment boundary

PR #296 remains draft and unmerged. No API source changes, production database access, migrations, seeders, hosting changes, deployment or live tenant operations were performed.


## Exact-SHA Workspace-domain audit — candidate `a7dfd9aebef63e08d6eb81df979bedf08a742049`

The pinned API source at `87adbca747f0fc72ebdac35f0b457333f062f550` confirms the route and policy behavior summarized above. The route declarations are loaded from `arna_core/src/Domains/Organization/Routes/api.php`, `arna_core/src/Domains/Wallet/Routes/api.php`, and `arna_core/src/Domains/Shareholder/Routes/api.php` by their domain service providers. In particular, Organization archive is a `DELETE /api/organization/units/{id}` operation whose body must include `reason` (minimum 5, maximum 2000 characters).

### Browser acceptance at candidate SHA `a7dfd9a...`

Push-triggered frontend run `52787447963` completed successfully on exact App SHA `a7dfd9aebef63e08d6eb81df979bedf08a742049`:
- Organization browser suite: **4/4 passed**.
- Wallet browser suite: **3/3 passed**.
- Shareholder browser suite: **4/4 passed**.
- The suites' Axe assertions passed with zero violations for the tested Organization, Wallet and Shareholder views.
- Organization/Wallet/Shareholder permission contract tests passed.
- Five-platform build outputs (Workspace, Portal, Admin, Finance and Public) passed static-output verification.

The downloaded frontend build ZIP was independently inspected: 499 entries across `dist`, `dist-portal`, `dist-admin`, `dist-finance`, and `dist-public`; ZIP SHA-256 `c9a96e51a458df5988cf5d1b0fea3226d1b47fe0694b22916b914dd69c09b44d`.

The pull-request-event frontend run `52787462237` on the same SHA failed earlier at the separate W1.1 exact-pair step. It checked out App candidate `a7dfd9a...` and API candidate `d3c30f535855c70f420a3bc77e55379ddf0caf2a`, then failed because `app-contract-w1-1/src/features/dashboard-runtime/contracts.ts` was absent. The subsequent PR-event browser/build steps were skipped. The push-event run above independently passed the Workspace-domain browser suites and five-platform build. The W1.1 failure remains an unrelated PR-wide validation blocker and is not represented as a pass.

The Finance App/API integration run `52787462211` passed but embedded API SHA `073273b793808e69cdf7e4d56792645fb265155b`, not the pinned API SHA `87adbca...`; it is not evidence for the Organization/Wallet/Shareholder pinned-API pair.

### Follow-up corrections added after the `a7dfd9a...` baseline

- Organization archive now prompts for and validates the required reason, sends it in the DELETE request body, and retains the API's 5–2000 character constraint.
- The shared API client now forwards an optional DELETE body through Axios `config.data`.
- Organization browser coverage now includes the positive `organization.unit.view + organization.assignment.view` path and archive-body verification.
- Organization form limits now match the pinned API validation for unit code (64), names (180), assignment type (48), and reason (2000); unit creation requires at least one name.
- These follow-up changes require new exact-SHA validation before acceptance.

## Outstanding Workspace boundaries

- The broader Workspace still needs isolated acceptance for remaining route families and their permission boundaries; passing these three domains does not certify every Workspace module.
- Dividend statements remain a separate Shareholder Portal scope decision.
- Organization remains limited to API-backed units and assignments; unsupported donor department, executive appointment, transfer and team/project capabilities remain excluded.
- Keep PR #296 draft until the broader Workspace audit, the W1.1 PR-wide failure, and exact-SHA integration evidence are resolved.

## 2026-12-30 exact-head refresh — Shareholder Portal A3.0

**App source:** `4c19f61dd19980c8872c85f017391bedbc8f94ae`  
**Observed API candidate from the successful Account App/API pair:** `073273b793808e69cdf7e4d56792645fb265155b`. This is an observed repository candidate SHA, **not yet a Shareholder Portal exact-pair acceptance**.

### Portal route and implementation inventory

| Portal capability | Current source/API contract | A3.0 status |
|---|---|---|
| Own shareholder identity | `GET /api/shareholders/me`; one shared `useMyShareholder` provider in `PortalLayout` | Linked, unlinked and error states exist; inactive is distinct on Portal Home. Tenant-switch stale-response and child-data isolation are hardened in the A3.0 candidate; dedicated browser proof remains required. |
| Holdings and history | `listShareHoldings(shareholderId)`, `getShareHolding(id)`; shareholder ID is obtained from server-resolved identity | List, empty/error states and expandable append-only ledger exist. Dedicated isolated browser acceptance and API ownership/tenant integration evidence remain required. |
| Certificates | `listCertificates(shareholderId)`; read-only Portal list | List/empty/error states exist. Dedicated browser and cross-tenant denial evidence remain required. |
| Wallet | `GET /api/wallets/me`; no client-supplied wallet/shareholder ID | Loading, unlinked, no-wallet, error and ready states exist. Dedicated browser and paired API ownership evidence remain required. |
| Loans | `GET /api/loans/me` plus aggregate `GET /api/loans/{loan}` | List/detail, empty/error/not-found states exist. Dedicated Portal browser and cross-tenant detail-denial evidence remain required. |
| Proxies | `MyProxyAuthorizationsPage` derives shareholder ID from shared identity and passes it to proxy view | Inactive shareholder management is blocked by the A3.0 UI change; active-owner API isolation and browser acceptance remain required. |
| Candidacy | `getMyElectionCandidacies()` and server-owned `/my` API contract | Existing self-service nomination/consent/declaration UI; remains bound to canonical Person identity and server eligibility. Browser acceptance remains required. |
| Candidate cases | `getMyElectionCandidateCases()`, own case windows and appeal submission | Existing own-case/appeal UI. Evidence upload, idempotency and tenant/identity boundaries require dedicated browser/API acceptance. |
| Dividends and General Assembly | No approved Portal route/UI contract established by this App source audit | Explicitly deferred pending approved API and legal/product contracts. No endpoint or route is invented in A3.0. |

### Security and acceptance boundaries

- Portal parent requires authentication and `app.portal.access`; child data access remains API-authorized because backend ownership/representative authorization is an OR contract that cannot be represented by one frontend permission slug.
- The identity endpoint is the only shareholder-identity resolver used by the shared Portal composable. Pages must not accept a user-supplied shareholder identifier as authority.
- Holdings/certificate list requests carry the ID returned by that identity endpoint; this is not proof of server-side ownership. Exact API-pair integration must demonstrate cross-account and cross-tenant denial.
- Wallet and loan list endpoints use server-resolved `/me` routes. Loan detail must return a non-disclosing not-found response for records outside the caller's authorized scope.
- Candidate self-service uses canonical Person identity through dedicated `/my` endpoints, not a browser-supplied person ID.
- No dividend endpoint, GA endpoint, migration, seeder, production database, merge or deployment is included in A3.0.

### Required A3.0 acceptance evidence

1. Browser coverage for identity loading/linked/inactive/unlinked/error; holdings list/history; certificates; wallet no-wallet/ready; loans list/detail/not-found.
2. Browser acceptance for proxy, candidacy and candidate cases, including ineligible and appeal-window states.
3. Exact App SHA and exact paired API SHA in the same integration run; demonstrate own-record success and cross-account/cross-tenant denial for holdings, certificates, wallet, loans, proxy and candidate records.
4. Amharic/English locale checks, keyboard-only operation, labelled controls, status/alert announcements and automated accessibility checks.
5. Portal type-check/build and five-platform build outputs; only targeted jobs are to be run, with active runs inventoried first.

This section supersedes stale 2026-11/early A1 notes for the above route and feature status. It is an implementation/contract audit, not production verification.
