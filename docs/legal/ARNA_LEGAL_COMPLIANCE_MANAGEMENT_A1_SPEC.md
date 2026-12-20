# ARNA Legal & Compliance Management — A1 Specification

| Field | Value |
|---|---|
| Specification ID | ARNA-LEGAL-A1-001 |
| Version | 1.1 |
| Stage | A1 — Specification |
| Status | OWNER APPROVED — A1 FROZEN v1.1; A3 planning authorized |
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

## 4. Permission and authorization model

Permissions are enforced by the API on every protected operation. UI visibility is not authorization. A2 confirmed that the API already has a tenant-scoped formal Documents permission catalogue. Those permissions are necessary but are not sufficient for governance-controlled actions.

### 4.1 Existing formal Documents permissions

Reuse the existing tenant-scoped permissions for formal issued/signed instruments:

| Existing permission | Capability |
|---|---|
| `documents.view` | View permitted formal documents |
| `documents.create` | Create formal document drafts |
| `documents.update` | Update eligible formal drafts |
| `documents.submit` | Submit a formal document |
| `documents.review` | Review a formal document |
| `documents.return` | Return for correction |
| `documents.reject` | Reject a formal document |
| `documents.approve` | Approve, subject to Governance authority |
| `documents.sign` | Sign, subject to Governance authority and trusted-key controls |
| `documents.issue` | Issue, subject to Governance authority |
| `documents.withdraw` | Withdraw, subject to Governance authority |
| `documents.revoke` | Revoke an issued document, subject to Governance authority |
| `documents.supersede` | Supersede an issued document, subject to Governance authority |

For governed formal-document actions, the actor must pass both the tenant-scoped RBAC permission and the matching active Governance authority grant. The current Documents authorization service also enforces author/approver separation for approval.

### 4.2 Proposed Legal Content permissions — not yet registered

The Legal & Compliance module may require a separate legal-policy content permission namespace. The following are capability requirements, not existing API permissions or grants:

| Proposed capability | Purpose |
|---|---|
| `legal.content.view` | View permitted legal policy content and versions |
| `legal.content.create` | Create a legal policy draft |
| `legal.content.edit` | Edit an eligible draft/new version |
| `legal.content.submit` | Submit a version for legal review |
| `legal.content.review` | Perform an assigned legal review |
| `legal.content.comment` | Add review comments |
| `legal.content.return` | Return a version for changes |
| `legal.content.approve` | Record an authority-backed corporate approval |
| `legal.content.publish` | Publish an approved/effective version |
| `legal.content.schedule` | Schedule publication |
| `legal.content.unpublish` | Remove a public version from delivery |
| `legal.content.archive` | Archive under an approved policy |
| `legal.evidence.view/manage/verify` | Manage evidence references and verification metadata |
| `legal.audit.view` | View legal-specific audit history |
| `legal.config.manage` | Manage approved legal workflow configuration |

These proposed permissions must be reconciled with the canonical authorization service, permission catalogue, seed composition and Governance authority APIs before A3. Do not create or grant them during A1/A2.

The existing Corporate Site `public-content.review` permission is not legal counsel clearance, corporate approval, signing authority or legal publication authority.

### 4.3 Role profiles and boundaries

| Role profile | Intended responsibility | Restrictions |
|---|---|---|
| Legal Author | Prepare legal policy drafts and evidence references | Cannot approve own version or publish |
| Legal Reviewer / Counsel | Review assigned legal content and record reasoned disposition | Legal clearance is not corporate approval |
| Corporate Approver | Exercise only an evidenced, current and in-scope corporate authority | No active approver is assigned until source instruments are verified |
| Publication Administrator | Execute publication only after all required gates pass | Cannot alter content or substitute for legal/corporate approval |
| Legal Records Manager | Maintain evidence references, archive metadata and retention controls | Cannot alter approval decisions or bypass legal hold |
| Internal Auditor | Read-only access to authorized records and audit history | No authoring, approval, publication or deletion |
| Company Owner / competent corporate organ | Confirm policy and approve only where formal authority is established | Owner status alone does not replace a legally required corporate decision |
| Platform Administrator | Technical administration and support | No inherent legal review, corporate approval, signing or publication authority |

