# ARNA Android Ecosystem — A3.0 Architecture, Security and Integration Contract

**Document ID:** ARNA-ANDROID-A3-ARCH-001  
**Version:** 1.0.0  
**Date:** 12 December 2026  
**Status:** ARCHITECTURE PROPOSAL — OWNER FROZEN PRODUCT DIRECTION; IMPLEMENTATION BASELINE AND PACKAGE IDENTIFIERS PROPOSED  
**Parent evidence:** `docs/ARNA_ANDROID_A2_READONLY_RECONCILIATION_v1.1.0.md`  
**Owner decisions:** Hybrid architecture; ARNA ONE plus independent app access; universal AI; hybrid distribution; futuristic visual design.

---

## 1. Executive architecture decision

Build ARNA as a **suite of independently installable Android applications on one shared native platform**, coordinated by ARNA ONE. Do not build one giant APK with every domain, and do not build seven unrelated apps that duplicate authentication, navigation, visual components and API clients.

The recommended product shape is:

- **ARNA ONE** — the launcher, account hub, universal search, notifications and app discovery.
- **ARNA Workspace** — work, people, tasks, files, calendars and organization workflows.
- **ARNA Shareholders** — shareholder profile, holdings, statements, notices, governance and requests.
- **ARNA Commerce** — public catalog and approved buyer/supplier workflows; transactional capabilities remain gated on backend contracts.
- **ARNA AI** — a standalone assistant experience and the same universal assistant capability embedded contextually in all entitled apps.
- **ARNA Finance** — a separately installed, privately distributed financial application.
- **ARNA Admin** — a separately installed, privately distributed privileged administration application.

ARNA ONE is a launcher and identity/navigation broker, **not** an authorization server. Every app, API, record and operation remains subject to server-side authentication, tenant membership, entitlement, role, permission and record-level checks.

### 1.1 Why this is the correct shape

| Option | Assessment |
|---|---|
| One monolithic APK containing every domain | Rejected. Large privileged attack surface, coupled release cycles, unnecessary permissions and one package lifecycle for unrelated user populations. |
| Completely independent apps with duplicated foundations | Rejected. Duplicated auth/session logic, inconsistent security patches, divergent UI and integration drift. |
| Hybrid suite with shared native platform and independent app packages | **Selected.** Shared identity/design/network/security foundations with domain isolation, independent release and public/private distribution. |

### 1.2 Product invariants

1. Every app can be installed and launched independently when the user is entitled to it.
2. ARNA ONE provides a coherent suite experience but is not required to be running for an installed app to work.
3. A direct launch and a launcher launch produce the same server-side authorization decision.
4. One universal ARNA AI capability is used across the suite; app context changes the allowed tools and data, not the AI's authorization authority.
5. Admin and Finance are private distribution packages with stricter session and step-up policy.
6. No client-side visibility rule is an authorization control.
7. The API remains the source of truth for business state, tenant isolation, permissions and audit.
8. Native Android and existing Vue web applications are separate clients of the same backend contracts.
9. No production database, schema, migrations, deployment or Plesk behavior is changed by this architecture proposal.

## 2. Repository and project boundary

### 2.1 Existing repository facts

- `akefadaka-git/arna-app` is the existing Vue 3 / TypeScript web frontend. It currently has five independent static web builds: Workspace, Shareholders Portal, Admin, Finance and public website.
- `akefadaka-git/arna-api` is the authoritative Laravel backend.
- The old native prototype is in historical draft App PR #49 and is not present on App `main`.
- App PR #49 is not a safe native foundation branch because it is substantially behind current `main`.

### 2.2 Recommended native repository

Create a **dedicated repository named `akefadaka-git/arna-android`** for the native suite.

Reasons:

- Android Gradle, Kotlin, Compose, signing, APK/AAB outputs and emulator CI have a distinct toolchain and lifecycle from Vite static builds.
- Independent release gates are required for seven package identities and public/private channels.
- Android dependency/security updates must not perturb the existing web application dependency tree.
- Native source, build artifacts, signing metadata and Android CI can be governed independently.
- It prevents the web repository from becoming a mixed frontend build system with unrelated release semantics.

This is a recommendation, not a claim that the repository already exists. Repository creation, branch protection, package identifiers and signing/release configuration are separate A3 implementation approvals. Do not create a repository, configure signing secrets or publish a package as part of this documentation change.

### 2.3 Repository layout proposal

