# ARNA NEXUS Account Experience — A3.0 Contract Freeze

Date: 2026-12-13
Status: Contract baseline frozen for implementation planning; no runtime feature code changed by this document.
Authority: ake fadaka-git/arna-app and companion ake fadaka-git/arna-api.
App branch: feat/account-nexus-a3-2026-12-13-r2.
API branch: feat/account-nexus-a3-api-2026-12-13-r2.

## 1. Scope and invariants

This contract governs the authenticated personal account experience in Workspace, Shareholders Portal, Administration and Finance. It does not create a new identity provider and does not replace tenant, role, permission, shareholder, employee, finance or governance domain records.

Hard invariants:
- One signed-in principal and one shared account center; four authenticated shells consume the same menu item IDs and account-summary schema.
- API authorization is authoritative for identity, tenant membership, role, permissions, contact verification, MFA, sessions, social authorization and share permissions. Frontend visibility is not authorization.
- Public corporate website remains outside authenticated account controls.
- Personal profile fields never mutate organization/personnel/shareholder records by implication.
- Login identifiers change only through the existing dedicated challenge/verify/update flow, never through ordinary profile PATCH.
- Password minimum remains six characters; show/hide is supported. Recovery/onboarding UI must not impose a conflicting 12-character minimum.
- No secret, OAuth token, recovery code, TOTP seed or share capability token is stored in browser storage, preferences JSON, profile JSON, analytics or logs.
- No merge or production deployment is authorized by this contract.

## 2. Canonical identity and profile data contract

### 2.1 Identity summary (read model)

The shared account summary is a presentation-safe read model. It may include:
- user_id: opaque stable principal identifier (not editable).
- display_name: locale-aware computed display name.
- first_name_am, father_name_am, grandfather_name_am, first_name_en, father_name_en, grandfather_name_en: editable bilingual personal-name fields already supported by profile API.
- avatar: nullable safe image descriptor; never a raw storage path or permanent private-storage URL.
- email: masked display value by default; read-only in profile editor.
- email_verified_at / email_verified: server-derived verification state, not user-editable.
- phone: masked display value; read-only until dedicated verified-contact workflow.
- phone_verified_at / phone_verified: server-derived verification state.
- active_tenant: safe tenant ID/label for current authenticated context.
- memberships: only tenant IDs/labels and membership status needed for account context.
- role_labels: display-only, server-derived role labels for active tenant; never accepted in profile writes.
- account_status: safe enabled/locked/pending status label.
- locale: current UI locale (am or en) where available.

Never return password hashes, raw MFA secrets, recovery codes, OAuth credentials, internal risk scores, privileged permission maps, unrelated tenant data or private personal attributes in this read model.

### 2.2 Editable profile resource

Existing GET /api/profile is a broad legacy read model returned by AuthController::profile: it includes identity fields, active tenants, roles and permissions. Preserve its compatibility for existing consumers, but do not use it as the dropdown's compact identity summary or expose its permission list in the menu. GET /api/profile remains the current profile read for Account Center. PATCH /api/profile is handled by AccountProfileController and permits only first/father/grandfather names (Amharic and English) and address. Email, phone, user ID, tenant ID, role, membership, permissions and verification timestamps are prohibited in profile PATCH. The dropdown requires a separate minimal, presentation-safe account summary endpoint/read model.

Validation: bounded strings, Unicode-safe input, normalized whitespace, locale-independent storage, reject unknown keys, reject empty patch. Profile update is scoped to authenticated principal. Tests must prove another user and another tenant cannot read or alter the first user's profile.

### 2.3 Ownership matrix

| Data | Authoritative owner | Editable by user |
|---|---|---|
| Personal names/address | Account profile | Yes, allowlisted |
| Login email/username | Identity-change workflow | Only after challenge/verification |
| Phone | Phone verification workflow | Only through challenge/verification |
| Avatar | Account avatar resource | Yes, after upload contract |
| Tenant membership/active tenant | Membership/auth context | No; switch only through authorized context workflow |
| Roles/permissions | RBAC/tenant authorization | No |
| Shareholder/employee/finance identity | Domain systems | No, not via personal profile |
| Contact verification | Verification service | No direct boolean mutation |

## 3. Shared account dropdown — all four authenticated applications

