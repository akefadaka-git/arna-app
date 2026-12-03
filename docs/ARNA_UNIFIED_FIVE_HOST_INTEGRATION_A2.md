# ARNA Unified Five-Host Integration Contract — A2 Freeze

**Status:** A2 RECONCILED AND FROZEN FOR A3 IMPLEMENTATION  
**Scope:** Shared brand, design system, App Shell, identity/SSO, host boundaries and ordered integration  
**Repositories:** `akefadaka-git/arna-app`, `akefadaka-git/arna-api`  
**Companion:** API-side identity and SSO reconciliation in `arna-api/docs/ARNA_UNIFIED_PLATFORM_INTEGRATION_A2.md`

## 1. Authority and precedence

This contract freezes the integration boundary for the five ARNA hosts. It reconciles the existing A1 platform architecture, the active A3 brand identity contract, the existing design-token substrate, the current App Shell implementation, the API identity/application contract and the cross-subdomain SSO contract.

Precedence is: explicit Owner decisions; this five-host integration freeze for host integration; the active ARNA brand identity contract for product identity; the approved brand palette and canonical token rules; the API identity/authorization contracts for security; existing domain ownership and backend policies. This document does not silently replace domain-specific business rules or legal records.

The older four-build GUI specification remains historical for the host-count/entry-point map where it conflicts with this five-host target. Its approved palette, typography, accessibility, responsive and token principles remain applicable unless superseded by an explicit Owner decision.

## 2. Canonical identity

- Amharic platform name: **ማሌ ዓርና ስማርት ሲስተም**
- Legal entity name: **ማሌ ዓርና አክሲዮን ማኅበር**
- English legal name: **MAALE ARNA SHARE COMPANY**
- Product/platform identity: **ARNA**
- Platform promise: **One platform · One design language · All experiences**

Use the legal entity name only where the legal entity is being identified. ARNA is the product identity. Amharic is the primary interface language; English is supported. Preserve the approved corporate emblem and approved palette. Do not invent a replacement corporate motto or imply that the platform promise is a legally registered corporate motto.

Active frontend identity and CSS custom properties remain canonical ARNA identifiers (`--arna-*`). Do not reintroduce retired product aliases, legacy token aliases, compatibility fallbacks or parallel brand identities. Historical documents may be retained as historical evidence but must not govern active implementation when explicitly superseded.

## 3. Five-host responsibility and trust boundary

| Host | Experience | Authentication boundary |
|---|---|---|
| `app.maalearna.com.et` | Enterprise Workspace; central employee dashboard, launcher and operational work | Authenticated SSO |
| `admin.maalearna.com.et` | Administration Console; privileged platform administration | Authenticated SSO plus application and action permissions |
| `finance.maalearna.com.et` | Finance experience; finance landing/dashboard and authorized financial workflows | Authenticated SSO plus distinct finance application and business permissions |
| `portal.maalearna.com.et` | Shareholder self-service and shareholder-specific landing experience | Authenticated SSO plus shareholder/application authorization |
| `www.maalearna.com.et` | Public corporate website and public information | Public; never a Sanctum stateful SPA host |

The five hosts remain independently addressable and independently deployable static experiences. Shared source and common components do not mean shared document roots or a single deployable artifact. The API remains the single identity and authorization authority.

## 4. Shared App Shell and design-system contract

All authenticated hosts (Workspace, Administration, Finance and Shareholder Portal) consume the same shared App Shell implementation and canonical design-system sources. The shared contract includes:

- canonical ARNA brand mark/wordmark and legal footer treatment;
- approved palette and semantic `--arna-*` tokens, typography, spacing, elevation, focus and status semantics;
- consistent responsive header, navigation/sidebar, breadcrumbs, page-title region, content canvas, footer, account menu and application launcher affordance;
- consistent locale, Amharic-first labels, RTL/LTR handling, keyboard/focus behavior and responsive breakpoints;
- reusable primitives and patterns for buttons, links, forms, cards, tables, dialogs, alerts, skeletons, empty states and permission gates;
- accessible names, landmarks, visible focus and text/icon status cues; color alone never communicates authorization or status.

The App Shell owns common chrome and navigation presentation. It does not own domain workflows, business permissions, data fetching policy or API authorization. Host-specific navigation is supplied as scoped configuration and filtered using the API-confirmed effective application and permission context. The shell must not broaden permissions.

The public site shares brand identity, palette, typography, selected primitives and assets where appropriate. It does **not** mount the authenticated App Shell, employee sidebar, launcher session state or authenticated navigation. Public navigation remains a distinct public information architecture.

The canonical token source is `src/styles/tokens.css`; the shared shell source is `src/layouts/AppShell/AppShell.vue`; the shared auth bootstrap/store/router guards remain the common authenticated client path. A host must not fork these foundations without a separately approved architecture change.

## 5. Identity and cross-subdomain SSO

The API remains authoritative for account identity, session validity, active status, tenant/organization scope, application eligibility, roles, permissions, token revocation and audit.

The current ARNA SSO transport is preserved: a revocable Sanctum personal-access token is carried by the browser in the HttpOnly `arna_sso_token` parent-domain cookie. This is the existing custom token-cookie bridge, not a shared Laravel web-guard session. The token must never be read by frontend JavaScript or placed in URLs, localStorage, sessionStorage, logs or analytics.

