# ARNA Legal & Compliance Management — A3.3 Read-only Migration Reconciliation and Implementation Manifest

| Field | Value |
|---|---|
| Specification | ARNA-LEGAL-A1-001 v1.1 (Owner approved; frozen) |
| Design input | A3.2 Schema, Authority and API Design |
| Stage | A3.3 — physical migration/constraint reconciliation and implementation manifest |
| Status | READ-ONLY RECONCILIATION COMPLETE — IMPLEMENTATION MANIFEST PROPOSED |
| Date | 2026-12-20 |
| API repository / inspected main SHA | `akefadaka-git/arna-api` / `5b00c3ab30152fa4212edf6cd86bc2fadafbdc4e` |
| App documentation branch | `docs/legal-compliance-a1-spec` |
| A3.2 design blob | `eb49c8a8f649f3451dcd6c862608301bacf96bf3` |

## 1. Scope and execution boundary

This is a read-only physical-schema reconciliation and an exact implementation manifest. No API or frontend application code, database migration, seeder, route, permission, production data, workflow run, merge, deployment, or public content was changed.

The API main SHA was confirmed through the repository's commit history and the exact source files below. All physical-schema conclusions are based on those source snapshots, not on a live production database inspection. This document therefore verifies the repository migration definitions and constraints; it does not claim that a production database has these migrations applied or that its live constraints match the repository.

Implementation remains a later, separately authorized step. The safe first implementation scope is draft/version/review/evidence linking only. Corporate approval, signing and public publication remain disabled/default-deny until their independent authority, counsel, retention, operational and Owner gates pass.

## 2. Verified physical source inventory

| Physical source | Exact source blob SHA | Physical finding |
|---|---|---|
| `governance_authority_grants` migration | `10fc657e6f3df6588807b68371ad67aabb193ed3` | BIGINT PK; tenant/body/position/person/user FKs; action varchar(100); inclusive date interval; revocation columns; only a single-column tenant FK and no composite tenant+grant unique key or source instrument link. |
| `GovernanceAuthorityGrant` model | `8dfb6498402a1adf0b112e4c0cd999b7b78552e0` | Canonical grant model; mutable revocation fields; no source instrument relationship. |
| `GovernanceAuthorityGrantService` | `540acfc44fbb378eebecd412f9fd9bef6b296c8d` | Validates tenant context, active person/account and tenant access, body/position, membership or acting assignment, action catalogue, effective dates and revocation. Current `ACTIONS` has no `legal.content.approve` or `legal.content.publish`. |
| Formal Documents registry migration | `81b7d5a24da11d0595de551b0a657f790f9c7871` | `documents` BIGINT PK; public UUID; non-null tenant FK; unique `(tenant_id,id)`; source `file_id/file_version/file_sha256`; issued/voided/revoked fields; composite tenant+file FK; replacement self-FK scoped by tenant. |
| Documents workflow aggregate migration | `ac89aee648531cc1da18775f5901c1629ba6daf1` | Tenant-scoped aggregate; `document_workflow_events` unique tenant/workflow/revision; composite tenant FK; MySQL and SQLite UPDATE/DELETE rejection triggers. |
| Immutable evidence and signing migration | `605bc4219b138c99940afd00430c57783d5cedce` | `document_file_versions` has SHA-256, size, storage identity and captured actor; composite unique keys and tenant/file FK; evidence/signing tables have append-only triggers. |
| `DocumentWorkflowAggregateService` | `ae64ec3a6134d18b1462530ae35737ee9b0057cc` | Locks workflow, performs state transition and appends event in the same DB transaction; uses durable evidence capture before linking. |
| `DocumentWorkflowEvent` model | `f66dff79e1f4947932bff0e9f32a6f35e94b55ec` | Eloquent update/delete hooks reject mutation in addition to DB triggers. |
| `DocumentEvidenceCaptureLifecycle` | `d00aded398e0ebab05aaffece9f933794259d156` | Durable capture intent lifecycle; `prepare()` reserves/captures/verifies; `markLinked()` is designed to run in the same transaction as evidence-row insertion and aggregate linkage. |
| `ImmutableDocumentBinaryStore` | `c345c483ac31124cc41ab1411071bbff00ed8928` | Content-addressed write-once snapshots, SHA-256/size verification, atomic no-overwrite creation, local filesystem permission controls; unsupported remote semantics fail closed. |
| `DocumentEvidenceCaptureReconciler` | `ea678d9c05dafaf56cf97bec79a268d663bf4901` | Cleanup checks `document_file_versions` by tenant/file/version; a matching evidence row protects the captured object and reconciles intent to linked. |
| Files table migration | `428b8cbe5abbc3abac959f7349564fa1a0a910b5` | `files.tenant_id` is nullable for platform files; source version is `files.version`; private/public flag and soft deletion are present; unique `(tenant_id,id)` is added by Documents migration. |
| `File` model | `79cf1f20619c9d1d7014ca9c865a86df12f439af` | File metadata/version model; does not provide immutable binary evidence by itself. |
| Audit table migration | `ff93839daa8de1cfd6364ce3297fc9e73d44a492` | `audit_logs` tenant/user nullable; action/resource/old/new values/request ID; ordinary indexes; no DB append-only triggers in this migration. |
| `AuditLog` model | `1216082d1d87bfb975f298b12cc0400792c90627` | Append-only intent at model level; no model-level update/delete guard shown in inspected source. |
| `AuditService` | `030ec57069822e2b830f5a7497c370368e048df0` | Can be disabled by config; catches persistence errors and returns null. It is not a mandatory transactional legal-event writer. |
| API route registry | `7c57f6a0543683cdf913123fe7fcbd93c2677224` | Standard Sanctum, tenant-membership and permission middleware conventions; no Legal Content API currently registered. |
| Documents permission catalogue | `790d81ba88b81b30978899696bdaed7181a9d9ee` | Formal `documents.*` permissions only; legal-content RBAC must be a distinct catalogue. |
| Core service provider | `1457f99afeb4f519b78464e23af03ab4b42a5667` | Shared AuthorizationService, AuditService, FileService and Documents services are registered centrally. |

