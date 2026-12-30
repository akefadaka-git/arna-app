# ARNA Shareholder App A3.2 — Lifecycle and Communication Contract

**Status:** implementation contract; accepted exact-SHA integration evidence is recorded in [ARNA_SHAREHOLDER_APP_API_SHA_PAIR.json](./ARNA_SHAREHOLDER_APP_API_SHA_PAIR.json).
**Historical App baseline:** `34b0e7ba13eabe545aed52e5a329b7c0ba863d5e` (original A3.2 contract baseline; not the current release candidate).
**Accepted App mainline SHA:** `808c8babf2035ad5e64d723b809a123c54e56904` (merged PR #289).
**Accepted paired API SHA:** `81e31ad9c15c22a5b0bed3cbd5d4c5293e0bfbb5` (API mainline).
**Paired API contract:** [ARNA-SHAREHOLDER-A3.2-LIFECYCLE-INTEGRATION-CONTRACT](https://github.com/akefadaka-git/arna-api/blob/81e31ad9c15c22a5b0bed3cbd5d4c5293e0bfbb5/docs/shareholder/ARNA-SHAREHOLDER-A3.2-LIFECYCLE-INTEGRATION-CONTRACT.md)

## Product scope

Extend the existing Workspace Shareholder Register, registration form, profile detail/edit flow and Portal self-service surfaces. Do not create a competing shareholder identity store or duplicate Finance/Governance records.

## Registration and profile

- Keep the existing tenant-scoped Shareholder API authoritative.
- Present a guided, bilingual, type-aware registration flow for the six supported shareholder types.
- Use the server-issued shareholder number as the permanent identifier; never generate one in the browser.
- Replace raw user/representative numeric ID inputs with a searchable, tenant-scoped account picker only when the API exposes a permission-gated directory endpoint. The selected tenant is never client-controlled.
- Edit only fields accepted by the API. Keep shareholder type and shareholder number read-only.
- Display validation errors by field, duplicate link errors, forbidden responses, stale/conflict responses, network failures, and a final saved summary.
- Keep identity, holdings, certificates, statutory evidence, dividends, governance participation and audit history in separate sections backed by their own domain APIs.
- Do not add KYC fields (national ID, passport, TIN, date of birth, gender, photo, bank details or similar) before the D12 field/access/retention policy is approved.

## Cross-domain communication

- Reuse the existing Notifications Center, notification store and Communication Hub.
- Render shareholder, Governance, Finance and Administration notifications with localized labels and safe deep links.
- A notification is a signal to open the owning domain; it is not an approval or a source of legal/financial truth.
- Do not compute voting eligibility, dividend entitlements, share balances, tax or payment amounts in the App.
- Show clear loading, empty, error, forbidden, stale-version, retry and success states.
- Respect the backend's tenant scoping and permission decisions; route guards are UX only.

## Acceptance

- Component tests cover create/edit modes, individual/legal-entity validation, immutable fields, representative selection, API errors, successful registration, and conflict handling.
- Browser tests cover keyboard navigation, responsive layouts, accessibility labels, and the full registration-to-detail-to-edit journey.
- Integration tests prove notification deep links resolve to the correct shareholder detail and that unauthorized recipients never see restricted data.
- Exact App SHA and paired API SHA are recorded together. No deployment or production data change is included.