The four authenticated layouts continue to consume one shared UserMenu and one locale-aware menu definition. Current source exposes four stable IDs: profile, preferences, security and logout. Freeze the target as five concise actions, preserving the existing four IDs and adding one social destination:
1. profile — account overview, personal profile, avatar and verified-contact status.
2. preferences — locale, appearance and user-experience preferences.
3. security — password, MFA, sessions and security activity.
4. social — personal social-profile links, connected accounts and privacy/sharing settings.
5. logout — sign out through the existing auth/session service; visually separated as a destructive action.

Do not add a separate account item: the trigger itself is the compact identity summary (avatar/initials + locale-aware display name + active tenant label where safe). Do not add a top-level sharing menu item: sharing is a contextual action on content the user is authorized to disclose, with share-management controls reachable from the Social & Privacy account section where appropriate.

Trigger/menu contract:
- The dropdown consumes the new minimal account-summary read model, not the broad legacy GET /api/profile response (which includes role and permission collections).
- Keyboard-operable trigger with accessible name and expanded state; Escape and outside-click close; focus is restored on close.
- Stable IDs and Amharic/English labels; no shell-specific forks or reordered actions.
- Route targets resolve through shared account route names/IDs.
- Loading/error states are consistent; failed summary fetch falls back to initials and a generic non-sensitive label.
- Workspace, Shareholders Portal, Administration and Finance pass the same parity tests. Public website has no authenticated account trigger/menu.

## 4. Avatar workflow

Avatar is a dedicated resource, not a profile JSON/base64 field.
1. Authenticated user uploads multipart image.
2. Server validates actual signature/MIME, raster allowlist, byte size, dimensions and pixel count; rejects SVG, executable/polyglot content and malformed images.
3. Server decodes/re-encodes canonical format, strips EXIF/GPS metadata, generates bounded variants and stores privately.
4. Server atomically swaps avatar reference; retires old object only after successful commit.
5. Reads use authenticated endpoint or short-lived signed URL; never expose private object keys.
6. User can remove avatar and return to deterministic initials fallback.
7. Audit outcomes without logging file bytes or secrets.

Acceptance: MIME spoofing, oversized dimensions, decompression bombs, cross-user replacement, tenant mismatch, unauthenticated access, metadata stripping, cleanup and fallback tests.

## 5. Verified-contact workflows

Email/login identifier and phone remain separate challenge workflows:
- Start change: recent authentication/step-up; rate limit by principal and destination; opaque challenge ID and expiry; never disclose whether another account owns destination.
- Verify: one-time challenge bound to user + destination + purpose; attempt cap, expiry, replay prevention and invalidation on replacement.
- Commit: update identifier only after verification; re-authenticate for high-risk changes; invalidate relevant sessions/tokens per risk policy; audit and notify old/new channel where supported.
- UI states: verified/unverified, pending masked destination, resend cooldown, expired, invalid attempts, success and recovery/help.
- Verification state is server-derived; UI never sets verified boolean.

Integrate existing identity-change and phone-verification endpoints; do not duplicate. Before implementation, map each transition to actual controller, route, middleware, persistence and tests.

## 6. MFA and session-management UX contract

MFA:
- Display enabled/disabled/pending state without secret material.
- Enrollment is a server-created short-lived pending operation; provisioning secret/QR shown once and never stored in browser storage or logs.
- Only successful TOTP confirmation enables MFA.
- Disable requires step-up/current factor and audit.
- Recovery codes are generated server-side, shown once, stored hashed, single-use; regenerate with step-up and invalidate old set.
- Rate limits, replay-window protection, expiry and brute-force lockout are mandatory.
- Recovery must not become MFA bypass or silently downgrade authentication.

Sessions:
- List only sessions owned by authenticated principal; include opaque session ID, current-session flag, created/last-active timestamps, coarse device/browser label and approximate IP only if privacy policy permits.
- Never return session payloads, raw tokens or bearer credentials.
- Revoke-one and revoke-other-sessions are distinct operations; current-session termination is explicit.
- Cookie-auth mutations require CSRF; step-up where policy requires.
- Show pending/success/failure and audit events; stale rows handled idempotently.

## 7. Social profile and connected-provider contract

Keep three resource classes distinct:
A. Organization-owned official social links remain CMS-managed public-site links with approval/publish lifecycle.
B. User-owned profile URLs are plain links with provider label, URL, visibility (private/public), verification/ownership status and timestamps. Validate HTTPS and approved host policy; no OAuth token.
C. Connected accounts are provider OAuth grants, separate from profile URLs.

