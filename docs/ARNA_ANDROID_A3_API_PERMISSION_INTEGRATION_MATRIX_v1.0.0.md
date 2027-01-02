# ARNA Android — A3.0 API and Permission Integration Matrix

**Document ID:** ARNA-ANDROID-A3-API-001  
**Version:** 1.0.0  
**Date:** 12 December 2026  
**Status:** SOURCE-INVENTORIED / NATIVE SCREEN BINDING PENDING  
**API baseline:** `akefadaka-git/arna-api` main `5feb1cea267bc10e6c1a4004a19b566fcc70803e`  
**App baseline:** `akefadaka-git/arna-app` main `0e9523b042920eb21caa52d5d350c4913024cfc8`

This matrix supplements `ARNA_ANDROID_A3_ECOSYSTEM_ARCHITECTURE_v1.0.0.md`. It distinguishes registered platform applications, existing API routes, permission gates, policy-level authorization, and genuine missing backend capability. A route or permission name alone is not evidence of end-to-end mobile readiness.

## 1. Important registry reconciliation

The API's current `database/seeders/Data/ApplicationRegistry.php` describes **seven existing registered platform applications**:

1. Shareholder Portal (`portal`)
2. Finance (`finance`, contributed by FinanceApplicationCatalogue)
3. Human Resources (`hr`)
4. Administration (`admin`)
5. ARNA AI Assistant (`arna`)
6. Workspace (`app`)
7. Application Launcher (`launcher`)

This existing seven-row platform registry is **not** the Owner-frozen seven-product Android package plan:

- It includes HR, which is not one of the seven requested Android products in this architecture.
- It does not include Commerce.
- The launcher is a route within the Workspace host in the existing web platform, not a separately released Android package.
- The `is_frontend_ready` field in the current registry is not a statement about native Android package readiness.
- Registered app metadata is not proof of Play Store publication, app installation, Android package ID or independent app-signing configuration.

Therefore the existing registry must be reconciled deliberately in a separate backend change. Do not silently rename or remove HR, repurpose the `launcher` row, or add Commerce to the registry as part of the Android client-only work.

## 2. Finance API — verified current route contract

Source files on API main:

- `arna_core/src/Domains/Finance/Routes/api.php`
- `arna_core/src/Domains/Finance/Config/finance.php`
- `arna_core/src/Domains/Finance/Database/Seeders/FinancePermissionCatalogue.php`
- `arna_core/src/Domains/Finance/Providers/FinanceServiceProvider.php`

The Finance service provider mounts the route file under **`/api/finance`**, with middleware `api`, `auth:sanctum`, `tenant.membership`. The route file contains 69 method/path declarations. The API owns financial business rules, ledger state, entity scope, permission evaluation, audit and persistence.

### 2.1 Finance route and screen group map

