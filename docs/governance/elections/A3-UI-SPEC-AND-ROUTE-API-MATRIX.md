# A3 Board Election UI Specification and Route/API Matrix

**Status:** A3 implementation baseline — specification frozen for incremental delivery  
**App baseline:** `main` `4f37747bcefd2059d2f1d079c069e5aa4b18cb89`  
**API baseline:** `main` `0a5970f58f99e10e75c1266ddfdbd5b013ad58be`  
**Scope:** ARNA Board Election administration and related shareholder/candidate experiences.  
**Authority:** Current-main source inspection; API routes and tests are authoritative for backend capability.

## 1. Product and architecture contract

The election experience is an authenticated, tenant-scoped feature of Maale Arna Smart System. The API owns authorization, policy, lifecycle, evidence, versioning, audit and persisted decisions. The App owns presentation, interaction, typed requests, validation feedback, localization and accessible navigation.

A screen is not considered implemented merely because a route or visual component exists. A feature is **integrated** only when its UI action maps to a current API route, DTO/request contract, permission, validation/error behavior, persisted result and automated test.

### Capability labels

- **LIVE-READ:** current App page reads the corresponding current API capability.
- **API-READY:** API route/controller/service exists; App workflow is not yet integrated.
- **PARTIAL:** some required data or actions exist, but the full screen/workflow does not.
- **BLOCKED:** intentionally unavailable pending legal, policy, API or security prerequisites.
- **MISSING:** no verified production API capability exists.
- **TEST-ONLY:** route exists only in `APP_ENV=testing`; never a production UI dependency.

## 2. Current-main baseline and verified facts

### App

- Existing authenticated admin route: `/admin/elections`, name `admin-elections`, gated by `governance.election.view`.
- Existing page: `src/features/governance/ElectionWorkspacePage.vue`.
- Existing typed read client: `src/features/governance/election-api.ts`.
- Existing page panels: overview, authority evidence, committee, shareholder source snapshots, proxy entitlements, physical blank-ballot stock/custody.
- Existing contract test: `tests/governance-election-workspace-contract.test.mjs`.
- The current candidate workflow is routed at `/admin/elections/:electionId/candidates` and consumes the verified candidate, nomination, consent, declarations, evidence, eligibility-decision and nomination-window API operations. The election overview and other panels remain read-only; committee, electorate, proxy and physical ballot-stock mutation screens are still separate pending increments.

### API

The canonical domain is `arna_core/src/Domains/Governance/`. The route declarations below are relative to the Governance provider's `/api/governance` prefix. All listed capabilities are tenant-scoped; effective authorization must be enforced by API middleware and/or controller/service policy, not by hiding UI controls.

### Reconciliation correction

Older A2 documents contain older baseline SHAs and statements that do not describe the present App tree. This specification supersedes those statements for this A3 baseline. Current main includes the read-only election workspace described above.

## 3. Navigation and page specification

