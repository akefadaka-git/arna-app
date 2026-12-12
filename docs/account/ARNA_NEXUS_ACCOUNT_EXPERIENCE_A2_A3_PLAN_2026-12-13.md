# ARNA NEXUS Account Experience — A2 Reconciliation and A3 Plan

Date: 2026-12-13
Status: A2 source reconciliation complete; A3 work packages defined; implementation not yet started.
Authority: `akefadaka-git/arna-app` and companion `akefadaka-git/arna-api`.
Scope: Workspace, Shareholders Portal, Administration, Finance, and public corporate website. This is an account experience, not a new identity provider.

## 1. Exact-SHA baseline

| Repository | Branch | Exact baseline |
|---|---|---|
| arna-app | main | `229e397e8a82814d8198c9226108b90e66b159ab` |
| arna-api | main | `57e8e16192fd1fa925ed94c3f0add1ac18b442fc` |

App branch created from the exact App baseline: `feat/account-nexus-a3-2026-12-13`.
API branch created from the exact API baseline: `feat/account-nexus-a3-api-2026-12-13`.

No main branch was changed. No merge, release, deployment, or production data operation is authorized.

## 2. Application topology and current implementation

The App repository is one Vue/TypeScript codebase with five independent static build targets: workspace, portal, admin, finance, public. `package.json` defines `build:all` and the five individual builds. The four authenticated layouts share `src/features/account/AccountCenterView.vue`; public uses a separate public-site layout.

Current account components:
- `src/layouts/AppShell/UserMenu/UserMenu.vue` — reusable dropdown, consumer-supplied actions, optional permission filtering (UX only), accessible trigger and controlled dropdown.
- `src/router/shell-labels.ts` — locale-aware action definitions; actual `getArnaUserMenuItems` returns Profile, Preferences, Security, Sign out.
- `src/features/account/AccountCenterView.vue` — three tabs: profile, preferences, security.
- `src/features/account/api.ts` — profile, preferences, password and session client.
- `tests/account-center-contract.test.mjs` — route, menu, API contract and six-character password assertions.

Four authenticated layouts route profile/preferences/security to `/account?tab=...` and route logout through the auth service. Account routes are present in Workspace, Portal, Admin and Finance. Public website correctly has a separate header and no authenticated account center.

Documentation drift exists: UserMenu.vue and shell-labels.ts contain historical comments that still describe logout-only arrays, while current source and tests implement four actions. Correct documentation during the bounded refactor; do not change runtime behavior solely to satisfy stale comments.

## 3. Existing account capability matrix

| Capability | App frontend | API/backend evidence | A2 result |
|---|---|---|---|
| Read profile | Implemented | Authenticated GET /api/profile | Present |
| Update bilingual names/address | Implemented | AccountProfileController PATCH /api/profile; allowlisted fields only | Present |
| Change email/login identifier | Not in profile form | Separate identity-change challenge/verify/update routes | Backend path exists; frontend workflow absent here |
| Phone verification | Not in account center | PhoneVerificationController request/confirm routes | Backend path exists; frontend workflow absent here |
| Preferences | Density, email/push toggles, dashboard overview/calendar | Per-user user_preferences JSON; strict allowed keys | Present; notification delivery effect not established by preference storage |
| Password change | Implemented, show/hide, min length 6 | Current-password check; min:6; revokes all user sessions/tokens; database-session safety checks | Present |
| Session list/revoke | Implemented | AuthController device-session methods and session service | Present; full UI detail and current-session behavior need browser/API tests |
| MFA | No Account Center UI confirmed | TOTP enroll/confirm/disable endpoints exist | Backend surface exists; enrollment/status/recovery UI gap |
| Security activity | No dedicated account activity view confirmed | Security event service exists; user-facing account activity API not confirmed | Gap |
| Avatar upload | Initial-based fallback only | No account avatar endpoint or storage contract found in audited paths | Gap |
| Social profile URLs | No personal social-profile fields in AccountProfile | No account social-profile API/model found in audited paths | Gap |
| Connected social accounts (OAuth) | Not found | Code search found no social-provider OAuth flow; services config only surfaced Slack bot token | Gap; do not treat Slack bot credential as user OAuth |
| Share content | No shared account-level share action confirmed | Existing public file-share capability is a separate secure file-sharing domain | Partial adjacent capability; general Web Share integration absent |
| Corporate social links | Not in public header | CMS public footer supports show_social and up to 12 social_links; HTTPS-only validation and tests | Existing public-site capability; not user social-account connection |

### Key source evidence