```text
arna-android/
  apps/
    launcher/
    workspace/
    shareholders/
    commerce/
    ai/
    finance/
    admin/
  core/
    common/
    design-system/
    networking/
    api-contracts/
    auth/
    session/
    tenant/
    entitlements/
    permissions/
    navigation/
    notifications/
    files/
    security/
    storage/
    offline/
    observability/
    ai-client/
    testing/
  domain/
    workspace/
    shareholder/
    commerce/
    finance/
    administration/
  build-logic/
  config/
  docs/
  gradle/
  .github/workflows/
```

Each app is a thin composition root. Shared code must not turn into a cross-domain service locator. Domain modules expose typed interfaces and own their presentation/data mapping; shared modules own cross-cutting infrastructure only.

### 2.4 Build and release topology

Seven independent Android application IDs and signing/release tracks are required. Final application IDs must be confirmed against Play Console ownership, domain/legal naming and existing installed package identities before the first production release.

Proposed logical package names (not yet frozen):

| Product | Proposed application ID suffix | Distribution |
|---|---|---|
| ARNA ONE | `.one` | Public |
| Workspace | `.workspace` | Public / organization onboarding |
| Shareholders | `.shareholders` | Public |
| Commerce | `.commerce` | Public |
| ARNA AI | `.ai` | Public, with account entitlement |
| Finance | `.finance` | Private / managed distribution |
| Admin | `.admin` | Private / managed distribution |

Use a verified reverse-domain base only after confirming the publisher's legal/domain namespace. Never change an application ID after public release without an explicit migration plan.

The public app can be discoverable in the public store while its business data and actions remain account/tenant-entitlement protected. "Public distribution" does not mean public access to private data.

## 3. Runtime topology and navigation

### 3.1 Launch paths

**Path A — ARNA ONE launcher**

1. User opens ARNA ONE.
2. App performs local integrity/session checks and retrieves the current account/tenant context from the API.
3. API returns the entitled application catalog and launch metadata for that user and tenant.
4. User selects an entitled app.
5. Android resolves the installed package or approved store/managed-install route.
6. Target app receives a short-lived, one-time authorization handoff, not a bearer token.
7. Target app exchanges the handoff with the API and obtains its own scoped session.
8. Target app independently loads its permissions and domain data.

**Path B — Direct app launch**

1. User opens Workspace, Shareholders, Commerce, AI, Finance or Admin directly.
2. App resolves its own app identity and tenant/account context.
3. If no valid local session exists, it starts the approved login or broker flow.
4. API authenticates and checks app entitlement.
5. Target app loads its domain permissions and data.

Both paths converge on the same API authorization and session policy.

### 3.2 Secure cross-app SSO

Do not share raw bearer tokens through intents, clipboard, deep links, exported activities, shared preferences or unprotected files.

Preferred design:

- Use an authorization-code-style one-time handoff with PKCE (Proof Key for Code Exchange).
- Use verified Android App Links or explicit package-bound intents for callback routing.
- Bind the handoff to the target application ID, requesting installation, tenant and short expiry.
- Make handoff codes single-use and replay-resistant.
- Exchange the code over TLS for a target-app session with a narrowly scoped audience/entitlement.
- Store each app's credentials in that app's own private storage protected by Android Keystore.
- Revoke or expire sessions server-side; local logout clears local material.
- If the broker app is absent, direct authentication must still work.

The current API has device-scoped Android session support. The exact cross-app exchange, per-app audience, PKCE handoff and entitlement exchange endpoints are **new contract requirements**; do not assume they already exist.

### 3.3 Navigation contracts

- App-to-app navigation uses verified HTTPS App Links and a versioned route registry.
- Route payloads contain opaque resource identifiers only; never include tokens, OTP/MFA codes, account numbers, financial amounts or private profile attributes.
- Destination app re-fetches the resource and authorizes it on the server.
- Unknown route versions fail safely to a neutral landing screen.
- If target app is not installed, the launcher may direct the user to its approved public-store or managed-distribution listing only after entitlement/distribution checks.
- Push notifications use the same safe route resolution; notification text must not disclose sensitive data on a locked screen.

## 4. Application boundaries and ownership