| UI route | Screen / required elements | Backend contract | Current disposition |
|---|---|---|---|
| `/admin/elections` | Election register; search; status filter; pagination; refresh; election selection; lifecycle history; responsive empty/loading/error states | `GET /api/governance/elections`; `GET /api/governance/elections/{election}` | **LIVE-READ** |
| `/admin/elections/:id` | Election overview; identity/type/scope/status/version/timezone; lifecycle timeline; tabs below | Election detail + supporting read endpoints | **PARTIAL** — selected detail is rendered inside the existing page; standalone route is not yet registered |
| `/admin/elections/:id/authority` | Evidence list; instrument type/reference/date; document and SHA-256; review/verification state; reviewer and rationale; add/review/verify forms with evidence references | Authority evidence GET/POST/review/verify routes | **API-READY**; App read panel exists, write workflow missing |
| `/admin/elections/:id/committee` | Members; role; appointment reference/evidence; active/revoked state; administrator grants; conflicts/recusals; security-event history | Committee member GET/POST/revoke; admin grant/revoke; conflict declaration; security-event GET | **PARTIAL** — roster read panel exists; mutations and security subpanels missing |
| `/admin/elections/:id/nominations` | Nomination-window state/configuration/open/close; nomination submission; correction/withdrawal; idempotent receipt; persisted refresh and errors | GET/POST `/api/governance/elections/{election}/nomination-window`; POST open/close; POST nominations; PATCH/PUT correction; POST withdrawal | **LIVE-WRITE** — implemented in the candidate operations page; window GET supplied by API PR #302 |
| `/admin/elections/:id/candidates` | Candidate register; canonical Person; documented consent/declarations with signed evidence; evidence upload/attachment; evidence-backed eligibility decision; conflict/version failures | GET candidates; POST documented consent/declarations/evidence/eligibility-decision; Files POST upload | **LIVE-WRITE** for the administration evidence-backed workflow; candidate self-service portal, appeals and separate profile/detail route remain missing |
| `/admin/elections/:id/electorate` | Source snapshot versions; record date/timezone; counts; source/manifest digest; reconciliation details; state banner | Source snapshot GET/POST/detail/reconcile | **PARTIAL** — snapshot read/detail exists; do not call it an approved voter register |
| `/admin/elections/:id/proxies` | Proxy entitlement queue; source authorization; representative; scope; claim state/events; eligibility explanation | Proxy entitlement GET; proxy eligibility GET; reserve routes | **PARTIAL** — entitlement read exists; mutation/review workflow not wired in this page |
| `/admin/elections/:id/ballot-stock` | Blank serial inventory; batch allocation; station/custodian; issue/return/spoil/replacement; append-only custody timeline | Manual ballot inventory GET; allocate/issue/return/spoil/replace POST | **PARTIAL** — stock read exists; custody actions not wired |
| `/admin/elections/:id/stations` | Station register, staffing, checklists, incidents, opening/closing and stock reconciliation | No verified election-station API contract | **MISSING** |
| `/admin/elections/:id/announcements` | Bilingual announcement authoring, audience, schedule, attachments and delivery status | No election-specific announcement contract verified | **MISSING** — do not substitute generic announcements without a reviewed contract |
| `/admin/elections/:id/complaints` | Case intake, evidence, conflict checks, hearing, decision, appeal and resolution | No election dispute API verified | **MISSING / BLOCKED** |
| `/admin/elections/:id/counting` | Batch intake, ballot reconciliation, count sheets, witnesses, discrepancy resolution and second-person review | No production count API verified | **BLOCKED** |
| `/admin/elections/:id/results` | Preliminary/reviewed/approved/certified/published result states; candidate totals and reconciliation | No production tally/results API verified | **BLOCKED** |
| `/admin/elections/:id/certification` | Authority, evidence, signatures, certificate, objections disposition and handover | No production certification/handover API verified | **BLOCKED** |
| `/admin/elections/:id/reports` | Election, nomination, committee, electorate, proxy, inventory, station, incident and certified-result reports; PDF/XLSX/print | No election reporting/export API verified | **MISSING** |
| `/admin/elections/:id/audit` | Immutable activity stream; actor, event, timestamp, reason, evidence and before/after version | Lifecycle history and committee security events only | **PARTIAL** |
| `/admin/elections/settings` | Approved policy versions, positions, eligibility rules, templates, notification and retention configuration | No complete election settings API verified | **MISSING / BLOCKED** |
| `/elections/nominate` | Candidate self-service application, consent, declarations, evidence, receipt and status | Current nominations/candidate routes; actor identity and service policy must be verified | **API-READY**; candidate portal UI missing |
| `/elections/vote` | Voter authentication, eligibility, secret ballot, confirmation and receipt | No production voting API | **BLOCKED**; no production route or UI |
| `/elections/results/:id` | Public certified result only after publication authorization | No production publication/results API | **BLOCKED** |

The route names above are the target UI route contract. Only `/admin/elections` is confirmed registered in current App main. New routes must be added in the authenticated admin route tree with backend-confirmed permission slugs.

## 4. Verified API route matrix

Base prefix: `/api/governance`.

