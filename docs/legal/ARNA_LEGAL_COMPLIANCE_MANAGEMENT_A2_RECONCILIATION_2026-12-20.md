# ARNA Legal & Compliance Management — A2 Read-only Reconciliation

| Field | Value |
|---|---|
| Reconciliation ID | ARNA-LEGAL-A2-001 |
| Related specification | ARNA-LEGAL-A1-001 v1.0 |
| Date | 2026-12-20 |
| Stage | A2 — Read-only repository reconciliation |
| Status | RECONCILIATION COMPLETE; A1 CORRECTIONS REQUIRED BEFORE FREEZE |
| API source snapshot | `akefadaka-git/arna-api` main — `5b00c3ab30152fa4212edf6cd86bc2fadafbdc4e` |
| App source snapshot | `akefadaka-git/arna-app` main — `a1bcafe76d179f5d13278017b9603952f97cc285` |
| A1 specification branch | `docs/legal-compliance-a1-spec` |
| A1 document commit | `c8a4166363c6bab31105da51bdc127cef6e15822` |

## 1. Executive determination

The A1 specification is directionally sound on separation of duties, immutable versions, evidence provenance, bilingual publication, fail-closed behavior and no silent legal-text changes. However, the read-only repository reconciliation identified material architecture and authority constraints that must be incorporated before A1 can be frozen.

**A2 result: COMPLETE for the inspected current-main source. A1 freeze: NOT READY. A3: NOT AUTHORIZED.**

The most important corrections are:

1. Reuse the existing API Documents domain, canonical registry, workflow aggregate, immutable binary evidence and signature infrastructure where their actual scope fits. Do not create a parallel formal document registry, binary store, immutable-signature mechanism or duplicate numbering allocator.
2. Keep public Legal Center policy content distinct from issued/signed formal documents. The existing Documents workflow is a formal issue/signing workflow, not yet an end-to-end public legal-policy content-management interface.
3. Corporate approver assignments remain **DEFAULT-DENY / BLOCKED** until the actual authority source is verified and approved. A generic role title or RBAC grant is not sufficient.
4. Existing Legal Center content is static frontend data. There is no reconciled Legal & Compliance admin module or API-backed legal publication workflow on the inspected current-main snapshots.
5. One current legal document has an explicit body/metadata contradiction: Legal Notice section 7 says the document is a draft awaiting final legal approval while its metadata says approved.

No production code, schema, route, permission, seed, legal clause, workflow, CI run, merge or deployment was changed or executed as part of this A2 review.

## 2. Source inventory and evidence

### 2.1 App repository

| Source | Inspected blob SHA | Finding |
|---|---|---|
| `src/router/legal-content.ts` | `f5b51cb98547679e4885b2cea160b9d0718073ec` | Eight Amharic-first legal documents are statically defined; each has `status: 'approved'` and `approvedBy: 'Shareholders and legal review'`; approval/effective/publication dates remain null. |
| `src/router/legal-labels.ts` | `09835f709de311bd325d733b049df61e28384b97` | Legal Center UI labels and approved-status presentation are static. |
| `src/router/pages/LegalCenterRoute.vue` | Current app snapshot | Public Legal Center hub. |
| `src/router/pages/LegalDocumentRoute.vue` | `6d733f6baba21d336dc2e0a807e29a69a21fd954` | Static legal document viewer and approval notice. |
| `tests/legal-publication-contract.test.mjs` | `262ea8fe68644e2abcb78737ffffbaccf400075e` | Locks eight slugs, all-approved status, approving-body metadata, absence of draft labels and an FNV-1a content fingerprint `9c57ef4f`. This is a content-preservation contract, not proof of legal approval provenance or API publication authorization. |
| `src/router/routes-admin.ts` | `e3edc2824be4c8da35a9f5187b73c2f27a5f1a02` | No Legal & Compliance admin route. Existing Admin routes include Governance/Elections, Public Content, Corporate Site, Audit/Security and other platform areas. |
| `src/router/pages/AdminDashboardRoute.vue` | `c7dda2ce4a5e7f4a92addc5b6f2761d135117d19` | Admin dashboard conditionally exposes Corporate Site/Public Content modules; no Legal & Compliance module. |
| `src/features/public-site/admin-api.ts` | `c4980bd0e4a57d44f23da58cc00a5ca5dd703435` | Client for Corporate Site CMS endpoints; no legal-document admin API client. |
| `src/router/pages/AdminCorporateSiteRoute.vue` | `ce40f38b02b32860aa25d857e4a1798a187d3991` | Bilingual corporate page/editorial authoring, review, publication and history UI; not a legal-specific approval/evidence workspace. |
| `tests/public-cms-admin-lifecycle.test.mjs` | `c9b755b754509f34e2c57cf5d7f11aeb48d40d93` | Contract tests cover corporate CMS authoring, review, lifecycle, version history, media and public rendering. They do not establish legal authority rules. |

