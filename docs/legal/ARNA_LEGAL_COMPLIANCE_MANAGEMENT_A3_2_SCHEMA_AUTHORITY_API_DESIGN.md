# ARNA Legal & Compliance Management — A3.2 Design Decision Record

| Field | Value |
|---|---|
| Specification | ARNA-LEGAL-A1-001 v1.1 (Owner approved; frozen) |
| Stage | A3.2 — schema, versioning, audit, authority and API design |
| Status | DESIGN PROPOSAL — no application code or migrations changed |
| Date | 2026-12-20 |
| Repositories | arna-api and arna-app |
| API baseline inspected | `5b00c3ab30152fa4212edf6cd86bc2fadafbdc4e` |
| App main baseline inspected | `a1bcafe76d179f5d13278017b9603952f97cc285` |
| Design branch | `docs/legal-compliance-a1-spec` |

## 1. Purpose and decision boundary

This record freezes the proposed A3.2 contracts before application implementation. It resolves the logical data ownership, bilingual immutable version model, lifecycle evidence strategy, Governance authority bridge and HTTP contracts. It is an engineering design, not a legal opinion, a corporate delegation, or permission to activate corporate approval or public publication.

A3.2 is design-only. No PHP/Vue/TypeScript application code, database migration, permission seeder, route, production data, workflow run, merge, deployment, signing-key operation or public-content change is authorized by this record.

The following remain independent gates:
- authoritative company instruments and current office/appointment/delegation evidence;
- Ethiopian counsel validation of legal requirements, legal text and authority interpretation;
- approved records-retention and legal-hold rules;
- production signing-key custody, backup and recovery evidence where signing is required;
- separate Owner authorization for public cutover, production migration, merge and deployment.

## 2. Current-main source reconciliation

The following exact current-main source files were inspected:

| Source | Blob SHA | Finding relevant to A3.2 |
|---|---|---|
| `GovernanceAuthorityGrantService.php` | `540acfc44fbb378eebecd412f9fd9bef6b296c8d` | Fixed action allow-list; grant evaluation checks tenant, person, body, position, membership/acting assignment, action, dates and revocation. |
| `GovernanceAuthorityGrant.php` | `8dfb6498402a1adf0b112e4c0cd999b7b78552e0` | Existing grant fields include tenant/body/position, grantee/grantor, action, effective dates, reason and revocation. No source-instrument reference. |
| Governance grant migration | `10fc657e6f3df6588807b68371ad67aabb193ed3` | Existing grant table has no authority-instrument ID, clause, evidence hash or verification status. |
| `DocumentWorkflowAuthorizationService.php` | `8997aecaeb756cf8f0c899d2deb97ca7ff633cbb` | Existing formal Documents actions combine tenant RBAC with Governance grant evaluation; approval separates author and approver. |
| `document_workflow_aggregate_tables.php` | `ac89aee648531cc1da18775f5901c1629ba6daf1` | Formal Documents workflow owns its aggregate and a tenant-scoped append-only event table with MySQL/SQLite update/delete triggers. |
| `VersionedPolicyRegistry.php` | `518e6e8267c8f791dab62d7b6b279a56fcdcdf21` | Generic immutable policy registry supports opaque payloads and temporal resolution, but has no legal-document workflow, bilingual release model or tenant scope. |
| `VersionedPolicy.php` | `035721c978590f12bc8bbca9387ddd9774dc28cb` | Generic policy rows are immutable at model level. |
| `versioned_policies` migration | `3f53483c7dd492c944b6cde76fd616e3e3e0a5c3` | Identity is global `(policy_type, version)`; not suitable as the legal content aggregate. |
| `AuditService.php` | `030ec57069822e2b830f5a7497c370368e048df0` | Writes central `audit_logs`, but catches persistence failures and returns null; audit can also be disabled by configuration. |
| `AuditLog.php` | `1216082d1d87bfb975f298b12cc0400792c90627` | Describes append-only intent, but the inspected model alone does not establish database-level immutability. |
| `FileService.php` | `5c42cf3d330671d69f3a67af2e71255334c57478` | Owns file upload/version and file authorization. Legal must reference exact private file versions and must not duplicate file storage. |
| `CoreServiceProvider.php` | `1457f99afeb4f519b78464e23af03ab4b42a5667` | Binds shared AuditService, AuthorizationService and FileService. |