| App | Owns | Must not own |
|---|---|---|
| ARNA ONE | App catalog, launcher, account/tenant switch, suite search entry, notification center, cross-app navigation, shared settings entry | Authoritative roles, permissions, ledger, shareholder ownership or business records |
| Workspace | Employee work, tasks, calendar, organization/people workflows, document workspace and operational collaboration | Finance ledger, Admin security policy, shareholder ownership records |
| Shareholders | Shareholder-facing profile, share/holding views, statements, approved notices, meeting/governance participation and requests | Share issuance rules, authoritative shareholder registry writes outside approved API workflows, Finance ledger |
| Commerce | Catalog, discovery, cart, order lifecycle, supplier/buyer interaction, fulfillment visibility and commerce support | Direct ledger writes, payment credential storage, bypassing Finance/payment authorization |
| ARNA AI | Assistant conversation UI, approved contextual actions, source/citation display, user feedback and AI settings | Independent authorization, direct database access, unrestricted tool execution, secret/model-provider keys in APK |
| Finance | Authorized financial operations, account/ledger views, payment/reconciliation workflows, financial reporting and approvals | Identity administration, arbitrary tenant switching, Commerce inventory/order ownership |
| Admin | Organization/platform configuration, user/role/entitlement administration, audit/security operations and system controls | Direct database access from client, hidden superuser bypass, unlogged privileged mutation |

### 4.1 ARNA ONE launcher contract

The launcher must consume server-supplied application metadata, not hardcoded role rules. Minimum fields:

- `app_id`, `display_name`, `description`, `icon_key`, `launch_uri`
- `availability` (available, not_installed, update_required, unavailable)
- `entitlement_status`
- `required_auth_level`
- `minimum_app_version`
- `distribution_channel`
- `feature_flags`
- `sort_order`

The server must filter by tenant, membership, entitlement and permission. The app must still revalidate entitlement after launch. No launcher response may expose internal-only app URLs to an unauthorized user.

### 4.2 Universal ARNA AI contract

AI appears in three forms but remains one capability:

- Standalone ARNA AI app.
- Global assistant entry from ARNA ONE.
- Contextual assistant entry inside each domain app.

The client sends a minimal context envelope: tenant, current app, active screen/domain, opaque resource IDs and user-entered prompt. The server resolves authorization and retrieves permitted records. The client never supplies a trusted role or permission claim.

The assistant must:
- respect the same tenant and record-level access as the calling app;
- identify when an answer uses retrieved company records versus general model knowledge;
- cite or link authorized source records when available;
- ask for explicit confirmation before consequential writes;
- require server-side step-up for high-risk actions;
- log tool invocation, approval, result and failure without storing unnecessary sensitive prompt data;
- support provider/model routing and budget controls server-side;
- prevent prompt injection from retrieved documents from overriding policy;
- provide a no-tool/read-only mode and graceful fallback when AI is unavailable.

## 5. Shared native platform modules

| Module | Responsibility | Security / design rule |
|---|---|---|
| `core:common` | Result types, clock, IDs, locale, error primitives | No domain dependencies |
| `core:design-system` | Compose components, typography, tokens, themes, icons | Shared brand source; semantic tokens only |
| `core:networking` | TLS client, serialization, request IDs, retries | No secrets in logs; no automatic retry for non-idempotent writes |
| `core:api-contracts` | Typed DTOs and versioned endpoint contracts | Generated or reviewed; never duplicate business logic |
| `core:auth` | Login, registration, MFA, recovery and step-up UI flows | API-authoritative; no local password storage |
| `core:session` | Token lifecycle, rotation, revocation and session state | Keystore-protected; fail closed |
| `core:tenant` | Tenant discovery and current tenant context | Server-provided membership only |
| `core:entitlements` | App access and subscription/organizational entitlement | Server-authoritative, short-lived cache |
| `core:permissions` | Permission-aware UI helpers | UX only; server enforces every action |
| `core:navigation` | In-app route registry and App Links | Allowlisted, typed, no sensitive URL parameters |
| `core:notifications` | Push registration, inbox and safe routing | Token rotation/revocation and lock-screen privacy |
| `core:files` | Upload/download, preview and file authorization | Content-type/size validation; private cache |
| `core:security` | Keystore, biometric gate, integrity signals, redaction | Integrity is risk signal, not sole authorization |
| `core:storage` | Room/cache and encrypted preference wrapper | Data classification and retention policy |
| `core:offline` | Approved offline reads and drafts | No offline financial commit or privileged mutation |
| `core:observability` | Correlation IDs, crash reporting policy and audit-safe diagnostics | No tokens, passwords, OTPs or private financial data |
| `core:ai-client` | AI conversation and tool-consent client | Server authorization; no provider secrets |
| `core:testing` | Contract fixtures, fake API, security and UI test helpers | No production credentials or live customer data |