### 2.2 API repository

| Source | Inspected blob SHA | Finding |
|---|---|---|
| `docs/governance/document-approval-authority-matrix.md` | `f53446ece9481ddf09759854cf2fd63e4ba20709` | Approved control design; actual business approver, signer and publisher assignments remain blocked pending authoritative company instruments. |
| `docs/architecture/document-records-lifecycle-contract.md` | `edfea5478edd78361eb342c7cacf2679768cdacc` | Older draft proposal. Its candidate `document_records` / `document_record_actions` must not be introduced as a parallel registry without reconciliation to the current canonical Documents domain. |
| `docs/architecture/documents-registry-taxonomy-numbering-a3-2.md` | `b85052060660c493d9358477b93963b450ce2bcd` | Canonical Documents registry and EC numbering design; exact-SHA independent verification was still pending in the document's stated status. |
| `database/migrations/2026_11_18_000001_create_documents_registry_and_numbering_tables.php` | `81b7d5a24da11d0595de551b0a657f790f9c7871` | Current-main migration defines canonical document type catalogue, entity/department code assignments, counters, issued `documents` and lifecycle events. |
| `database/migrations/2026_11_18_000002_create_document_workflow_aggregate_tables.php` | `ac89aee648531cc1da18775f5901c1629ba6daf1` | Tenant-scoped workflow aggregates and append-only workflow event ledger. |
| `database/migrations/2026_11_18_000003_create_document_immutable_evidence_and_signing_tables.php` | `605bc4219b138c99940afd00430c57783d5cedce` | Immutable file-version evidence, tenant-scoped signing keys/revocations and signature evidence; database triggers reject evidence-row mutation/deletion. |
| `arna_core/src/Domains/Documents/Services/DocumentWorkflowAggregateService.php` | `ae64ec3a6134d18b1462530ae35737ee9b0057cc` | Service implements draft, submission, review, approval, signing, issue, rejection/return/withdrawal and related transitions with revision checks and transaction-bound events. |
| `arna_core/src/Domains/Documents/Services/DocumentWorkflowAuthorizationService.php` | `8997aecaeb756cf8f0c899d2deb97ca7ff633cbb` | Combines tenant RBAC with explicit Governance authority; governed actions require matching active authority and normal permission checks; submitter/author and approver separation is enforced for approval. |
| `arna_core/src/Domains/Documents/Database/Seeders/DocumentsPermissionCatalogue.php` | `790d81ba88b81b30978899696bdaed7181a9d9ee` | Thirteen tenant-scoped `documents.*` permissions exist. They are necessary but not sufficient for governed actions. |
| `tests/Feature/DocumentsWorkflowAuthorizationCatalogueTest.php` | `1d2a2153c7b9202a9ab594808fa25a8caaf3902b` | Tests least-privilege role grants and explicit Governance action grants. |
| `tests/Feature/DocumentWorkflowAggregateServiceTest.php` | `f87291b34b795db7c5256a1fad9c4efcc9b0063b` | Service-level tests cover tenant isolation, stale revisions, immutable event rows, review/approval/signing/issue, invalid/revoked signatures and atomic rollback. |
| `tests/Unit/Documents/DocumentWorkflowAggregateContractTest.php` | `278adc2d183d68e1c1cdf6a341469e5ef65292aa` | Contract test asserts governed transitions require explicit Governance action. |
| `docs/documents/ARNA-DOCUMENT-SIGNATURE-AND-IMMUTABLE-EVIDENCE-V1.md` | `812f01cc1fe42ed7acfeab35ce7b67a59a909be8` | Ed25519 signature and immutable binary contract. It explicitly says production signing keys are not provisioned by this document. |
| `docs/security/A4-FILESYSTEM-TRANSACTION-BOUNDARY.md` | `5e5d2248008543ab2a9bcbc1d5c181512d537088` | Describes durable capture-intent, immutable binary, evidence linkage and retry/reconciliation boundary. |
| `app/Http/Controllers/FileController.php` | `0a540395929614e91cd263fce7ef9e17dbf9c1dd` | Existing tenant-scoped file operations and permission checks; file storage is not the legal approval workflow. |
| `routes/api.php` | `7c57f6a0543683cdf913123fe7fcbd93c2677224` | Exposes file routes and Corporate Site CMS routes. No Legal Center admin/public content API or formal Documents workflow HTTP route was found in the inspected route file. |
| `docs/public-site/CORPORATE_PUBLISHING_A1_A2_A3_CONTRACT.md` | `5db0d0d161f4852a06118c360387d476d40be886` | Corporate CMS has bilingual versioned page/editorial publication and published-only public reads, protected by `public-content.review`. It is not a substitute for legal approval authority. |