The API route registry inspected on current main has no Legal Content API surface. The app has the existing static Legal Center route/content baseline; it remains the public compatibility source until a separate cutover gate passes.

### 2.1 Explicit reuse decisions

1. Reuse the Governance authority grant service as the office/action/tenant eligibility primitive, but add a legal-specific source-instrument binding check. Existing grants alone are insufficient because they do not identify the legal instrument or clause from which the authority derives.
2. Reuse the existing Documents domain for formal resolutions, delegations, signed instruments, canonical numbering, issuance and immutable signature evidence.
3. Reuse File Management for binary files, file versions, privacy and file-level access checks.
4. Reuse the shared AuditService as a secondary operational audit projection, not as the sole evidence of a material legal transition.
5. Do not use the generic VersionedPolicyRegistry as the Legal Content store. Its global type/version identity and opaque payload model do not meet the tenant, locale, workflow, review, authority and publication requirements.
6. Do not reuse `document_workflow_events` directly: its event foreign key and aggregate semantics are bound to the formal Documents workflow. Follow its append-only transactional pattern for the distinct Legal Content aggregate rather than coupling legal policy revisions to a formal document workflow row.
7. Do not create a second binary store, formal document registry, numbering system, signature service or generic approval engine.

## 3. Domain and tenancy model

### 3.1 Ownership boundary

Legal Content owns the policy text and its lifecycle. Documents owns formal instruments and their formal lifecycle. File Management owns bytes and file versions. Governance owns appointments, positions, acting assignments and authority grants. Legal Content stores references to these source records; it does not copy or become authoritative for them.

### 3.2 Tenant scope

The initial design is company-tenant scoped:
- Every administrative Legal Content aggregate has a non-null `tenant_id`.
- Tenant context is resolved by existing server-side tenant middleware. Request body, query string, route parameters or client headers cannot select or override tenant ownership.
- Every child row is tenant-bound through its parent and, where supported by the existing schema conventions, composite tenant foreign keys.
- Cross-tenant reads and writes fail closed, including guessed UUIDs.
- No platform-global legal policy record is introduced in this phase.
- Public, unauthenticated delivery must resolve the company's public legal tenant from trusted server configuration/domain mapping. It must never accept a client-supplied tenant ID. The exact public-tenant resolver and mapping require confirmation during A3.5.

If ARNA later needs platform-wide terms distinct from company policies, that is a separate scope decision and schema change, not a nullable-tenant shortcut.

## 4. Logical schema proposal

The schema below is logical and intentionally does not prescribe unverified physical key types or exact migration filenames. A3.3 must reconcile Laravel migration conventions, existing table keys, FK constraints and MySQL 8.0.32 behavior before producing migrations.

### 4.1 `legal_content_documents` — stable document identity

One row per stable policy/document identity.

Proposed fields:
- primary key and stable UUID;
- `tenant_id` (required);
- immutable `document_key` and `document_class`;
- public slug, accountable owner/unit reference and sensitivity classification;
- primary locale fixed to `am` for this product;
- supported-locale policy (initially `am` and `en`);
- current draft version-set reference and current published version-set reference (nullable projections);
- created/updated actor and timestamps for administrative metadata.

Constraints:
- unique tenant + document key;
- unique tenant + public slug where slug is present;
- no hard-delete path once any version, review, decision, evidence link or event exists;
- changing slug or accountable owner is an audited metadata operation and cannot rewrite historical version content.

### 4.2 `legal_content_version_sets` — immutable bilingual release snapshot

One row represents one complete candidate revision of a legal document, not one locale.

Proposed fields:
- primary key and UUID;
- tenant and parent legal document;
- monotonically increasing revision number within the document;
- previous version-set reference (nullable for first revision);
- content-manifest SHA-256;
- materiality classification and change summary;
- creator and creation timestamp;
- optional source-version-set reference for explicit supersession lineage.

A version set is an immutable content snapshot. An edit creates a new version set; it never updates the prior version set. The lifecycle state is not stored as a mutable field on this immutable snapshot; it is derived from the append-only lifecycle events and a rebuildable current-state projection.

