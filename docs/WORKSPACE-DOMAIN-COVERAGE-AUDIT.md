# ARNA Workspace domain coverage audit

**App branch:** `feat/arna-platform-master-implementation-a1`  
**Audit app SHA:** `d8b7ebdfbf4f9f14a1af5b5f7c2d4a6e4c57b536`  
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
| Loans | Product catalogue, list/application/detail, approval/rejection/disbursement, repayment, collateral, schedule and statement | Loan module routes also expose self-service loans and reconciliation | Most lifecycle paths are represented. **Loan reconciliation is an identified UI gap:** the API adapter exposes reconciliation, but the loan detail view documents its reconciliation link as deferred/inert and there is no Workspace reconciliation route. |
| Calendar and appointments | Calendars/events, E.C. date handling, recurrence/occurrences, resources/reservations and appointment lifecycle/reschedule proposals | `/api/calendar` events, occurrences, appointments, resources and reservations | Registered endpoints align with the feature adapters. Resource reservation is supported by the pinned API; it is not a donor-only capability. |
| Tasks | Task list, creation, status/progress update, initial assignee selection | `/api/tasks` list/deadlines/create/show/update/assign/dependencies | **Partial UI coverage:** existing Workspace UI supports initial assignment during creation, but has no post-creation assignment action or dependency management despite those registered API routes. |
| Governance | Overview, bodies, people/memberships, meetings, attendance, proxy authorizations and attendance finance | Governance module routes include those surfaces plus elections, source snapshots, voter registers, manual ballots, nomination and candidate-case lifecycle | Workspace governance core is present; election administration is deliberately routed under Admin (`/admin/elections` and child routes), while candidate self-service is under Portal. Keep those route boundaries explicit. |

## Authorization and boundary findings

- People list/detail authorization is tenant membership plus the API's explicit active person-tenant visibility grant; the API does not define a generic `people.view` middleware gate. `people.manage` gates update and linked-record controls, while create/account-link policy is enforced in the service/controller. The audit found the frontend People adapter omitted Laravel's `/api` route prefix; the adapter has been corrected to use `/api/people` consistently. Do not invent a `people.view` route permission.
- Notifications are recipient- and tenant-scoped under `notifications.view`. Announcement create, approve and publish are separate capabilities enforced by the API/controller and mirrored by independent UI gates.
- Wallet and shareholder self-service endpoints deliberately use controller/policy authorization where a broad permission OR an own-only permission is valid. Do not add a broad middleware gate that blocks own-only access.
- Governance elections have distinct permissions for election view/manage, source register prepare/view/reconcile, committee actions and ballot custody. Election administration is under Admin; candidacy and candidate cases are under Portal.
- No production database, migration, seeder, hosting, deployment or live tenant operation was performed.

## Existing browser and contract evidence inventory

- People/Communications browser suites are wired to the frontend workflow; the first two runs exposed a fixture URL collision in the People route mock. The correction and announcement lifecycle coverage are being validated on the next exact SHA.
- Task, Calendar, Appointments, Governance Meetings and Governance Election Authority have dedicated browser suites or browser contracts.
- Files has an API integration browser suite and a permission/workflow contract suite.
- Organization, Wallet and Shareholder currently rely primarily on focused contract/route tests; dedicated isolated browser acceptance remains a release-hardening opportunity.
- Loan route permission tests exist, but there is no full Loan Workspace browser suite.

## Open implementation work before broader release acceptance

1. Complete and validate the isolated People and Communications browser suites on one exact SHA, including the announcement lifecycle and permission boundaries.
2. Add post-creation task assignment and dependency controls, or explicitly defer them with a documented scope decision; do not leave registered API capabilities silently implied as delivered.
3. Add a real loan reconciliation route/view, or remove/defer the inert link and document the release boundary.
4. Decide separately whether dividend statements belong in the Shareholder Portal experience; do not misclassify the API-only capability as a Workspace screen.
5. Run a route-to-API contract audit and browser acceptance for the remaining Workspace domains, then reassess release readiness. PR #296 remains draft until those gates pass.