| Method | API path | Permission / enforcement | UI use | API status |
|---|---|---|---|---|
| GET | `/elections` | `governance.election.view` | Register | Exists |
| POST | `/elections` | `governance.election.manage` | Create election form | Exists; App not wired |
| GET | `/elections/{election}` | `governance.election.view` | Detail and lifecycle | Exists |
| POST | `/elections/{election}/transitions` | `governance.election.manage` | Authority-backed lifecycle transition | Exists |
| GET/POST | `/elections/{election}/authority-evidence` | view / manage | Evidence list/add | Exists |
| PATCH | `/elections/{election}/authority-evidence/{evidence}/review` | `governance.election.authority.review` | Review evidence | Exists |
| POST | `/elections/{election}/authority-evidence/{evidence}/verify` | `governance.election.authority.verify` | Verify evidence | Exists |
| GET/POST | `/elections/{election}/committee/members` | committee.view / committee.appoint | Committee roster/appointment | Exists |
| PATCH | `/elections/{election}/committee/members/{member}/revoke` | `governance.election.committee.revoke` | Revoke appointment | Exists |
| POST | `/elections/{election}/committee/admins` | `governance.election.committee.administer` | Grant committee admin | Exists |
| PATCH | `/elections/{election}/committee/admins/{userId}/revoke` | `governance.election.committee.administer` | Revoke committee admin | Exists |
| POST | `/elections/{election}/committee/conflicts` | `governance.election.committee.conflict.declare` | Declare conflict/recusal | Exists |
| GET | `/elections/{election}/committee/security-events` | `governance.election.committee.audit.view` | Committee audit | Exists |
| POST | `/elections/{election}/nomination-window` | `governance.election.manage` | Configure window | Exists |
| POST | `/elections/{election}/nomination-window/open` | `governance.election.manage` | Open window | Exists |
| POST | `/elections/{election}/nomination-window/close` | `governance.election.manage` | Close window | Exists |
| POST | `/elections/{election}/nominations` | Controller/service authorization; route has no explicit permission middleware | Submit nomination | Exists; verify service policy before wiring |
| PATCH/PUT | `/elections/{election}/nominations/{submission}` | Controller/service authorization | Correct nomination | Exists; verify service policy before wiring |
| POST | `/elections/{election}/nominations/{submission}/withdraw` | Controller/service authorization | Withdraw nomination | Exists; verify service policy before wiring |
| GET | `/elections/{election}/candidates` | `governance.election.view` | Candidate list | Exists |
| POST | `/elections/{election}/candidates/{candidate}/consent` | Controller/service authorization | Record consent | Exists; verify service policy |
| POST | `/elections/{election}/candidates/{candidate}/declarations` | Controller/service authorization | Record declarations | Exists; verify service policy |
| POST | `/elections/{election}/candidates/{candidate}/evidence` | `governance.election.manage` | Attach evidence | Exists |
| POST | `/elections/{election}/candidates/{candidate}/eligibility-decision` | `governance.election.committee.decide` | Human eligibility decision | Exists |
| GET/POST | `/elections/{election}/shareholder-source-snapshots` | register.view / register.prepare | Snapshot list/prepare | Exists |
| GET | `/elections/{election}/shareholder-source-snapshots/{snapshot}` | `governance.election.register.view` | Snapshot detail | Exists |
| POST | `/elections/{election}/shareholder-source-snapshots/{snapshot}/reconcile` | `governance.election.register.reconcile` | Reconcile source | Exists |
| GET | `/elections/{election}/proxy-entitlements` | `governance.election.proxy.view` | Proxy entitlements | Exists |
| GET | `/elections/{election}/proxy-eligibility` | `governance.election.proxy.view` | Proxy eligibility | Exists |
| POST | `/elections/{election}/proxy-entitlements` | `governance.election.proxy.manage` | Reserve proxy entitlement | Exists |
| POST | `/elections/{election}/entitlement-claims` | `governance.election.entitlement.manage` | Reserve personal/physical channel claim | Exists; not ballot casting |
| GET | `/elections/{election}/manual-ballots` | `governance.election.ballot.inventory.view` | Blank stock list | Exists |
| POST | `/elections/{election}/manual-ballots/allocate` | `governance.election.ballot.inventory.manage` | Allocate blank serials | Exists |
| POST | `/elections/{election}/manual-ballots/{ballot}/issue` | `governance.election.ballot.custody.manage` | Issue stock to station/custodian | Exists |
| POST | `/elections/{election}/manual-ballots/{ballot}/return` | `governance.election.ballot.custody.manage` | Return unused stock | Exists |
| POST | `/elections/{election}/manual-ballots/{ballot}/spoil` | `governance.election.ballot.custody.manage` | Record spoiled stock | Exists |
| POST | `/elections/{election}/manual-ballots/{ballot}/replace` | `governance.election.ballot.custody.manage` | Linked replacement stock | Exists |
| POST | `/test/elections/{election}/online-voting/*` | Test permissions; registered only in `APP_ENV=testing` | Automated tests only | TEST-ONLY |