Unique constraint: tenant + document + revision number.

### 4.3 `legal_content_locale_versions` — immutable locale payloads

Exactly one row per locale in a bilingual version set.

Proposed fields:
- primary key;
- tenant, version-set ID and locale code (`am` or `en`);
- title, summary and body;
- content format/schema version;
- locale-specific SHA-256;
- creator and creation timestamp.

Constraints:
- unique tenant + version-set + locale;
- both `am` and `en` are required before a version set may be submitted for review;
- content rows are insert-only; no update/delete after insertion;
- no automatic translation is treated as legal review or approval.

The version-set manifest hash is computed over a deterministic, documented canonical representation containing document key, revision, locale identifiers, locale content hashes, format version and relevant immutable metadata. JSON key order, Unicode normalization, line-ending normalization and UTF-8 encoding rules must be specified and covered by test vectors before implementation. Preserve the exact authored Unicode content; normalization for hashing must not silently rewrite the stored body.

### 4.4 `legal_content_events` — authoritative lifecycle history

One append-only event stream per legal document/version set.

Proposed fields:
- event ID;
- tenant, legal document and version-set references;
- per-aggregate sequence number;
- event type and from/to lifecycle state;
- actor user ID (nullable only for explicitly identified system events);
- occurred-at timestamp in UTC;
- reason and sanitized structured metadata;
- request/correlation ID;
- optional content-manifest hash relevant to the transition.

Constraints:
- unique tenant + aggregate + sequence;
- insert-only event rows;
- database-level update/delete rejection triggers on supported MySQL and SQLite test drivers, following the established Documents workflow event pattern;
- each transition and its state projection update commit in the same database transaction;
- no material transition succeeds if the authoritative event insert fails.

The event stream is the legal lifecycle evidence. A current-state projection may be maintained for efficient reads, but it is rebuildable and never the source of truth. A3.3 must define event vocabulary, transition table, sequence allocation under row lock, actor attribution and replay/rebuild behavior.

### 4.5 `legal_content_reviews` — reasoned review decisions

Append-only review records keyed to the exact version set and locale version.

Proposed fields:
- tenant, version-set and locale-version references;
- review dimension: legal, privacy, security, technical, records or translation;
- reviewer user and reviewer capacity;
- disposition: cleared, changes requested or rejected;
- reasoned finding/comment, issue severity and issue reference;
- exact locale content hash and version-set manifest hash reviewed;
- timestamp and optional evidence-link references.

A later review does not overwrite an earlier review. Any content change creates a new version set and requires fresh review for the changed content. A bilingual version cannot reach the legal-clearance gate until both locale versions have the required review dispositions.

### 4.6 `legal_authority_bindings` — source-instrument proof for Governance grants

This is the essential legal-specific bridge; it does not replace or mutate the canonical Governance grant.

Proposed fields:
- tenant and canonical `governance_authority_grant_id`;
- source formal `documents.id` reference (the issued authority instrument);
- exact source immutable evidence/file-version reference and SHA-256, using existing Documents evidence and File Management records;
- source clause/section locator;
- bound Governance body, position and action copied as integrity-check values from the referenced grant;
- verification state: pending, verified, rejected, suspended or revoked;
- verifier user, verification timestamp and reason;
- validity interval and revocation metadata.

Constraints and behavior:
- one binding must match the exact referenced grant's tenant, body, position, grantee and action scope;
- the source must be a canonical, issued and currently valid formal instrument, not an uploaded unissued draft;
- the source hash and exact evidence/file-version identity are captured at verification; replacement files cannot silently change the authority source;
- verifier must be distinct from the grantee and grantor;
- a grant without a verified, current binding is not legal approval or publication authority;
- expiry, revocation, withdrawal, supersession or invalidation of the source instrument suspends the binding and causes subsequent authorization checks to deny;
- authority is checked at the instant of the governed action, not merely when the grant or draft was created.

The existing Governance service's fixed action catalogue must be extended by a separately reviewed Governance change to include only the required legal actions (initial proposal: `legal.content.approve` and `legal.content.publish`). These actions are not active until the Governance owner approves the catalogue change and the legal binding enforcement is implemented and tested. Do not add broad wildcard or generic legal-admin authority.