## 3. Detailed findings

### A2-01 — Legal Center is static, not API-managed

**Status: MISSING for Legal & Compliance administration.**

The eight legal documents are compiled into `src/router/legal-content.ts`. Public routes are `/legal` and `/legal/:slug`. No Legal & Compliance admin route, dashboard module, API client, or legal-specific API endpoints were found in the inspected app/API route surfaces.

The existing public Corporate Site CMS is API-backed and supports bilingual pages, draft/review/approved/scheduled/published/unpublished states, history and published-only public reads. Its protected administration uses the broad `public-content.review` permission for the CMS workspace. It is reusable for selected UI patterns and publishing infrastructure, but it does not establish legal counsel review, corporate approval authority, legal evidence provenance, or a legal-specific separation-of-duties matrix.

**Required direction:** preserve the static Legal Center as the public compatibility baseline until a separately accepted API-backed legal publication service passes parity and security acceptance. Do not route legal documents through generic CMS approval as if `public-content.review` were legal authority.

### A2-02 — Existing Documents domain must be reused, not duplicated

**Status: EXISTS, with integration/API exposure gap.**

The API current-main source contains a canonical formal Documents registry and numbering schema, workflow aggregate/event schema, service-level lifecycle transitions, tenant-scoped permission catalogue, Governance authority checks, immutable binary snapshots and Ed25519 signature evidence.

The current workflow transition service supports formal document submission, review, approval, signing and issue. Approval/signing/issuance and other governed actions require both the tenant-scoped `documents.*` permission and a matching Governance authority grant. Service-level tests cover core transition and evidence invariants.

However, the inspected root `routes/api.php` and app client do not expose a formal Documents workflow HTTP interface to the Legal Center. Service-level implementation must not be reported as an end-to-end admin product or a deployed legal publication feature. The formal workflow is oriented to issued/signed documents; it does not by itself supply the public policy-content lifecycle, bilingual policy text editing, scheduled public publication or legal-policy route integration required by this A1 scope.