OAuth lifecycle:
1. Server issues short-lived authorization transaction bound to user, provider, redirect URI, scopes, state, nonce and PKCE where supported.
2. Browser redirects only to provider's official authorization endpoint; no arbitrary redirect URI.
3. Callback validates transaction, state, nonce, PKCE, exact redirect URI, user binding and issuer/audience where supplied; reject replay/expiry.
4. Server exchanges code server-to-server and encrypts access/refresh tokens; never return tokens to browser.
5. Store provider subject ID, granted scopes, expiry, connection status and safe display metadata.
6. Disconnect revokes provider token where supported, deletes local credentials, invalidates refresh material and audits.
7. Refresh is server-side, bounded and provider-policy compliant.

Provider allowlist is empty until each official API, use case, scopes, terms, redirect registration and sandbox capability are reviewed and approved. Never collect social passwords. Slack bot token is not a user connection.

## 8. Secure content-sharing contract

Web Share API and copy-link are presentation transports only; server authorization remains mandatory.

Share creation identifies typed resource kind + opaque ID, intended audience, expiry, optional password policy and view/download limits. Server must:
- authorize caller against source resource and tenant before creating share;
- allowlist resource types; deny identity, payroll, HR, finance, shareholder, governance and protected records by default;
- create high-entropy opaque capability token, persist only cryptographic hash, enforce expiry/revocation and rate limits;
- bind capability to resource, audience/policy and tenant context;
- return raw capability URL once; never log it or include in analytics;
- provide revoke/list operations to owner/authorized manager and audit access attempts;
- prevent IDOR, enumeration, token replay after expiry/revocation, open redirect and cross-tenant disclosure.

Existing file-share APIs remain canonical for protected files. Generic sharing must delegate to them without weakening authorization. Public approved content may use canonical URLs; private data never becomes public through client-side Web Share.

## 9. Exact-SHA CI and test gates — required before runtime implementation

Each candidate commit is immutable evidence target. A run is valid only when:
- explicit target_sha is passed or PR head SHA is resolved;
- checkout uses that SHA, not moving branch name;
- workflow asserts git rev-parse HEAD equals TARGET_SHA;
- artifact names include repository + exact SHA;
- logs preserve test counts, failure details, skipped-step reasons and checked-out SHA;
- no required job is silently skipped; intentional skips are listed with reason;
- GitHub-hosted free Actions only; no paid runner/service requirement.

App gate (reuse frontend-ci.yml):
- Node 22 + npm ci, type-check, account contract tests, all five builds and build verification.
- Add account menu parity contract for four shells and public-site isolation.
- Browser: keyboard, Escape, focus management, responsive breakpoints, Amharic/English, light/dark, axe WCAG 2.2 AA on Workspace, Portal, Admin and Finance.
- Avatar/contact/MFA/session/social/share browser tests as packages land.
- Retain full frontend CI and high/critical dependency audit.

API gate:
- PHP 8.3, locked Composer install, focused account feature tests, full PHPUnit isolated SQLite suite.
- Disposable MySQL 8.0.32 clean migration regression; no production DB.
- Test auth, user/tenant isolation, validation, rate limits, step-up, expiry, replay, revocation, token secrecy and audit.
- OAuth tests use mocked/sandbox provider fixtures; no real social credentials.
- Sharing tests include cross-tenant denial, owner authorization, expiry, revocation and enumeration resistance.

Cross-repository gate:
- App candidate records companion API SHA and vice versa; integration uses exact SHA pair.
- A4 requires both exact SHAs, workflow IDs, artifacts, full logs, skipped-step review, test summaries and independent security review for OAuth/share.
- A3.0 spec gate is separate from A3 implementation and A4 verification. No feature coding starts until contract docs and target-SHA workflows are committed and verified.
- Merge and deployment require separate user authorization.

## 10. Known pre-implementation blockers

- Draft App PR #171 currently imposes 12-character recovery password minimum, conflicting with six-character contract. Do not integrate until corrected and tested.
- App exact-SHA wrapper pins a historical literal SHA and triggers only on main push; repair to explicit target-SHA dispatch/PR semantics before candidate evidence.
- API exact-SHA workflow accepts dispatch target SHA and asserts checkout, but focused account tests and App/API SHA pairing need to be added.
- Existing MFA endpoints do not prove complete recovery UX.
- Avatar storage, provider allowlist/OAuth lifecycle and generic secure share contract are not implemented.

## 11. Freeze decision and sequence