## 3. Physical constraint reconciliation

### 3.1 Canonical formal instrument: `documents`

Verified:
- Primary key: `id` BIGINT.
- Public identity: `uuid` unique.
- Tenant identity: `tenant_id` NOT NULL FK to `tenants`.
- Composite unique key: `(tenant_id,id)`.
- Exact source binary identity: `file_id`, `file_version`, `immutable_file_version_id`, `file_sha256`.
- Composite tenant/file FK: `(tenant_id,file_id)` → `files(tenant_id,id)`.
- Composite immutable evidence FK: `(tenant_id,immutable_file_version_id,file_id,file_version)` → `document_file_versions(tenant_id,id,file_id,file_version)`.
- Formal lifecycle indicators include `status`, `issued_at`, `voided_at`, `revoked_at`, and `replaces_document_id`.

The legal authority source must reference this canonical `documents` row. Do not create a legal-only resolution registry or copy the formal instrument's number, status or signature record into a second authority registry.

For source validity, implementation must require an issued instrument and deny voided, revoked or superseded instruments. The formal document's exact immutable evidence row must match its own file ID, file version and SHA-256. Replacement/supersession must be checked against the canonical Documents lifecycle; an old instrument must not remain an active source merely because its original row still exists.

### 3.2 Exact immutable file evidence: `document_file_versions`

Verified columns:
- `id` BIGINT PK;
- `tenant_id` NOT NULL;
- `file_id` BIGINT;
- `file_version` unsigned integer;
- `storage_disk`, `storage_path`;
- `sha256` CHAR(64), `size`;
- `captured_by_user_id`, `captured_at`.

Verified unique keys:
- `(tenant_id,id)`;
- `(tenant_id,id,file_id,file_version)`;
- `(tenant_id,file_id,file_version)`;
- `(storage_disk,storage_path)`.

Verified FK:
- `(tenant_id,file_id)` → `files(tenant_id,id)`.

The legal evidence link must reference this sealed evidence row and the matching source file/version identity. It must not treat `files.version` alone as proof of immutable bytes.