**Required direction:**
- Reuse the canonical Documents domain for formal issued/signed legal instruments where applicable.
- Reuse File Management for source binaries and attachments.
- Reuse immutable `document_file_versions`, signing-key verification and signature evidence for signed instrument provenance where appropriate and operationally authorized.
- Do not create a second `documents` registry, file store, signature system, document number allocator or generic document approval service.
- Keep a legal-policy content/version aggregate distinct from formal issued/signed records, with an explicit relationship to an issued Documents record when a signed resolution/instrument is the authority source.

### A2-03 — Business authority remains default-deny

**Status: BLOCKED pending authoritative source evidence.**

The current API authority matrix states that a document type may enter a workflow, but approval, signing and publication remain disabled until an authority rule is recorded with its source instrument and approved by the Owner or competent governance body. The inspected source does not establish the company-specific approver, signer or publisher for each general document class.

The provisional governance control matrix supports separation of duties, evidence retention, conflict declarations, bounded delegation, audit trail, tenant scope and denial of unverified authority. It does not establish specific legal powers, office-holder appointments, quorum, signing powers or document-type approvers.

The Documents permission tests demonstrate that some code-level roles have baseline capabilities (for example, board role permission for approval and president role permissions for signing/issue). The service separately requires explicit Governance authority. A role grant or title is not, by itself, a verified legal delegation.

**Required direction:** change the A1 authority table to show every legal document class as **AUTHORITY UNRESOLVED / DEFAULT-DENY** until an authoritative instrument and current appointment/delegation evidence are inspected and approved. Do not assign the generic “authorized executive/corporate delegate” as an active route. Keep review, corporate approval, signing and publication as separate controls.

### A2-04 — A1 permission catalogue needs reconciliation

**Status: PARTIAL.**

The API already defines tenant-scoped `documents.view/create/update/submit/review/return/reject/approve/sign/issue/withdraw/revoke/supersede` capabilities. These are the baseline permissions for the formal Documents domain, and governed actions additionally require explicit Governance authority.

The app has no Legal & Compliance route or legal-specific permission namespace on the inspected current-main snapshot. The existing Corporate CMS permission `public-content.review` is broader than a legal-specific author/reviewer/approver/publisher separation.

**Required direction:** do not implement the A1 `legal.document.*` permission list as if it already exists. A1 v1.1 must map the formal-document actions to existing `documents.*` permissions and Governance grants where applicable, and specify a separate proposed legal-policy content permission catalogue only after the API authorization design is reconciled. Any new permission must be registered, tested, seeded least-privilege and enforced server-side. No role grant is activated by this report.

### A2-05 — Public publication contract is not implemented for Legal Center

**Status: PARTIAL.**

The corporate publishing API has bilingual published-only public page and entry reads, version checks, review/publication lifecycle and audit/history. It uses `public-content.review` on protected CMS routes. The Legal Center itself remains static and has no API-backed legal-document publication endpoint.

**Required direction:** preserve existing public paths and content during any future cutover. The new legal publication service must expose only an exact approved version whose approval hash matches the served content, whose publication state and effective interval allow public access, and whose locale-specific approval is complete. Public payloads must exclude internal comments, reviewer identities, restricted evidence and private workflow IDs. Public reads must fail closed; no fallback may expose drafts or unpublished records.

### A2-06 — Legal content status contradiction

**Status: DEFECT IN EXISTING CONTENT BASELINE; NO CONTENT CHANGE AUTHORIZED.**

In `src/router/legal-content.ts`, the `legal-notice` record has `status: 'approved'` and `approvedBy: 'Shareholders and legal review'`. Its section 7 (“የሕጋዊ ግምገማ ማስታወሻ”) says the document is a foundational corporate draft and should be reviewed by company counsel before final legal approval.

The legal publication contract test currently requires all eight documents to be approved and verifies the aggregate legal-body fingerprint `9c57ef4f`. This means a change to the section must follow explicit legal-content change control and update the test only after authorized review; no automatic correction is appropriate.