Dependency direction: `apps -> domain -> core`. Core modules must not import app or domain implementations. Domain modules must not import another domain's database or repository implementation. Cross-domain collaboration occurs through API contracts and narrowly scoped public interfaces.

## 6. API integration contracts

### 6.1 Existing source-backed API capabilities

The A2 assessment confirmed current API routes/source for:
- login, authenticator MFA, registration and password recovery;
- profile, preferences, locale and tenant context;
- mobile device sessions, current-session refresh/logout, device revocation and device PIN enrollment;
- step-up challenge and verification;
- tenant-scoped launcher catalog;
- notifications;
- people, organization, files, tasks and calendar route groups;
- Admin audit/security and platform route groups;
- public corporate content and submission flows.

These are source-level findings, not proof that every screen contract is complete or every production workflow has been exercised.

### 6.2 Existing endpoint integration matrix

| Capability | Current API source route | Native consumers | Current evidence |
|---|---|---|---|
| Login | `POST /api/login` | All apps | Route/controller source; mobile client context supported |
| Authenticator login | `POST /api/login/authenticator` | All apps | Route/controller source |
| PIN login | `POST /api/login/pin` | Enrolled apps | Route/controller source; current API device-session regression passed |
| Register | `POST /api/register` | Public eligible accounts | Route source; native registration acceptance not run |
| Password recovery | `POST /api/password/email`, `POST /api/password/reset` | All apps | Route source |
| Profile/preferences | `GET /api/profile`, `PATCH /api/profile`, `GET/PATCH /api/preferences` | All apps | Route source |
| Tenant context | `GET /api/tenant-context` | All apps | Route source |
| Device sessions | `GET /api/auth/sessions`, `DELETE /api/auth/sessions/{sessionId}` | All apps | Route source; API regression evidence |
| Step-up | `POST /api/auth/step-up/challenges`, `POST /api/auth/step-up/verify` | Finance, Admin, sensitive Shareholder/Commerce actions | Route source; per-operation matrix pending |
| Refresh/logout | `POST /api/token/refresh`, `POST /api/logout` | All apps | Route/controller source; API regression evidence |
| Launcher | `GET /api/launcher` | ARNA ONE and app entry guards | Route source; exact DTO mapping pending |
| Notifications | `GET /api/notifications`, `GET /api/notifications/unread-count` and read actions | All apps | Route source |
| People | `/api/people` | Workspace; limited Admin | Route source |
| Files | `/api/files` | Workspace; approved domain attachments | Route source |
| Organization | `/api/organization` | Workspace/Admin by permission | Route source |
| Tasks | `/api/tasks` | Workspace | Route source |
| Calendar | `/api/calendar` | Workspace | Route source |
| Admin audit/security | `/api/admin/audit-logs`, `/api/admin/security-events` and related routes | Admin only | Route source and explicit permissions |
| Admin platform | `/api/admin/platform` | Admin only | Route source and application-access permission |

Route existence does not imply an endpoint is safe to call from every app. Each operation must be mapped to tenant membership, permission, record ownership, step-up requirement, audit event and error behavior.

### 6.3 New API contracts required before the corresponding feature is enabled

These are **proposed contracts**, not existing endpoints.

| Proposed contract | Purpose | Required security behavior | Status |
|---|---|---|---|
| Mobile bootstrap | Return current account, tenant choices, app version policy, localization and capabilities | Only authenticated identity data; no cross-tenant leakage | Specify |
| App entitlement detail | Return per-app entitlement and required auth level | Server derives from user, tenant and organization policy | Specify |
| Cross-app authorization-code handoff | Issue/exchange one-time app-bound SSO code | PKCE, one-time, short expiry, target package binding, replay rejection | Specify |
| Push-device registration | Register/rotate/revoke FCM token per app installation | Bind to authenticated user/session; revoke on logout/device removal | Specify |
| Commerce catalog | Public/authorized catalog, search, product and inventory availability | Public fields separated from tenant/private supplier data | Missing |
| Commerce cart/order | Cart, quote, order, cancellation and fulfillment | Idempotency, inventory reservation, explicit state machine, audit | Missing |
| Payment handoff | Secure handoff to approved payment provider | No card/bank credentials in ARNA client; server confirmation/webhook authoritative | Missing |
| Finance mobile operations | Statements, transfers/payments, reconciliation and approvals | Explicit permissions, step-up, idempotency, transaction confirmation and audit | Map against existing Finance API before adding routes |
| Shareholder self-service | Holdings, statements, notices, meetings, requests and profile | Shareholder-owned records only; sensitive export controls | Map exact existing portal API before adding routes |
| AI conversation | Create/resume conversation and stream/return assistant response | Tenant-aware, scoped retrieval, data minimization and retention policy | Missing |
| AI tool execution | Request preview, approval and execute a bounded action | Server-side policy, explicit confirmation, step-up and immutable audit | Missing |
| Export jobs | Request, monitor and retrieve domain export | Reauthorize at request and download; expiry, watermarking and audit | Map existing endpoints first |