**Capture path:** reuse `DocumentEvidenceCaptureLifecycle::prepare()` and `ImmutableDocumentBinaryStore`. In the same transaction that inserts or verifies `document_file_versions` and creates the legal evidence link, call `markLinked()`. Do not insert arbitrary storage paths or SHA values directly from a client. The existing reconciler sees a `document_file_versions` row by tenant/file/version and protects the captured object; no separate legal capture store is required.

**Access path:** legal evidence remains private. The original `files` row must be same-tenant, non-deleted, exact-version and `is_public=false`. Evidence viewing/download must continue through existing File Management authorization, including file/folder ACL checks and the appropriate file permission. Legal permissions do not bypass FileService. Never expose storage paths, disk names or public URLs in Legal Content API responses.

### 3.3 Governance grant physical gap

The grant table has a global BIGINT primary key and a tenant FK, but it lacks:
- composite unique `(tenant_id,id)` needed for a tenant-bound child FK;
- a compound key representing the grant's exact body, position, grantee and action for a binding row;
- a source formal Documents instrument reference;
- source immutable evidence ID/hash or clause locator.

The service checks tenant/body/position/person eligibility and current membership/acting assignment, but its allow-list is explicit and currently excludes legal-content actions. A grant is therefore not, by itself, proof that a corporate instrument authorizes legal approval or publication.

### 3.4 Tenant isolation: verified and not overclaimed

- Legal domain rows will have required non-null `tenant_id` and a restrictive FK to `tenants`.
- Child-to-parent relationships will use composite FKs containing `tenant_id` wherever the parent exposes a matching unique key.
- The canonical Documents and immutable file-evidence schemas already expose the required tenant-scoped unique keys.
- The Governance grant requires one additive composite-key migration before a legal binding can use a tenant+grant FK.
- Global `users` are not tenant-owned rows. Actor eligibility therefore remains enforced through Sanctum, tenant-membership middleware, server-resolved `arna_tenant_id()`, AuthorizationService and explicit service checks; it is not falsely represented as a direct tenant-owned user FK.
- Existing Governance body/position/person relationships are individually FK-backed, but their migration does not make every relationship tenant-composite. Legal binding validation must re-read the canonical grant and verify all scope fields in the validated tenant.
- Public delivery must use a trusted host-to-company-tenant resolver; never accept tenant ID from public request parameters.

## 4. Corrected A3.2 design decisions

The physical inspection refines A3.2 in five places:

1. **Evidence identity:** Legal evidence links reference `document_file_versions`, not only a generic File Management file/version. The capture lifecycle and sealed SHA-256 are mandatory.
2. **Capture-intent cleanup:** a committed `document_file_versions` row is the cleanup reconciler's authoritative reference. Legal linking must create/verify that row and mark the capture intent linked in the same transaction.
3. **Governance composite keys:** add exact tenant+grant/scope unique keys before the legal binding FK is created. Do not rely only on an application-level integer grant ID.
4. **Authority state:** the binding identity is immutable; verification/rejection/suspension/revocation are append-only binding events. A mutable status column must not become the authority source of truth.
5. **Audit:** legal lifecycle events are mandatory and transactional. Central AuditService is secondary/repairable because it can be disabled and can swallow persistence errors. Existing `audit_logs` is not the immutable legal event ledger.

## 5. Exact migration manifest — proposed order

All migrations below are additive and belong in the API repository's root `database/migrations` sequence, following the existing root Documents migrations. The filenames are proposed implementation targets and must be checked for collisions immediately before coding.

### M1 — `2026_12_20_000004_add_legal_authority_binding_reference_keys.php`

Purpose: make existing source records safely referenceable by tenant and exact authority scope.

Changes:
1. Add unique `(tenant_id,id)` on `governance_authority_grants`.
2. Add unique `(tenant_id,id,governance_body_id,governance_position_id,grantee_person_id,action)` on `governance_authority_grants`.
3. Add unique `(tenant_id,id,immutable_file_version_id,file_id,file_version)` on `documents` so an authority binding can FK to the exact immutable evidence tuple of the canonical formal instrument.
4. No existing grant, document, file or evidence row is rewritten. No source-instrument reference is backfilled or invented.
5. Down migration removes only the two new unique keys from Governance and the new unique key from Documents.