The exact authenticated SPA allow-list is:
- `app.maalearna.com.et`
- `admin.maalearna.com.et`
- `finance.maalearna.com.et`
- `portal.maalearna.com.et`

The public `www.maalearna.com.et` host is CORS-only/public and must remain excluded from `SANCTUM_STATEFUL_DOMAINS`. CORS and Sanctum stateful-origin allow-lists are distinct. CORS must use exact HTTPS origins, credentials enabled where required, and no wildcard origin. Keep existing CSRF validation, Secure and HttpOnly SSO cookie attributes, approved SameSite policy, token expiry, rotation, revocation and logout behavior. No production environment or cookie setting is changed by this contract.

One successful login at any approved authenticated host must restore identity on each other approved authenticated host through the browser-managed cookie and the established `GET /api/user` bootstrap. Logout, revocation, account disable and expiry must invalidate the shared identity on every authenticated host. A successful login does not grant access to every application.

## 6. Application access, launcher and navigation

Application access, route access and business-action permissions are separate decisions.

- The API application registry is authoritative for stable application identity, canonical host, lifecycle state, frontend readiness and launch metadata.
- The API determines effective user access using active account, tenant scope, application-access grant and applicable policy.
- The launcher shows only applications that are active, frontend-ready, validly routable and authorized for the current user.
- A hidden launcher item is not a security control: direct route and API requests must independently fail closed.
- Sidebar links and dashboard widgets are filtered by their specific permissions. The API independently authorizes all data and actions.
- A user with application access but without a business permission may reach a safe landing/dashboard, but must not see or retrieve the protected business workspace/data.
- Preserve all existing role grants. Do not infer new access from job title, application visibility, launcher metadata or another application's permissions. Do not create implicit direct-user grants or widen role permissions as part of UI integration.

## 7. Host-by-host ordered implementation and acceptance gates

Implementation is sequential. A host does not advance until its gate passes on the exact branch SHA.

1. **Shared foundation freeze (A2):** reconcile brand, tokens, App Shell slots/props, shared navigation contract, locale/accessibility and public-vs-authenticated layout boundary.
2. **Identity/SSO (A3/A4):** verify login, cookie issuance/attributes, sibling-host `GET /api/user`, CSRF, tenant context, application access, logout/revocation, expiry, account disable, and untrusted-origin denial. Include a positive test for all four authenticated hosts and a negative test for public `www`.
3. **Workspace:** verify shared shell, central launcher, dashboard, role/tenant filtering, direct-route denial and API authorization.
4. **Administration:** verify admin shell, privileged access separation, role/permission-scoped routes and server-side denial; do not expose admin to ordinary application users.
5. **Finance:** verify safe landing for application-authorized users, and separately permission-gated finance workspace/actions/data. Existing role grants are preserved; no broadening to make the UI appear complete.
6. **Shareholder Portal:** verify shareholder-specific self-service, owner/tenant scoping, own-record boundaries and cross-host SSO without leaking Workspace-only navigation or data.
7. **Public website:** independently verify public routes, public build/assets/metadata, bilingual content and no dependency on authenticated session. Confirm `www` is absent from Sanctum stateful hosts and public browsing works without an employee login.
8. **Cross-host A4:** verify all five deployed-build artifacts, origin and cookie boundaries, shared UI consistency, deep links, role/application matrix, tenant isolation, CSRF, logout/revocation and failure handling against pinned API and App SHAs.

Each gate records exact repository SHA, workflow/run IDs, test names and results. A previous SHA's result cannot certify a later SHA. Do not run redundant full suites when no relevant code has changed; use focused gates after bounded changes and full cross-host A4 at the end.

## 8. Release boundary

Passing CI is necessary but does not prove production DNS, TLS, Plesk document-root mapping, production environment values, live browser SSO, production database state, backup/restore or operational readiness.

No merge, production write, Plesk mutation or deployment is included in A2/A3/A4. The final release decision must separately report merge readiness, deployment readiness, exact production blockers and rollback evidence. A5 deployment requires its own explicit authorization after that decision.

## 9. A2 reconciliation findings

- Existing implementation already contains shared App Shell, ARNA token substrate, auth bootstrap/store, route guards and separate Workspace/Admin/Finance/Portal/Public entry/build paths. This is an integration/evolution, not a shell rewrite.
- The current App PR changes the older four-experience specification into a five-host build model; this contract is the current five-host responsibility map.
- The API contract explicitly separates the four Sanctum stateful SPA hosts from the broader CORS origin list. Public `www` remains outside stateful SSO.
- Finance application access and finance business permissions are distinct. The safe dashboard must not imply or grant financial workflow permissions.
- The existing API registry/frontend-readiness and route-boundary controls remain authoritative; the frontend must not mark an API application ready or grant access itself.
- Existing source documents and CI evidence do not establish production DNS, Plesk roots, live cookies or live cross-host browser behavior. Those remain separate release evidence.

**Freeze:** This contract is the A2 baseline for the ordered A3/A4 sequence above. Changes require an explicit, bounded change request and must preserve the security invariants.
