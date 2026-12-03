# ARNA Proxy Management — A1 UX and Workflow Specification & Freeze

- **Document:** ARNA-PROXY-A1-SPEC-FREEZE
- **Version:** 1.0.0
- **Date:** 2026-12-03
- **Status:** FROZEN — implementation scope and acceptance criteria
- **Repository:** `akefadaka-git/arna-app`
- **Existing branch:** `feat/proxy-management-a3`
- **App baseline inspected:** `85b8420e4326ab1ea8d7071928373cb0c6ab8758`
- **API main inspected:** `c7a18780f4844e90cc4a4ec7c76dc453e777c99f`
- **Delivery boundary:** App-only. No API repository edits, API contract changes, migrations, database writes, production deployment, or merge.

## 1. Purpose

Deliver a complete, comprehensible, Amharic-first proxy authorization experience from shareholder draft creation through preview, submission, verification, independent review, final decision, notification, dashboard tracking, and authorized evidence/history access.

The work extends the existing proxy feature. It does not create a second proxy subsystem or change the authoritative API lifecycle.

## 2. Existing system and A2 read-only reconciliation

### 2.1 Existing App surfaces

- Shareholder route segment: `my/proxies`, route name `portal-my-proxies`, wrapper `MyProxyAuthorizationsPage.vue`.
- Governance route segment: `governance/proxies`, route name `governance-proxy-authorizations`, shared `ProxyAuthorizationView.vue` with `reviewMode=true`.
- The shared view currently contains the draft form, loaded-record register and filters, selected authorization detail, evidence upload/download, reviewer controls, meeting assignment, election eligibility/entitlement, and audit history.
- Generic notification center and notification bell already exist.
- Generic workspace dashboard exists but is not a shareholder proxy dashboard or proxy governance operations dashboard.

### 2.2 Existing API contract (read-only inspection)

API main at `c7a18780f4844e90cc4a4ec7c76dc453e777c99f` provides:
- `GET /api/governance/proxy-authorizations/mine` and `GET /api/governance/proxy-authorizations` (both capped at 100 records).
- Detail, create, draft update, document attach/remove/download, submit, identity verification, document verification, review, approve/reject, suspend/revoke, meeting assignment, representative shareholder search, election eligibility and entitlement operations.
- Proxy detail contains reference, lifecycle state, submitted timestamp, decision reason, documents and event history.
- API validates exact appointment scope and keeps meeting attendance separate from election voting.
- API proxy lifecycle already publishes bilingual notification events for draft creation, submission, verification outcomes, review/correction, final decision, suspension/revocation and meeting assignment through the central notification service.
- Existing central notification endpoints support inbox pagination, unread count, mark-read and mark-all-read. The App adapter and notification center exist; `portal-my-proxies` is in the allowed notification list-route set.
- The API does not expose a dedicated proxy dashboard aggregate, server-side register pagination/search/filtering, immutable-version endpoint, official decision-PDF endpoint, or a separate document-preview endpoint in the inspected contract.

### 2.3 Consequences for this App-only scope

- Use existing endpoints and returned fields only.
- Dashboard metrics are explicitly calculated from the records returned by the API and must be labelled as counts for loaded records; never present a capped 100-record sample as an authoritative lifetime total.
- Search/filter completeness remains limited by the API's 100-record cap. Do not imply server-side pagination or complete historical coverage.
- Preview is a client-side read-only representation of the current draft; it is not a legally signed or approved instrument.
- Submission receipt and decision notice use the API-returned reference/status/timestamps/reason/events. A print-friendly view may use browser print; do not claim a server-issued official PDF or cryptographic signature.
- Document preview, if possible, must use the existing tenant-authorized private download endpoint and supported MIME types. If browser-safe preview is not possible, retain secure download and state the limitation.
- Notification UI consumes the existing central inbox. Do not invent new event keys or change backend notification publishing.
- Any requirement that needs a new API field, endpoint, permission, migration, or backend transition is a documented blocker/out-of-scope item, not an App-side simulation.

## 3. User journeys

### 3.1 Shareholder journey

1. Open My Proxy Authorizations; resolve the authenticated shareholder identity.
2. Create a new draft; principal shareholder identity is derived from the authenticated shareholder context and is not freely editable.
3. Complete representative, exact appointment, authority, permitted activity, validity, restrictions and supporting evidence.
4. Save and resume a draft; clearly indicate that a draft grants no authority.
5. Review validation results and open a read-only preview.
6. Confirm an explicit declaration and submit.
7. Receive a submission receipt with reference, submitted time and current state.
8. Track progress and action-required items from the shareholder dashboard.
9. Receive and open correction, verification, review, decision, suspension, revocation and meeting-assignment notifications.
10. Inspect current detail, submitted evidence metadata, available decision information and audit history.

### 3.2 Governance journey