Frozen: identity summary and data ownership; profile write allowlist; avatar lifecycle; verified-contact state machine; MFA/session requirements; social profile vs OAuth vs corporate CMS distinction; secure-share authorization; exact-SHA CI acceptance.

Sequence: A3.1 identity/avatar/verified contacts → A3.2 dropdown integration/parity → A3.3 MFA/sessions → A3.4 preferences/notifications → A3.5 social profile and approved OAuth providers → A3.6 secure share → A3.7 full A4 candidate verification.

Freeze does not mean implementation is complete. Schema/security changes that violate invariants require a documented amendment and new exact-SHA evidence.
## 4. Avatar workflow

Avatar is a dedicated resource, not a profile JSON/base64 field.
1. Authenticated user uploads multipart image.
2. Server validates actual signature/MIME, raster allowlist, byte size, dimensions and pixel count; rejects SVG, executable/polyglot content and malformed images.
3. Server decodes/re-encodes canonical format, strips EXIF/GPS metadata, generates bounded variants and stores privately.
4. Server atomically swaps avatar reference; retires old object only after successful commit.
5. Reads use authenticated endpoint or short-lived signed URL; never expose private object keys.
6. User can remove avatar and return to deterministic initials fallback.
7. Audit outcomes without logging file bytes or secrets.

Acceptance: MIME spoofing, oversized dimensions, decompression bombs, cross-user replacement, tenant mismatch, unauthenticated access, metadata stripping, cleanup and fallback tests.

## 5. Verified-contact workflows

Email/login identifier and phone remain separate challenge workflows:
- Start change: recent authentication/step-up; rate limit by principal and destination; opaque challenge ID and expiry; never disclose whether another account owns destination.
- Verify: one-time challenge bound to user + destination + purpose; attempt cap, expiry, replay prevention and invalidation on replacement.
- Commit: update identifier only after verification; re-authenticate for high-risk changes; invalidate relevant sessions/tokens per risk policy; audit and notify old/new channel where supported.
- UI states: verified/unverified, pending masked destination, resend cooldown, expired, invalid attempts, success and recovery/help.
- Verification state is server-derived; UI never sets verified boolean.

Integrate existing identity-change and phone-verification endpoints; do not duplicate. Before implementation, map each transition to actual controller, route, middleware, persistence and tests.

## 6. MFA and session-management UX contract

MFA:
- Display enabled/disabled/pending state without secret material.
- Enrollment is a server-created short-lived pending operation; provisioning secret/QR shown once and never stored in browser storage or logs.
- Only successful TOTP confirmation enables MFA.
- Disable requires step-up/current factor and audit.
- Recovery codes are generated server-side, shown once, stored hashed, single-use; regenerate with step-up and invalidate old set.
- Rate limits, replay-window protection, expiry and brute-force lockout are mandatory.
- Recovery must not become MFA bypass or silently downgrade authentication.

Sessions:
- List only sessions owned by authenticated principal; include opaque session ID, current-session flag, created/last-active timestamps, coarse device/browser label and approximate IP only if privacy policy permits.
- Never return session payloads, raw tokens or bearer credentials.
- Revoke-one and revoke-other-sessions are distinct operations; current-session termination is explicit.
- Cookie-auth mutations require CSRF; step-up where policy requires.
- Show pending/success/failure and audit events; stale rows handled idempotently.

## 7. Social profile and connected-provider contract

Keep three resource classes distinct:
A. Organization-owned official social links remain CMS-managed public-site links with approval/publish lifecycle.
B. User-owned profile URLs are plain links with provider label, URL, visibility (private/public), verification/ownership status and timestamps. Validate HTTPS and approved host policy; no OAuth token.
C. Connected accounts are provider OAuth grants, separate from profile URLs.

OAuth lifecycle:
1. Server issues short-lived authorization transaction bound to user, provider, redirect URI, scopes, state, nonce and PKCE where supported.
2. Browser redirects only to provider's official authorization endpoint; no arbitrary redirect URI.
3. Callback validates transaction, state, nonce, PKCE, exact redirect URI, user binding and issuer/audience where supplied; reject replay/expiry.
4. Server exchanges code server-to-server and encrypts access/refresh tokens; never return tokens to browser.
5. Store provider subject ID, granted scopes, expiry, connection status and safe display metadata.
6. Disconnect revokes provider token where supported, deletes local credentials, invalidates refresh material and audits.
7. Refresh is server-side, bounded and provider-policy compliant.