Preflight: confirm duplicate-free data for all three proposed keys on clean-install and representative migrated MySQL schemas. If any duplicate exists, stop and report; do not auto-repair records.

### M2 — `2026_12_20_000005_create_legal_content_core_tables.php`

Create these five tables:

#### `legal_content_documents`

- `id` BIGINT auto-increment PK; `uuid` UUID unique;
- `tenant_id` BIGINT NOT NULL FK `tenants.id`, RESTRICT delete;
- `document_key` VARCHAR(80), `document_class` VARCHAR(32), `slug` VARCHAR(160) nullable;
- `primary_locale` CHAR(2) default `am`; `supported_locales` JSON;
- `created_by_user_id` FK `users.id`; `created_at`, `updated_at`.
- Unique `(tenant_id,id)`, `(tenant_id,document_key)`, and `(tenant_id,slug)`.
- Document key and class are immutable after creation. Slug and supported-locale metadata changes are audited events.

#### `legal_content_version_sets`

- `id` BIGINT PK; `uuid` UUID unique; `tenant_id`; `legal_content_document_id`;
- `revision` unsigned integer; `previous_version_set_id` nullable;
- `manifest_sha256` CHAR(64); `materiality` VARCHAR(24); `change_summary` TEXT;
- `created_by_user_id`; `created_at`.
- Unique `(tenant_id,id)`, `(tenant_id,id,legal_content_document_id)`, `(tenant_id,legal_content_document_id,revision)`.
- Composite FK `(tenant_id,legal_content_document_id)` → `legal_content_documents(tenant_id,id)`.
- Composite self-FK `(tenant_id,previous_version_set_id)` → `legal_content_version_sets(tenant_id,id)`.
- Insert-only; UPDATE/DELETE rejected by model hooks and DB triggers.

#### `legal_content_locale_versions`

- `id` BIGINT PK; `uuid` UUID unique; `tenant_id`; `version_set_id`;
- `locale` CHAR(2); `title` VARCHAR(255); `summary` TEXT nullable; `body` LONGTEXT;
- `format_version` VARCHAR(32); `content_sha256` CHAR(64);
- `created_by_user_id`; `created_at`.
- Unique `(tenant_id,id)`, `(tenant_id,id,version_set_id)`, and `(tenant_id,version_set_id,locale)`.
- Composite FK `(tenant_id,version_set_id)` → version sets.
- Locale restricted to `am` or `en`; both are required before submission.
- Insert-only; UPDATE/DELETE rejected by model hooks and DB triggers.

#### `legal_content_document_heads`

- `id` BIGINT PK; `tenant_id`; `document_id`;
- `draft_version_set_id` nullable; `published_version_set_id` nullable;
- `lifecycle_state` VARCHAR(32); `last_event_sequence` unsigned integer; `updated_at`.
- Unique `(tenant_id,document_id)`.
- Composite FK to document; composite FKs to draft/published version sets including document ID.
- Mutable projection only. Rebuildable from the event stream; never treated as legal evidence.

#### `legal_content_events`

- `id` BIGINT PK; `tenant_id`; `document_id`; `version_set_id` nullable;
- `sequence` unsigned integer; `event_type` VARCHAR(48);
- `from_state`/ `to_state` VARCHAR(32) nullable;
- `actor_user_id` nullable FK `users.id`; `actor_type` VARCHAR(16) (`user` or `system`);
- `reason` TEXT nullable; `metadata` JSON nullable;
- `request_id` VARCHAR(64) nullable; `occurred_at` DATETIME(6).
- Unique `(tenant_id,document_id,sequence)`.
- Composite FK to document and composite FK `(tenant_id,version_set_id,document_id)` → version sets.
- Index `(tenant_id,document_id,occurred_at)`.
- INSERT only. MySQL and SQLite triggers reject UPDATE and DELETE. The event insert and projection update occur in one DB transaction.

### M3 — `2026_12_20_000006_create_legal_content_review_evidence_authority_tables.php`

Create these six tables:

#### `legal_content_reviews`