1. Open the governance proxy workspace.
2. See operational queue groupings: submitted/verification pending, correction resubmitted, reviewed/awaiting decision, approved, rejected, suspended, revoked and expiring/expired where the returned data supports it.
3. Open a record and inspect the exact submitted data and evidence.
4. Complete identity/document verification using existing authorized actions.
5. Complete review or request correction with a mandatory reason.
6. An authorized decision-maker approves or rejects with a mandatory reason.
7. Inspect the decision outcome and audit history; use suspend/revoke only where currently authorized and state-eligible.
8. Monitor workload and exceptions through the governance dashboard, with counts explicitly scoped to loaded API records.

## 4. Frozen functional scope: A3.16–A3.25

### A3.16 — Guided shareholder form, validation and draft recovery
- Reorganize the existing form into clear steps/sections: principal, representative, appointment, authority, validity, evidence.
- Keep principal shareholder identity read-only and sourced from authenticated shareholder context.
- Add client-side required-field, date-range, appointment/activity consistency, representative selection, and evidence completeness feedback matching existing API validation.
- Preserve existing create/update/upload endpoints and existing lifecycle rules.
- Provide a clear save-draft and resume-draft experience; do not imply autosave unless it is actually persisted and tested.
- No new identity data exposure; no identity-number display in list/search/notifications.

**Acceptance:** valid existing payloads still submit to the existing API; invalid/missing fields are identified accessibly before request; no draft can be mistaken for approved authority; reload/reopen retrieves server-persisted draft; no API contract change.

### A3.17 — Read-only preview and declaration
- Add a dedicated preview step before submission.
- Display principal, representative, exact appointment, authority, permitted activity, restrictions, validity and attached evidence metadata.
- Provide Edit and Continue-to-confirm actions.
- Require explicit declaration confirmation before invoking the existing submit endpoint.
- Clearly label preview as not submitted and not approved.

**Acceptance:** preview does not mutate server state; displayed values match the draft; user can return to edit; submit is impossible until declaration is affirmatively checked; no custom legal wording beyond approved neutral factual declaration.

### A3.18 — Submission receipt and version-aware presentation
- After successful submit, show the returned reference, submitted timestamp, state and next expected step.
- Provide a print-friendly receipt using returned server values.
- Refresh detail from the API after submission.
- Preserve existing server audit events and submitted status; do not simulate immutable version identifiers or claim a new version API exists.

**Acceptance:** receipt only appears after successful API response; errors remain recoverable; receipt values match refreshed detail; print view does not add unsupported legal certification.

### A3.19 — Shareholder proxy dashboard
- Add dashboard summary for drafts, submitted/under review, correction required, approved, rejected, suspended, revoked and expired.
- Add action-required panel, recent applications, upcoming appointment context when available, notification shortcut and history shortcut.
- Reuse `listMyProxyAuthorizations` and detail endpoints.
- Clearly label aggregates as based on loaded records (API returns at most 100); do not call them complete lifetime totals.
- Retain shareholder identity resolution and tenant ownership boundary.

**Acceptance:** dashboard never loads another shareholder's records; every card count reconciles with the loaded set; empty/loading/error states are accessible; every record link opens the correct detail.

### A3.20 — Governance verification and correction work queues
- Improve reviewer workspace into explicit queue sections for verification, correction resubmission, review, and decision.
- Show state, verification statuses, appointment scope, submission date and age where supported.
- Keep identity verification, document verification, review and decision as distinct actions.
- Require reasons where the existing API requires them.
- Keep all actions state-gated and permission-aware.

**Acceptance:** no unauthorized action is exposed or executable; queue membership is derived from server-returned lifecycle state; actions refresh the selected detail and register; no new state transition is invented.

### A3.21 — Decision summary and shareholder notice
- Provide clear approved/rejected outcome presentation using server status, decision reason, timestamps and audit event data.
- Provide a print-friendly decision summary for the shareholder and authorized reviewer.
- Display correction, suspension and revocation reasons where returned by the API.
- Do not create a fake seal, signature, official certificate, or claim that a print view is a legally issued document.

**Acceptance:** notice is unavailable until server status supports it; no fabricated reason/date; print layout is bilingual and privacy-conscious; rejection and correction reasons remain visible to the authorized shareholder.

### A3.22 — Proxy notification experience
- Integrate proxy notification deep-links with the existing notification center and allow-listed `portal-my-proxies` route.
- Verify bilingual title/body presentation, unread count, mark-read, mark-all-read, pagination and safe resource routing.
- Cover the existing backend event keys for created, submitted, verification, review/correction, decision, suspension/revocation and meeting assignment.
- Keep notification delivery status distinct from authorization lifecycle success.

**Acceptance:** clicking a proxy notification opens the shareholder proxy route safely; mark-read updates unread count; unsupported route names never navigate; no identity numbers or private document content appear in notifications; App code does not invent delivery success.