Do not invent or implement duplicate Finance/Shareholder endpoints before a complete inventory of their existing API controllers, permissions, response schemas and web clients is reconciled.

### 6.4 Standard request/response rules

All native API requests should follow these rules unless an existing API contract explicitly requires otherwise:

- HTTPS only; TLS certificate validation must remain enabled.
- `Accept: application/json`; content type appropriate to body.
- `Authorization: Bearer <token>` only in protected headers, never URLs.
- `X-Request-ID` generated per request and echoed by API where supported.
- `X-Client-App` from a server-registered allowlist; never treated as authorization by itself.
- `X-App-Version` and platform version for compatibility/risk policy.
- `Idempotency-Key` for create/payment/order/approval operations where supported.
- Pagination with stable cursors for large lists.
- Explicit UTC timestamps in transport; display in the user's selected locale/time zone.
- Typed error envelope with stable machine code, human-safe message, field errors, request ID and retryability.
- No blind retries for non-idempotent operations.
- API versioning and deprecation policy documented before breaking changes.

## 7. Security architecture

### 7.1 Threat model and controls

| Threat | Required controls |
|---|---|
| Lost/stolen device | Keystore-backed secrets, biometric/device credential gate where appropriate, short session TTL, remote device revocation, sensitive cache minimization |
| Token theft/replay | Short-lived access tokens, rotation, replay detection, one-time handoff, TLS, no token in deep links/logs |
| Cross-tenant data exposure | Server tenant scoping, membership validation, record-level authorization, tenant-switch cache purge |
| Privilege escalation | Least-privilege app sessions, server permission checks, step-up and immutable audit |
| Malicious/deep-link input | Verified App Links, route allowlist, typed parsing, resource reauthorization |
| Rooted/tampered device | Risk signals, step-up/limited access policy, no reliance on client-only integrity |
| Backup leakage | Exclude tokens and sensitive databases from Android Auto Backup; test restore behavior |
| Screenshot/overlay risk | Apply FLAG_SECURE only to narrowly classified screens after usability/legal review; protect against tapjacking on sensitive confirmations |
| Insecure logs/crash reports | Redaction, structured allowlisted diagnostics, no tokens/OTP/passwords/financial identifiers |
| Supply-chain compromise | Pinned dependencies, Gradle verification, SBOM, secret scanning, signed artifacts and provenance |
| AI prompt/tool abuse | Server policy enforcement, tool allowlist, untrusted retrieval isolation, approval/step-up, audit and rate/cost limits |
| Offline replay/conflict | No offline financial commit; idempotency, expiry, server reauthorization and conflict handling |

### 7.2 Authentication and session policy

- Passwords are entered only into secure auth forms and transmitted over TLS; never persisted by the client.
- MFA challenges are bound server-side to identity, tenant and device context.
- PIN is a convenience unlock/resume factor for an already recognized device, not a replacement for first authentication or required MFA.
- PIN material must not be stored as plaintext or reversibly encrypted; use server-side salted verifier and local Keystore-backed rate-limit/device binding where appropriate.
- Biometrics unlock a local Keystore-protected secret; biometric success alone does not create server authorization.
- Each app maintains its own private token store. Shared login is implemented by the one-time broker exchange, not shared preferences or a common plaintext token.
- Refresh is serialized per app session; handle rotation atomically and clear local credentials if refresh outcome is ambiguous.
- Revocation and logout fail closed.
- Account switch and tenant switch clear all tenant-scoped caches before loading the new context.

### 7.3 Privileged Admin and Finance policy

Admin:
- private/managed distribution;
- app entitlement and Admin role required;
- MFA required at sign-in;
- short idle timeout and reauthentication for privileged configuration;
- step-up for role/permission changes, account recovery, security settings, secret/connector management and destructive actions;
- explicit confirmation and reason capture for high-impact changes;
- immutable audit record for each privileged mutation;
- no sensitive offline mutation.

