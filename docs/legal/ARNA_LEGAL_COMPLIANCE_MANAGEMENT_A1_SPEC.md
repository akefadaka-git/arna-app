# ARNA Legal & Compliance Management — A1 Specification

| Field | Value |
|---|---|
| Specification ID | ARNA-LEGAL-A1-001 |
| Version | 1.0 |
| Stage | A1 — Specification |
| Status | Submitted for Owner approval; not frozen |
| Product | Maale Arna Smart System |
| Company | Maale Arna Share Company |
| Language policy | Amharic-first; English supported |
| Date | 2026-12-20 |

## 1. Purpose and scope

Define the functional, governance, security, evidence, versioning, and publication contract for a centralized Legal & Compliance Management module in the ARNA Admin Console.

The module manages legal-document lifecycle and provenance. It does not itself establish legal validity, provide legal advice, or replace review by qualified Ethiopian counsel and the company's duly authorized corporate organs.

This document is an A1 product/engineering specification. It is not a legal opinion and does not approve or amend any legal instrument.

### 1.1 In scope

- Admin navigation and module pages.
- Role/permission model and separation of duties.
- Legal document and immutable version records.
- Legal review, corporate approval, publication and archival workflows.
- Evidence register and audit trail.
- Public Legal Center integration and publication API contract.
- Migration and acceptance requirements.

### 1.2 Out of scope

- Drafting or legally approving statutory clauses.
- Inventing effective dates, board/GA resolutions, signatories, retention periods, processors, AI vendors, or legal bases.
- Automatically treating a technical administrator as a legal or corporate approver.
- Production database migrations, deployment, or public-content changes during A1/A2.
- Replacing company counsel or competent corporate authority.

## 2. Existing legal-document baseline

The current legal-content baseline contains these eight documents:

1. Terms of Use
2. Privacy and Data Protection Policy
3. Cookie and Technology Notice
4. Information Security Notice
5. Electronic Records Policy
6. Intellectual Property Notice
7. ARNA AI Usage Notice
8. Legal Notice and Claims Process

The current implementation is statically defined in `src/router/legal-content.ts`, with public routes `/legal` and `/legal/:slug`. The migration must preserve the exact current text and language versions as a traceable baseline.

Existing documents have previously been described as approved based on Owner confirmation. Where approval date, effective date, resolution reference, signatory, or supporting evidence is unavailable, the system must retain the known approval state with an explicit provenance gap; it must not fabricate missing metadata.

Known unresolved content/evidence gaps include:
- Privacy controller identity, purposes, lawful bases, retention schedule, processor/subprocessor details and international-transfer disclosures.
- Verified runtime inventory of cookies, browser storage and similar technologies.
- AI provider/model identity, data handling and processing guarantees.
- Confirmed statutory references and legal review evidence.
- Security and incident-response evidence.
- Electronic-record, signature, preservation and legal-hold controls.
- IP ownership and open-source licence evidence.
- Terms acceptance and material-change procedure.
- An inconsistency in Legal Notice section 7, which describes a draft awaiting legal approval while document metadata indicates approved.

These are reconciliation and counsel-review items, not permission to silently change current public legal content.

## 3. Admin Console information architecture

Navigation: **Admin Console → Governance & Compliance → Legal & Compliance Management**.

The module must provide the following pages:

A. **Legal Dashboard** — counts by lifecycle state, overdue reviews, pending approvals, expiring evidence, publication status, and high-priority compliance gaps.

B. **Document Library** — searchable/filterable inventory by document type, language, owner, status, version, effective date, and sensitivity.

C. **Document Editor** — controlled drafting of a new version; comparison against prior versions; bilingual content management; metadata and evidence linkage. Published versions are never edited in place.

D. **Review Workspace** — legal review assignments, structured comments, issue severity, requested changes, review disposition and evidence references.

E. **Approval Workspace** — approval queue, authority basis, conflict-of-interest/separation checks, decision record and resolution/signature attachment.

F. **Publication Manager** — publication readiness, approved version selection, effective/scheduled date, preview, publish/unpublish and cache invalidation.

G. **Evidence Register** — evidence intake, classification, verification, expiry, access restrictions and document/decision linkage.

H. **Version & Archive Manager** — immutable version history, diffs, supersession, archival, restoration under controlled authority, and legal-hold visibility.

