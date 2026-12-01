# ARNA Shareholder App — A3.1 Canonical Contract

**App baseline:** `4f90b4086dc41cc5dda364274a4b78ab83fd827f`  
**API implementation branch:** `feat/a3-shareholder-register-provenance`

The Shareholder App retains the current Workspace and Portal surfaces. The API remains authoritative for statutory-register evidence provenance, verification state, tenant isolation, and decision history.

A3.1's API foundation records the source type, issuer, source reference, optional document-system reference and SHA-256 digest, page reference, source-record date, receipt time, submitting actor, version, verification state, and immutable decisions. Evidence is distinct from the operational shareholder identity and holdings projection.

The App must not expose a verified source as a legal-compliance conclusion, title determination, balance confirmation, or voting-eligibility decision. It must not modify source metadata, infer missing legal facts, or calculate ownership or eligibility client-side.

The first A3.1 App deliverable is this contract. No evidence-management screens or route controls are introduced until API read/write endpoints are implemented, tested and permission-gated. The later UI must reuse existing shareholder navigation, Amharic-first localization, document references from the Documents & Files domain, and standard loading/empty/error/forbidden/stale-version states.

A3.1 does not add any production data changes, upload source bytes into the App, or alter the existing shareholder Portal.