Finance:
- private/managed distribution;
- Finance entitlement and operation-specific permission required;
- MFA at sign-in and step-up for payment, transfer, approval, beneficiary, bank details, export and other high-risk actions;
- show authoritative server-calculated transaction details before confirmation;
- idempotency key and server transaction ID for all financial writes;
- no offline payment, ledger posting or final approval;
- export requires authorization at request and again at download;
- session timeout appropriate to risk and local regulatory obligations.

Exact idle/session durations, transaction limits and reauthentication windows must be set by the Owner/security policy and backend configuration; do not hardcode invented thresholds in the APK.

### 7.4 Data classification

| Class | Examples | Client handling |
|---|---|---|
| Public | Public site content, public catalog | Cacheable with freshness/expiry |
| Internal | Organization directory, non-sensitive tasks | Authenticated cache, tenant-scoped |
| Confidential | Personal profile, shareholder statement, private documents | Encrypted/private cache, short retention, no broad analytics |
| Restricted | Credentials, MFA secrets, financial instructions, privileged audit/security data | Minimal local persistence, Keystore protection, step-up, strict log/export controls |

Data classification and retention must be assigned per API resource before offline caching, notifications or export are enabled.

## 8. Offline, files and notifications

### 8.1 Offline policy

| App | Initial offline allowance | Prohibited offline action |
|---|---|---|
| ARNA ONE | Cached non-sensitive app catalog and preferences | Entitlement/permission decisions based only on stale cache |
| Workspace | Approved task/reference reads and unsent drafts | Treating queued writes as completed; cross-tenant sync |
| Shareholders | Approved read-only statements/notices with expiry and local protection | Share transfer, ownership change, proxy/vote submission unless server-confirmed |
| Commerce | Public catalog and draft cart | Inventory reservation, order placement, payment finalization |
| ARNA AI | No unrestricted offline business retrieval; optionally show saved non-sensitive conversation metadata | Tool execution or presenting stale private retrieval as current |
| Finance | No sensitive financial cache by default; optionally approved read-only summary with short expiry | Posting, payment, transfer, approval, reconciliation finalization |
| Admin | Minimal non-sensitive read-only status where explicitly approved | Role/permission/configuration/security mutation |

Any queued Workspace write requires an endpoint-specific idempotency contract, expiry, conflict resolution, authorization revalidation and visible pending state.

### 8.2 File handling

- Use API-issued upload/download authorization; never construct public storage URLs from identifiers.
- Validate content type, file size and server scan status.
- Use private app cache with bounded retention and secure deletion on logout where feasible.
- Do not open arbitrary untrusted files inside privileged app WebViews.
- Share files through Android content URIs with temporary grants, not filesystem paths.
- Exports are server-generated, short-lived and reauthorized at download.

### 8.3 Push notifications

- Each installed app registers its own installation/app identity and push token.
- Token refresh is idempotent and server-side association is updated.
- Logout/device revocation unregisters or invalidates the token association.
- Notification payload contains opaque resource/route IDs and non-sensitive display text only.
- Opening a notification re-fetches and reauthorizes the resource.
- Admin/Finance sensitive details must not be exposed in lock-screen previews.

## 9. Futuristic ARNA design system

The visual goal is a premium, futuristic enterprise experience—not a neon-heavy gaming interface. Maintain clear information hierarchy and high contrast.

### 9.1 Identity principles

- Use the approved ARNA emblem, wordmark, brand meaning and semantic palette from the existing Brand Identity Master Specification.
- Do not invent a replacement logo or alter the approved emblem.
- Extend the existing semantic tokens into Compose; avoid hardcoded per-screen color values.
- Shared visual language across all seven apps; domain accents may distinguish modules without changing brand identity.

### 9.2 Component language

- Adaptive navigation rail/bottom bar and contextual top app bars.
- Clean surfaces with controlled depth, subtle gradient accents and restrained motion.
- Data-dense but readable financial/admin tables and summaries.
- Consistent empty, loading, offline, error, permission-denied and stale-data states.
- Charts with accessible labels and non-color-only encoding.
- Premium iconography with one consistent stroke/fill system.
- Motion is purposeful, interruptible and disabled/reduced under system reduced-motion settings.
- Support dynamic font size, TalkBack semantics, large touch targets and contrast review.
- Amharic-first and English localization; use Ethiopic font fallback and verify real-device rendering. Amharic is not RTL.

### 9.3 Required global surfaces

