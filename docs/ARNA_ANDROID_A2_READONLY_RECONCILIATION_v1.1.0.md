# ARNA Android A2 Read-only Repository and Backend Reconciliation

**Document:** ARNA-ANDROID-A2-001  
**Version:** 1.1.0  
**Assessment date:** 12 December 2026  
**Status:** SOURCE RECONCILIATION COMPLETE; A2 TECHNICAL DISPOSITION PARTIAL / NOT VERIFIED-CLOSED  
**Scope:** Read-only reconciliation of canonical ARNA App and API repositories, existing Android proposals, security/session contracts, and the Owner-frozen Android ecosystem preferences.

## 1. Executive disposition

The Owner has frozen the initial Android ecosystem direction:

- Hybrid architecture: specialized, independently installable Android applications sharing a platform foundation.
- Launcher: both ARNA ONE central launcher and direct independent application access.
- AI: one universal ARNA AI capability available centrally and contextually.
- Distribution: public distribution for general applications; private organizational distribution for Admin and Finance.
- Visual direction: futuristic premium enterprise, with shared ARNA identity and light/dark themes.

The canonical repositories remain:

- App/web: `akefadaka-git/arna-app`
- API/backend: `akefadaka-git/arna-api`

The App repository is a Vue 3 / TypeScript browser frontend with five static application builds. It is not the native Android repository. The API remains the authoritative identity, tenant, permission, business-rule and persistence boundary.

A native Android prototype exists only on historical open/draft App PR #49. It is not present on current App `main`. The prototype is a narrow authentication/session shell, not the seven-experience ecosystem now frozen by the Owner. It must not be merged directly because its branch is substantially behind current `main`.

The API has device-scoped Android session capabilities on current `main`, including mobile login context, device-session listing/revocation, current-session refresh/logout and recognized-device PIN support. Existing exact-SHA API verification evidence is successful. This removes the earlier A2 report's principal assumption that device sessions were absent, but does not establish complete Android product integration.

**A2 disposition: PARTIAL / NOT VERIFIED-CLOSED.** Source and repository reconciliation is complete for the inspected scope. Runtime API integration, endpoint-by-endpoint authorization acceptance for all seven Android experiences, native emulator verification on a current baseline, full Commerce/AI contracts, and independent security review remain outstanding.

## 2. Frozen Owner decisions and precedence

The Owner's 12 December 2026 decisions supersede the single-app proposal and pending decision language in the historical A1/A2 documents.

| Decision | Frozen baseline |
|---|---|
| Architecture | Hybrid interconnected modular applications |
| Launcher | ARNA ONE central launcher plus independent app access |
| AI | One universal AI |
| Distribution | Public apps plus private Admin and Finance |
| Visual direction | Futuristic premium enterprise |

The product experiences are:

1. ARNA ONE — central launcher, identity-aware app discovery, universal navigation, search and notifications.
2. ARNA Workspace — employee and operational workflows.
3. ARNA Finance — protected financial operations.
4. ARNA Admin — privileged platform and organization administration.
5. ARNA Shareholders — shareholder self-service.
6. ARNA Commerce — marketplace, orders, supplier/customer and commerce workflows.
7. ARNA AI — universal assistant interface and orchestration.

ARNA ONE is not an authorization authority. The API must authorize every resource and operation. Independent application launch must not bypass authentication, tenant membership, role or domain policy.

Historical A3 owner-decision PR #48 approved the bounded device-scoped authentication/session work and native foundation under its earlier scope. The newly frozen seven-experience architecture expands the product scope; it does not silently authorize all expanded A3 implementation, repository creation, merges, signing, release or deployment.

## 3. Exact repository baselines

Live GitHub refs inspected on 12 December 2026:

| Repository | Default branch | Exact main SHA |
|---|---|---|
| `akefadaka-git/arna-app` | `main` | `131caad170007fb198051986c736f82f85a3c7f6` |
| `akefadaka-git/arna-api` | `main` | `5feb1cea267bc10e6c1a4004a19b566fcc70803e` |

Current-main workflow evidence retrieved:

- App frontend verification on `131caad170007fb198051986c736f82f85a3c7f6`: run [48994755032](https://github.com/akefadaka-git/arna-app/actions/runs/48994755032) — completed successfully.
- API push workflows on `5feb1cea267bc10e6c1a4004a19b566fcc70803e`: ten returned workflow runs completed successfully, including API exact-SHA verification, full PHPUnit, Finance MySQL acceptance, clean-install MySQL, shareholder verification, calendar and Plesk release build. Run [48985971858](https://github.com/akefadaka-git/arna-api/actions/runs/48985971858) is the API exact-SHA verification run; related workflow runs are attached to the same commit.

The GitHub combined-status endpoint returned no individual status entries for these commits; the workflow-run records above are the available evidence. No new build was triggered as part of this read-only A2 assessment.

## 4. Existing Android branches and pull requests

The historical documentation and implementation work was inspected without modifying or merging it.

| PR | Purpose | Current finding |
|---|---|---|
| App #46 | A1 requirements/architecture | Open; documentation-only; one commit ahead and 1,667 behind current App main |
| App #47 | A2 read-only reconciliation | Open; documentation-only; one commit ahead and 1,667 behind current App main |
| App #48 | A3 device-session Owner decision | Open; documentation-only; one commit ahead and 1,667 behind current App main |
| App #49 | Native Android foundation | Open / Draft; 33 commits ahead and 1,667 behind current App main |
| API #100 | Earlier mobile device-session implementation | Historical open/draft branch; 50 commits ahead and 1,987 behind current API main |
| API #206 | Current-main adaptive authentication/device sessions/PIN | Closed; PR description records successful current-main reconciliation and merge |

App PR #46's exact-head frontend workflow [42579660884](https://github.com/akefadaka-git/arna-app/actions/runs/42579660884) succeeded on its historical head. That result does not verify current App main or the new ecosystem scope.

The old A1/A2/Owner-decision PR branches share merge base `76fb67a421b1a54e0529a3479e551a1d1e0c0d0f`, not current App main. They are not safe merge candidates as-is. Preserve them for traceability; do not merge or rewrite them.

### 4.1 Native Android PR #49

PR #49 adds the following paths under `native-android/`:

- Kotlin/Jetpack Compose application shell.
- Gradle build configuration.
- Retrofit/OkHttp API client and repository.
- Device installation identity.
- Android Keystore AES-GCM session storage in a no-backup private file.
- Authentication/MFA form and device-session list/revoke/refresh controls.
- A native Android GitHub Actions workflow.
- Unit and instrumentation tests.

The implementation is a single activity/authentication screen. It is not yet the modular multi-application architecture. Its current UI includes manual tenant-ID entry, generic error messages and limited session controls. It does not implement the ARNA ONE launcher, application registry experience, independent app packages, Finance/Admin separation, Shareholders/Commerce workflows, universal AI, offline policy, full localization/accessibility or the expanded design system.

PR #49 exact-head evidence:

- Frontend verification run [42682177881](https://github.com/akefadaka-git/arna-app/actions/runs/42682177881) — success.
- Native Android verification run [42682177657](https://github.com/akefadaka-git/arna-app/actions/runs/42682177657) — failure.
- Android build and unit-test step passed.
- Emulator instrumentation did not execute successfully. The job log shows the shell readiness script failed with `/usr/bin/sh: 1: Syntax error: end of file unexpected (expecting "done")`. This is a workflow/script execution failure; it is not evidence of a failed Keystore assertion.

Recommendation: preserve PR #49 as historical prototype evidence. Do not merge it or rebase its entire branch. In A3, selectively port reviewed source concepts to a current, Owner-approved native baseline and repair the emulator workflow on a new exact SHA.

## 5. API authentication and device-session reconciliation

The current API route source and AuthController were inspected on API main.

### 5.1 Confirmed mobile authentication contract elements

The login endpoint accepts a native-client discriminator and bounded device metadata:

- `client_type=android`
- `device_installation_id`
- optional bounded `device_label`
- optional `app_version`
- optional MFA challenge token/code

For Android MFA, the API binds the challenge to the resolved user, tenant and installation context before token issuance. No mobile bearer token is returned while MFA is pending.

The controller returns a bearer token plus opaque session ID and expiry for a mobile session. Current route inventory includes:

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/login` | Password login; Android client context supported |
| POST | `/api/login/authenticator` | Authenticator/OTP login; Android context supported |
| POST | `/api/login/pin` | Recognized-device PIN resume |
| GET | `/api/auth/sessions` | List the authenticated user's device sessions |
| DELETE | `/api/auth/sessions/{sessionId}` | Revoke one owned device session |
| POST | `/api/token/refresh` | Refresh current mobile session when token is a recognized mobile token |
| POST | `/api/logout` | Current mobile session logout when token is a recognized mobile token |
| POST | `/api/auth/device-pin/enroll` | Enroll PIN on current mobile session, with step-up |
| POST | `/api/auth/step-up/challenges` | Request additional authentication |
| POST | `/api/auth/step-up/verify` | Verify step-up and issue a single-use grant |
| GET | `/api/launcher` | Tenant-scoped launchable application catalog |
| GET | `/api/notifications` | Tenant-scoped notification inbox |
| GET | `/api/notifications/unread-count` | Notification count |

The endpoint list is a source-level route inventory, not a full acceptance of each request/response schema. A3 must pin the current contract, permissions, tenant middleware, error codes and idempotency rules in versioned API specifications.

### 5.2 Device-scoped session security

The current controller distinguishes mobile tokens from legacy/browser tokens:

- Mobile refresh delegates to the device-session service and rotates the current session's token.
- Mobile logout revokes the current device session.
- Legacy/browser refresh/logout retain the separate legacy token behavior.
- Session listing and revocation are scoped to the authenticated user.
- Mobile token ability is least-privilege (`mobile:api`) rather than wildcard.
- Session service behavior includes token/session linkage, expiry, transactional refresh and security-event auditing.
- Recognized-device PIN resume is restricted to a previously enrolled installation and includes bounded attempts/temporary lockout.

The existing API device-session workflow [45102012408](https://github.com/akefadaka-git/arna-api/actions/runs/45102012408) completed successfully. The current API mainline push run [48985971858](https://github.com/akefadaka-git/arna-api/actions/runs/48985971858) and the related exact-SHA workflow set also completed successfully.

Mandatory invariants remain:

1. Refresh on device A must not revoke device B.
2. Revoking device B must not affect device A.
3. Current-session logout must revoke only the current mobile session.
4. Revoked, expired, disabled or mismatched session credentials fail closed.
5. A user cannot enumerate or revoke another user's sessions.
6. MFA challenge is bound to user, tenant and installation.
7. Browser SSO and legacy web token behavior remain compatible.
8. Password/account recovery may explicitly revoke all sessions as a security event; ordinary mobile refresh/logout must not.

### 5.3 Remaining authentication integration work

- Re-fetch and pin the exact current API session contract and DTOs.
- Confirm the current canonical namespace and service source path after the API mainline reconciliation.
- Verify tenant discovery/selection; do not require users to manually guess or type tenant IDs.
- Verify registration, account recovery, first-login password change, TOTP, OTP and recognized PIN user journeys in the native client.
- Define app-specific session policy for privileged Admin and Finance applications, including MFA/step-up requirements.
- Verify logout, refresh replay, expiry, concurrent refresh and session revocation against a deployed non-production API environment.
- Confirm server-side application entitlements and permission payload semantics for the launcher.

## 6. Current App/web frontend boundary

The current App main README and package manifest establish five separate static Vue builds:

| Existing web experience | Entry point | Output |
|---|---|---|
| Workspace | `workspace-entry/` | `dist/` |
| Shareholder Portal | `portal-entry/` | `dist-portal/` |
| Admin Console | `admin-entry/` | `dist-admin/` |
| Finance | `finance-entry/` | `dist-finance/` |
| Public corporate website | `public-entry/` | `dist-public/` |

The web stack is Vue 3, TypeScript, Vite, Vue Router, Pinia and Axios. The repository contains a shared shell, design tokens, theme support, localization and domain-oriented feature areas. Its UI/UX Master Strategy v1.2 remains the controlling web-programme specification for the browser experiences.

The native ecosystem must reuse approved brand identity and compatible design tokens, but it must not replace or restructure the existing web applications. Native Compose UI and web Vue UI are separate clients of the same API.

There is no dedicated Commerce static app build or AI static app build in the current five-build README inventory. Public corporate content that happens to include the `marketplace` content type is not proof of a transactional Commerce API.

## 7. Domain capability and API readiness matrix

This matrix distinguishes route/source evidence from complete mobile product readiness.

| Android experience | Existing source evidence | A2 disposition |
|---|---|---|
| ARNA ONE | Tenant-scoped `/api/launcher`, application registry and permission-filtered launch catalog | PARTIAL — launcher API exists; native entitlement, app-link and app availability contract must be pinned |
| Workspace | Tasks, calendars, files, notifications, people, organization and related tenant-scoped route groups | PARTIAL — substantial API surface; exact screen/permission matrix and mobile workflow tests required |
| Finance | Existing Finance API and dedicated Finance web build; exact Finance acceptance workflow is present in API CI | PARTIAL — domain capability exists; native screen-to-endpoint, step-up, export and offline policy remain to be specified |
| Admin | Platform overview, application/domain inventory, audit/security and integration lifecycle work | PARTIAL — privileged routes exist; full Admin feature matrix and private distribution controls remain |
| Shareholders | Shareholder-specific API and portal/web experience; shareholder verification workflows in API CI | PARTIAL — API and portal capabilities exist; exact self-service endpoint and data classification matrix required |
| Commerce | Public content supports marketplace content labels/submissions; no complete transactional Commerce contract was established in this A2 route inspection | MISSING / UNVERIFIED — do not advertise orders, inventory, checkout or payment until verified |
| ARNA AI | No complete universal AI mobile contract was established in the inspected route inventory | MISSING / UNVERIFIED — AI gateway, retrieval, tool permissions, model policy and audit contract required |

No module is marked complete solely because a route, controller, frontend folder, open PR or workflow exists.

## 8. Cross-application contracts and shared services

The following are the required A3 interface boundaries. They are target contracts, not claims that every endpoint is implemented.

### Shared identity and platform contracts

- Authentication, MFA and session lifecycle.
- Profile and account preferences.
- Tenant discovery, selection and membership.
- Server-issued application entitlements.
- Permission catalog and authorization denials.
- Notification inbox and device push registration.
- File/document metadata, upload/download and authorization.
- Deep-link route resolution without sensitive query parameters.
- Versioned API response/error envelope and request correlation.

### Domain contracts

- Workspace owns employee/task/calendar/document workflow orchestration, not authoritative identity or finance ledger.
- Finance owns financial operations through the existing API; Commerce cannot mutate the ledger directly.
- Admin owns privileged configuration operations through explicit permissions and audit.
- Shareholders exposes only authenticated shareholder-owned records and approved public information.
- Commerce requires a separate transactional API contract for catalog, inventory, cart, order, fulfillment, refunds and payment handoff.
- AI must inherit the requesting user's tenant and resource permissions; tool execution must be server-authorized and auditable.

### Cross-app navigation

Use verified Android App Links and explicit app route contracts. Do not pass bearer tokens, MFA challenges, financial details or sensitive identity data in deep-link parameters. Every destination re-fetches and authorizes its data from the API.

## 9. Security, privacy and data classification

### Required platform controls

- HTTPS/TLS for all production API traffic.
- Android Keystore-backed encryption for credentials and sensitive local secrets.
- Exclude credentials and sensitive caches from Android backup and logs.
- Separate app package identities and private app data sandboxes.
- Server-side tenant, role, permission and record-level checks.
- MFA and step-up for high-impact operations.
- Independent device revocation and secure refresh.
- Audit events for sensitive actions.
- No API keys, model provider secrets or privileged credentials embedded in APKs.
- Treat device-integrity signals as risk inputs, not authorization substitutes.
- Clear user/tenant caches on logout, account switch, revocation and tenant switch.

### Proposed offline policy

| Experience | Initial offline allowance |
|---|---|
| ARNA ONE | Cached launcher preferences and non-sensitive app catalog |
| Workspace | Approved cached tasks/reference documents and unsent drafts |
| Finance | Read-only cached summaries only where approved; no offline posting/payment finalization |
| Admin | Minimal non-sensitive cached operational information |
| Shareholders | Previously authorized read-only statements subject to retention and device policy |
| Commerce | Cached public catalog and draft cart; order/checkout finalization online |
| AI | No unrestricted offline business retrieval; cached answers must disclose age and source context |

Offline mutation queues require explicit endpoint idempotency, expiry, conflict resolution, audit semantics and authorization revalidation. No financial or privileged action may be treated as committed until the server confirms it.

## 10. Design-system reconciliation

The Owner's futuristic visual preference must coexist with the approved ARNA identity and existing web UI/UX governance.

Native design requirements:

- One shared Compose design-system module.
- Approved ARNA logo/emblem and semantic color tokens.
- Premium futuristic surfaces without sacrificing readability.
- Complete dark and light themes.
- Amharic-first and English support.
- Ethiopic font fallback and dynamic text sizing.
- No RTL behavior for Amharic.
- Adaptive phone/tablet layouts.
- TalkBack semantics, contrast and minimum touch targets.
- Reduced-motion support and purposeful animation.
- Consistent icon family, status language and component behavior.
- Application-specific accent colors only as semantic extensions of the shared system.

A2 did not perform a runtime visual audit, measured WCAG 2.2 AA evaluation or device-based typography review. Those are NOT RUN.

## 11. A2 risk and gap register

| ID | Severity | Finding | Disposition |
|---|---|---|---|
| AND-A2-01 | High | Existing Android PR #49 is far behind current App main | Do not merge directly; selectively reconcile |
| AND-A2-02 | High | Android emulator workflow failed on shell readiness script | Repair on a new A3 SHA and rerun emulator instrumentation |
| AND-A2-03 | High | Expanded seven-experience architecture exceeds the old single-shell prototype | New modular architecture specification and app-boundary tests |
| AND-A2-04 | High | Commerce transactional API contract not established | Keep Commerce transactional features gated |
| AND-A2-05 | High | Universal AI API/tool authorization contract not established | Keep AI orchestration/tool execution gated |
| AND-A2-06 | High | Full endpoint-to-screen/permission matrix not yet accepted for every app | Complete before A3 domain integration |
| AND-A2-07 | High | Admin and Finance require elevated session/MFA/step-up policy | Define privileged access and reauthentication contract |
| AND-A2-08 | Medium | Native tenant discovery/selection is not implemented in PR #49 | Replace manual tenant-ID entry with authorized tenant selection |
| AND-A2-09 | Medium | Native push registration and notification lifecycle not verified | Define device push token registration, rotation and revocation |
| AND-A2-10 | Medium | General offline sync and conflict/idempotency contracts are incomplete | Start with approved read-only caching |
| AND-A2-11 | Medium | No current-baseline emulator/physical-device evidence | A4 device matrix required |
| AND-A2-12 | Medium | Seven app package/release identities and private distribution controls are not established | Freeze package IDs, signing and release channels in A3/A5 design |
| AND-A2-13 | Medium | Existing web and native visual systems require shared token mapping | Reuse approved brand tokens; verify Compose implementation |
| AND-A2-14 | Medium | AI privacy, retrieval, provider routing and cost controls are not established | Define server-side AI governance before integration |

## 12. A2 evidence ledger

| Check | Evidence | Result |
|---|---|---|
| Canonical repository authority | GitHub repository metadata | PASS |
| Current App main SHA | `131caad170007fb198051986c736f82f85a3c7f6` | PASS |
| Current API main SHA | `5feb1cea267bc10e6c1a4004a19b566fcc70803e` | PASS |
| App main frontend workflow | Run `48994755032` | PASS |
| API current-main workflow set | Run `48985971858` and related exact-SHA runs | PASS |
| Existing A1/A2/Owner PR reconciliation | PRs #46/#47/#48 compared with current main | PASS — all stale; no mutation |
| Native Android main presence | `native-android/README.md` on App main returns 404 | NOT PRESENT |
| Native Android prototype | App PR #49 changed-file inventory and source inspection | FOUND — draft only |
| Native Android instrumentation | Run `42682177657` | FAIL — workflow shell syntax |
| API mobile session route source | Current API `routes/api.php` and AuthController | PASS — static source |
| API device-session regression | Run `45102012408` | PASS |
| API session lifecycle invariants | API device-session service/test evidence from PR #206 reconciliation | PASS — CI evidence; current runtime integration NOT RUN |
| API/Android deployed integration | No deployed test environment exercised | NOT RUN |
| Commerce transaction contract | Not established in inspected current route inventory | MISSING / UNVERIFIED |
| Universal AI contract | Not established in inspected current route inventory | MISSING / UNVERIFIED |
| Physical-device Android test | Not run | NOT RUN |
| Independent security review | Not run | NOT RUN |
| Visual/accessibility runtime audit | Not run | NOT RUN |

## 13. A3 entry conditions and recommended sequence

A3 should begin only against a current, explicit baseline and with a separately approved implementation scope.

### A3.0 — Architecture and contract freeze

1. Reconcile the frozen Owner decisions into the current A1 master architecture.
2. Approve the seven application boundaries and package/distribution matrix.
3. Freeze shared Android module boundaries and application identifiers.
4. Complete endpoint-to-screen, permission, tenant and data-classification matrices.
5. Define API gaps for Commerce, AI, push registration, export and offline sync.
6. Define privileged Admin/Finance session and step-up requirements.
7. Select the native repository boundary: either a new dedicated `arna-android` repository or an explicitly approved native subproject strategy. Do not assume App PR #49 determines this choice.

### A3.1 — Shared native foundation

- Kotlin/Compose project and Gradle convention plugins.
- Shared design system and localization.
- Typed API client and structured error handling.
- Keystore-backed credential storage.
- Device identity and session lifecycle.
- Tenant discovery/selection.
- Authentication, MFA, session listing/revocation and logout.
- App Links and authorized application directory.

### A3.2 — ARNA ONE and first application

- Launcher and universal navigation.
- Workspace integration against verified API contracts.
- Notifications and profile/account settings.
- Shared offline read-only foundation.

### A3.3 — Privileged applications

- Finance isolated package and step-up flows.
- Admin isolated package and privileged security controls.
- Audit evidence and authorization regression.

### A3.4 — External-facing applications

- Shareholders.
- Commerce only after transactional API contract approval and implementation evidence.

### A3.5 — Universal AI

- Central AI assistant.
- Contextual access from each authorized app.
- Tenant/resource-aware retrieval.
- Tool execution policy, approvals, audit and cost controls.

### A4 — Verification

- Exact-SHA build and test for each package.
- API integration and contract tests.
- Android emulator and physical-device verification.
- Keystore/tamper/backup/revocation tests.
- Tenant isolation and authorization denial tests.
- Accessibility, localization, responsive and performance gates.
- Full cross-application regression and security review.

### A5 — Release

- Independent app signing and package provenance.
- Public/private distribution.
- Controlled rollout and rollback.
- Production API compatibility and monitoring.
- Separate Owner release/deployment approval.

## 14. A2 conclusion

The existing ARNA platform provides a viable backend and web foundation for the native ecosystem. Device-scoped Android authentication is no longer the principal missing backend capability; it is present in the current API line and has successful exact-SHA regression evidence.

The largest remaining architecture risks are the stale native prototype, incomplete Commerce and AI contracts, incomplete app-by-app authorization mapping, privileged app security policy, and absence of current-baseline device integration evidence.

**A2 source reconciliation: COMPLETE for the inspected scope.**  
**A2 technical disposition: PARTIAL / NOT VERIFIED-CLOSED.**  
**A3 implementation of the expanded seven-experience ecosystem: NOT STARTED / REQUIRES UPDATED SCOPE APPROVAL.**  
**Merge, signing, release and deployment: NOT AUTHORIZED.**

No API/App main branch, production data, migration, runtime configuration or existing PR was modified by this assessment.