| Finance mobile screen/workflow | Existing endpoint(s) | Route permission | Mobile policy |
|---|---|---|---|
| Legal entities | GET/POST `/api/finance/entities` | `finance.entity.view` / `finance.entity.manage` | Entity visibility is tenant/legal-entity scoped; creation/configuration is privileged |
| Source-to-entity mappings | GET/POST `/api/finance/source-mappings`; POST `/{mappingId}/approve`, `/{mappingId}/revoke` | View: `finance.entity.view`; writes: `finance.entity.manage` | Mapping approval/revocation must remain maker-checker and audited where policy requires |
| Chart of accounts | GET/POST `/api/finance/accounts` | `finance.account.view` / `finance.account.manage` | No client-side account creation rules; API validates control-account and entity policy |
| Accounting periods | GET/POST `/api/finance/periods`; POST `/{periodId}/close` | `finance.period.view` / `finance.period.manage` | Period close is a consequential operation; require confirmation and server policy |
| Journals | GET/POST `/api/finance/journals`; POST `/{journalId}/cancel`, `/post`, `/reverse` | `finance.journal.view`, `finance.journal.create`, `finance.journal.cancel`, `finance.journal.post`, `finance.journal.reverse` | No offline posting; display server-calculated totals and final state; enforce idempotency/replay protection |
| Trial balance | GET `/api/finance/trial-balance` | `finance.report.view` | Entity and accounting-period scope must be server-authorized |
| Document evidence | GET `/api/finance/documents` | `finance.document.view` | Document binary and lifecycle remain Documents-owned |
| Accounting dimensions | GET/POST `/api/finance/dimensions`; GET/POST `/{dimensionId}/values` | `finance.dimension.view` / `finance.dimension.manage` | Tenant/entity scope; changes audited |
| Governance settlement mappings | GET/POST `/api/finance/governance-settlement/account-mappings`; POST approve/revoke | `finance.account.view`, `finance.governance_settlement.configure`, `finance.governance_settlement.approve` | Separate configure and approve authority |
| Governance dividend payables | GET/POST `/api/finance/governance-settlement/dividend-payables`; POST approve | `finance.entity.view`, `finance.governance_settlement.configure`, `finance.governance_settlement.approve` | No client-side payment state assumptions |
| Governance settlement execution | POST `/api/finance/governance-settlement/settlements/{id}/cash`, `/dividend-offset`; GET reconciliation | `finance.governance_settlement.execute`, `finance.report.view` | Step-up and transaction confirmation required by final risk policy |
| Finance intelligence evidence | GET `/api/finance/intelligence/evidence`, GET `/proposals` | `finance.ai.view` | Finance-specific intelligence only; not the universal AI service |
| Finance intelligence proposals | POST `/api/finance/intelligence/proposals`; POST `/{proposalId}/approve`, `/reject` | `finance.ai.propose`, `finance.ai.approve` | Proposal must not post ledger entries without the separate Finance posting authority |
| Subledger inbox | GET/POST `/api/finance/subledger/inbox` | `finance.subledger.view`, `finance.subledger.ingest` | Integration-only operation; no mobile UI should expose raw ingest unless explicitly approved |
| Integration health | GET `/api/finance/operations/integration-health` | `finance.integration.view` | Read-only operational status; redact connector secrets and payloads |
| Dividend distributions | GET/POST `/api/finance/dividend-distributions`; GET detail; certify-profit, share-class weights, tax-assessment, calculate, approve, cancel actions | Primarily `finance.entity.view` / `finance.entity.manage` | Sensitive Finance workflow; shareholder-facing read model is separate |
| Dividend payment batches | GET/POST `/api/finance/dividend-payment-batches`; approve/cancel; confirm/fail items; reconcile | `finance.entity.view`, `finance.entity.manage`, `finance.journal.post`, `finance.report.view` | Payment confirmation/failure/reconciliation must be server-authoritative and audited |
| Dividend tax remittances | GET/POST `/api/finance/dividend-tax-remittances`; approve/cancel/confirm | `finance.entity.view`, `finance.entity.manage`, `finance.journal.post` | Restricted financial data; step-up per policy |
| Dividend reinvestments | GET/POST `/api/finance/dividend-reinvestments`; share-subscription balances; approve/post/settle-seller | `finance.entity.view`, `finance.entity.manage`, `finance.journal.post` | Server controls eligibility, posting and settlement state |

The Finance permission catalogue also registers `app.finance.access` as an application-level gate. This is separate from each domain operation permission. The mobile app must require both an authorized Finance application entitlement and the operation-specific permission; the API independently rechecks both as appropriate.

### 2.2 Finance intelligence is not universal ARNA AI

Current Finance routes include `/intelligence/evidence` and `/intelligence/proposals`. The Finance service provider binds `FinanceIntelligenceProviderContract` to `UnavailableFinanceIntelligenceProvider` by default in the inspected source. The existence of the routes and proposal persistence does not mean an external model is active.

The universal ARNA AI API, retrieval layer, tool registry, conversation lifecycle, model routing, policy enforcement and provider credentials remain a separate platform capability. Do not point the ARNA AI app at Finance intelligence endpoints as if they were a universal assistant.