All apps must provide a coherent implementation of:
- login and MFA;
- registration where account policy permits;
- profile and account switch;
- app-specific About and version information;
- Help/support and privacy;
- settings and configuration;
- notification preferences;
- export controls only where the domain API permits;
- session/device management and logout.

The suite should use shared implementations with app-specific content and policy rather than seven divergent copies.

## 10. API authorization and screen mapping template

A screen cannot enter implementation until the following mapping is completed:

| Required field | Meaning |
|---|---|
| App / screen / user journey | Exact native route and entry point |
| API method + path | Existing or proposed contract |
| Authentication | Anonymous, authenticated, MFA or step-up |
| Tenant rule | Current tenant, shareholder-owned record, public or cross-tenant admin |
| Entitlement | Required app entitlement |
| Permission | Exact server permission identifier |
| Record rule | Owner, membership, relationship or approved administrative scope |
| Data class | Public, Internal, Confidential or Restricted |
| Write semantics | Idempotency, state transition and confirmation |
| Audit | Event/action and required reason/approval |
| Offline | Allowed, cache TTL and conflict policy |
| Export | Allowed, format, expiry and reauthorization |
| Error contract | Stable codes and user-safe recovery |
| Evidence | API test, native test and exact SHA |

The API permission strings must be read from current source and tests, not guessed from screen names. UI hiding is never accepted as proof of authorization.

## 11. Implementation roadmap and acceptance gates

### A3.0 — Architecture and contract freeze

**Deliverables**
1. This ecosystem architecture and security contract.
2. Seven app package/distribution ownership matrix.
3. Native repository boundary recommendation.
4. Full API endpoint/screen/permission matrix.
5. Cross-app SSO and mobile bootstrap contract.
6. Commerce transactional API specification.
7. Universal AI conversation/tool contract.
8. Privileged Finance/Admin policy.
9. Shared design-system and accessibility acceptance specification.

**Exit criteria**
- All existing API endpoints inventoried and mapped.
- No duplicate Finance/Shareholder endpoints proposed before existing routes/controllers are reconciled.
- Commerce and AI gaps are explicitly accepted as new backend scope.
- App IDs and distribution channels approved.
- Security review of token handoff and app isolation complete.
- Architecture baseline and test strategy approved.

### A3.1 — Native platform foundation

- Dedicated native repository and Gradle multi-app project.
- Kotlin/Compose and dependency convention.
- Shared design system, themes and localization.
- Typed API client and request/error contracts.
- Login, MFA, registration/recovery and session management.
- Keystore-backed per-app credential store.
- Tenant discovery and app entitlement.
- Secure SSO broker handoff.
- App Links and launcher directory.
- Unit, API contract and emulator CI.

**Gate:** all auth/session and tenant-isolation tests pass on exact SHA; no domain app starts with mocked authorization.

### A3.2 — ARNA ONE and Workspace

- Launcher, profile, account/tenant switch and notifications.
- Workspace tasks, people, calendar and files mapped to current API.
- Direct launch and launcher launch acceptance.
- Offline read-only and draft policy.

**Gate:** server entitlement/permission denial, stale session, account switch and cross-app route tests pass.

### A3.3 — Shareholders

- Shareholder profile and authorized holdings/statements.
- Notices, meetings, requests and governance journeys.
- Export only where server policy allows.

**Gate:** shareholder ownership and record-level isolation tests pass; no cross-shareholder data exposure.

### A3.4 — Finance and Admin

- Separate packages and private distribution.
- Finance operations mapped to current Finance API.
- Admin platform/security operations mapped to exact permission identifiers.
- MFA, step-up, transaction confirmation and audit.
- No offline privileged/financial mutation.

**Gate:** security review, role/tenant matrix, replay/idempotency, session expiry, revocation and audit tests pass.

### A3.5 — Commerce

- Complete catalog, inventory, cart, order, fulfillment, cancellation and payment handoff contracts.
- Supplier/buyer role model and tenant boundaries.
- Payment provider handoff and webhook reconciliation.

**Gate:** backend transactional state machine and payment acceptance tests pass before native checkout is enabled.

### A3.6 — Universal ARNA AI

- Standalone and embedded assistant surfaces.
- Tenant/resource-aware retrieval.
- Model routing and budget control on backend.
- Tool registry, approval and step-up.
- Source citations, audit, privacy and retention.

**Gate:** prompt-injection, cross-tenant retrieval, unauthorized tool call, approval bypass and data-leakage tests pass.

### A4 — Verification and independent review

