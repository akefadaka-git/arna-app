# A3.1 Board Election App specification and current API permission matrix

**Verified App main:** `de04b2836080d8385a8d67da431b6e0d1d2b7b20`  
**Verified API main:** `dfed6d4e7c97e1913f6b374bdec39d0f56fd8681`  
**Canonical API prefix:** `/api/governance`  
**Purpose:** Supersede stale baseline and capability statements in App PR #186 and reconcile them with API PR #300's route/permission inventory and merged App PRs #188–#190.

## 1. Reconciled current-main capabilities

| Screen / workflow | Current implementation | API contract | Disposition |
|---|---|---|---|
| Admin election workspace | `ElectionWorkspacePage.vue`, route `/admin/elections` | GET `/elections`, GET `/elections/{id}` | LIVE-READ |
| Authority evidence register | Read-only display in #185; E3.1 adds upload/record/review/verify controls | GET/POST `/elections/{id}/authority-evidence`; PATCH `.../{evidence}/review`; POST `.../{evidence}/verify` | E3.1 LIVE-WRITE after exact-SHA verification |
| Election lifecycle history | Read-only history in #185; E3.1 adds transition controls | POST `/elections/{id}/transitions` | E3.1 LIVE-WRITE after exact-SHA verification |
| Committee roster | Read-only display in #185 | GET `/elections/{id}/committee/members` | LIVE-READ |
| Candidate administration | App #188 merged | Nomination window, nominations, candidate list, consent/declarations, evidence, eligibility decision | Integrated; human decision and API authority required |
| Candidate self-service portal | App #189 merged | GET own candidacies and identity-scoped nomination/consent/declarations | Integrated |
| Candidate objections and appeals | App #190 merged | Candidate-case windows, own filing, review and decision | Integrated |
| Shareholder source snapshot | Read-only display | Snapshot list/detail and reconciliation APIs | LIVE-READ; electorate remains blocked |
| Proxy entitlement | Read-only display | Proxy entitlement read/eligibility API | LIVE-READ; reservation blocked pending electorate and policy |
| Physical ballot stock/custody | Read-only display | Inventory and custody API | LIVE-READ; not marked-ballot intake |
| Production voting/count/certification | No production UI | No verified production API | BLOCKED / MISSING |

The prior App #186 statement that candidate self-service and appeals are missing is obsolete. Those workflows were delivered by merged App #189 and #190; App #188 delivered the admin nomination and candidate review workflows. API #302–#304 are also merged on the API side.

## 2. Current API permission registry and UX gates

App controls must use these exact current API slugs; no new slug may be invented.

| UI action | Permission gate | API route enforcement |
|---|---|---|
| Enter election workspace | `governance.election.view` | GET routes also enforce view |
| Upload and record authority evidence | `file.upload`, `file.view`, `file.download` for File Management upload and private-document digest verification; `governance.election.manage` for record | File Management authorization plus POST authority-evidence middleware |
| Review authority evidence | `governance.election.authority.review` | PATCH review route |
| Verify authority evidence | `governance.election.authority.verify`, `file.view`, `file.download` | POST verify route and published-byte revalidation |
| Authorize election | `governance.election.authorize` | POST transitions route also requires `governance.election.manage`; service checks action-specific permission |
| Schedule election | `governance.election.schedule` | Route manage + service schedule permission + `file.view`/private-file `file.download` |
| Suspend/resume election | `governance.election.suspend` | Route manage + service suspend permission + `file.view`/private-file `file.download` |
| Cancel election | `governance.election.cancel` | Route manage + service cancel permission + `file.view`/private-file `file.download` |
| Archive cancelled election | `governance.election.archive` | Route manage + service archive permission + `file.view`/private-file `file.download` |

The permission seeders register definitions but do not grant roles or users. The App PermissionGate is UX-only; API middleware/service policy is the security boundary. FileService requires `file.view` for document resolution and `file.download` for private-file byte revalidation; the App gates include both as a conservative precondition. File upload uses the existing File Management service; that service has a known direct-user-permission behavior, so a role-derived UI permission alone may still receive a 403. The App must surface that failure and not claim success.

## 3. E3.1 screen behavior

E3.1 is a selected-election workspace increment, not a new public election portal.

### Authority evidence
- Upload a published tenant document through the existing File Management upload API.
- Record instrument type, reference, optional date and returned document ID.
- Display server-computed SHA-256, recorded actor and status.
- Allow review only for pending evidence, with a reason of at least 10 characters.
- Allow verification only for reviewed evidence, with a reason of at least 10 characters.
- The API requires distinct recorder/reviewer/verifier actors and revalidates the published document bytes/digest. UI gates do not bypass these controls.

### Lifecycle transitions
- Use the election's current server version as `expected_version`.
- Require a reason and a published transition evidence file.
- Submit the exact `file:{document_id}:{sha256}` reference; the API re-reads the document and validates its tenant, published state and digest.
- Authorize only with a verified authority record plus published rule-set source, version identifiers and digests.
- Schedule only with valid start/end timestamps and IANA timezone.
- Surface validation, 403, network and stale-version conflicts; refresh current server state before any retry.
- Never silently retry a failed or stale transition.

## 4. Test and acceptance requirements

- Contract test the route, permission and typed client bindings.
- Test authority record, independent review, rejection, independent verification, digest tampering and tenant isolation on the API.
- Test every lifecycle action's action-specific permission, route-level manage permission, invalid state, missing evidence, bad digest and stale version.
- Test App permission-gated controls, file upload failure, persisted refresh, loading/empty/error/forbidden/conflict states, and responsive Amharic/English labels.
- Run the App typecheck, lint, unit/contract/browser workflows on the exact App SHA and the paired API contract/feature workflows on the exact API SHA.

## 5. Explicit exclusions

This increment does not implement committee appointment UI, electorate adjudication/approval/freeze, proxy reservation, voter issuance, marked-ballot intake, production online voting, tally, certification or result publication. Synthetic voting remains test-only. No production migration, seed, deployment or election activation is performed.