## 3. Shareholder API — verified current route contract

Source files on API main:

- `arna_core/src/Domains/Shareholder/Routes/api.php`
- `arna_core/src/Domains/Shareholder/Config/shareholder.php`
- `arna_core/src/Domains/Shareholder/Providers/ShareholderServiceProvider.php`

The Shareholder provider mounts the domain under `/api/shareholders` with authenticated Sanctum and tenant-membership middleware (exact configured middleware remains source-controlled).

### 3.1 Shareholder mobile route map

| Mobile screen/workflow | Endpoint(s) | Authorization observed in source | Boundary |
|---|---|---|---|
| My shareholder identity | GET `/api/shareholders/me` | Controller resolves authenticated user's direct shareholder link; no client-supplied shareholder ID | Only direct linked individual; representative is not the owner |
| My dividend statements | GET `/api/shareholders/me/dividends` | Controller-owned authorization; inspect exact policy and statement resource before UI binding | Only the caller's own linked shareholder data |
| Administrative dividend history | GET `/api/shareholders/{shareholder}/dividends` | `finance.entity.view` plus tenant-scoped resource resolution | Admin/Finance use only; never expose this broad route to ordinary shareholder UI |
| Share classes | GET `/api/shareholders/classes`, GET `/classes/{shareClass}` | `ShareClassPolicy` Gate authorization; policy accepts `share_class.view` OR `share_class.manage` | Read-only reference data |
| Holdings | GET `/api/shareholders/holdings?shareholder_id={id}`, GET `/holdings/{shareHolding}` | `ShareHoldingPolicy` object-level authorization | Own or explicitly delegated access; tenant and shareholder ownership checked server-side |
| Holding ledger entry | POST `/api/shareholders/holdings/entries` | `share_holding.entry` plus object-level policy | Administrative/authorized write only; append-only ledger; never direct balance editing |
| Certificates | GET `/api/shareholders/certificates?shareholder_id={id}`, GET `/certificates/{certificate}` | `CertificatePolicy` object-level authorization | Own or authorized delegated view; do not infer legal title from UI |
| Issue certificate | POST `/api/shareholders/certificates` | `certificate.issue` plus policy | Admin-only workflow subject to source/legal evidence and audit |
| Cancel certificate | POST `/api/shareholders/certificates/{certificate}/cancel` | `certificate.cancel` plus shareholder update authorization | Privileged, audited; not a self-service control |
| Shareholder register | GET `/api/shareholders` | `shareholder.view` route/policy | Admin register; not exposed as an unrestricted public list |
| Register shareholder | POST `/api/shareholders` | `shareholder.create` route/policy | Admin/approved onboarding workflow |
| Shareholder detail | GET `/api/shareholders/{shareholder}` | Policy supports admin/self/representative paths | Object-level; no IDOR |
| Update shareholder | PATCH/PUT `/api/shareholders/{shareholder}` | `shareholder.update` plus policy | Restricted update; changes audited |

Important Shareholder constraints:

- The current domain uses `ShareHoldingEntry` as an append-only ledger and `ShareHolding` as a current-state projection. Balance-changing operations must flow through the domain service and transaction/row-lock behavior.
- No shareholder delete endpoint is part of the inspected route manifest.
- No certificate replacement HTTP route is exposed, even if service-level replacement logic exists.
- Import review persistence does not mean import execution or import-review HTTP endpoints exist.
- Full statutory-register provenance, share transfer approval, certificate rendering/signing/delivery and complete governance lifecycle must not be invented in the mobile client.
- Shareholder self-service and Finance dividend processing are distinct bounded contexts. A shareholder sees only an approved self-service read model; Finance owns distribution calculation, tax, payment batch and ledger posting.

## 4. Workspace and shared platform API map

The following routes are declared in current `routes/api.php` and mounted within authenticated/tenant membership groups as noted in source.

