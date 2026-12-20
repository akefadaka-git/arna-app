# ARNA Legal & Compliance Management — A3.1 Source and Contract Mapping

| Field | Value |
|---|---|
| Record ID | ARNA-LEGAL-A3.1-BASELINE-001 |
| Approved specification | ARNA-LEGAL-A1-001 v1.1 |
| A3 plan | ARNA-LEGAL-A3-PLAN-001 |
| Date | 2026-12-20 |
| Status | READ-ONLY BASELINE COMPLETE |
| API main snapshot | `5b00c3ab30152fa4212edf6cd86bc2fadafbdc4e` |
| App main snapshot | `a1bcafe76d179f5d13278017b9603952f97cc285` |
| Working branch | `docs/legal-compliance-a1-spec` |

## 1. Purpose and scope

This A3.1 pass pins the inspected mainline source snapshots and maps the existing API/app integration boundaries before implementation. It is read-only. No runtime code, route, permission, seed, migration, legal content, CI workflow or production configuration was changed.

The source snapshots were identified from the latest commit records returned for each repository on 2026-12-20. They are the baseline for subsequent A3 work; re-pin the exact branch head immediately before each implementation PR because main can advance.

## 2. Source map

### 2.1 API

| Area | Source | Inspected blob SHA | A3 integration decision |
|---|---|---|---|
| HTTP route registry | `routes/api.php` | `7c57f6a0543683cdf913123fe7fcbd93c2677224` | Extend only after controller/service contracts are designed. No formal Documents workflow HTTP endpoints or Legal Center API endpoints were found. |
| Domain dependency injection | `arna_core/src/Providers/CoreServiceProvider.php` | `1457f99afeb4f519b78464e23af03ab4b42a5667` | Existing Documents workflow aggregate, workflow authorization, signature verifier and immutable binary store are already registered. Add legal-content bindings here only if A3 domain requires them. |
| Formal Documents permissions | `arna_core/src/Domains/Documents/Database/Seeders/DocumentsPermissionCatalogue.php` | `790d81ba88b81b30978899696bdaed7181a9d9ee` | Reuse existing 13 tenant-scoped `documents.*` permissions for formal issued/signed instruments. Do not re-register duplicates. |
| Formal Documents authorization | `arna_core/src/Domains/Documents/Services/DocumentWorkflowAuthorizationService.php` | `8997aecaeb756cf8f0c899d2deb97ca7ff633cbb` | Reuse tenant RBAC plus Governance authority grant. Governed actions are not enabled by RBAC role alone. Author/approver separation is enforced for approval. |
| Formal Documents workflow | `arna_core/src/Domains/Documents/Services/DocumentWorkflowAggregateService.php` | `ae64ec3a6134d18b1462530ae35737ee9b0057cc` | Reuse service-level formal-document transitions. No HTTP integration was found in the inspected API route registry. |
| File Management | `arna_core/src/Domains/FileManagement/Services/FileService.php` | `5c42cf3d330671d69f3a67af2e71255334c57478` | Reuse tenant-scoped file IDs and versions. Legal workflows must reference files; they must not create another binary store. |
| File HTTP routes | `routes/api.php`, `/files` route group | same route blob SHA above | Existing upload/list/show/download/update/version/delete/force-delete/restore/version-history/latest endpoints. Legal workflow must not call force-delete and must enforce legal retention separately. |
| Formal immutable evidence | `database/migrations/2026_11_18_000003_create_document_immutable_evidence_and_signing_tables.php` | `605bc4219b138c99940afd00430c57783d5cedce` | Reuse immutable file-version evidence and signature evidence; production key custody remains a separate blocked operational gate. |
| Formal registry/numbering | `database/migrations/2026_11_18_000001_create_documents_registry_and_numbering_tables.php` | `81b7d5a24da11d0595de551b0a657f790f9c7871` | Canonical formal registry and numbering remain owned by Documents. Legal policy slugs are not numbered formal documents. |
| Workflow aggregates/events | `database/migrations/2026_11_18_000002_create_document_workflow_aggregate_tables.php` | `ac89aee648531cc1da18775f5901c1629ba6daf1` | Reuse existing formal workflow event semantics; assess legal content event needs against canonical audit/event infrastructure before adding tables. |
| Governance authority source | `GovernanceAuthorityGrantService` and its tests | Current API snapshot | Required authority dependency for governed formal-document actions. A3 must map exact service API and data requirements before legal approval route implementation. |

### 2.2 App

| Area | Source | Inspected blob SHA | A3 integration decision |
|---|---|---|---|
| Admin route registration | `src/router/routes-admin.ts` | `e3edc2824be4c8da35a9f5187b73c2f27a5f1a02` | Add legal module route only in A3 UI work after API contract stabilizes. No legal admin route currently exists. |
| Admin module discovery | `src/router/pages/AdminDashboardRoute.vue` | `c7dda2ce4a5e7f4a92addc5b6f2761d135117d19` | Dashboard modules are permission-gated; Corporate Site/Public Content currently use `public-content.review`. Legal must use its own least-privilege permissions, not inherit this broad CMS permission. |
| Corporate CMS API client | `src/features/public-site/admin-api.ts` | `c4980bd0e4a57d44f23da58cc00a5ca5dd703435` | Reuse API client conventions and expected-version pattern; do not treat CMS approve/publish methods as legal authority. |
| Static Legal Center data | `src/router/legal-content.ts` | `f5b51cb98547679e4885b2cea160b9d0718073ec` | Eight current policy records; preserve content and exact source fingerprint. All are statically marked approved, with approval dates null. |
| Public Legal Center viewer | `src/router/pages/LegalDocumentRoute.vue` | `6d733f6baba21d336dc2e0a807e29a69a21fd954` | Preserve existing route/content compatibility during future API cutover. |
| Legal content contract tests | `tests/legal-publication-contract.test.mjs` | `262ea8fe68644e2abcb78737ffffbaccf400075e` | Preserve eight slugs and content fingerprint; extend with migration parity/public API tests only after legal content contract is approved. |