Role profiles are not proof of legal delegation. User-to-role assignment, tenant scope, active office/appointment, authority source, effective dates and action scope must be verified.

### 4.4 Separation of duties

- An author cannot approve the same version.
- A material edit creates a new version and invalidates approval for that new version.
- Legal clearance, corporate approval, signing and public publication are distinct controls.
- Publication is performed by a distinct authorized actor after all approval and effective-date gates pass.
- Platform administration cannot override business authorization.
- Missing, conflicting, expired, revoked or out-of-scope authority means deny and record the unresolved result.
- Emergency access is time-bound, reason-coded and audited; it cannot manufacture legal authority.

## 5. Approval authority matrix — default-deny

The current API authority register explicitly leaves business approver, signer and publisher assignments unresolved until the relevant authoritative company instruments and current appointment/delegation evidence are verified. Therefore this specification does not assign an active corporate approver or publisher to any document type.

| Document class | Preparation / review | Corporate approval | Signing / issuance | Public publication |
|---|---|---|---|---|
| Terms of Use | Proposed Legal Author; Legal Counsel review | **UNRESOLVED — DEFAULT-DENY** | Not presumed | **UNRESOLVED — DEFAULT-DENY** |
| Privacy & Data Protection Policy | Privacy/Legal Author; Legal Counsel and privacy review | **UNRESOLVED — DEFAULT-DENY** | Not presumed | **UNRESOLVED — DEFAULT-DENY** |
| Cookie & Technology Notice | Technical/Privacy Author; counsel and runtime inventory review | **UNRESOLVED — DEFAULT-DENY** | Not presumed | **UNRESOLVED — DEFAULT-DENY** |
| Information Security Notice | Security/Legal Author; security and counsel review | **UNRESOLVED — DEFAULT-DENY** | Not presumed | **UNRESOLVED — DEFAULT-DENY** |
| Electronic Records Policy | Records/Legal Author; counsel and records review | **UNRESOLVED — DEFAULT-DENY** | Not presumed | **UNRESOLVED — DEFAULT-DENY** |
| Intellectual Property Notice | Legal Author; counsel review | **UNRESOLVED — DEFAULT-DENY** | Not presumed | **UNRESOLVED — DEFAULT-DENY** |
| ARNA AI Usage Notice | AI/Product and Legal Author; privacy/security/counsel review | **UNRESOLVED — DEFAULT-DENY** | Not presumed | **UNRESOLVED — DEFAULT-DENY** |
| Legal Notice & Claims Process | Legal Author; counsel review | **UNRESOLVED — DEFAULT-DENY** | Not presumed | **UNRESOLVED — DEFAULT-DENY** |
| DPA / Enterprise Service Agreement / SLA | Authorized contract owner; counsel review | **UNRESOLVED — DEFAULT-DENY** pending contracting delegation | Existing Documents signing/issue workflow only after verified authority and trusted-key prerequisites | Controlled release; **DEFAULT-DENY** |
| Bylaws, governance instruments, shareholder resolutions | Authorized preparer under verified mandate; counsel review | Competent Board/GA/body is **UNRESOLVED** until the applicable source and decision record are verified | Existing Documents workflow may be reused after authority verification | **UNRESOLVED — DEFAULT-DENY** |

A valid approval/authority record must bind the exact content/version hash to the actor, verified office or delegation, action scope, effective interval, source instrument/resolution, decision and timestamp. Where the authority source is absent, ambiguous, expired or outside scope, the operation must be denied. A role slug, department title, job title, uploader identity or technical administrator status is not proof of authority.

The source evidence required to resolve the matrix includes the current Articles/Bylaws, adopted Board/General Assembly resolutions, appointment and delegation instruments, signing authority, and counsel/Company Secretary confirmation of current operative provisions. No production approval route is activated by this specification.

## 6. Distinct legal-content and formal-document lifecycles

The Legal Center contains public policy text; the canonical Documents domain manages formal issued/signed instruments. These are related but not interchangeable.

### 6.1 Legal policy/content lifecycle — target

`Draft → Submitted for Legal Review → In Legal Review → Changes Requested → Legal Cleared → Pending Evidence-backed Corporate Authority → Approved → Scheduled → Published`