### 4.7 `legal_content_approval_decisions` — corporate decision evidence

Append-only decisions keyed to the exact bilingual version-set manifest hash.

Proposed fields:
- tenant, legal document and version-set references;
- exact manifest hash;
- actor user and verified Governance grant/binding references;
- decision, reason, decision timestamp;
- canonical formal Documents record reference for the resolution/minutes/approval instrument, where applicable;
- immutable source evidence reference and hash.

Legal clearance is a prerequisite but is not corporate approval. The decision must fail closed if the version-set hash changed, the actor authored the version, the authority binding is absent/invalid, or the source instrument is not current and verified. The system must not manufacture a resolution number or approval date.

### 4.8 `legal_content_publications` — publication projection and history

Publication is performed for the bilingual version set as a single release unit.

Proposed fields:
- tenant, document and version-set references;
- publication operation (publish, unpublish, supersede);
- exact manifest hash;
- effective-from and effective-until instants;
- publisher and the exact authority binding used;
- operation timestamp and cache invalidation/correlation reference.

Publication history is append-only. A separate current-publication pointer/projection may identify the live release. No locale is independently published from a bilingual set. A new release supersedes the old one without altering it.

### 4.9 `legal_content_evidence_links` — references, not file storage

Proposed fields:
- tenant and legal document/version-set references;
- evidence classification and description;
- canonical File Management file ID and exact file-version ID;
- file-version hash, captured for identity verification;
- provenance/source, owner, verification state, verifier and timestamps;
- optional expiry/validity metadata and links to review/approval/authority records.

Binary bytes, file metadata, storage paths and file-version creation remain owned by File Management. All evidence is private by default. Every view/download must pass existing File Management authorization for the exact tenant and file version. No public file URL is exposed by the legal API. Legal hold must block destructive file operations; Legal Content must never call force-delete on approved/issued evidence.

## 5. Immutable bilingual versioning and lifecycle

### 5.1 Revision rules

- A legal document has a stable identity; each edit creates a new immutable bilingual version set.
- A version set contains exactly one Amharic and one English locale version.
- Each locale has its own content hash; the release set has a manifest hash covering both.
- A submitted, reviewed, approved, effective or published version set is never edited in place.
- Any content correction, including a translation correction, creates a new version set and a new review/approval path.
- Amharic is the primary display language. English remains a separately authored/reviewed locale, not an assumed translation of Amharic.
- No automatic locale fallback may serve an unapproved or unpublished version. If the requested locale is unavailable for the published release, return an explicit not-available response rather than silently serving another language.

### 5.2 Lifecycle states

Proposed state progression:

`Draft → Submitted → In Legal Review → Changes Requested → Legal Cleared → Pending Verified Corporate Authority → Approved → Scheduled → Published`

Other reasoned transitions: `Rejected`, `Withdrawn`, `Unpublished`, `Superseded`, `Archived`.

The state machine is an event-backed projection. Legal clearance requires all required locale/review checks. Corporate approval requires the exact verified source-bound Governance grant and independent decision. Publication requires the approved manifest, effective window, a distinct publisher and the separate publication authority action.

Until authority and counsel gates are met, the operationally reachable state is limited to draft, submission/review and return/reject. Approval and publication transitions remain disabled/default-deny.

### 5.3 Time semantics

- Persist instants in UTC using the repository's verified DATETIME/timestamp conventions.
- Display and interpret company business dates in `Africa/Addis_Ababa`.
- Effective intervals are half-open: `[effective_from, effective_until)`; a null end means no scheduled end.
- A future-effective version may be approved/scheduled but must not be served before its effective instant.
- Public cache TTL must never outlive the next effective boundary; publication/unpublication/supersession triggers explicit invalidation.
- Approval time, effective time and publication time are distinct fields and must never be inferred from one another.

## 6. Audit, integrity and failure semantics

### 6.1 Why AuditService alone is insufficient

The current shared AuditService is valuable for centralized operational visibility, but the inspected implementation catches database exceptions, writes an application log fallback and returns null. It can also be disabled by configuration. Therefore a successful call to AuditService is not a safe transactional prerequisite for a legal approval/publication transition.