- `id` BIGINT PK; `uuid` UUID unique; `tenant_id`; `document_id`; `version_set_id`; `locale_version_id`;
- `review_dimension` VARCHAR(24); `disposition` VARCHAR(24);
- `reviewer_user_id` FK `users.id`; `reviewer_capacity` VARCHAR(64);
- `reasoned_finding` TEXT; `issue_severity` VARCHAR(16) nullable;
- `locale_content_sha256` CHAR(64); `manifest_sha256` CHAR(64); `reviewed_at` DATETIME(6).
- Composite FKs to document, version set and locale row `(tenant_id,locale_version_id,version_set_id)`.
- Append-only. A review is valid only for the exact locale and manifest hashes it records.

#### `legal_content_evidence_links`

- `id` BIGINT PK; `uuid` UUID unique; `tenant_id`; `document_id`; `version_set_id` nullable;
- `evidence_kind` VARCHAR(32); `description` VARCHAR(500);
- `file_id`; `file_version`; `immutable_file_version_id`;
- `sha256` CHAR(64); `created_by_user_id`; `created_at`.
- Composite FK to document and optional version set scoped to the same document.
- Composite FK `(tenant_id,immutable_file_version_id,file_id,file_version)` → `document_file_versions(tenant_id,id,file_id,file_version)`.
- Append-only. Evidence is private; file authorization remains with FileService. Do not store storage paths or disk names in this table.

#### `legal_authority_bindings`

- `id` BIGINT PK; `uuid` UUID unique; `tenant_id`;
- `governance_authority_grant_id`; `governance_body_id`; `governance_position_id`; `grantee_person_id`; `action`;
- `source_document_id`; `source_evidence_version_id`; `source_file_id`; `source_file_version`;
- `source_sha256` CHAR(64); `source_clause_locator` VARCHAR(255);
- `created_by_user_id`; `created_at`.
- Unique `(tenant_id,id)` and unique `(tenant_id,governance_authority_grant_id)`.
- Composite FK `(tenant_id,governance_authority_grant_id,governance_body_id,governance_position_id,grantee_person_id,action)` → the M1 Governance grant composite unique key.
- Composite FK `(tenant_id,source_document_id,source_evidence_version_id,source_file_id,source_file_version)` → the M1 Documents source-evidence tuple.
- The referenced formal document must be issued, not voided/revoked/superseded; its immutable evidence row and hash must match. The clause locator must identify the operative authority provision.
- Binding identity is insert-only. No mutable `status` field is authoritative.

#### `legal_authority_binding_events`

- `id` BIGINT PK; `tenant_id`; `authority_binding_id`;
- `sequence` unsigned integer; `event_type` VARCHAR(24) (verified, rejected, suspended, reinstated, revoked);
- `actor_user_id` FK `users.id`; `reason` TEXT; `metadata` JSON nullable; `occurred_at` DATETIME(6).
- Unique `(tenant_id,authority_binding_id,sequence)`.
- Composite FK to `legal_authority_bindings(tenant_id,id)`.
- Append-only; MySQL and SQLite UPDATE/DELETE triggers. Current binding validity is derived from the latest event plus live revalidation of the canonical grant, source instrument and exact evidence hash.

#### `legal_content_approval_decisions`

- `id` BIGINT PK; `uuid` UUID unique; `tenant_id`; `document_id`; `version_set_id`;
- `manifest_sha256` CHAR(64); `authority_binding_id`;
- `actor_user_id` FK `users.id`; `decision` VARCHAR(24); `reason` TEXT; `decided_at` DATETIME(6);
- `decision_document_id` nullable FK to a canonical same-tenant `documents` row.
- Composite FKs to document/version set/authority binding. Optional formal decision instrument must be issued and its immutable evidence valid.
- Append-only; binds the decision to the exact bilingual manifest. Author/approver separation enforced by service and tests.

#### `legal_content_publications`

- `id` BIGINT PK; `uuid` UUID unique; `tenant_id`; `document_id`; `version_set_id`;
- `manifest_sha256` CHAR(64); `operation` VARCHAR(24);
- `effective_from` DATETIME(6); `effective_until` DATETIME(6) nullable;
- `authority_binding_id`; `publisher_user_id` FK `users.id`;
- `occurred_at` DATETIME(6); `cache_invalidation_id` UUID nullable.
- Composite FKs to document/version set/authority binding.
- Append-only; one bilingual version set is the publication unit. No locale can be published independently.

