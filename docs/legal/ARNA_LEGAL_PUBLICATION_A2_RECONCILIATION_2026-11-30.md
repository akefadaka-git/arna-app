# ARNA Legal Publication — A2 Source and Approval Reconciliation

- **Date:** 2026-11-30
- **Phase:** A2 — read-only source reconciliation record
- **Application baseline assessed:** `main` (legal-content blob before status update: `a359571e0fd5c6ea9c396d7893b619a10d977e1a`)
- **Scope:** Public Legal Center's eight policy/notice documents and Maale Arna constitutional source records
- **Owner direction:** The Company Owner confirms that the eight Legal Center documents have received shareholder and legal approval. This confirmation is treated as the current approval-status instruction for the application metadata.

## 1. Legal Center document set

The App contains eight static legal documents in `src/router/legal-content.ts`:

1. `terms` — የአጠቃቀም ውሎች
2. `privacy` — የግላዊነትና የውሂብ ጥበቃ ፖሊሲ
3. `cookies` — የኩኪ እና የቴክኖሎጂ አጠቃቀም ማሳወቂያ
4. `security` — የመረጃ ደህንነት ማሳወቂያ
5. `electronic-records` — የኤሌክትሮኒክ መዝገብ ፖሊሲ
6. `intellectual-property` — የኢንተሌክቹዋል ንብረት እና የቅጂ መብት ማሳወቂያ
7. `arna-ai` — የARNA AI አጠቃቀም ማሳወቂያ
8. `legal-notice` — ሕጋዊ ማሳሰቢያ እና የሕጋዊ ጥያቄ ሂደት

The Owner's confirmation authorizes these eight records to be represented as approved in the Legal Center. The implementation changes document-control metadata only. The `sections` and `paragraphs` arrays are preserved byte-for-byte. No legal clause, title, summary, translation, or substantive statement is amended by this A3 work.

Approval dates, effective dates, first-publication dates, last-modified dates, and resolution identifiers remain unset because their exact values have not been supplied in the source material inspected for this reconciliation. The approver field records only the approval bodies confirmed by the Owner: `Shareholders and legal review`. No dates or resolution numbers are inferred.

## 2. Constitutional source inventory

### 2.1 Signed/stamped bylaws scan

- Library file: `maale_arna_bylaws_original_scan.pdf`
- Length: 17 pages
- Visual inspection: pages 1–3 and 15–17
- Visible source characteristics: handwritten signatures and company/official stamps on inspected pages; the final pages contain signature material and an authentication/endorsement page.
- **Document identity:** the title identifies this instrument as the Company's Bylaws (`የመተዳደሪያ ደንብ`). It is not independently established as the Memorandum or Articles of Association.
- **Treatment:** preserve as the signed/stamped bylaws source. Do not relabel it as the Memorandum/Articles or replace it with an editable transcription.

A second PDF, `የማሌ_ዓርና_አክሲዮን_ማኅበር_መተዳደሪያ_ደንብ(1).pdf`, is also 17 pages. Its first two rendered pages visually match the original-scan file. Full-file binary identity has not been established.

### 2.2 Later editable combined document

- Library file: `የማሌ ዓርና አክስዩን ማኅበር መተዳደሪያ ደንብና መመሥረቻ ጽሑፍ.docx`
- Length: 22 pages
- Content: a bylaws section followed by a separate Memorandum of Association section.
- The Memorandum section includes a 54-entry founder list and states an execution date of 16/12/2016 E.C.
- The 17-page bylaws scan contains 29-entry shareholder/signature material and a separate final authentication/endorsement page.

The 29-entry bylaws material and the 54-entry Memorandum founder list are differently labelled records. Their counts are not directly comparable and do not, by themselves, establish a contradiction. The 22-page DOCX may be a combined transcription of two instruments, but its certification, execution status, and relationship to the scanned bylaws source have not been established. Do not merge the two records or publish the DOCX as a certified verbatim source until the document custodian/legal authority confirms the identity and operative status of each instrument.

### 2.3 Repository transcription

The API contains `docs/governance/elections/source-records/MAALE-ARNA-BYLAWS-APPROVED-TEXT-TRANSCRIPTION.md`. It is a text derivative, not the signed original. Its exact clause-level correspondence to the 17-page bylaws scan, the bylaws portion of the 22-page DOCX, and any registered amendments has not been established in this A2 pass. It must not override either source.

## 3. Source-of-truth and publication rules

1. Applicable Ethiopian law and valid registered/operative company instruments remain above application content.
2. Signed/stamped originals and valid amendments/resolutions are preserved as source evidence.
3. Editable DOCX/Markdown/HTML transcriptions are derivatives unless certified against the operative original.
4. Public display formatting may improve; legal wording may not be silently corrected, summarized, translated as authoritative, or amended.
5. A source mismatch is a provenance issue. It does not trigger a new shareholder approval cycle and does not authorize the engineering team to choose the operative version.
6. The eight Legal Center policies/notices are marked approved based on the Owner's explicit confirmation. Their approval metadata must not be conflated with the unresolved provenance of the separate constitutional instruments.
7. Operational conformity remains a separate verification track. In particular, cookie/storage inventory and actual privacy/data-processing behavior must be checked against the deployed system; such checks do not rewrite approved text.

## 4. A3 implementation boundary

Authorized A3 work:
- reflect approved status for the eight Legal Center documents;
- display official approval status consistently in the hub and document viewer;
- preserve the Amharic legal body content exactly;
- improve navigation and document presentation without changing legal meaning;
- add regression tests proving the approved document count and unchanged source paragraphs.

Not authorized by this reconciliation:
- changing any approved legal clause;
- inventing approval/effective/publication dates or resolution references;
- publishing the 22-page DOCX transcription as the canonical signed instrument;
- resolving source conflicts by engineering judgment;
- changing production systems or deploying the website.

## 5. Open evidence items

- Transcribe exact shareholder/General Assembly approval reference(s), dates, and any separate legal review record into document metadata when available.
- Have the authorized document custodian confirm the operative relationship between the 17-page signed/stamped scan and the 22-page editable DOCX, including any registered amendments.
- Reconcile the API Markdown transcription clause-by-clause against the confirmed operative source before publishing constitutional HTML text.
- Verify runtime cookie/storage and privacy claims against the deployed application before claiming operational conformity.

## 6. A2 disposition

**Legal Center eight-document approval state:** Owner-confirmed; safe to reflect in application metadata without changing legal body text.

**Constitutional source transcription:** Partially reconciled; canonical-source mapping remains open due to the 17-page signed scan versus 22-page DOCX signature/provenance discrepancy.

**A3 scope:** Proceed with Legal Center metadata and presentation enhancements. Keep constitutional source publication separate until source provenance is resolved.

**Deployment:** Not authorized by this phase. A4 exact-SHA verification and a separate A5 deployment decision remain mandatory.