I. **Configuration** — document types, workflow policy, role assignments, retention configuration, language requirements and publication settings. High-risk configuration changes must be audited and separately permissioned.

## 4. Permission catalogue

Permissions must be enforced by the API on every protected operation. Hiding UI controls is not authorization.

| Permission | Capability |
|---|---|
| `legal.dashboard.view` | View legal dashboard |
| `legal.document.view` | View permitted documents and versions |
| `legal.document.create` | Create a draft document |
| `legal.document.edit` | Edit an eligible draft/new version |
| `legal.document.submit` | Submit a version for review |
| `legal.document.review` | Perform assigned legal review |
| `legal.document.comment` | Add review comments |
| `legal.document.return` | Return a submission for changes |
| `legal.document.approve` | Record authorized approval |
| `legal.document.reject` | Reject a submission with reason |
| `legal.document.publish` | Publish an approved version |
| `legal.document.schedule` | Schedule publication |
| `legal.document.unpublish` | Withdraw a publication from public view |
| `legal.document.supersede` | Mark a version/document superseded |
| `legal.document.archive` | Archive under policy |
| `legal.document.restore` | Restore an eligible archived record |
| `legal.document.delete` | Delete only eligible unsubmitted drafts |
| `legal.evidence.view` | View evidence permitted by classification |
| `legal.evidence.create` | Register evidence |
| `legal.evidence.verify` | Verify evidence |
| `legal.evidence.manage` | Manage evidence metadata/access |
| `legal.audit.view` | View legal audit events |
| `legal.config.manage` | Manage legal workflow configuration |
| `legal.retention.manage` | Manage retention and legal-hold policy |

### 4.1 Role profiles and boundaries

| Role profile | Typical permissions | Restrictions |
|---|---|---|
| Legal Author | Dashboard/document view, create, edit, submit, evidence create | Cannot approve own version or publish |
| Legal Reviewer | View, review, comment, return, evidence view | Cannot approve unless separately authorized and conflict-free |
| Legal Counsel | Review, comment, return, legal clearance, evidence view | Legal clearance is not corporate approval |
| Corporate Approver | View, approve/reject within delegated authority | Must be authorized for the document class; cannot approve own authored version |
| Publication Administrator | View, schedule, publish, unpublish | Cannot alter content or substitute for legal/corporate approval |
| Legal Records Manager | Evidence view/create/manage, archive/restore, retention administration | Cannot alter approval decisions or bypass legal hold |
| Internal Auditor | Read-only document, evidence and audit access | No authoring, approval, publication or deletion |
| Company Owner / authorized corporate organ | Oversight and approval only where formal authority is established | Authority must be mapped to actual delegation/resolution |
| Platform Administrator | Technical configuration and support | No inherent legal review, corporate approval or publication authority |

Role profiles are templates, not proof that a particular user holds a legally delegated office. User-to-role assignments and document-specific scopes require explicit authorization records.

### 4.2 Separation of duties

- A document author cannot approve the same version.
- A material edit creates a new version and invalidates prior approval for that new version.
- Publication requires a distinct authorized publication actor; where practicable, that actor must differ from the editor and approver.
- Legal clearance and corporate approval are distinct decisions.
- A platform administrator cannot override business authorization.
- Emergency access must be time-bound, reason-coded, approved where practicable, and fully audited; it cannot fabricate approval.

## 5. Approval authority matrix

The matrix below defines required decision stages. The actual person/body and delegated authority must be established from company governance records and counsel advice; this specification does not presume a named approver.

| Document class | Author | Legal review | Corporate approval | Publication |
|---|---|---|---|---|
| Terms of Use | Legal Author | Legal Counsel | Authorized executive/corporate delegate | Publication Administrator |
| Privacy & Data Protection Policy | Privacy/Legal Author | Legal Counsel and privacy/security review | Authorized executive/corporate delegate | Publication Administrator |
| Cookie & Technology Notice | Technical/Privacy Author | Legal Counsel and technical verification | Authorized executive/corporate delegate | Publication Administrator |
| Information Security Notice | Security/Legal Author | Security owner and Legal Counsel | Authorized executive/corporate delegate | Publication Administrator |
| Electronic Records Policy | Records/Legal Author | Legal Counsel and records/security review | Authorized executive/corporate delegate | Publication Administrator |
| Intellectual Property Notice | Legal Author | Legal Counsel | Authorized executive/corporate delegate | Publication Administrator |
| ARNA AI Usage Notice | AI/Product and Legal Author | Legal Counsel, security/privacy review | Authorized executive/corporate delegate | Publication Administrator |
| Legal Notice & Claims Process | Legal Author | Legal Counsel | Authorized executive/corporate delegate | Publication Administrator |
| DPA / Enterprise Service Agreement / SLA | Authorized contract owner | Legal Counsel | Authorized contracting authority under delegation | Controlled release/signature process |
| Bylaws, governance instruments, shareholder resolutions | Authorized corporate secretary/owner | Legal Counsel | Board or General Assembly as required by law and governing instruments | Records custodian; public release only if authorized |