App:
- `src/features/account/api.ts` — profile, preferences, password and session client methods.
- `src/features/account/AccountCenterView.vue` — editable fields, save handlers, password visibility and session revoke controls.
- `src/layouts/AppShell/UserMenu/UserMenu.vue` — menu contract and permission filter.
- `src/router/shell-labels.ts` — four current action identifiers.
- `src/layouts/PublicSiteFooter.vue` and `src/layouts/PublicSiteLayout.vue` — CMS-configured social footer links.
- `src/features/public-site/api.ts` — `footer.show_social` and `footer.social_links` shape.
- `tests/account-center-contract.test.mjs` — account route/action and min-six assertions.

API:
- `routes/api.php` — authenticated profile/preferences/password/session, identity-change, MFA and phone-verification routes.
- `app/Http/Controllers/Account/AccountProfileController.php` — strict allowlist for personal name/address; email is not editable through profile patch.
- `app/Http/Controllers/Account/AccountPreferencesController.php` — user-scoped preference persistence with allowlisted density/notifications/dashboard keys.
- `app/Http/Controllers/Auth/AccountPasswordController.php` — current-password validation, min-six, revocation of all sessions/tokens.
- `tests/Feature/AccountProfilePreferencesSecurityTest.php` — profile allowlist, per-user preference isolation, six-character password acceptance and session/token revocation.
- `app/Http/Controllers/CorporateSiteLayoutController.php` — CMS layout schema, social_links maximum 12, HTTPS destination validation.
- `tests/Feature/CorporateSiteLayoutTest.php` — public social link serialization and rejects non-HTTPS destinations.

## 4. Five-surface comparison

| Surface | Current behavior | Required target |
|---|---|---|
| Workspace | Shared four-action account menu and account center | Full personal account and security center |
| Shareholders Portal | Same account center; shareholder business data remains separate | Same personal account with shareholder-safe contextual identity |
| Administration | Shared self-service account center; admin operations remain elsewhere | Strong role/context display; no privilege elevation through profile |
| Finance | Shared account center via Finance layout | Same identity/security parity; no financial data leakage into dropdown |
| Public website | Separate public header/footer; no authenticated account controls | Official corporate social channels and content-share affordances only |

## 5. Social and sharing architecture decisions

Keep these distinct bounded capabilities:

1. **Official corporate social links** — organization-owned Facebook, Instagram, YouTube, Telegram, LinkedIn, TikTok and other approved public channels. Continue to use the existing CMS `footer.show_social` and `footer.social_links` configuration; improve presentation/validation and add optional header placement only if approved. Never hardcode unconfirmed account URLs.
2. **User social-profile links** — optional URLs owned by the user, separately visible as private/public according to explicit consent. These are links, not connected identities; HTTPS-only, platform allowlist or safe URL validation, ownership confirmation, visibility controls, and server authorization are required.
3. **Connected social accounts** — OAuth authorization only when a provider has a supported official API, approved scopes, verified redirect URIs, encrypted token storage, revocation/disconnect, provider terms compliance and audit events. Never request or store social passwords. No OAuth integration is established by this A2 audit.
4. **Content sharing** — share only content the caller is authorized to disclose. Provide native Web Share API where available and copy-link fallback. Use existing secure file-share capability for protected files; public URLs, expiring capability links, password protection, revocation and download permissions must remain server-governed. Never share private shareholder, HR, finance, governance or identity data by default.

Do not place personal social links or OAuth tokens in the global account dropdown. The dropdown may expose a compact “Social accounts & sharing” destination; detailed controls belong in a dedicated settings section.

## 6. Findings and risks

- **A2-01 (P0):** Current profile omits avatar, contact verification status, role/tenant context and account completeness from the dedicated account center. API already has separate identity-change and phone-verification workflows; integrate those rather than bypassing them.
- **A2-02 (P0):** MFA endpoints exist but the account center has no confirmed enrollment/status/disable/recovery UX. Backend endpoint presence is not proof of end-to-end MFA readiness.
- **A2-03 (P0):** Session view and revocation exist, but add clear device/session metadata, revoke-other/all-other sessions, confirmation and audit feedback only after API contract verification.
- **A2-04 (P1):** Preference toggles persist but delivery behavior is not proven by the preference controller. Do not label push notifications “enabled” unless a delivery/registration path is verified.
- **A2-05 (P1):** CMS-managed official social links already exist on public footer, but the default is hidden and there is no provider connection workflow. Preserve CMS publication approval and safe HTTPS validation.
- **A2-06 (P1):** General content sharing is absent from account surfaces. Existing secure file shares are separate and must not be weakened or replaced by client-only sharing.
- **A2-07 (P1):** Stale source comments misdescribe current menu arrays and must be corrected.
- **A2-08 (P0):** Draft App PR #171 adds recovery/onboarding UI but its recovery UI enforces a 12-character minimum, while current API and accepted App test contract enforce minimum 6. Do not cherry-pick or integrate that PR without resolving this contract mismatch. User-approved minimum is 6; backend policy and tests remain authoritative.
- **A2-09 (P0):** Existing App contract tests verify source patterns, not complete browser accessibility, actual API integration, cross-tenant isolation or provider OAuth security. Add runtime tests.

