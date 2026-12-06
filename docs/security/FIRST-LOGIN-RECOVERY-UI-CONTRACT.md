# ARNA first-login recovery UI contract

## Status

Implementation branch: `feat/admin-controlled-bulk-password-recovery-first-login-2026-12-06`

The App consumes the API's administrator-controlled, one-time recovery-token flow. The administrator previews all active accounts (up to 250 per batch), approves the exact target set using a verified email/SMS OTP plus current password, and separately verifies each recipient before delivering the token. The App must not auto-send account recovery credentials.

## User experience

- Recovery screen accepts the account email, administrator-issued token, new password and confirmation.
- Password policy is minimum 12 characters; do not prefill or suggest a common password.
- After recovery, user signs in normally.
- When API identity state indicates onboarding is required, redirect to a dedicated profile-completion screen before rendering application modules.
- The screen loads current profile data, highlights blank required fields, and submits only fields the user has filled.
- Existing populated values are preserved and not overwritten by this first-login form.
- Required fields are driven by the API contract and account type. At minimum, require a supported first-name and father-name component; collect blank bilingual name components, phone and address where applicable.
- After the API confirms completion, refresh the canonical current-user summary and continue to the user's normal authorized landing page.

The account-holder redemption path is `/admin-recovery` (for example, `https://app.maalearna.com.et/admin-recovery`). Phone-number changes are excluded from onboarding and remain subject to the verified identity-change process.

## Security

- Do not persist recovery tokens or passwords in local storage, session storage, analytics, telemetry, or logs.
- Do not expose the one-time token again after leaving the administrator distribution screen.
- Frontend route guards are UX only; API middleware remains authoritative.
- Do not infer missing personal details or change role, permission, tenant, shareholder, employee or governance data.
- Keep all five build targets intact, including Finance.

## Acceptance gates

Test recovery-token validation errors, expiry and reuse; onboarding redirect; direct-route blocking; partial and complete profile submission; preservation of populated fields; session restoration; bilingual labels; and workspace, portal, admin, Finance and public builds.