The same source file contains stale header/version-history comments that still describe the eight documents as initial drafts even though the current data records them as approved. This is documentation drift, separate from the public body contradiction.

**Required direction:** preserve the current text and approved metadata until the Owner and counsel resolve the inconsistency. Record the resolution and exact content version; do not silently change the paragraph or relabel the document.

### A2-07 — Evidence and file-store integration

**Status: EXISTS for formal-document binary evidence; PARTIAL for Legal & Compliance evidence register.**

File Management provides tenant-scoped file storage, version relationships, metadata, private/public flags, permissions and audit hooks. The formal Documents workflow captures a private same-tenant file version into a content-addressed immutable evidence snapshot with SHA-256 and actor/time provenance. Database triggers protect evidence rows from update/delete. Ed25519 signature evidence is bound to the tenant, workflow, signer and immutable content hash.

Operational limitations remain: the signature contract explicitly says production signing keys are not provisioned by the contract; key provisioning requires independent identity/custody verification and Owner authorization. The evidence storage contract requires a dedicated local filesystem with atomic no-overwrite semantics, backups, restore and tamper-detection evidence. This A2 review does not certify production key custody, evidence-storage readiness, backup/restore or deployed runtime configuration.

**Required direction:** the legal Evidence Register should reference existing File Management file IDs and, where relevant, existing immutable document-file-version/signature evidence IDs. It must not duplicate binary storage. Legal-specific metadata, verification status, expiry, classification and relationships can be added only after schema-level A3 design and authority decisions.

### A2-08 — Retention, legal hold and deletion

**Status: UNRESOLVED / BLOCKED.**

The existing file layer supports soft delete, restore and a separately permissioned hard-delete operation. That is not a legal retention policy. The existing authority matrix marks retention, archival, legal hold and lawful disposal as unresolved. The A1 proposal to block ordinary deletion of approved/public records is directionally safe, but no retention duration or lawful disposal rule may be invented.

**Required direction:** preserve evidence and history by default. Legal hold and retention schedule must be defined from counsel-approved policy before implementing destructive disposal. Keep hard-delete inaccessible to the legal workflow except a separately authorized, evidence-backed exceptional process.

### A2-09 — Legal disclosure gaps remain content/evidence issues

**Status: OPEN; legal review required.**

The existing content source explicitly avoids inventing specific statutory citations, retention periods, third-party provider names, security certifications, cookie names/providers and AI model/provider details. The following require verified operational evidence and qualified Ethiopian counsel review:
- Privacy controller identity, processing purposes/lawful bases, retention, processor/subprocessor list and international transfers.
- Runtime cookie/browser-storage and third-party technology inventory.
- AI model/provider and data-processing behavior.
- Security/incident-response policy and evidence.
- Electronic records, signatures, preservation and legal-hold obligations.
- IP ownership and open-source licensing evidence.
- Terms acceptance and material-change process.
- Specific Ethiopian legal references and enforceability.

No legal conclusion is made in this engineering reconciliation.

## 4. Requirement-to-implementation matrix