## 7. A3 sequential work packages

Implementation order is dependency-gated. Each package receives its own exact-SHA evidence and must pass before the next package starts.

### A3.0 — Foundation and contract freeze
- Reconcile AccountCenter, UserMenu, all four authenticated layouts, all five build targets, API route/controller/test contracts and PR #171.
- Correct stale comments and freeze route, data, locale, permission and event contracts.
- Deliver account-state diagram, field ownership matrix, API matrix and threat model.
- Gate: A3.0 spec approval; no runtime changes to main.

### A3.1 — Identity overview and profile
- Premium identity summary: avatar fallback, bilingual name, verified email/phone state, role and active tenant context.
- Editable personal fields remain separate from protected login identifiers.
- Avatar upload only after API storage, MIME/size validation, image processing, authorization and deletion semantics are agreed.
- Integrate identity-change and phone-verification endpoints through explicit step-up.
- Gate: profile CRUD, upload security, verified contact and tenant-isolation tests.

### A3.2 — Account dropdown and cross-app parity
- Shared compact account summary and stable actions across Workspace, Portal, Admin, Finance.
- Add account/social settings destination; keep dropdown short and accessible.
- Correct stale docs and maintain PublicSiteHeader isolation.
- Gate: all four authenticated shell browser tests and five builds.

### A3.3 — Security center and sessions
- MFA TOTP enrollment/status/disable with step-up, recovery codes or approved recovery strategy.
- Device/session inventory, revoke one, revoke other sessions, confirmation and audit.
- Security activity timeline based only on safe user-visible events.
- Gate: backend feature tests, browser flows, replay/expiry/rate-limit tests and session invalidation verification.

### A3.4 — Preferences and notifications
- Account-level language, theme, calendar, density, dashboard and notification preferences.
- Connect toggles only to real email/push delivery registration and delivery status.
- Gate: persistence, per-user isolation, locale and notification delivery tests.

### A3.5 — Social identity and corporate channels
- Corporate social-link CMS polish: provider labels/icons, open-in-new-tab safety, URL validation, visibility, Amharic/English labels and published/draft distinction.
- User social-profile links with per-link visibility and verification/ownership checks.
- Connected accounts OAuth only for approved providers; token vault, scopes, state/nonce, PKCE where supported, callback validation, disconnect and token revocation.
- Gate: SSRF/open-redirect prevention, XSS, CSRF/state replay, token secrecy, provider sandbox tests and public CMS approval lifecycle.

### A3.6 — Share framework
- Reusable ShareAction for permitted public content and user-selected authorized content.
- Web Share API plus copy-link fallback; platform-specific deep links only when supported.
- Existing secure file-share backend remains authoritative for private files.
- Gate: authorization matrix, expiry/revocation, link leakage, cross-tenant denial and mobile/desktop browser tests.

### A3.7 — Five-build release candidate and A4
- Full regression across Workspace, Portal, Admin, Finance and Public.
- Type-check, contract tests, browser tests, accessibility axe checks, visual/responsive checks, API feature tests and security review.
- Capture exact commit SHA, workflow IDs, job logs, skipped-step classifications and test summaries.
- No merge or production deployment without separate authorization.

## 8. Global acceptance gates

- Five builds: Workspace, Portal, Admin, Finance, Public.
- Amharic and English, light and dark themes, desktop/tablet/mobile.
- WCAG 2.2 AA target; keyboard-only and screen-reader checks.
- Backend authorization is authoritative; frontend permission filtering is UX only.
- Tenant isolation and least privilege for every profile/social/share endpoint.
- No secrets, OAuth tokens, recovery tokens or passwords in browser storage, logs, analytics or client bundles.
- No unconfirmed corporate social URLs or unapproved provider integrations.
- No sharing of private data without explicit authorization and user confirmation.
- Every work package tested against its exact head SHA.
- Merge/deploy remain separate approval gates.

## 9. Current state

A2 source reconciliation: complete for the audited account, shell, public social-link and API files listed above.
A3 architecture/work packages: defined.
A3 implementation: not started.
Merge: not authorized.
Production deployment: not authorized.