All tenant-owned tables have non-null `tenant_id` with restrictive tenant FK. Every tenant-owned parent relationship uses composite tenant FKs. Actor rows are global user references and require active tenant membership at request/service time.

## 6. Hash and bilingual immutability contract

The implementation must freeze a canonicalization version before any application write is introduced.

Required:
- UTF-8 byte encoding;
- deterministic canonical JSON serialization for the manifest, with sorted object keys and fixed field order;
- explicit Unicode normalization policy, tested with Amharic combining sequences; preserve authored text in storage and do not silently normalize/rewrite it;
- explicit CRLF/CR/LF treatment for hashing; preserve original body content but define canonical hash input;
- locale payload hash covers locale, title, summary, body and format version;
- manifest hash covers document key, revision, format/canonicalization version and sorted locale identifiers plus locale payload hashes;
- server computes hashes; client-supplied hashes are never authoritative;
- publish/approval/review always bind to the exact manifest hash.

Before code, add deterministic test vectors for Amharic text, English text, whitespace, combining marks, line endings, JSON escaping and locale ordering. If two runtimes cannot reproduce identical hashes, stop implementation and resolve canonicalization first.

## 7. Event and transaction contract

The legal event stream is authoritative for Legal Content lifecycle. A current-state head is only a projection.

For every material transition:
1. Begin DB transaction.
2. Lock the tenant-scoped document/head/version row.
3. Validate expected revision/sequence, actor, permission and allowed transition.
4. Validate exact manifest and prerequisite review/evidence/authority references.
5. Insert the immutable event with next sequence.
6. Update the rebuildable head projection in the same transaction.
7. Commit. If event insert or projection write fails, roll back the transition.

Event sequence allocation must use row locks and a unique key; do not use MAX(sequence)+1 without locking. MySQL is the authoritative concurrency target. SQLite trigger behavior remains required for fast unit tests.

After commit, emit a secondary central AuditService record containing IDs, event type, actor, reason, hashes and correlation ID only. Because AuditService can be disabled or swallow DB failures, a null result does not invalidate the committed legal event; it must produce an operational alert/reconciliation signal. Never put full legal text, private file bytes, credentials or unnecessary personal data into event/audit metadata.

## 8. Governance authority binding contract

A legal action requires all of the following at decision time:
1. Authenticated active actor, validated tenant context and active tenant membership.
2. Exact tenant-scoped Legal Content RBAC permission.
3. Existing `GovernanceAuthorityGrantService::allows()` returns true for the exact tenant/body/position/action, including active Person/account, tenant access, membership or acting assignment, grant date and non-revocation checks.
4. The grant's legal-specific binding exists and its latest binding event is `verified` or an explicitly permitted reinstatement.
5. Binding's compound FK proves the grant ID, body, position, grantee and action are the same values as the canonical grant.
6. Source `documents` row is still issued and not voided, revoked or superseded.
7. Source document's exact immutable evidence version and SHA-256 still match the sealed `document_file_versions` row.
8. The clause locator has been checked against the authoritative instrument by a verifier distinct from grantor and grantee.
9. Actor is not the version author; approval and publication separation rules also pass.

Required Governance service change (later code, not in this stage):
- Add only `legal.content.approve` and `legal.content.publish` to the explicit `GovernanceAuthorityGrantService::ACTIONS` catalogue.
- Add feature tests for exact action/tenant/body/position/grantee/validity and source-binding checks.
- Do not modify `DocumentWorkflowAuthorizationService::GOVERNED_ACTIONS`; that class remains specific to formal Documents.
- A new Legal Content authorization service composes AuthorizationService, GovernanceAuthorityGrantService and the legal binding verifier.
- Grant creation alone never confers legal authority. No role, platform-admin or generic legal-admin bypass exists.

The legal action catalogue and endpoint activation remain blocked until authoritative Company instruments and counsel-confirmed interpretation establish which office/body/action is competent. Do not seed any legal approval/publication grant automatically.

## 9. API and source-file implementation manifest