A valid approval record must identify the approving actor, role/delegation basis, exact document-version ID and content hash, decision, timestamp, rationale or resolution reference, and any attached signed evidence. Missing information must be represented as missing, not inferred.

## 6. Document lifecycle

Canonical workflow:

`Draft → In Review → Changes Requested → In Review → Legal Cleared → Pending Corporate Approval → Approved → Scheduled → Published`

Permitted terminal/side states include `Rejected`, `Withdrawn`, `Unpublished`, `Superseded`, and `Archived`.

Rules:
1. Drafts are editable only by authorized authors.
2. Submission freezes the submitted version for review; further changes require a new working revision.
3. Review decisions are recorded against an exact version.
4. Legal clearance does not equal corporate approval.
5. Corporate approval is bound to an immutable version and hash.
6. Publication is permitted only for a fully approved version whose effective conditions are satisfied.
7. A material change creates a new version and restarts required review and approval.
8. Unpublishing removes the version from public delivery but preserves its history and evidence.
9. Supersession links the new authoritative version to the prior version.
10. Rejection and withdrawal require an actor, timestamp and reason.
11. A legal hold blocks deletion and policy-driven destruction.
12. No ordinary user can rewrite or erase historical approval/audit events.

## 7. Logical data model

The following entities are required. Physical table names and relations are subject to A2 schema reconciliation.

### 7.1 LegalDocument
- id (immutable identifier)
- document_key (stable unique key)
- document_type
- title and summary by locale
- owner_department / accountable_owner
- classification and sensitivity
- primary_language
- current_version_id
- lifecycle_status
- created_at / created_by
- updated_at / updated_by

### 7.2 LegalDocumentVersion
- id, document_id, version_label
- locale, title, body/content reference
- content_format
- content_hash and hash_algorithm
- change_summary and materiality classification
- created_at / created_by
- immutable submitted snapshot
- supersedes_version_id
- effective_from / effective_until (nullable until verified)
- legal_hold flag/reference

### 7.3 LegalReview
- id, document_version_id
- reviewer_id and reviewer_role
- review_type (legal/privacy/security/technical/records)
- decision (cleared/changes_requested/rejected)
- comments and issue references
- decided_at
- evidence references

### 7.4 LegalApproval
- id, document_version_id
- approver_id and role
- authority/delegation reference
- decision (approved/rejected/revoked)
- decision rationale
- resolution/reference number
- signed evidence reference
- decision timestamp
- exact approved content hash

### 7.5 LegalEvidence
- id, evidence_key, evidence_type
- title, description, source/provenance
- storage reference (not public URL by default)
- file/media type, size and checksum
- classification/access policy
- issuer/owner and submitted_by
- verified_by / verified_at
- validity_start / expiry_at
- status and supersedes_evidence_id
- related document/version/review/approval IDs

### 7.6 LegalPublication
- id, document_id, document_version_id
- locale and public slug
- publication state
- published_by / published_at
- scheduled_at / effective_from / withdrawn_at
- public revision/hash
- cache invalidation/event reference

### 7.7 LegalAuditEvent
- id, actor_id, actor_role
- action, target_type, target_id
- before/after metadata or immutable event payload
- reason, request/correlation ID
- timestamp, source context
- integrity protection / append-only guarantee

### 7.8 LegalDocumentRelationship
- id, source_document_id, target_document_id
- relationship_type (implements, supplements, supersedes, references, translates)
- notes and effective interval

## 8. Evidence register