### A3.23 — Governance proxy operations dashboard
- Add summary cards and work queues for verification pending, correction pending, awaiting decision, approved, rejected, suspended/revoked and expiry attention where supported.
- Add filter shortcuts to the existing reviewer register.
- Show loaded-record scope/cap explicitly.
- Respect `governance.proxy.view` and action-specific backend authorization.

**Acceptance:** dashboard only appears to authorized governance users; metrics reconcile with loaded register data; no cross-tenant or unauthorized record details; no server-side completeness claim.

### A3.24 — Secure evidence preview and evidence handling
- Add in-app preview only for browser-safe PDF and image MIME types using the existing private authorized download endpoint.
- Preserve download fallback for unsupported MIME types.
- Revoke object URLs on close/unmount; do not persist blobs in local storage or logs.
- Keep evidence access tenant/record authorization controlled by the server.
- Do not display identity document contents in dashboards or notifications.

**Acceptance:** only authorized record viewers can retrieve evidence; preview supports PDF/JPEG/PNG only where browser behavior is reliable; unsupported or failed preview gives a secure download/error fallback; object URLs are cleaned up; no API change.

### A3.25 — End-to-end regression and release evidence
- Add focused component/contract/browser coverage for shareholder create→draft→preview→confirm→submit→receipt→track, correction/resubmission, reviewer verification/review/decision, notification routing/read state, dashboards, evidence preview and privacy.
- Verify Amharic and English, mobile/tablet/desktop, keyboard and screen-reader states, loading/empty/error states and theme compatibility.
- Run existing dependency audit, type-check, all four builds, proxy contracts, browser/accessibility suites and artifact inspection against the exact candidate SHA.

**Acceptance:** all required checks pass on the exact candidate SHA; complete logs and artifacts inspected; ZIP integrity and published SHA-256 digests verified; screenshots reviewed; no API changes, merge, deployment, migration or seeding.

## 5. Lifecycle and authority invariants

- Server/API state is authoritative; client UI never grants authority.
- Lifecycle states remain: draft, submitted, correction_requested, reviewed, approved, rejected, suspended, revoked, expired.
- Shareholder cannot approve their own authorization.
- Identity verification, document verification, independent review and final decision remain separate responsibilities.
- Approval/rejection, correction, suspension and revocation reasons are mandatory wherever required by the current API.
- A proxy appointment targets one exact General Assembly meeting or one exact election.
- Meeting attendance and election voting are separate appointment scopes and permitted activities.
- Election eligibility/entitlement is not ballot activation. No ballot casting, candidate selection, ballot submission or voting subsystem work is included.
- No automatic grants, inferred authority, invented legal deadlines, proxy-count limits, or unverified legal rules.
- Identity numbers, KYC values, private contact details and document contents are excluded from search results, dashboard summaries and notifications.

## 6. Non-functional and UX requirements

- Amharic-first with complete English parity for all new content.
- Mobile-first responsive behavior; preserve tablet and desktop usability.
- WCAG 2.2 AA-oriented keyboard navigation, focus management, labels, error associations, status announcements and contrast.
- Reuse ARNA shared design tokens, form controls, modal/drawer primitives, notification center and routing conventions.
- Explicit loading, empty, no-result, validation, success and recoverable error states.
- Avoid duplicate API requests and stale selected-record detail after mutations.
- No secrets, private evidence, identity values or notification payloads in console logs or analytics.

## 7. Delivery sequence and gates

1. **A1 — complete:** this specification and scope freeze.
2. **A2 — read-only reconciliation:** compare current App branch with API main contracts; verify route permissions, notification action routing, file download MIME/authorization behavior and all referenced UI primitives. Do not modify API.
3. **A3 — implementation:** deliver A3.16 through A3.24 as separate bounded App-only increments on the existing `feat/proxy-management-a3` branch. Each increment receives focused tests before proceeding.
4. **A4 — exact-SHA verification:** A3.25 regression, full logs, artifacts, digest checks and visual review.
5. **A5 — deployment:** separate explicit owner authorization only. Not part of this freeze.

## 8. Explicit exclusions

- Any change to `arna-api`, API routes/controllers/resources, notification event publishing, permissions, database schema, migrations, seeders or production data.
- Server-side pagination/search/filtering or new aggregate endpoints.
- Official PDF issuance, digital signatures, legal seals or new legal declarations requiring corporate/legal approval.
- Ballot activation, ballot casting, candidate selection or election voting operations.
- Merge to `main`, release, deployment, Plesk configuration, production mutation or data migration.

## 9. Freeze rule

This document freezes the App-only scope and acceptance criteria for A3.16–A3.25. Implementation may proceed within this scope on the existing feature branch. Any requirement that cannot be fulfilled using current API contracts must be recorded as a blocker and left unimplemented; do not silently expand scope or modify the API.

**A1 disposition: APPROVED / FROZEN.**