### 9.1 API code paths — planned, not created

Domain root: `arna_core/src/Domains/LegalContent/`

Models:
- `Models/LegalContentDocument.php`
- `Models/LegalContentVersionSet.php`
- `Models/LegalContentLocaleVersion.php`
- `Models/LegalContentDocumentHead.php`
- `Models/LegalContentEvent.php`
- `Models/LegalContentReview.php`
- `Models/LegalContentEvidenceLink.php`
- `Models/LegalAuthorityBinding.php`
- `Models/LegalAuthorityBindingEvent.php`
- `Models/LegalContentApprovalDecision.php`
- `Models/LegalContentPublication.php`

Services:
- `Services/LegalContentAuthorizationService.php`
- `Services/LegalContentVersionService.php`
- `Services/LegalContentLifecycleService.php`
- `Services/LegalContentEventWriter.php`
- `Services/LegalContentEvidenceService.php`
- `Services/LegalAuthorityBindingService.php`
- `Services/LegalContentHashService.php`
- `Services/LegalContentAuditProjector.php`

HTTP:
- `Http/Controllers/LegalContentController.php`
- `Http/Controllers/LegalContentReviewController.php`
- `Http/Requests/StoreLegalContentDocumentRequest.php`
- `Http/Requests/StoreLegalContentVersionRequest.php`
- `Http/Requests/SubmitLegalContentVersionRequest.php`
- `Http/Requests/StoreLegalContentReviewRequest.php`
- `Http/Requests/LinkLegalContentEvidenceRequest.php`

Permissions and wiring:
- `Database/Seeders/LegalContentPermissionCatalogue.php` — proposed capabilities only; no role grants by default.
- Register the permission catalogue through the existing authoritative seeder registry after its idempotency and non-destructive behavior are verified.
- Add required bindings to `CoreServiceProvider.php`.
- Add only safe draft/review/evidence routes to `routes/api.php` under Sanctum, tenant membership and exact permission middleware. Do not register approval, publication or public delivery routes in this first implementation slice.

### 9.2 Initial API routes — draft/review scope only

| Method/path | Required capability | Scope |
|---|---|---|
| GET `/api/legal-content/documents` | `legal.content.view` | Tenant-scoped inventory |
| POST `/api/legal-content/documents` | `legal.content.create` | Stable identity only |
| GET `/api/legal-content/documents/{uuid}` | `legal.content.view` | Tenant-scoped detail |
| PATCH `/api/legal-content/documents/{uuid}` | `legal.content.edit` | Allow-listed mutable metadata only |
| GET `/api/legal-content/documents/{uuid}/versions` | `legal.content.view` | Immutable history |
| POST `/api/legal-content/documents/{uuid}/versions` | `legal.content.edit` | Create new bilingual snapshot |
| GET `/api/legal-content/versions/{uuid}` | `legal.content.view` | Exact immutable locale payloads |
| POST `/api/legal-content/versions/{uuid}/submit` | `legal.content.submit` | Submit exact manifest |
| POST `/api/legal-content/versions/{uuid}/reviews` | `legal.content.review` | Append hash-bound review |
| POST `/api/legal-content/versions/{uuid}/return` | `legal.content.return` | Reasoned return event |
| POST `/api/legal-content/versions/{uuid}/reject` | `legal.content.reject` | Reasoned rejection |
| GET `/api/legal-content/documents/{uuid}/events` | `legal.audit.view` | Tenant-scoped timeline |
| POST `/api/legal-content/versions/{uuid}/evidence` | `legal.evidence.manage` | Link sealed private evidence |

No approval, signing, publication, unpublication or public read route is active in this phase. Their contracts remain documented in A3.2 and gated by later Owner authorization.

### 9.3 Test paths — planned

Feature:
- `tests/Feature/LegalContentTenantIsolationTest.php`
- `tests/Feature/LegalContentImmutableVersionTest.php`
- `tests/Feature/LegalContentLifecycleEventTest.php`
- `tests/Feature/LegalContentReviewTest.php`
- `tests/Feature/LegalContentEvidenceCaptureTest.php`
- `tests/Feature/LegalAuthorityBindingTest.php`
- `tests/Feature/LegalContentPermissionTest.php`