### 6.2 Required dual record strategy

1. Write the legal lifecycle event in the same database transaction as the state transition and relevant projection update. Failure to insert the event rolls back the material transition.
2. After commit, emit the corresponding central AuditService entry for platform-wide search/monitoring. A failed secondary projection must raise an operational alert and be repairable from the legal event stream; it must not erase or weaken the committed legal event.
3. Do not store full legal text, private file bytes, secrets or unnecessary personal data in audit metadata. Record stable IDs, hashes, event type, actor, reason and correlation IDs.
4. Legal event records are append-only at application and database levels. Access to read them is permissioned and tenant-scoped.
5. A hash chain may be added only if A3.3 demonstrates a concrete integrity requirement and specifies key management/verification. A hash chain alone is not a digital signature or proof of legal validity.

This is a narrowly scoped Legal Content lifecycle ledger, not a replacement for platform AuditService and not a generic approval/event framework.

## 7. Authorization and separation of duties

Every administrative request requires:
1. authenticated active user;
2. server-resolved active tenant membership;
3. exact tenant-scoped Legal Content RBAC capability;
4. parent/child tenant ownership match;
5. file access check for every evidence view/download;
6. additional verified Governance authority binding for corporate approval/publication actions.

Proposed least-privilege capability names (not yet registered):
- `legal.content.view`
- `legal.content.create`
- `legal.content.edit`
- `legal.content.submit`
- `legal.content.review`
- `legal.content.comment`
- `legal.content.return`
- `legal.content.reject`
- `legal.content.approve`
- `legal.content.publish`
- `legal.content.unpublish`
- `legal.content.archive`
- `legal.evidence.view`
- `legal.evidence.manage`
- `legal.evidence.verify`
- `legal.authority.verify`
- `legal.audit.view`
- `legal.config.manage`

These are proposed capability identifiers only. No role receives them by implication. The existing `public-content.review` permission is not legal review, corporate approval or legal publication authority.

Separation rules:
- author cannot approve their own version;
- author cannot be the corporate decision-maker for that version;
- authority-binding verifier must be distinct from grantor and grantee;
- legal reviewer, corporate approver and publisher are separate duties;
- publisher cannot edit the approved version;
- platform administrator status never creates legal authority;
- missing, expired, revoked, conflicting or out-of-scope grant/binding means deny.

## 8. HTTP API contract proposal

Base path: `/api/legal-content`. All administrative endpoints use existing Sanctum authentication, password-change enforcement, tenant membership middleware and API permission middleware. Controller/service checks repeat critical authorization and tenant ownership; route middleware is not the only enforcement layer.

All IDs are opaque UUIDs at the HTTP boundary. Internal numeric keys must not be accepted as authority selectors. Tenant ID is not accepted in request bodies.

### 8.1 Read and draft endpoints

| Method and path | Capability | Contract |
|---|---|---|
| GET `/documents` | `legal.content.view` | Tenant-scoped, paginated inventory with filters; no cross-tenant aggregation. |
| POST `/documents` | `legal.content.create` | Create stable document identity and initial metadata only; no approval/publication. |
| GET `/documents/{documentUuid}` | `legal.content.view` | Metadata, lifecycle summary and permitted version pointers. |
| PATCH `/documents/{documentUuid}` | `legal.content.edit` | Metadata-only fields explicitly allowed by policy; immutable key/class cannot be changed. |
| GET `/documents/{documentUuid}/versions` | `legal.content.view` | Version-set history, hashes, locale availability and lifecycle summaries. |
| POST `/documents/{documentUuid}/versions` | `legal.content.edit` | Insert a new immutable version set containing both `am` and `en` locale payloads. |
| GET `/versions/{versionSetUuid}` | `legal.content.view` | Read immutable locale versions and event/review summary subject to field-level access. |
| POST `/versions/{versionSetUuid}/submit` | `legal.content.submit` | Submit exact manifest hash; idempotent only for the same state/hash. |
| POST `/versions/{versionSetUuid}/reviews` | `legal.content.review` | Append a review disposition bound to exact locale and manifest hashes. |
| POST `/versions/{versionSetUuid}/return` | `legal.content.return` | Append reasoned return event; does not modify the submitted version set. |
| POST `/versions/{versionSetUuid}/reject` | `legal.content.reject` | Append reasoned rejection; new work requires a new version set. |
| GET `/documents/{documentUuid}/events` | `legal.audit.view` | Tenant-scoped lifecycle event timeline; sensitive metadata redacted. |
| GET `/evidence` | `legal.evidence.view` | Search legal evidence references; never returns binary bytes or storage paths. |
| POST `/versions/{versionSetUuid}/evidence` | `legal.evidence.manage` | Link an existing private File Management file version and its exact hash. |