Side/terminal states include `Rejected`, `Withdrawn`, `Unpublished`, `Superseded` and `Archived`.

The target lifecycle is not permission to activate approval or publication while corporate authority is unresolved. Corporate approval and publication remain default-deny until their source authority rules are verified and approved.

### 6.2 Formal issued-document lifecycle — reuse existing API domain

The current API Documents domain already provides a service-level workflow aggregate and append-only events for formal document submission, review, approval, signing, issue and controlled return/rejection/withdrawal and later governed actions. Reuse this workflow for signed resolutions, agreements, delegations and other formal instruments where appropriate. Do not create a parallel formal document workflow.

The service-level workflow is not yet a complete Legal Center admin/API integration on the inspected current-main routes. A3 must separately design and authorize the required HTTP/client integration; service existence alone is not end-to-end product acceptance.

### 6.3 Shared invariants

1. Submitted content is immutable for the decision; changes create a new version.
2. Decisions bind to exact version ID and content hash.
3. Legal review is not corporate approval; approval is not signing; signing is not public publication.
4. Every governed action requires tenant permission plus the applicable verified Governance authority grant.
5. A material edit restarts the required review and approval gates.
6. Rejection, return, withdrawal, unpublication and supersession are reasoned and audited.
7. Published versions are never edited in place.
8. Legal hold blocks deletion and policy-driven destruction.
9. Existing public static content remains unchanged until an approved cutover passes parity and security acceptance.

## 7. Logical data model and reuse boundaries

The physical design must reuse the canonical API domains and avoid parallel ownership of formal records, files, signing or audit.

### 7.1 LegalContentDocument

Stable identity for a public legal policy:
- stable legal content key and document class;
- public slug and owner/accountable unit;
- classification and sensitivity;
- supported locales and primary language;
- current published version reference;
- relationship to formal authority instruments;
- lifecycle metadata.

### 7.2 LegalContentVersion

Immutable locale-specific policy text:
- document identity, version label and locale;
- title, summary, body/content representation;
- content hash and hash algorithm;
- change summary and materiality classification;
- author and creation timestamp;
- review/approval state and effective interval;
- superseded version reference.

Amharic and English versions have independent version identity, content hash and review/approval provenance. Machine translation alone is not legal review.

### 7.3 LegalReviewDecision

- exact LegalContentVersion reference and hash;
- reviewer identity and review scope (legal/privacy/security/technical/records);
- decision, reasoned comments and issue references;
- decision timestamp and evidence references.

### 7.4 LegalApprovalDecision

- exact LegalContentVersion reference and hash;
- actor identity and verified authority/delegation source;
- decision, rationale, source resolution/instrument and timestamp;
- attached signed evidence or link to the relevant formal issued Documents record.

No approval may be recorded as authorized while the source authority rule is unresolved.

### 7.5 LegalPublication

- legal content document/version and locale;
- stable public slug/route;
- publication state and effective interval;
- publisher and publication/unpublication timestamp;
- public revision/content hash and cache invalidation reference.

### 7.6 LegalEvidenceReference

Legal-specific evidence metadata and relationships:
- evidence type, provenance, owner and classification;
- verification status, verifier and timestamp;
- validity interval/expiry where applicable;
- reference to existing File Management file ID;
- reference to existing immutable `document_file_versions` row or signature evidence where applicable;
- links to legal version, review, approval and formal authority record.

This is a reference/metadata layer, not a second binary store.

### 7.7 Formal Documents, files, signatures and audit

- Formal issued/signed records, canonical EC numbering and workflow aggregates remain owned by the existing API Documents domain.
- Binary files, metadata, file versions and access controls remain owned by File Management.
- Immutable binary snapshots, SHA-256 and Ed25519 signature/revocation evidence remain owned by existing Documents evidence/signing services.
- Use existing audit and immutable workflow event infrastructure where it satisfies legal traceability. A separate legal event table requires A3 justification against canonical audit/event services.

The older draft proposal for parallel `document_records` and `document_record_actions` is not the implementation baseline and must not be introduced without a documented reconciliation proving it is required.

## 8. Evidence register