| Workspace screen/workflow | Endpoint group | Route permission observed | Mobile behavior |
|---|---|---|---|
| Launcher | GET `/api/launcher` | Authenticated tenant membership; app catalogue filtering | Catalog is a hint for navigation; each destination revalidates access |
| Notifications | GET `/api/notifications`, GET `/unread-count`, POST read/read-all | Authenticated tenant membership; recipient-scoped service | No sensitive details in push payload or lock screen |
| Announcements | GET/POST `/api/announcements`; submit/approve/publish/acknowledge | Controller/service applies distinct manage/approve/publish rules | Keep maker-checker separation and audit |
| People | `/api/people` | Route/controller-specific permissions; document and relationship operations include `people.manage` | Person records and linked domains remain server-authorized |
| Files | `/api/files` | Authenticated tenant membership plus file/folder policy | Upload/download/restore/share always reauthorized; private cache |
| Organization units | `/api/organization/units` and assignments | Authenticated tenant membership plus controller policy | Do not assume all employees can administer org structure |
| Tasks | `/api/tasks` | `task.view`, `task.create`, `task.update`, `task.assign` | Offline drafts only if endpoint-specific idempotency/conflict contract exists |
| Calendar | `/api/calendar` calendars/events/appointments/resources/reservations | `calendar.view`, `calendar.create`, `calendar.update`, `calendar.reserve` | Re-fetch availability and authorization before booking or changes |

The App repository's Workspace web routes are useful screen inventory but are not an authorization source. The Android implementation must map each screen to the API method, permission, object policy, tenant rule and state transition.

## 5. Admin API map

Current `routes/api.php` includes a privileged group under `/api/admin` with outer requirements:

- `auth:sanctum`
- first-login password-change guard
- `auth.permission:app.admin.access`
- `tenant.membership`

Observed route-level permissions:

| Admin capability | Endpoint | Permission |
|---|---|---|
| Audit log list/detail | GET `/api/admin/audit-logs`, GET `/{id}` | `audit.view` |
| Security event list/detail | GET `/api/admin/security-events`, GET `/{id}` | `security-event.view` |
| Security event resolution | POST `/api/admin/security-events/{id}/resolve` | `security-event.resolve` |
| Platform overview | GET `/api/admin/platform/overview` | `platform.overview.read` plus outer Admin gate |
| Application registry | GET `/api/admin/platform/applications` | `platform.applications.read` plus outer Admin gate |
| Domain inventory | GET `/api/admin/platform/domains` | `platform.domains.read` plus outer Admin gate |

This is not a complete Admin console inventory. The rest of the Admin surface must be inventoried by controller, route registration, permission and audit contract before screen implementation. Do not infer that every backend administrative feature is mobile-safe or belongs in the Admin Android package.

## 6. Commerce and universal AI — explicit gap

The current API repository search and inspected route/domain inventories did not establish a complete transactional Commerce API or a universal AI conversation/tool API on the inspected main baseline.

### Commerce missing acceptance contract

Before enabling Commerce order/payment features, backend contract must define:

- product/catalog visibility and publication state;
- buyer/supplier account and tenant relationship;
- inventory source of truth and reservation expiry;
- cart/quote pricing and server-side tax/discount rules;
- order creation, confirmation, cancellation and fulfillment state machine;
- payment provider handoff, webhook verification and reconciliation;
- refund/return/dispute policy;
- idempotency, replay handling, audit and notifications;
- permissions for public, buyer, supplier and administrator actions.

Public corporate-site content type `marketplace` and public submissions are editorial content, not proof of inventory, cart, orders, checkout or payments.

### Universal AI missing acceptance contract

Before enabling business-data retrieval or tool execution, backend contract must define:

- authenticated conversation lifecycle and retention;
- tenant/resource-scoped retrieval and citation identifiers;
- data classification and model egress policy;
- provider/model routing, availability and cost limits;
- prompt-injection isolation and untrusted document treatment;
- tool allowlist, argument validation and permission recheck;
- confirmation/step-up for consequential actions;
- immutable audit and safe error behavior;
- deletion/export/retention controls and user transparency.