Unit:
- `tests/Unit/LegalContent/LegalContentHashServiceTest.php`
- `tests/Unit/LegalContent/LegalContentTransitionMatrixTest.php`

MySQL-specific:
- `tests/Feature/LegalContentMySqlConstraintTest.php`
- `tests/Feature/LegalContentMySqlConcurrencyTest.php`

Tests must run on clean-install MySQL as well as SQLite where the trigger and FK behavior is supported. Do not treat SQLite-only success as migration/concurrency proof.

## 10. Minimum acceptance matrix for the implementation

1. Clean-install MySQL migration order, exact FK targets and unique-key validation.
2. Duplicate-key preflight for M1 composite unique keys.
3. Cross-tenant FK violations rejected for every parent/child/evidence/binding relation.
4. Tenant ID cannot be selected by request input; middleware and services resolve tenant server-side.
5. Active membership, user, Person and tenant access are revalidated at each mutating action.
6. Missing, revoked, expired, wrong-scope and wrong-action Governance grants deny.
7. A grant without a source binding denies legal approval/publication.
8. Wrong source document tenant, status, void/revoke/supersession, evidence ID, file ID/version or SHA-256 denies.
9. Authority binding cannot be verified by grantor or grantee; verifier attribution is immutable.
10. Locale pair must contain exactly one Amharic and one English payload; duplicate or missing locale rejects submission.
11. Hash test vectors reproduce exactly; changed content invalidates prior review and approval references.
12. UPDATE/DELETE attempts against version sets, locale versions, events, reviews, evidence links, authority bindings/events, decisions and publications fail at model and DB layers.
13. Event insert failure rolls back state and head projection; central AuditService failure does not turn a failed legal event into success or erase a committed event.
14. Concurrent revision/sequence writers serialize correctly on MySQL.
15. Evidence capture crash/retry/rollback, cleanup reconciliation and legal evidence attachment are safe and content hashes remain stable.
16. Private evidence access respects FileService permissions and folder ACLs; no storage path leaks.
17. Legal hold/retention policy blocks destructive evidence actions once that policy is defined and implemented.
18. Existing static Legal Center and public routes remain byte-for-byte/behaviorally unchanged before separate cutover.
19. No approval/publication routes or role grants are enabled by this first implementation.
20. All relevant verification is attached to one exact implementation SHA; no unrelated or duplicate workflows are run.

## 11. Unresolved gates and implementation blockers

| Gate | Current finding | Required before activation |
|---|---|---|
| Company authority instruments | Not supplied/verified in this task | Articles/Bylaws, resolutions, office appointment and delegation evidence |
| Legal approval/publication competence | Unresolved | Counsel-confirmed interpretation of competent body, office and action |
| Legal permission assignments | Not registered | Owner-approved least-privilege capability/role matrix |
| Retention and legal hold | No approved legal schedule supplied | Counsel/records-policy decision; do not invent periods |
| Production evidence storage | Local application-level immutable store exists; independent production WORM controls not certified | Separate A5 storage, backup, restore, monitoring and administrator-separation evidence |
| Public host-to-tenant mapping | Not verified in this reconciliation | Trusted mapping and security tests before public API |
| Hash canonicalization | Rules specified above, test vectors not yet implemented | Freeze and independently verify deterministic vectors before application writes |
| Production migration state | Not inspected | User-controlled production/Plesk review and separate migration authorization |

## 12. A3.3 exit and next step

A3.3 read-only reconciliation is complete when this manifest is accepted as the physical implementation baseline. It confirms:
- exact formal Documents and immutable evidence FK targets;
- the missing Governance composite reference keys and source-instrument binding;
- tenant constraints and the boundary between DB FKs and runtime membership checks;
- the existing durable capture/cleanup lifecycle to reuse;
- a legal-specific append-only event ledger and the limits of central AuditService;
- the migration order, domain files, safe API surface and minimum tests.

**Next step:** Owner review of this manifest. After acceptance, implementation can begin on a dedicated draft branch with M1/M2/M3 and API draft/review functionality only. No approval/publication activation, production migration, merge, deployment or public cutover is included.