## 5. Screen-level data and interaction requirements

### Shared shell
- Authenticated admin shell, breadcrumb, election context, current user/tenant context and permission-aware navigation.
- Amharic/English localization; no hard-coded display strings in route configuration.
- Keyboard-operable tabs, tables, forms and dialogs; visible focus; semantic labels; responsive layouts.
- Every data view has loading, empty, error, retry and stale/conflict states.
- Display API request/correlation identifier when available; never expose secrets or internal credentials.

### Data tables
- Server pagination and filters where the API supports them; do not pretend client filtering is global.
- Stable row identity, accessible sort controls only when supported, status text as well as color, and clear empty state.
- Detail navigation preserves election context and returns to the originating list/filter.

### Mutations
- Every command uses the typed feature client, server-returned IDs and current expected version where required.
- Require reason/evidence/idempotency fields exactly as the API contract specifies.
- Disable duplicate submission while in flight; show server validation errors by field; handle 401/403/404/409/422/5xx distinctly.
- A 409 refreshes the resource and asks the user to resolve the conflict; never silently replay a stale command.
- UI permission checks improve usability only. API authorization is the security boundary.

## 6. Mandatory domain invariants

1. A source snapshot with `electorate_state=blocked_unverified` is visibly blocked and is never labeled an approved voter register.
2. Snapshot capture/reconciliation is not legal approval of the electorate.
3. Proxy entitlement is representation of the shareholder entitlement, not a second vote.
4. Only `personal` and `physical` are supported non-proxy entitlement channels; never relabel `personal` as online.
5. Physical ballot inventory is blank stock and custody only; it does not represent ballot issuance to a voter, marked votes, counting or results.
6. Synthetic online-voting routes exist only under `APP_ENV=testing`; they must not be referenced by production App code.
7. Never associate a marked ballot choice with a shareholder identity.
8. API owns legal eligibility, quorum, voting weights, deadlines, tie rules and all consequential decisions. Do not derive these in Vue.
9. No statutory rule, committee power, role, quorum or approval threshold may be invented by UI or API implementation.
10. All unresolved legal/policy decisions fail closed.

## 7. A3 implementation increments

| Increment | Scope | Required evidence | Exit condition |
|---|---|---|---|
| A3.0 | Freeze this UI/API specification and current-main matrix | App/API doc checks; route-contract test baseline | Both repositories reference the same exact baselines |
| A3.1 | Complete current read-only workspace and route-level integration tests | App type-check + election contract test; API election route contract test | Every existing panel maps to a verified GET endpoint |
| A3.2 | Election lifecycle and authority evidence actions | API feature tests, permission/version/evidence tests, App component/browser tests | No action without API-backed persisted state |
| A3.3 | Committee appointments, revocation, conflict/recusal and security events | API feature tests and App workflow tests | Service permissions and audit trail verified |
| A3.4 | Nomination window, submissions, correction/withdrawal and candidate review | API feature tests, idempotency/concurrency tests, App tests | Candidate decisions are explicit human decisions |
| A3.5 | Snapshot and proxy review/claim workflows | MySQL snapshot/proxy tests; App reconciliation tests | Blocked electorate state remains fail-closed |
| A3.6 | Blank ballot inventory/custody UI | API custody/authority tests; App issue/return/spoil/replacement tests | Stock cannot be mistaken for vote capture |
| A3.7 | Stations, announcements, disputes, reporting | First implement and test missing API contracts | No UI-only placeholders |
| A3.8 | Production ballot/count/results/certification | Separate legal, threat-model, API and security gates | Not started until all prerequisites are approved |

## 8. Definition of done for each screen