The existing Finance intelligence endpoints are a separate bounded context and the default provider is unavailable in the inspected source. They do not close the universal AI gap.

## 7. Native integration acceptance matrix

| App | Existing API readiness | Native integration status | Blocker / gate |
|---|---|---|---|
| ARNA ONE | Launcher, auth, tenant, notifications exist | NOT STARTED | Pin launcher DTO, app entitlements, package install/link resolver and secure SSO exchange |
| Workspace | Tasks, calendar, files, people, organization and announcements exist | NOT STARTED | Map every implemented screen and permission; current native project absent from App main |
| Shareholders | Self-service, classes, holdings, certificates, own dividends exist | NOT STARTED | Map exact resources/policies; add no unapproved transfer, import or certificate lifecycle |
| Finance | 69 Finance route declarations and Finance permission catalogue exist | NOT STARTED | Full screen/action mapping, legal-entity scope, step-up, idempotency and financial policy |
| Admin | Audit/security and platform inventory routes exist | NOT STARTED | Full controller inventory, privileged operation threat model and managed distribution |
| Commerce | Editorial public marketplace content only; no full transaction contract established | BLOCKED | Commerce backend lifecycle and payment contract missing |
| ARNA AI | Finance-specific intelligence routes; default provider unavailable; no universal API established | BLOCKED | Universal AI retrieval/tool governance and backend contracts missing |

## 8. Required negative authorization tests

Before A4 acceptance, automate at minimum:

1. User with Workspace only cannot access Finance/Admin endpoints by changing package, route or request header.
2. App launcher visibility does not grant API access.
3. User with Finance application access but no `finance.journal.post` cannot post a journal.
4. Finance permission for tenant A cannot authorize entity/records belonging to tenant B.
5. Shareholder A cannot fetch shareholder B's holdings, certificate, dividend statement or private document by substituting IDs.
6. A representative may access only explicitly delegated shareholder records; representative identity must not be presented as beneficial owner.
7. A shareholder self-service account cannot invoke administrative shareholder register or certificate cancellation routes.
8. A Finance administrator cannot use a shareholder-facing API to bypass Finance distribution/tax/payment authority.
9. AI retrieval cannot return another tenant's or another shareholder's data, even if the prompt includes a guessed identifier.
10. AI tool execution fails if the user's current permission is revoked between proposal and execution.
11. App handoff code cannot be replayed, exchanged by a different target package or reused after expiry.
12. Revoking one device/app session does not silently revoke or retain an unintended sibling session; behavior follows explicit server policy and is tested.
13. Deep-link and push notification routes re-fetch data and reauthorize before display.
14. Offline drafts are reauthorized on sync; financial/admin writes are never marked committed while offline.

## 9. A3.0 closure checklist

- [x] Current Finance route file and route prefix inspected.
- [x] Current Finance permission catalogue inspected.
- [x] Current Shareholder route file and route prefix/middleware inspected.
- [x] Current Workspace task/calendar/file/people route groups inspected.
- [x] Current Admin audit/security/platform route groups inspected.
- [x] Existing API application registry reconciled against Owner's Android product set.
- [ ] Full Admin controller/permission inventory completed.
- [ ] Exact App web screen-to-API matrix completed for Workspace and Shareholders.
- [ ] Full Finance screen-to-route matrix completed against existing Finance web client.
- [ ] Commerce backend scope and owner approvals established.
- [ ] Universal AI backend scope, privacy and tool approval policy established.
- [ ] Mobile SSO handoff/bootstrap API contract reviewed and approved.
- [ ] Android package IDs and distribution/signing ownership approved.
- [ ] Independent security review of cross-app token handoff completed.

**Disposition:** The existing Finance and Shareholder APIs are materially more complete than a generic domain-level assessment suggests. Their mobile clients should reuse them. Commerce and universal AI remain genuine backend contract gaps. The existing seven-app API registry must be reconciled with the Owner's Android product plan before adding or renaming registry rows. A3.0 remains open until the unchecked acceptance items are resolved.