Evidence classes:
- Corporate authority: current Articles/Bylaws, Board/GA resolutions, appointment/delegation and signatory authority.
- Legal review: counsel opinions, marked-up reviews and legal clearance records.
- Privacy: data maps, processing inventory, retention schedule, processor agreements and transfer assessments.
- Security: assessments, incident-response tests, access-control evidence and vulnerability remediation.
- Technology: cookie/storage scan, third-party SDK inventory, AI provider/model disclosures and system configuration evidence.
- Records: signature, preservation, retention and legal-hold records.
- Intellectual property: ownership assignments, licences, open-source notices and attribution records.

The Legal & Compliance UI may track legal-specific evidence metadata and verification state, but binary storage must reuse File Management. Where formal issued-document or signed evidence applies, reference the existing Documents immutable file-version and signature-evidence records.

Evidence states: `Registered`, `Awaiting Verification`, `Verified`, `Rejected`, `Expired`, `Superseded`, `Restricted`.

Controls:
- Evidence must have provenance, owner, classification and checksum where applicable.
- Verification records identify verifier and time.
- Expired evidence cannot silently satisfy a current approval gate.
- Restricted evidence is not exposed to public endpoints.
- Replacing evidence creates a new reference/record and preserves prior history.
- Evidence retention and destruction follow an approved schedule and legal-hold rules.
- Production signing keys are not assumed provisioned; key identity/custody requires independent verification and Owner authorization.
- Evidence-storage operational readiness requires approved storage controls, backups, restore and tamper-detection evidence; it is not certified by this A1/A2 work.

## 9. Public publication contract

### 9.1 Routes and compatibility

Preserve existing public routes `/legal` and `/legal/:slug`. The current Legal Center is static frontend content. Existing content and routes remain the compatibility baseline until a separate API-backed legal publication service passes acceptance. Existing Corporate Site CMS APIs are not treated as legal approval authority.

### 9.2 Public visibility

A future legal public endpoint may return only a locale-specific version that is:
- explicitly in `Published` state;
- approved for the exact version and matching content hash;
- effective at the request time;
- not withdrawn, superseded for public purposes, or under a publication block;
- approved for the requested locale.

Draft, in-review, rejected, pending-approval, scheduled-before-effective, archived, restricted and confidential records must never be publicly returned.

### 9.3 Public response minimization

Public responses must not expose internal reviewer identities, private comments, internal IDs where not needed, approval deliberations, confidential evidence, security metadata or restricted attachments.

A hash proves content identity/integrity only; it does not independently prove legal validity or corporate authorization.

### 9.4 Bilingual integrity

Amharic is the primary language. English is supported. Each locale has its own version identity, content hash, review/approval provenance and publication state. Machine translation alone is not legal review or approval. Cross-language consistency must be explicitly reviewed.

### 9.5 Publication safety

- Publication is atomic: no partially approved content may become visible.
- Publishing or unpublishing invalidates relevant caches.
- Public delivery fails closed if approval/effective-state checks cannot be completed.
- Public APIs must not fall back to exposing draft or stale unpublished content.
- Public feeds, search indexes, sitemaps and cached pages obey the same visibility contract.
- The existing static Legal Center is not silently replaced or modified during A1/A2.

## 10. API integration contract

A3 must expose only the required Legal Content API after the corrected A1 is frozen. The design must reuse existing API services and avoid duplicating formal-document behavior.

### 10.1 Reuse existing API capabilities

- Formal issued-document registry, numbering, workflow aggregate and events: existing Documents domain.
- Governed approval/sign/issue authorization: existing tenant-scoped `documents.*` permissions plus explicit Governance authority grants.
- File bytes, metadata, private storage and file versions: existing File Management domain.
- Immutable binary evidence and Ed25519 signature verification/revocation: existing Documents evidence/signing services, subject to key-custody and storage readiness gates.
- Corporate public page/editorial renderer and CMS conventions: reuse selected UI patterns only; `public-content.review` is not legal authority.

### 10.2 Legal Content API capability families

- Legal content document list/detail and localized version retrieval.
- Draft creation and new immutable content version.
- Submit, assign-review, comment, return, legal-clearance and rejection actions.
- Evidence reference, verification metadata and access control.
- Evidence-backed corporate approval recording, only after authority rules are resolved.
- Schedule, publish, unpublish, supersede and archive operations.
- Restricted legal audit/history queries.
- Public published/effective legal-document list/detail endpoints.