### 8.2 Authority and approval endpoints — contract defined, activation blocked

| Method and path | Capability | Additional gate |
|---|---|---|
| POST `/authority-bindings` | `legal.authority.verify` | Bind a canonical Governance grant to an issued formal Documents instrument, exact evidence version/hash and clause; verifier separation and source validation required. |
| GET `/authority-bindings` | `legal.authority.verify` or approved read capability | Tenant-scoped status and source metadata only. |
| POST `/versions/{versionSetUuid}/approval-decisions` | `legal.content.approve` | Must validate exact manifest hash, required reviews, verified active authority binding and author/approver separation. **Not enabled until company authority and counsel gates pass.** |

### 8.3 Publication endpoints — contract defined, activation blocked

| Method and path | Capability | Additional gate |
|---|---|---|
| POST `/versions/{versionSetUuid}/publication` | `legal.content.publish` | Exact approved manifest, verified publisher authority, effective interval and publication readiness. **Not enabled until separate cutover authorization.** |
| POST `/documents/{documentUuid}/unpublication` | `legal.content.unpublish` | Verified authority, reason, event record and cache invalidation. **Not enabled until publication surface is accepted.** |

No approval or publication endpoint is to be registered as an active route during A3.2. A3.3 may implement safe draft/review APIs only after the design and permission catalogue are accepted. The future route contracts above are not an activation instruction.

### 8.4 Request/response invariants

Create-version request shape (illustrative contract):

```json
{
  "expected_current_revision": 3,
  "change_summary": "Clarify the data-subject request process.",
  "materiality": "material",
  "locales": {
    "am": { "title": "...", "summary": "...", "body": "...", "format": "html-v1" },
    "en": { "title": "...", "summary": "...", "body": "...", "format": "html-v1" }
  }
}
```

The server validates locale completeness, body size/format, content safety and expected revision; computes hashes server-side; inserts immutable rows; appends the creation event; and returns the generated version-set UUID, revision, locale hashes and manifest hash. Client-provided hashes are ignored/rejected as authority.

All mutating requests use optimistic concurrency (ETag/If-Match or an explicit expected revision) and an idempotency key for retryable transitions. Duplicate requests with the same key and same payload return the original result; reuse with a different payload returns conflict.

Responses must not expose private file paths, storage disk names, signing secrets, internal numeric IDs or unredacted evidence metadata.

### 8.5 Error semantics

Use the repository's canonical API error envelope and stable error codes. Minimum semantics:
- 401 unauthenticated;
- 403 permission or authority denied;
- 404 missing or cross-tenant resource (do not disclose existence);
- 409 stale revision, invalid lifecycle transition, duplicate idempotency key with changed payload, or content-hash mismatch;
- 422 invalid locale pair, invalid content/metadata, missing review/evidence prerequisites;
- 423 legal hold or locked record where the API convention supports it;
- 503 only for a genuine unavailable dependency; never downgrade a failed mandatory event write into success.

Authority-denial responses must not leak confidential authority-source documents to unauthorized callers.

## 9. Public Legal Center contract and compatibility

The existing static Legal Center remains the production/public source until the separately authorized A3.5 parity, security and cutover process completes.

Future public read contract:
- GET `/api/public/legal/{slug}?locale=am|en`;
- resolve tenant from trusted public-host configuration, not request input;
- return only the current published, effective bilingual version set;
- serve the requested approved locale only; never fall back to a non-approved locale;
- include document key, locale, version/revision label, effective timestamp, content hash and cache validator;
- no draft, review, approval or private evidence fields;
- no public evidence-file URL unless a separate explicit publication rule approves a specific asset;
- return not-found/not-available when no published effective version exists for the requested locale.

