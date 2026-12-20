# A3.5 bilingual parity and legal-review matrix

**Status: blocked for API cutover.** This matrix is an acceptance control, not a legal opinion or a representation that the documents have been legally approved.

## Source inventory

The frozen static source is `src/router/legal-content.ts`. It contains eight Amharic document records. It does not contain a corresponding English legal-body snapshot for any of the eight records. The UI's English labels are not an English translation of the legal text.

| Stable slug | Amharic source | English legal body | Structural parity | Independent legal review |
|---|---|---|---|---|
| `terms` | Present | Missing | Blocked | Pending evidence |
| `privacy` | Present | Missing | Blocked | Pending evidence |
| `cookies` | Present | Missing | Blocked | Pending evidence |
| `security` | Present | Missing | Blocked | Pending evidence |
| `electronic-records` | Present | Missing | Blocked | Pending evidence |
| `intellectual-property` | Present | Missing | Blocked | Pending evidence |
| `arna-ai` | Present | Missing | Blocked | Pending evidence |
| `legal-notice` | Present | Missing | Blocked | Pending evidence |

## Required acceptance evidence

1. Produce an English legal-body translation for each stable slug, retaining the Amharic source unchanged.
2. Have a qualified bilingual legal reviewer compare meaning, obligations, rights, exceptions, defined terms, and cross-references in both directions. Structural section matching alone is not semantic equivalence.
3. Record reviewer identity/capacity, review date, exact locale content digests, exact version-manifest digest, findings, and disposition in the controlled Legal Content workflow.
4. Resolve every issue against the same immutable version before recording a pass for that locale and legal-review dimension.
5. Verify that both locale snapshots use the same stable section identifiers and ordering, version, publication/effective lifecycle, and related-document set. The application parity validator enforces these structural checks and the shared manifest identity.
6. Do not publish until the API's approval, authority, grant, publication, hash, and tenant-isolation gates independently pass.

## Known content-specific follow-ups

- **Cookies:** reconcile the policy against the deployed cookie, localStorage, sessionStorage, and third-party embed inventory. The source itself says the operational inventory is not yet verified.
- **Privacy:** decide and substantiate retention periods, cross-border transfer arrangements, and named sub-processors before adding operational claims. The source intentionally leaves these unspecified.
- **Legal notice:** its review-notice section describes the material as a foundational corporate draft requiring legal-professional review. That clause must be reconciled with any later approval evidence; do not silently remove it.
- **All eight:** the static source has null approval/effective/first-publication dates. Populate these only from actual corporate source records.

## Cutover rule

The API remains an inactive read foundation and the existing static `/legal` and `/legal/:slug` routes remain authoritative until bilingual semantic review, API security acceptance, and explicit owner cutover authorization are all independently evidenced.