A screen is complete only when all apply:
- App route is registered in the correct authenticated route tree.
- Navigation and route guard use a permission slug confirmed in API code/permission registry.
- Every displayed field maps to a documented API response field.
- Every enabled action maps to a current API method/path and request DTO.
- API enforces tenant scope, authorization, validation, evidence and concurrency.
- Success state is based on persisted API response, not optimistic UI fiction.
- App unit/contract/component/browser tests cover normal, empty, forbidden, invalid and conflict cases as relevant.
- API feature tests cover authorized, unauthorized, cross-tenant, invalid, duplicate/idempotent and concurrency cases as relevant.
- Amharic/English, responsive behavior and accessibility are verified.
- No test-only endpoint or fabricated fixture is used in production code.

## 9. Out of scope

This specification does not authorize production deployment, database migrations/seeding, public disclosure of private governance rosters, statutory electorate approval, production ballot casting, counting, result certification or election activation.


## Mandatory A3 functional-delivery gate — no mockups or placeholders

This is a binding implementation requirement, not an aspirational design note.

A screen or workflow MUST NOT be marked implemented, complete, integrated, or ready for acceptance merely because a route, component, static layout, seeded example, hard-coded list, disabled button, or visual demonstration exists.

For each user-visible screen and each action, the implementation PR must provide:

1. **Real data contract:** exact production API method/path, request and response DTO/schema, pagination/filter semantics, and documented error envelope. No guessed endpoints, hard-coded response data, browser-local fake persistence, or test-only API dependencies.
2. **Complete workflow behavior:** all actions advertised by the screen must execute against the API, validate input, submit the correct payload, handle authorization and validation failures, and refresh/reconcile the persisted server state after success. If the workflow is intentionally read-only, label it read-only and do not imply that it completes adjacent write workflows.
3. **Backend enforcement:** tenant isolation, server-side permission/policy checks, lifecycle guards, concurrency/version checks, idempotency where duplicate submissions are possible, audit events, and evidence requirements must be enforced by the API. Hiding a control in Vue is not authorization.
4. **Real persistence:** create/update/decision/transition operations must persist through the domain service and database transaction, with migrations only where necessary. Tests must assert persisted state and rollback/duplicate/concurrency behavior where applicable.
5. **Operational UI states:** initial/loading, empty, populated, validation errors, permission denied, stale/conflict, server/network failure, retry, and success confirmation. No inert controls or decorative actions.
6. **Security and privacy:** no secrets or sensitive ballot choices in logs; no identity-to-choice linkage in secret voting; scoped document access; safe uploads; append-only evidence/audit where required.
7. **Automated evidence:** component/route contract tests plus API feature/domain tests for success, validation, unauthorized/forbidden, tenant isolation, persistence, and negative paths. Browser end-to-end tests must exercise the actual user workflow against the real API contract or a faithful isolated test database, not a visual snapshot alone.
8. **Exact-SHA CI:** all relevant App and API jobs must pass on the exact PR head SHA. Record both repository SHAs and run IDs. A green unrelated workflow or an earlier SHA does not satisfy this gate.
9. **Honest status:** use LIVE-READ only for a working API-backed read flow; use LIVE-WRITE only when a persisted write flow passes all gates above; use PARTIAL/API-READY/BLOCKED/MISSING otherwise. Never use "complete" for a read-only slice of a larger workflow.
10. **Release gate:** no production deployment until independent review of governance authority, electorate validity, ballot secrecy, counting, certification, access control, recovery and auditability is complete. Synthetic voting remains test-only.

### Definition of done per screen

A screen is done only when a user with the correct role can enter it, load actual authorized records, complete every advertised action, see the server-persisted result, recover from expected failures, and the exact-SHA test suite proves both allowed and denied paths. If any advertised action has no verified backend endpoint, either implement and test that backend capability first or omit/disable the action with an explicit unavailable status; never simulate it.

### Current A3.1 boundary

The candidate register increment is a narrow **read-only** list screen. It is not the candidate nomination, candidate detail, consent/declarations, evidence upload, eligibility review, appeal, or candidate-management workflow. Those remain incomplete until each action is wired to verified, authorized, persisted API operations and tested end-to-end.
