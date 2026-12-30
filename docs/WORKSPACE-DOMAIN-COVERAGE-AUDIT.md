# ARNA Workspace domain coverage audit

**App branch:** `feat/arna-platform-master-implementation-a1`  
**Audit app SHA:** `4c19f61dd19980c8872c85f017391bedbc8f94ae` (refreshed 2026-12-30)  
**API contract pin:** `87adbca747f0fc72ebdac35f0b457333f062f550`  
**Scope:** authenticated Workspace route tree and its feature API adapters, compared with the pinned API route registrations. This is a source/contract audit, not production verification.

## Coverage matrix

| Workspace domain | Frontend coverage | Pinned API surface | Audit result |
|---|---|---|---|
| People | Directory and profile; tenant-scoped list/detail; manager-gated create/update and linked records | `/api/people` list/store/show/update, relationships, account link and documents | Read and core identity mutation path exists. The directory filter is intentionally current-page-only; do not describe it as server-wide search. |
| Communications | Notification inbox, read/read-all, announcement list/create/submit/approve/publish | `/api/notifications`, `/api/announcements` | API-backed scope matches. Conversation/chat features are excluded because the pinned API has no conversation endpoints. |
| Organization | Organization units and assignments | `/api/organization/units`, unit assignments and assignment update | Supported slice only. Department catalogue, executive appointments, employee transfers, project teams and donor-only permission `organization.management.access` are not present in the pinned API and must not be transplanted from the donor. |
| Files | File list/detail, upload/download, versions, trash/restore, folders, tags, favorites and secure shares | `/api/files` and `/api/public/file-shares/{token}` | Feature adapter covers the registered route family; keep file and folder operations tenant-bound and permission-gated. |
| Shareholders | Workspace list/detail/edit, share classes, holdings, certificates and their mutation dialogs | Shareholder module routes: list/store/show/update, classes, holdings, certificates, self-service identity and dividend statements | Core Workspace registry slice is present. Dividend statement endpoints are not a dedicated Workspace route; assess as a Portal experience separately rather than adding a speculative Workspace route. |
| Wallet | List/open/detail/statement; obligations, payments, allocations, reversals and adjustments | Wallet module routes include broad and own-only reads plus explicit write capabilities | Adapter and UI cover the principal route family. Own-only access must continue through policy/controller OR authorization, not broad route middleware. |
| Loans | Product catalogue, list/application/detail, approval/rejection/disbursement, repayment, collateral, schedule, statement and read-only reconciliation | Loan module routes expose self-service loans and reconciliation | The reconciliation route/view is implemented and its exact-head browser suite passed 3/3 on `4c19f61dd19980c8872c85f017391bedbc8f94ae`; the earlier inert-link gap is closed. Full loan lifecycle acceptance remains separate. |
| Calendar and appointments | Calendars/events, E.C. date handling, recurrence/occurrences, resources/reservations and appointment lifecycle/reschedule proposals | `/api/calendar` events, occurrences, appointments, resources and reservations | Registered endpoints align with the feature adapters. Resource reservation is supported by the pinned API; it is not a donor-only capability. |
| Tasks | Task list, creation, status/progress update, post-creation assignment, dependency add/remove | `/api/tasks` list/deadlines/create/show/update/assign/dependencies | Post-creation assignment and dependency controls are implemented; focused contract and browser lifecycle/accessibility checks passed on the current exact App head. |
| Governance | Overview, bodies, people/memberships, meetings, attendance, proxy authorizations and attendance finance | Governance module routes include those surfaces plus elections, source snapshots, voter registers, manual ballots, nomination and candidate-case lifecycle | Workspace governance core is present; election administration is deliberately routed under Admin (`/admin/elections` and child routes), while candidate self-service is under Portal. Keep those route boundaries explicit. |

## Authorization and boundary findings

- People list/detail authorization is tenant membership plus the API's explicit active person-tenant visibility grant; the API does not define a generic `people.view` middleware gate. `people.manage` gates update and linked-record controls, while create/account-link policy is enforced in the service/controller. The audit found the frontend People adapter omitted Laravel's `/api` route prefix; the adapter has been corrected to use `/api/people` consistently. Do not invent a `people.view` route permission.
- Notifications are recipient- and tenant-scoped under `notifications.view`. Announcement create, approve and publish are separate capabilities enforced by the API/controller and mirrored by independent UI gates.
- Wallet and shareholder self-service endpoints deliberately use controller/policy authorization where a broad permission OR an own-only permission is valid. Do not add a broad middleware gate that blocks own-only access.
- Governance elections have distinct permissions for election view/manage, source register prepare/view/reconcile, committee actions and ballot custody. Election administration is under Admin; candidacy and candidate cases are under Portal.
- No production database, migration, seeder, hosting, deployment or live tenant operation was performed.

## Existing browser and contract evidence inventory

- People/Communications browser suites are wired to the frontend workflow; the first two runs exposed a fixture URL collision in the People route mock. The correction and announcement lifecycle coverage are being validated on the next exact SHA.
- Task, Calendar, Appointments, Governance Meetings, Governance Election Authority and Loan Reconciliation have dedicated browser suites or browser contracts.
- Files has an API integration browser suite and a permission/workflow contract suite.
- Organization, Wallet and Shareholder currently rely primarily on focused contract/route tests; dedicated isolated browser acceptance remains a release-hardening opportunity.
- Loan route permission tests exist, but there is no full Loan Workspace browser suite.

## Open implementation work before broader release acceptance

1. Complete dedicated isolated browser acceptance for Organization, Wallet and Shareholder, including tenant/permission denial paths.
2. Complete the remaining Workspace route-to-API and permission audit against the current pinned API source.
3. Keep dividend statements classified as a Shareholder Portal/API dependency, not a Workspace screen; do not add a speculative route.
4. Reassess broad Workspace acceptance only after the remaining domain browser suites and exact App/API pair evidence pass. PR #296 remains draft until those gates pass.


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