Exact routes, controllers, request/response schemas, permissions and physical tables are A3 design work. No route is claimed to exist today.

### 10.3 Authorization and transaction requirements

Every state-changing endpoint must enforce authentication, validated tenant scope, permission, authority source, lifecycle transition, separation of duties, expected version/revision, CSRF/session protections as applicable, validation, idempotency and audit/event recording. The frontend is not a security boundary.

The existing Documents workflow must not be copied into a second legal workflow engine. Where legal policy publication needs a distinct content lifecycle, that lifecycle must call the canonical authority and audit services.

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

1. Reconcile the exact current frontend legal content, API Documents/Governance/File Management services, Corporate Site CMS, authorization, routes and tests.
2. Preserve exact current legal text and locale variants; capture source revision and content fingerprint.
3. Keep public legal policy content distinct from formal issued/signed Documents records. Link to a formal issued record where a resolution, delegation or signed instrument is the authority basis.
4. Do not create parallel formal document tables, file storage, immutable signature evidence or document numbering.
5. Carry forward only verified metadata. Missing approval/effective dates, resolution references and signatories remain explicitly unknown.
6. Record known Owner-confirmed approval status with provenance and a visible metadata gap where supporting artifacts are absent.
7. Resolve the Legal Notice section 7 inconsistency through an authorized Owner/counsel decision; do not silently change the text or status.
8. Keep the existing static Legal Center as the public compatibility source until API-backed delivery passes parity, security and rollback acceptance.
9. Cut over only after exact-SHA CI gates pass and the user separately authorizes deployment/public content migration.
10. Production signing-key provisioning, evidence storage, backup/restore and retention are separate operational gates; they are not assumed complete by code presence.

## 14. A3 acceptance criteria

### Functional
- All nine module pages are usable and permission-aware.
- Legal policy content and formal issued/signed instruments are integrated without duplicate registries or storage.
- Complete legal content lifecycle transitions are enforced server-side.
- Existing Documents workflow is reused for formal instruments; any required HTTP/API integration is separately implemented and tested.
- Version comparison, bilingual versions, evidence references and audit history work.

### Integrity and governance
- Submitted/approved/published legal content versions are immutable.
- Every approval binds to exact version ID and content hash.
- Governed formal-document actions require tenant permission plus explicit Governance authority.
- Missing corporate authority remains default-deny.
- Missing provenance remains explicit.
- Legal holds prevent deletion and retention destruction.
- Technical administration cannot grant itself corporate authority.

### Public
- Only approved, effective, published legal versions are returned.
- Both existing public routes remain compatible.
- Public response excludes restricted/internal information.
- Publish/unpublish cache behavior is verified.
- API failure cannot expose drafts or stale unauthorized content.
- The existing Legal Notice contradiction is resolved through authorized change control before any changed text is published.

### Quality and security
- Unit, feature, authorization, lifecycle, migration, API contract, bilingual and public-route tests pass.
- Negative tests prove prohibited transitions and unauthorized access are denied.
- Migration parity verifies content and hashes.
- Existing Documents/File Management invariants remain green on the exact candidate SHA.
- Signing-key custody, evidence storage, backup/restore and retention prerequisites are evidenced before corresponding production use.
- Exact commit SHA, complete CI logs, JUnit reports and artifacts are retained for acceptance.
- No skipped test is accepted without a documented reason and explicit gate policy.

## 15. A1 Owner decisions required

1. Approve the module name and Admin Console placement.
2. Approve the nine-page information architecture.
3. Approve the role-profile boundaries and proposed legal-content permission requirements, subject to API authorization reconciliation.
4. Supply/confirm the authoritative Articles/Bylaws, adopted Board/GA resolutions, appointment/delegation and signing instruments required to establish document-type authority.
5. Confirm whether separate legal counsel clearance is mandatory for all eight existing documents and future classes.
6. Approve the separation-of-duties and publication rules.
7. Approve the corrected split logical model: Legal Content records/versions plus references to the canonical Documents, File Management and Governance domains.
8. Approve evidence categories and verification controls, with no duplicate binary/signature store.
9. Approve the public publication contract and bilingual versioning rules.
10. Confirm the baseline treatment of the eight existing documents and resolve the Legal Notice section 7 inconsistency through controlled counsel review.
11. Prioritize the additional-document roadmap.
12. Confirm retention/legal-hold policy will be set only after legal and records review.
13. Confirm the actual authority source and current office-holder/delegation evidence before any approval/signing/publication route is enabled.
14. Confirm that production signing-key custody and evidence-storage readiness require separate acceptance before production use.

