# ARNA Legal & Compliance Management — A3.5 Public Legal Center Integration Contract

| Field | Value |
|---|---|
| Stage | A3.5 — Public Legal Center integration |
| Status | Implementation foundation; public API and cutover blocked |
| App baseline | 50e995c901e4d629f393f918f800f78f0659e4b1 |
| API baseline | 62b5ee5e5af591fc4ef3e1ebdfb58bb44519d056 |
| Date | 2026-12-20 |

## 1. Objective and non-negotiable boundary

Prepare the existing public Legal Center for a future API-backed read path without changing its current behavior.

The existing public routes remain:
- /legal → LegalCenterRoute.vue
- /legal/:slug → LegalDocumentRoute.vue

The current static content in src/router/legal-content.ts remains the active source. This increment does not alter route declarations, static legal clauses, document status metadata, footer links, sitemap, search indexing, or public delivery behavior.

No API request is made by the current public pages. No feature flag or query parameter can switch the live routes to API content. The new contract module is an unused, pure validation/gating boundary for later integration work.

## 2. Exact source reconciliation

The static baseline is eight stable slugs:
terms, privacy, cookies, security, electronic-records, intellectual-property, arna-ai, and legal-notice.

The source file models section IDs, headings and ordered paragraphs. The pinned Legal Content API currently stores locale content as a canonical body string and requires both am and en snapshots. Exact structure/language parity therefore remains unproven. A3.6 must capture deterministic per-locale source fingerprints and resolve the representation mapping without changing public content.

The existing static source is Amharic-first. Do not infer that an English snapshot exists merely because the API requires an English locale. Missing translation or legal review is a parity blocker.

The Legal Notice section 7 inconsistency remains open and must be carried forward unchanged as a review issue.

## 3. Pinned API capability gap

At API SHA 62b5ee5e5af591fc4ef3e1ebdfb58bb44519d056:
- Tenant-scoped admin Legal Content endpoints exist for draft, bilingual version, submission, review, evidence-link and event reads.
- No public Legal Content list/detail endpoint exists.
- No corporate approval or publication HTTP transition exists.
- The publication table is append-only but has no effective timestamp or unpublication event model.
- No verified public-company-to-tenant resolver is established for anonymous reads.
- No populated publication record or production publication evidence is established.

Therefore a public API route must not be inferred from the presence of the publication table. A3.5 does not add a speculative public endpoint or expose tenant-scoped draft data.

## 4. Public response contract for the next API increment

The public API, once separately implemented and security-tested, may expose only:
- stable public slug;
- locale (am or en);
- title and summary;
- immutable version label;
- exact locale content SHA-256 and version-manifest SHA-256;
- publication timestamp and effective timestamp;
- ordered public sections (stable section ID, heading, paragraphs);
- stable related public slugs.

It must not expose internal IDs, tenant IDs, actor identities, reviewer comments, review findings, authority bindings, private evidence references, file IDs, storage paths, event metadata, unpublished versions, or draft content.

The API must resolve the public company/tenant server-side from an explicit, verified public-site mapping. The caller must not choose a tenant ID or supply a tenant header to enumerate content.

Anonymous reads must be restricted to exact immutable versions for which:
1. the locale snapshot exists and its content hash matches;
2. the version manifest matches the publication record;
3. a valid corporate approval decision binds the exact manifest hash;
4. the publication record is valid and not withdrawn/unpublished;
5. the effective timestamp has passed;
6. the document is not archived, superseded, or under a legal/publication hold;
7. the selected locale is explicitly published.

Missing or conflicting evidence returns no public record (not a fallback to a draft).

## 5. Frontend contract foundation

Added src/features/legal-compliance/public-read-contract.ts:
- strict runtime validation for the public allow-list;
- Amharic/English locale validation;
- slug, SHA-256, timestamp and section validation;
- projection that discards unknown/private fields;
- a three-gate source resolver requiring API parity, security acceptance and explicit Owner cutover authorization.

The contract is deliberately not imported by the current public route components. It does not make network requests and cannot change the active source. Invalid or partial data is rejected.

## 6. Required A3.5 follow-on API work

Before any API-backed preview is wired:
1. establish the public company/tenant resolver and its isolation tests;
2. design immutable publication/effective/unpublication semantics and schema additions;
3. implement anonymous GET list/detail endpoints over publication records only;
4. enforce exact approval, publication, locale, manifest and effective-time checks server-side;
5. implement cache validators and bounded cache policy; invalidate on publication/unpublication events;
6. prove public payload allow-list and prevent internal metadata leakage;
7. add API feature tests for no-tenant, cross-tenant, unpublished, future-effective, revoked/invalid approval, mismatched hash, archived, withdrawn and missing-locale cases.

No approval, publish, unpublish or tenant-selection operation is introduced by this App-only contract change.

## 7. Acceptance gates before route parity or cutover

A3.5 public API integration cannot be declared complete until all of the following evidence exists:
- API public list/detail contract and exact-SHA tests pass;
- all eight static records have deterministic locale-by-locale fingerprints;
- API snapshots match approved static source text and section order exactly (no silent normalization);
- both locales are present and independently reviewed where required;
- no private fields are exposed;
- negative authorization/public-visibility tests pass;
- accessibility, direct-link, refresh, not-found, SEO/canonical URL and cache behavior pass;
- static route regression suite passes;
- Ethiopian counsel/Owner resolve outstanding legal content and authority questions as applicable.

The API-backed read path remains dark until these are accepted. Route cutover additionally requires a separate explicit Owner authorization and deployment authorization. This document is not that authorization.

## 8. Change-control

- PR #279 remains draft and unmerged.
- A3.5 work is isolated in a separate draft PR.
- No merge, deployment, production migration, public publication, route replacement, static content edit, approval activation, signing, role grant or production configuration change is authorized.
- Production/Plesk/migration operations remain with the Owner.