Evidence classes:
- Corporate authority: board/GA resolutions, delegation instruments, signatory authority.
- Legal review: counsel opinions, marked-up reviews, legal clearance records.
- Privacy: data maps, processing inventory, retention schedule, processor agreements, transfer assessments.
- Security: security assessments, incident-response tests, access-control evidence, vulnerability remediation.
- Technology: cookie/storage scan, third-party SDK inventory, AI provider/model disclosures, system configuration evidence.
- Records: signature, preservation, retention and legal-hold records.
- Intellectual property: ownership assignments, licences, open-source notices and attribution records.

Evidence states: `Registered`, `Awaiting Verification`, `Verified`, `Rejected`, `Expired`, `Superseded`, `Restricted`.

Controls:
- Evidence must have provenance, owner, classification and checksum where applicable.
- Verification records must identify verifier and time.
- Expired evidence cannot silently satisfy a current approval gate.
- Restricted evidence is not exposed to public endpoints.
- Replacing evidence creates a new record and preserves prior history.
- Evidence retention and destruction follow an approved schedule and legal-hold rules.

## 9. Public publication contract

### 9.1 Routes and compatibility
Preserve existing public routes `/legal` and `/legal/:slug`. The public site must continue to render approved published legal content during migration. Existing static legal content remains the fallback until API-backed publication passes acceptance.

### 9.2 Public visibility
A public endpoint may return only a version that is:
- explicitly in `Published` state;
- approved for the exact version and matching content hash;
- effective at the request time;
- not withdrawn, superseded for public purposes, or under a publication block;
- approved for the requested locale.

Draft, in-review, rejected, pending-approval, scheduled-before-effective, archived, restricted and confidential records must never be publicly returned.

### 9.3 Public response minimization
Public responses must not expose internal reviewer identities, private comments, internal IDs where not needed, approval deliberations, confidential evidence, security metadata, or restricted attachments.

The public record may expose a stable document identifier, public version, locale, effective date, publication date, and content-integrity hash where approved for disclosure.

A hash proves content identity/integrity only; it does not independently prove legal validity or corporate authorization.

### 9.4 Bilingual integrity
Amharic is the primary language. English is supported. Each locale must have its own version identity, content hash, review/approval provenance and publication state. Machine translation alone is not legal review or approval. Cross-language consistency must be explicitly reviewed.

### 9.5 Publication safety
- Publication is atomic: no partially approved content may become visible.
- Publishing or unpublishing invalidates relevant caches.
- Public delivery fails closed if approval/effective-state checks cannot be completed.
- Public APIs must not fall back to exposing draft or stale unpublished content.
- Public feeds, search indexes, sitemaps and cached pages must obey the same visibility contract.

## 10. API contract families

Exact routes and resource naming will be reconciled during A2. The following capability families are required:

- Admin document collection/detail, create and draft-version endpoints.
- Version compare and content retrieval endpoints.
- Submit, assign-review, comment, return, clear and reject actions.
- Corporate approval/rejection endpoints.
- Evidence register, upload/reference, verification and access-control endpoints.
- Schedule, publish, unpublish and supersede endpoints.
- Archive, restore and legal-hold endpoints.
- Audit query endpoints with restricted read access.
- Public published-document list/detail endpoints.

Every state-changing endpoint must enforce authentication, permission, document scope, lifecycle transition, separation of duties, CSRF/session protections as applicable, validation, idempotency where needed, and audit recording. The frontend must not be treated as a security boundary.

## 11. Security, privacy and records requirements

- Server-side authorization for every operation and object.
- Least-privilege, scoped evidence access and sensitive-data minimization.
- Immutable version snapshots after submission.
- Append-only approval and audit records; privileged correction must be a compensating event.
- Secure file handling, malware scanning and content-type/size validation.
- Encryption in transit and at rest according to platform security architecture.
- Strong session/CSRF protections for browser actions.
- Rate limits and abuse protection for public endpoints.
- Legal holds override routine retention/deletion.
- Retention periods must come from an approved schedule and counsel review; do not invent values.
- Backups and restore procedures must preserve content hashes, versions, approvals and evidence links.
- Audit logs must not contain unnecessary sensitive document body content or credentials.

Deletion is permitted only for an eligible unsubmitted draft with no approval/publication history, no legal hold and no dependent evidence/records. Approved, published, superseded, rejected-with-record, approval, audit and evidence history must not be permanently deleted through ordinary application workflows.

## 12. Additional document roadmap

Potential future controlled documents, subject to counsel and Owner prioritization:

1. Data Processing Agreement (DPA)
2. Data Retention and Disposal Schedule
3. Subprocessor and International Transfer Register
4. Cookie and Technology Inventory
5. AI Governance and Data Processing Policy
6. Security and Incident Response Policy
7. Service Level Agreement (SLA)
8. Acceptable Use Policy
9. Electronic Records and Signature Standard
10. IP and Open-Source Software Notice
11. Enterprise Service Agreement
12. Trust Center Disclosure

This list is a planning backlog, not an instruction to publish new legal terms.

## 13. Migration and compatibility plan

1. Reconcile current frontend legal content, API routes/models/migrations, Admin Console, permission system, CMS publication controls and tests.
2. Preserve exact current legal text and language variants; capture source revision and checksum.
3. Import each existing document as a baseline version without rewriting its content.
4. Carry forward only verified metadata. Missing approval/effective dates, resolution references and signatories remain explicitly unknown.
5. Record known Owner-confirmed approval status with provenance and a visible metadata gap where supporting artifacts are absent.
6. Resolve contradictory status/content claims through an authorized review; do not silently choose one.
7. Keep the existing public static implementation available until API-backed delivery passes the full acceptance contract.
8. Cut over only after parity, security, publication, rollback and exact-SHA CI gates pass and the user separately authorizes deployment.

## 14. A3 acceptance criteria

### Functional
- All nine module pages are usable and permission-aware.
- Complete lifecycle transitions are enforced server-side.
- Version comparison, bilingual versions, evidence linkage and audit history work.
- Approval and publication separation-of-duty rules are enforced.

### Integrity and governance
- Submitted/approved/published versions are immutable.
- Every approval binds to exact version ID and content hash.
- Missing provenance remains explicit.
- Legal holds prevent deletion and retention destruction.
- Technical administration cannot grant itself corporate authority.

### Public
- Only approved, effective, published versions are returned.
- Both existing public routes remain compatible.
- Public response excludes restricted/internal information.
- Publish/unpublish cache behavior is verified.
- API failure cannot expose drafts or stale unauthorized content.

### Quality and security
- Unit, feature, authorization, lifecycle, migration, API contract, bilingual and public-route tests pass.
- Negative tests prove prohibited transitions and unauthorized access are denied.
- Migration parity verifies content and hashes.
- Exact commit SHA, complete CI logs, JUnit reports and artifacts are retained for acceptance.
- No skipped test is accepted without a documented reason and explicit gate policy.

## 15. A1 Owner decisions required

1. Approve the module name and Admin Console placement.
2. Approve the nine-page information architecture.
3. Approve the permission catalogue and role-profile boundaries.
4. Confirm the actual corporate roles/delegations authorized to approve each document class.
5. Confirm whether separate legal counsel clearance is mandatory for all eight existing documents and future classes.
6. Approve the separation-of-duties and publication rules.
7. Approve the logical data model as the A2 reconciliation target.
8. Approve the evidence categories and verification controls.
9. Approve the public publication contract and bilingual versioning rules.
10. Confirm the baseline treatment of the eight existing documents and known provenance gaps.
11. Prioritize the additional-document roadmap.
12. Confirm retention/legal-hold policy will be set only after legal and records review.

## 16. Legal validation and limitations

Qualified Ethiopian legal counsel must validate applicable statutory references, privacy and data-protection obligations, enforceability, electronic records/signatures, retention, corporate approval authority, and any cross-border or sector-specific obligations. International enterprise controls in this specification are engineering/governance benchmarks, not a statement of Ethiopian legal requirements.

No legal text is amended or approved by this specification. No missing fact is to be inferred as a legal conclusion.

## 17. Stage gates and change control

- **A1:** This specification is submitted for Owner approval. It becomes frozen only when the Owner explicitly approves it. Any change after freeze requires a versioned change record.
- **A2:** Read-only reconciliation against the current repositories and deployed architecture. Deliver a requirement-to-implementation matrix, reuse/gap analysis, security findings and migration risks. No code changes or workflows.
- **A3:** Implementation only after A1 freeze and A2 acceptance, in a dedicated draft PR.
- **A4:** Exact-SHA CI proof, complete logs, JUnit and artifacts; only necessary workflows, no redundant reruns.
- **A5:** Deployment readiness package. Production/Plesk/migrations remain under the user's control and require separate authorization.

**Current authorization:** Save this specification in the repository and perform A2 read-only reconciliation. This does not authorize A3 implementation, merge, deployment, migration, or legal-content changes.