Provider allowlist is empty until each official API, use case, scopes, terms, redirect registration and sandbox capability are reviewed and approved. Never collect social passwords. Slack bot token is not a user connection.

## 8. Secure content-sharing contract

Web Share API and copy-link are presentation transports only; server authorization remains mandatory.

Share creation identifies typed resource kind + opaque ID, intended audience, expiry, optional password policy and view/download limits. Server must:
- authorize caller against source resource and tenant before creating share;
- allowlist resource types; deny identity, payroll, HR, finance, shareholder, governance and protected records by default;
- create high-entropy opaque capability token, persist only cryptographic hash, enforce expiry/revocation and rate limits;
- bind capability to resource, audience/policy and tenant context;
- return raw capability URL once; never log it or include in analytics;
- provide revoke/list operations to owner/authorized manager and audit access attempts;
- prevent IDOR, enumeration, token replay after expiry/revocation, open redirect and cross-tenant disclosure.

Existing file-share APIs remain canonical for protected files. Generic sharing must delegate to them without weakening authorization. Public approved content may use canonical URLs; private data never becomes public through client-side Web Share.

## 9. Exact-SHA CI and test gates — required before runtime implementation

Each candidate commit is immutable evidence target. A run is valid only when:
- explicit target_sha is passed or PR head SHA is resolved;
- checkout uses that SHA, not moving branch name;
- workflow asserts git rev-parse HEAD equals TARGET_SHA;
- artifact names include repository + exact SHA;
- logs preserve test counts, failure details, skipped-step reasons and checked-out SHA;
- no required job is silently skipped; intentional skips are listed with reason;
- GitHub-hosted free Actions only; no paid runner/service requirement.

App gate (reuse frontend-ci.yml):
- Node 22 + npm ci, type-check, account contract tests, all five builds and build verification.
- Add account menu parity contract for four shells and public-site isolation.
- Browser: keyboard, Escape, focus management, responsive breakpoints, Amharic/English, light/dark, axe WCAG 2.2 AA on Workspace, Portal, Admin and Finance.
- Avatar/contact/MFA/session/social/share browser tests as packages land.
- Retain full frontend CI and high/critical dependency audit.

API gate:
- PHP 8.3, locked Composer install, focused account feature tests, full PHPUnit isolated SQLite suite.
- Disposable MySQL 8.0.32 clean migration regression; no production DB.
- Test auth, user/tenant isolation, validation, rate limits, step-up, expiry, replay, revocation, token secrecy and audit.
- OAuth tests use mocked/sandbox provider fixtures; no real social credentials.
- Sharing tests include cross-tenant denial, owner authorization, expiry, revocation and enumeration resistance.

Cross-repository gate:
- App candidate records companion API SHA and vice versa; integration uses exact SHA pair.
- A4 requires both exact SHAs, workflow IDs, artifacts, full logs, skipped-step review, test summaries and independent security review for OAuth/share.
- A3.0 spec gate is separate from A3 implementation and A4 verification. No feature coding starts until contract docs and target-SHA workflows are committed and verified.
- Merge and deployment require separate user authorization.

## 10. Known pre-implementation blockers

- Draft App PR #171 currently imposes 12-character recovery password minimum, conflicting with six-character contract. Do not integrate until corrected and tested.
- App exact-SHA wrapper pins a historical literal SHA and triggers only on main push; repair to explicit target-SHA dispatch/PR semantics before candidate evidence.
- API exact-SHA workflow accepts dispatch target SHA and asserts checkout, but focused account tests and App/API SHA pairing need to be added.
- Existing MFA endpoints do not prove complete recovery UX.
- Avatar storage, provider allowlist/OAuth lifecycle and generic secure share contract are not implemented.

## 11. Freeze decision and sequence

Frozen: identity summary and data ownership; profile write allowlist; avatar lifecycle; verified-contact state machine; MFA/session requirements; social profile vs OAuth vs corporate CMS distinction; secure-share authorization; exact-SHA CI acceptance.

Sequence: A3.1 identity/avatar/verified contacts → A3.2 dropdown integration/parity → A3.3 MFA/sessions → A3.4 preferences/notifications → A3.5 social profile and approved OAuth providers → A3.6 secure share → A3.7 full A4 candidate verification.

Freeze does not mean implementation is complete. Schema/security changes that violate invariants require a documented amendment and new exact-SHA evidence.