| A1 requirement | Current-main evidence | Status | Reconciliation |
|---|---|---|---|
| Legal Admin dashboard and module navigation | No legal route/module found in app admin routes/dashboard | MISSING | New legal module UI required after A1 freeze |
| Static Legal Center compatibility | `legal-content.ts`, public routes and viewer exist | EXISTS | Preserve unchanged until API cutover acceptance |
| Eight legal document records | Eight static records, all marked approved | EXISTS | Preserve baseline and exact content |
| Legal draft/review/approval workflow | Formal Documents service exists; no Legal Center HTTP/admin integration | PARTIAL | Extend/integrate; do not duplicate workflow services |
| Actual corporate approval authority | Authority matrix says unresolved/default-deny | BLOCKED | Source instruments and current appointments required |
| Tenant RBAC | `documents.*` tenant permissions exist | EXISTS | Reuse for formal Documents; add legal content permissions only after design |
| Governance action authorization | Documents workflow auth service requires explicit Governance grant | EXISTS at service level | Must be exposed only through authorized, audited API |
| Formal document registry and numbering | Documents schema and A3.2 allocator present | EXISTS; independent verification status pending | Reuse for formal issued documents; not for policy-page slugs |
| Immutable file evidence | `document_file_versions`, hash, triggers and capture lifecycle | EXISTS at API schema/service level | Reuse; operational readiness not certified |
| Digital signatures | Ed25519 verifier, key/revocation/signature evidence | EXISTS at API schema/service level | Production key provisioning remains blocked |
| Legal Evidence Register UI | No legal-specific UI found | MISSING | Build legal metadata layer referencing existing file/evidence records |
| Legal public API publication | Corporate CMS APIs exist; no legal endpoint found | MISSING | Build legal-specific public projection with fail-closed rules |
| Bilingual policy versioning | Static Amharic-first content and bilingual CMS patterns | PARTIAL | Per-locale immutable legal versions and approval required |
| Audit trail | Core audit, corporate CMS history, Documents workflow events | PARTIAL/EXISTS by domain | Integrate existing audit/event infrastructure; do not duplicate |
| Retention/legal hold | Authority matrix unresolved; file hard-delete exists | BLOCKED | Counsel-approved policy required |
| Legal content consistency | Legal Notice section 7 contradicts approved metadata | DEFECT | Owner/counsel decision; no silent edit |

## 5. Corrected architecture direction for A1 v1.1

### 5.1 Two related but distinct record classes

**A. Legal policy/content records** — public-facing policy text and notices such as Terms, Privacy, Cookies and AI Notice. They require localized immutable content versions, legal review, corporate authority approval, public publication and exact content-hash provenance.

**B. Formal legal/corporate instruments** — signed resolutions, agreements, contracts, delegations and other formally issued records. These should use the existing Documents registry/workflow, canonical numbering, File Management, immutable binary evidence and signature verification where appropriate.

A legal policy record may link to one or more formal issued Documents records that provide its authority basis. The public policy page is not itself automatically a numbered signed instrument.

### 5.2 Reuse boundaries

| Capability | Canonical owner | Legal module integration |
|---|---|---|
| File bytes, metadata, private storage and file versions | File Management | Reference existing file IDs; no second file store |
| Formal issued-document registry and canonical EC numbering | Documents domain | Link to issued instruments; do not create parallel registry |
| Formal submission/review/approval/sign/issue workflow | Documents domain + Governance authority | Reuse for formal instruments; first reconcile/expose HTTP contract |
| Immutable binary snapshot and SHA-256 | Documents immutable evidence | Reference existing evidence-version records |
| Ed25519 signing keys, revocations and signature evidence | Documents signing services | Reuse only when production key custody is independently authorized |
| Corporate public page/editorial authoring and renderer | Corporate Site CMS | Reuse visual/editorial patterns; not its broad permission as legal authority |
| Legal policy text versions, locale-specific review and public legal publication | Legal & Compliance module (new) | Implement as legal-specific content control plane |

### 5.3 Required A1 v1.1 data model adjustment

Do not create a second formal `documents` registry, binary file table, signature evidence store or document-number allocator.

For public legal policy content, retain a dedicated logical content model:
- `LegalContentDocument`: stable policy identity, type, public slug, owner, classification, locale policy and links to formal authority documents.
- `LegalContentVersion`: immutable Amharic/English content version, exact hash, change summary, materiality, lifecycle status and effective interval.
- `LegalReviewDecision`: reviewer, review scope, decision, rationale, timestamp and evidence references.
- `LegalApprovalDecision`: exact version/hash, authorized actor, Governance authority source, resolution reference, decision and timestamp.
- `LegalPublication`: locale/version, public route, publish/schedule/unpublish state, actor/time and cache invalidation reference.
- `LegalEvidenceReference`: legal metadata and verification status pointing to existing File Management and Documents evidence records; not a new binary store.
- `LegalDocumentLink`: relationship between a public legal policy and a formal issued Documents record.