## 3. Route and permission findings

### 3.1 API routes

The inspected API route registry includes:
- public corporate-site page/content reads;
- authenticated, permission-gated Corporate Site administration under `public-content.review`;
- tenant-membership-protected file operations under `/files`;
- tenant-scoped platform/application domains.

It does **not** expose a formal Documents workflow HTTP API or a Legal & Compliance legal-policy API. The formal Documents workflow service and its dependency bindings exist, but service/schema presence must not be mistaken for a callable HTTP product surface.

### 3.2 Formal Documents authorization

The existing formal Documents permission catalogue has 13 tenant-scoped permissions:
`documents.view`, `documents.create`, `documents.update`, `documents.submit`, `documents.review`, `documents.return`, `documents.reject`, `documents.approve`, `documents.sign`, `documents.issue`, `documents.withdraw`, `documents.revoke`, `documents.supersede`.

The workflow authorization service combines the normal tenant permission check with explicit Governance authority for governed actions. Its documentation and tests establish that Governance authority does not replace tenant membership/RBAC, and the submitter/author cannot be the approver for the same approval action.

**Decision:** keep these permissions for formal Documents only. The legal policy content permission namespace remains a new proposed capability catalogue; A3 must implement it through the canonical permission/authorization patterns, least-privilege role mapping and tests. Do not grant it to roles in this baseline.

### 3.3 File Management boundary

FileService enforces tenant membership and corresponding file permissions, supports file versioning and audits file operations. It also exposes soft delete, restore and a force-delete path. Therefore Legal & Compliance must:
- use private tenant-scoped file references;
- avoid making legal evidence public through generic file flags;
- link exact file version IDs and immutable evidence IDs;
- block ordinary legal deletion and never invoke force-delete for approved/issued legal evidence;
- rely on a separately approved retention/legal-hold policy before any lawful disposal.

## 4. Integration decisions

| Concern | Decision |
|---|---|
| Public policy content | New Legal Content aggregate and API; not a generic Corporate CMS page |
| Formal issued/signed instrument | Existing Documents domain |
| File bytes and file versions | Existing File Management |
| Signature and immutable binary evidence | Existing Documents evidence/signing services |
| Governance approval authority | Existing Governance authority service; source authority must be verified |
| RBAC catalogue | Existing permission infrastructure; reuse formal `documents.*`, add legal-content capabilities only after exact integration design |
| Audit | Existing canonical audit and formal workflow event infrastructure first |
| Public corporate rendering conventions | Reuse patterns only; keep legal-specific published/effective/hash checks |
| Existing Legal Center | Preserve static content/routes until controlled API parity and cutover acceptance |

## 5. A3.2 implementation design constraints

Before schema coding, A3.2 must answer:
1. Which existing audit/event service gives append-only actor/action/tenant/time provenance for legal-content events?
2. Which Governance authority grant shape can bind legal policy approval and publication to a verified company instrument, office/delegation, action and validity interval?
3. How will legal policy approvals reference a formal Documents record without forcing every public policy page into the formal numbering workflow?
4. How will immutable locale versions and exact hashes be persisted without duplicating formal-document binary evidence?
5. Which tenant and platform scope applies to company-wide public policies, and how is the legal content owner separated from tenant-specific private evidence?
6. Which existing file permission scopes permit legal reviewers to read restricted evidence while preventing public file exposure?
7. How will public locale fallback work when one locale is not approved/published? Default must be no fallback to a non-approved locale.
8. How will effective date/time be evaluated consistently with ARNA timezone conventions and cache expiry?

## 6. A3.1 acceptance and remaining gaps

**A3.1 read-only source/contract mapping: COMPLETE.**

Confirmed:
- exact API/app baseline commits recorded;
- Documents domain dependency bindings, schema and service-level workflow exist;
- Documents RBAC and explicit Governance authority checks exist;
- File Management owns tenant-scoped files and versions;
- no Legal & Compliance admin route/API exists;
- no formal Documents workflow HTTP API was found in the inspected route registry;
- static Legal Center content and compatibility tests exist.

Not yet established:
- production/deployed route parity;
- exact Governance authority grant schema and authoritative company instruments;
- production signing-key custody or operational signing readiness;
- legal retention schedule and legal-hold implementation;
- complete current audit service API suitability for legal content events;
- complete API route tests for all formal Documents and file operations.

No tests or CI workflows were run in A3.1. No code, migrations, permissions or seeds were changed.

## 7. Next implementation gate

Proceed to A3.2 only after a focused design decision record specifies:
- legal-content physical schema and immutable locale-version strategy;
- exact existing audit/event service integration;
- exact Governance authority integration and default-deny behavior;
- exact File Management evidence-reference contract;
- API endpoint/controller boundary and public response contract;
- migration rollback and content-parity strategy.

A3.2 may implement legal-content drafts, versions, reviews, evidence references and default-deny authority visibility. It must not activate corporate approval, signing or public publication until the authority/legal/operational gates in A1 and the A3 plan are satisfied.

**Current stage:** A3.1 COMPLETE; A3.2 DESIGN GATE NEXT.