Existing frontend routes `/legal` and `/legal/:slug` remain unchanged. The static eight-document baseline and its exact current wording are preserved until the Owner authorizes cutover after parity and security acceptance. No silent content correction or migration is part of this contract.

## 10. Required A3.3 implementation/test contracts

Before code, A3.3 must turn this design into a migration manifest and transition matrix, and verify exact table/column/constraint names against current main. Minimum tests:

1. Tenant isolation for every parent/child/evidence/event read and write, including guessed UUIDs and conflicting request tenant IDs.
2. Required Amharic and English pair; missing/duplicate locale rejection.
3. Stable content hash and bilingual manifest hash test vectors, including Amharic Unicode, whitespace, line endings and format version.
4. No update/delete of immutable locale/version/event/decision/evidence-link records at model and database levels.
5. Revision concurrency, unique constraints, row locking and idempotency under duplicate requests.
6. Submitted content changes only by creating a new version set; prior hash remains unchanged.
7. Review decisions bind to exact locale and manifest hashes; changed content invalidates prior clearances.
8. Governance grant without source binding denies; mismatched tenant/body/position/action/grantee denies; expired/revoked grant or binding denies.
9. Source instrument not issued, revoked, superseded, missing evidence or hash mismatch denies.
10. Author/approver, grantor/grantee/verifier, approver/publisher separation.
11. Mandatory legal event failure rolls back the transition; optional central AuditService failure does not erase the legal event and produces a repairable alert.
12. Legal hold blocks evidence destruction; private File Management authorization remains enforced.
13. Effective interval boundaries, timezone display, future scheduling and cache expiry.
14. Public endpoint returns only effective approved locale content and never falls back to an unapproved language.
15. Existing static Legal Center contract and routes remain unchanged before cutover.

No CI is required merely to mark this design complete. A4 exact-SHA verification begins only after a meaningful implementation candidate exists and only for the minimum relevant workflows.

## 11. Open prerequisites and blockers

| Item | Status | Required resolution |
|---|---|---|
| Company Articles/Bylaws and current operative clauses | NOT PROVIDED / UNVERIFIED | Obtain legible authoritative instruments and counsel/Company Secretary validation. |
| Board/GA approval and delegation matrix | UNRESOLVED | Identify competent body, decision types, quorum/threshold rules and effective appointments from source instruments. |
| Current Governance grant-to-instrument binding | NOT IMPLEMENTED | A3.3 design/implementation of the legal binding bridge and Governance action catalogue change. |
| Legal permission catalogue and role grants | NOT REGISTERED | Approve least-privilege catalogue and seed/assignment plan separately. |
| Legal retention and legal-hold schedule | UNRESOLVED | Counsel and records-policy decision; do not invent retention periods. |
| Signing key custody and recovery | NOT CERTIFIED | Separate operational evidence and authorization; no key provisioning in A3.2. |
| Public legal tenant resolver | NOT VERIFIED | Confirm trusted host-to-tenant mapping during A3.5. |
| Hash canonicalization test vectors | TO BE SPECIFIED | Freeze deterministic UTF-8/Unicode/line-ending/serialization rules before implementation. |
| Audit centralization behavior | PARTIAL | Legal event ledger is mandatory; AuditService remains secondary because it can fail open. |

## 12. A3.2 exit criteria and next stage

A3.2 design exit criteria:
- schema ownership and tenant scope are explicit;
- bilingual immutable version and hash contract is explicit;
- legal lifecycle evidence is transactionally append-only;
- current Governance grant limitations and source-instrument binding are explicit;
- API endpoint contracts, authorization layers, errors and activation gates are explicit;
- no parallel formal Documents, file, signature or generic policy registry is proposed;
- blockers and non-authorized operations remain visible.

**Recommended next step:** review/accept this A3.2 design record, then begin A3.3 with a read-only migration/constraint reconciliation and an implementation manifest. Do not start code until that manifest confirms physical FK targets, tenant scope, authority-source evidence references and the event immutability approach.
