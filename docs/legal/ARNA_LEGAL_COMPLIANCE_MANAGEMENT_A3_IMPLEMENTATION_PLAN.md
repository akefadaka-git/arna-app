# ARNA Legal & Compliance Management — A3 Implementation Plan

| Field | Value |
|---|---|
| Plan ID | ARNA-LEGAL-A3-PLAN-001 |
| Approved specification | ARNA-LEGAL-A1-001 v1.1 |
| Approval date | 2026-12-20 |
| Stage | A3 — Implementation planning |
| Status | PLAN BASELINE; implementation not yet started |
| Repositories | `akefadaka-git/arna-app`, `akefadaka-git/arna-api` |
| Planning branch | `docs/legal-compliance-a1-spec` |

## 1. Objective and boundary

Implement Legal & Compliance Management as an API-backed, Amharic-first legal policy-content control plane integrated with the existing ARNA Documents, Governance, File Management, immutable evidence, audit and Corporate Site services.

Do not create a parallel formal document registry, file store, document-number allocator, signature system or generic approval engine.

A1 v1.1 is Owner-approved and frozen. This plan defines bounded A3 increments. It does not authorize production migration, public legal-content cutover, legal clause amendment, production signing-key provisioning, merge or deployment.

## 2. A3 workstreams

### A3.1 — Contract and integration baseline
- Pin exact API and app base commits before implementation.
- Reconcile service-provider registration, dependency injection, route groups, tenant middleware, permission catalogue/seeding, Governance authority APIs, audit conventions and API response patterns.
- Map the existing Documents workflow aggregate and its HTTP exposure gap.
- Map File Management file IDs, file versions, immutable evidence references, signature verification and access-control rules.
- Map Corporate Site bilingual rendering and published-only public reads; do not reuse `public-content.review` as legal authority.
- Produce route/data/permission integration diagrams and migration impact review.
- No duplicate domain services or tables.

**Exit:** exact source map, no unresolved ownership conflict, reviewed API/app contracts.

### A3.2 — API legal-content domain
Create a dedicated legal policy-content domain, distinct from formal issued/signed Documents:
- stable legal content identity and public slug;
- immutable locale-specific content versions and exact content hashes;
- review decisions scoped by legal/privacy/security/technical/records review;
- authority-backed approval decisions referencing verified Governance authority and exact version hash;
- publication state, effective interval and locale;
- evidence metadata references to existing File Management and Documents evidence IDs;
- links to formal issued Documents records that provide authority basis.

Use existing audit/event infrastructure. Add a legal-specific event record only if A3.1 proves the canonical event service cannot meet append-only/legal traceability requirements.

**Default-deny:** no approval or publication operation is enabled for a document class until its company authority source is verified and configured. No default approver or publisher assignment.

### A3.3 — API authorization and lifecycle
- Reuse `documents.*` permissions for formal issued/signed records.
- Use existing Governance authority checks for governed formal-document actions.
- Register new `legal.content.*` permissions only after A3.1 confirms permission catalogue and authorization integration.
- Enforce tenant scope, actor identity, assigned reviewer scope, author/approver separation, version/hash binding, optimistic concurrency, idempotency, valid state transitions and audit emission server-side.
- Legal clearance, corporate approval, signing and publication remain distinct.
- Missing, expired, revoked, conflicting or out-of-scope authority denies the action and records the reason.
- Platform administrators cannot override business authority.
- Implement negative authorization tests for every protected transition.

### A3.4 — Admin Console UI
Admin navigation: Admin Console → Governance & Compliance → Legal & Compliance Management.

Pages:
1. Legal Dashboard
2. Legal Content Library
3. Version Editor
4. Review Workspace
5. Approval Workspace
6. Publication Manager
7. Evidence Register
8. Version and Archive Manager
9. Configuration

Requirements:
- Amharic-first labels and content workflows, with English support.
- Show explicit blocked/default-deny authority states.
- Show exact version, locale, content hash, reviewer decision, approval source and effective interval.
- Never present unverified or pending authority as an available approver.
- Disable unavailable actions in UI while enforcing all checks server-side.
- Preserve accessibility, responsive behavior and established ARNA design system.

### A3.5 — Public Legal Center integration
- Keep `/legal` and `/legal/:slug` routes compatible.
- Build API-backed public reads for published/effective/approved exact versions.
- Preserve static legal content as compatibility baseline until an explicitly controlled cutover; never fall back in a way that exposes drafts or unpublished API records.
- Public payloads omit internal IDs, comments, reviewer identities, restricted evidence and private metadata.
- Cache invalidation, feeds, sitemaps and search indexes follow the same visibility contract.
- No public cutover until parity/security acceptance and separate Owner deployment authorization.

### A3.6 — Existing-content migration preparation
- Treat the eight existing static legal documents as protected source records.
- Capture exact source text, locale, slug, current status metadata, source commit and content fingerprint.
- Preserve unknown approval/effective dates and resolution references as unknown.
- Keep the Legal Notice section 7 contradiction visible as an unresolved legal review issue.
- Do not alter text or mark the issue resolved without explicit Owner/counsel decision.
- Prepare a dry-run mapping and parity report. Do not execute production migrations or alter live public content.