- Exact-SHA build and unit tests for all seven packages.
- API contract/integration tests.
- Emulator and physical-device matrix.
- Keystore, backup, revocation, account/tenant switch and deep-link tests.
- Role/permission and cross-tenant negative tests.
- Accessibility, Amharic/English and responsive UI checks.
- Performance, crash, network-loss and upgrade tests.
- SBOM, dependency and secret scanning.
- Independent security review of privileged flows and AI tool execution.

### A5 — Release and deployment

- Signed AAB/APK per approved package.
- Public/private release channels.
- Managed distribution for Finance/Admin.
- Provenance, staged rollout, rollback and support runbook.
- API backward-compatibility and monitoring.
- Separate explicit Owner approval for each release/deployment.

## 12. Non-functional requirements

| Area | Requirement |
|---|---|
| Reliability | Recover safely from process death, network loss, expired token and partial upload |
| Performance | Cold-start, screen-load, memory and network budgets measured on target low/mid-range devices before release |
| Accessibility | TalkBack, dynamic type, contrast, touch targets, keyboard/switch support where relevant |
| Localization | Amharic and English; locale-aware dates, numbers and currency; no concatenated translated strings |
| Privacy | Data minimization, consent/retention policy, no sensitive analytics |
| Security | OWASP MASVS-aligned verification, dependency and supply-chain controls |
| Maintainability | Typed contracts, modular dependency graph, documented ADRs and exact-SHA evidence |
| Compatibility | Explicit min/target SDK and supported-device matrix decided before A3.1 build |
| Observability | Correlation IDs and redacted diagnostics; server audit remains authoritative |

Performance budgets, minimum Android version, supported form factors and retention periods must be agreed using the actual deployment/user device profile; do not invent thresholds in code before baseline measurement.

## 13. Decision register

| ID | Decision | State |
|---|---|---|
| ADR-001 | Hybrid suite of independent apps plus shared platform | FROZEN by Owner |
| ADR-002 | ARNA ONE launcher plus independent direct launch | FROZEN by Owner |
| ADR-003 | Universal ARNA AI across all apps plus standalone AI app | FROZEN by Owner |
| ADR-004 | Public general apps; private Admin and Finance | FROZEN by Owner |
| ADR-005 | Futuristic premium visual direction | FROZEN by Owner |
| ADR-006 | Dedicated `akefadaka-git/arna-android` repository | RECOMMENDED; creation not yet performed |
| ADR-007 | Separate package identities and release tracks | REQUIRED; exact IDs pending publisher verification |
| ADR-008 | PKCE one-time app-bound SSO handoff | PROPOSED; backend contract and security review pending |
| ADR-009 | No raw bearer-token sharing between apps | REQUIRED security invariant |
| ADR-010 | Finance/Admin private distribution and step-up | REQUIRED policy; exact thresholds pending |
| ADR-011 | Commerce transactional API | MISSING; backend design required |
| ADR-012 | Universal AI API/tool execution governance | MISSING; backend design required |

## 14. A3 implementation entry checklist

- [ ] Architecture review and Owner acceptance of the detailed app boundaries.
- [ ] Confirm dedicated native repository creation and canonical GitHub authority.
- [ ] Confirm publisher namespace and seven application IDs.
- [ ] Approve app distribution and signing ownership.
- [ ] Approve cross-app SSO handoff contract and threat model.
- [ ] Complete current Finance and Shareholder endpoint/permission inventory.
- [ ] Approve Commerce transactional API specification.
- [ ] Approve AI data, retrieval, tool, approval and retention policy.
- [ ] Approve Admin/Finance session and step-up policy.
- [ ] Freeze minimum Android SDK, target SDK and device support matrix.

## 15. Governance and current disposition

This document advances the design and contract proposal; it does not implement the Android applications or backend APIs.

- Existing App and API `main` branches are unchanged.
- Existing PRs #46–#49 remain untouched.
- No repository has been created.
- No source code, dependencies, migrations, production data, signing secrets, release artifacts or deployment settings have been changed.
- Commerce and AI are explicitly not production-ready.
- Finance and Shareholder integration must reuse verified existing API contracts rather than create duplicates.
- A3.1 implementation is not started by this document.

**A3.0 architecture proposal: DOCUMENTED.**  
**A3.0 contract freeze: PENDING endpoint/permission matrix and explicit review of the new Commerce/AI contracts.**  
**A3.1 implementation: NOT STARTED.**  
**A4 verification / A5 release: NOT STARTED.**