## 16. Legal validation and limitations

Qualified Ethiopian legal counsel must validate applicable statutory references, privacy and data-protection obligations, enforceability, electronic records/signatures, retention, corporate approval authority, and any cross-border or sector-specific obligations. International enterprise controls in this specification are engineering/governance benchmarks, not a statement of Ethiopian legal requirements.

No legal text is amended or approved by this specification. No missing fact is to be inferred as a legal conclusion.

## 17. Stage gates and change control

- **A1:** This specification is submitted for Owner approval. It becomes frozen only when the Owner explicitly approves it. Any change after freeze requires a versioned change record.
- **A2:** Read-only repository reconciliation is complete and recorded in [ARNA_LEGAL_COMPLIANCE_MANAGEMENT_A2_RECONCILIATION_2026-12-20.md](ARNA_LEGAL_COMPLIANCE_MANAGEMENT_A2_RECONCILIATION_2026-12-20.md). The report identifies required A1 corrections and authority blockers. No runtime code or workflow was changed/run.
- **A3:** Implementation only after A1 freeze and A2 acceptance, in a dedicated draft PR.
- **A4:** Exact-SHA CI proof, complete logs, JUnit and artifacts; only necessary workflows, no redundant reruns.
- **A5:** Deployment readiness package. Production/Plesk/migrations remain under the user's control and require separate authorization.

**Current disposition:** The Owner approved A1 v1.1 on 2026-12-20. A1 is frozen as the approved product/architecture baseline. A3 planning and implementation preparation are authorized subject to the authority, legal-validation, key-custody and retention gates in this specification. This approval does not authorize production migration, public content cutover, merge, deployment, production signing-key provisioning or legal-content amendments.


## 18. A2 reconciliation record

The read-only source inventory, exact snapshot SHAs, requirement-to-implementation matrix, findings and A3 entry gates are recorded in [ARNA_LEGAL_COMPLIANCE_MANAGEMENT_A2_RECONCILIATION_2026-12-20.md](ARNA_LEGAL_COMPLIANCE_MANAGEMENT_A2_RECONCILIATION_2026-12-20.md).

A2 identified that the current API already contains the formal Documents registry/workflow, tenant-scoped `documents.*` permission catalogue, explicit Governance authority checks, File Management integration, immutable binary evidence and Ed25519 signing services. It also confirmed that the public Legal Center remains static and has no Legal & Compliance Admin module/API integration on the inspected main snapshots.

The current authority matrix leaves business approver/signer/publisher assignments unresolved and default-deny. The existing Legal Notice section 7 conflicts with its approved metadata. Both issues remain open and no legal text has been changed.

**A2 result:** COMPLETE — READ-ONLY REPOSITORY RECONCILIATION.

**A1 result:** REVISED TO v1.1 — PENDING OWNER APPROVAL; NOT FROZEN.

**A3 result:** BLOCKED pending Owner approval, authoritative company instruments, and qualified legal validation.


## 19. Owner approval record

- Decision: **APPROVED**.
- Approved baseline: **ARNA-LEGAL-A1-001 v1.1**.
- Approval date: **2026-12-20**.
- Approval recorded from the Owner's explicit instruction in the project conversation.
- Scope: specification, architecture direction, permission boundaries, separation-of-duties controls, evidence model, publication contract and A3 planning.
- A1 status: **FROZEN**.
- A3 status: planning and implementation preparation authorized, with unresolved corporate authority and legal validation remaining fail-closed.
- Not included: approval of any specific legal clause, statutory interpretation, named corporate approver, signing delegation, production key, production migration, public cutover, merge or deployment.