### A3.7 — Security, evidence and operational readiness
- Reference existing File Management binaries and immutable Documents evidence; do not duplicate them.
- Verify tenant isolation, private evidence authorization, checksum linkage, immutability and signature verification behavior.
- Production signing-key custody remains disabled until identity, custody, backup/recovery and Owner authorization are independently evidenced.
- Evidence storage, atomic no-overwrite behavior, backups, restore tests and tamper detection require operational acceptance.
- Retention periods, legal hold and disposal rules remain blocked pending counsel-approved policy.
- No destructive hard-delete path in ordinary Legal & Compliance workflows.

## 3. Proposed API capability families

Exact routes are frozen after A3.1 contract mapping; these are capability groups, not claims that endpoints already exist.

| Capability | Required controls |
|---|---|
| Legal content list/detail | Authenticated admin, tenant scope, permission and classification |
| Draft/new version | Immutable new version, author and hash capture |
| Submit/review/comment/return | Assigned reviewer scope, reasoned decision, append-only audit |
| Legal clearance | Authorized legal reviewer, exact locale/version/hash |
| Corporate approval | Verified authority instrument and current delegation; default-deny until configured |
| Evidence reference/verify | Existing file/evidence IDs, classification and provenance |
| Schedule/publish/unpublish | Separate publisher, approval/hash match, effective interval, atomic cache invalidation |
| Archive/supersede | No mutation of prior versions, reason and audit |
| Public legal list/detail | Published/effective/approved exact locale version only |

## 4. Implementation sequence

| Order | Increment | Dependency | Exit evidence |
|---|---|---|---|
| 1 | A3.1 source/contract baseline | A1 frozen | Exact-SHA source map and architecture decision record |
| 2 | A3.2 schema/domain | A3.1 accepted | Migration design, model/service contracts, no duplicate ownership |
| 3 | A3.3 authorization/lifecycle | A3.2 | Feature tests including default-deny and tenant isolation |
| 4 | A3.4 Admin UI | API contracts stable | UI route/component tests and role-based action tests |
| 5 | A3.5 public API/UI integration | API lifecycle/security gates | Published-only contract tests and route parity |
| 6 | A3.6 migration dry-run | Content contract stable | Eight-document parity/fingerprint report |
| 7 | A3.7 security/operational evidence | Integrated candidate | Security, evidence, key-custody and retention gate report |
| 8 | A4 exact-SHA verification | A3 candidate complete | Complete CI logs, JUnit, artifact hashes and skipped-test accounting |

Each increment is bounded. Do not rerun a passing exact-SHA workflow unless the candidate SHA or relevant workflow/test inputs change, or a demonstrated defect requires it.

## 5. Required external authority and legal inputs

These block activation of approval/publication routes; they must not be guessed:
- Current operative Articles/Bylaws.
- Adopted Board/General Assembly resolutions relevant to policy approval and publication.
- Current appointments, delegation and signatory authority instruments.
- Company Secretary/competent officer confirmation of current authority.
- Qualified Ethiopian counsel validation of legal review and approval requirements.
- Counsel-approved retention, legal-hold and disposal schedule.
- Owner decision on the Legal Notice section 7 inconsistency.

Until supplied and verified, corresponding authority-controlled actions remain unavailable and default-deny. Development may implement denial behavior and display the blocker, but must not configure a real approver.

## 6. Test and quality strategy

Required layers:
- Domain unit tests for immutable versions, content hash, locale separation and lifecycle invariants.
- Feature tests for tenant isolation, authorization, reviewer assignment, author/approver separation, authority expiry/revocation and default-deny.
- Evidence tests for File Management references, immutable evidence linkage and signature verification integration.
- API contract tests for every legal admin and public endpoint.
- Frontend route, component and permission-state tests.
- Bilingual Amharic/English content and rendering tests.
- Public visibility tests proving draft, pending, rejected, scheduled-before-effective, archived and restricted versions never leak.
- Migration dry-run parity tests proving all eight existing legal documents remain content-equivalent.
- Regression tests for existing Documents, Governance, File Management and Corporate Site workflows.

A4 evidence must include exact candidate SHA, workflow URLs/run IDs and states, complete logs, JUnit reports, artifact checksums and explicit skipped-test counts/reasons. No unbounded or unrelated workflows.

## 7. Change-control and deployment boundary

- Work on dedicated draft PRs; no merge without explicit authorization.
- No production deployment, Plesk changes, migration execution or public cutover under this plan.
- User retains production/Plesk/migration responsibility. No SSH.
- No legal content amendment or metadata status change without explicit Owner/counsel approval.
- No production signing-key provisioning without separate authorization and custody evidence.
- Run only the minimum relevant checks after a meaningful candidate change; do not run workflows merely to demonstrate progress.

## 8. A3 readiness decision

**A1:** OWNER APPROVED AND FROZEN v1.1.

**A2:** COMPLETE — read-only repository reconciliation.

**A3 planning:** AUTHORIZED.

**A3 implementation:** Begin with A3.1 source/contract baseline and non-authority foundations. Corporate approval, signing and publication activation remain blocked until the authority and legal gates in Section 5 are satisfied.

**A4/A5:** Not started.

Immediate next action: pin current API/app branch heads and perform A3.1 read-only contract mapping before any code or migration changes.