Use existing audit and immutable workflow event infrastructure where it satisfies the required append-only semantics. Any additional legal-specific event table must be justified against the canonical audit/event architecture during A3.

### 5.4 Authorization correction

- Existing `documents.*` permissions remain the baseline for formal Documents operations.
- Governed formal-document actions require both the relevant tenant permission and explicit Governance authority grant.
- `public-content.review` is not sufficient authority for legal review, legal approval, signing or legal publication.
- Legal policy content may require new `legal.content.*` permissions, but these are proposed only; no permission is registered or granted by A2.
- No actual corporate approver or publisher is assigned until the authoritative source and active appointment/delegation are verified.
- Approval and publication must remain distinct. An approval cannot be inferred from a role slug or from static metadata alone.

## 6. Required corrections to A1 v1.0 before Owner freeze

1. Replace the proposed generic corporate-approver assignments with **UNRESOLVED / DEFAULT-DENY** until supported by verified authority instruments.
2. Reconcile the A1 `legal.document.*` permission list to the existing `documents.*` catalogue and Governance action grants; separately specify any legal-content permissions as proposed additions.
3. Replace the proposed parallel `LegalDocument` formal-record schema with the split model in Section 5.3 and explicit reuse of canonical Documents/File Management services.
4. Clarify that existing Documents workflow is currently service/schema-level for this use case; no Legal Center API or admin integration was found.
5. Add the Legal Notice section 7 inconsistency and stale source-comment drift as controlled baseline issues. Do not change legal content in A2.
6. Clarify that current static public legal pages remain authoritative for compatibility until a separately approved API cutover.
7. Add operational signing-key, evidence-storage, backup/restore and retention prerequisites to the release gates.
8. Preserve all existing eight documents and their exact content hash until Owner and counsel explicitly resolve the contradiction and any further amendments.

## 7. A3 entry gates

A3 may begin only after:
- Owner approves and freezes corrected A1 v1.1.
- Qualified Ethiopian counsel validates the legal review/approval and publication requirements and reviews the known Legal Notice inconsistency.
- The company supplies or confirms the authoritative Articles/Bylaws, current Board/General Assembly resolutions, appointment/delegation and signing instruments required to resolve document-type authority.
- The Owner confirms the legal policy document taxonomy, accountable content owners, and any new permission requirements.
- The API/app implementation plan maps exact Documents, Governance, File Management, Corporate Site, audit and public-route integration points.
- Production key custody, evidence storage and retention are not presumed; operational acceptance remains separate.

A3 implementation must remain on a dedicated draft PR. No merge, deployment, migration execution, public content cutover or legal clause amendment is authorized by this A2 report.

## 8. Verification limits and work not performed

- This was a repository source inspection at the exact snapshots in the header. It is not a production database or deployed-runtime audit.
- Existing test files were inspected but not executed in this A2 task.
- No GitHub Actions workflows were triggered; no CI run IDs are applicable.
- No deployed public page, production signing key, evidence disk, backup, restore, runtime cookie inventory or AI provider configuration was independently verified.
- The formal Documents A3.2 documentation reports independent exact-SHA verification pending; A2 does not upgrade that status.
- Legal conclusions and statutory interpretations are outside this engineering reconciliation.

## 9. Final A2 disposition

**A2: COMPLETE — READ-ONLY REPOSITORY RECONCILIATION.**

**A1: REVISE TO v1.1 BEFORE FREEZE.**

**A3: BLOCKED pending corrected A1 Owner approval, authority evidence and legal validation.**

**Production/deployment: NOT AUTHORIZED.**

Immediate next step: update the A1 specification to v1.1 using the corrections in Sections 5–6, then present the revised specification and unresolved Owner/legal decisions for approval. No implementation or CI workflow is required to complete this A2 stage.
