# ARNA Unified Enterprise Platform — A1 Architecture Specification

**Status:** A1 FROZEN — subject to A2 evidence reconciliation  
**Version:** 1.0.0  
**Scope:** `app.maalearna.com.et`, `admin.maalearna.com.et`, `www.maalearna.com.et`, `finance.maalearna.com.et`, `portal.maalearna.com.et`

## 1. Product identity

**Amharic platform name:** ማሌ ዓርና ስማርት ሲስተም  
**Company:** ማሌ ዓርና አክሲዮን ማኅበር  
**English company name:** MAALE ARNA SHARE COMPANY  
**Platform promise:** One platform · One design language · All experiences  
**Proposed abstract motto:** Beyond Boundaries. One Intelligence. / ከድንበር በላይ። አንድ የተቀናጀ ብልህነት።

The motto is a platform-level proposal, not a replacement for any legally approved corporate motto or brand mark.

## 2. Target domain responsibilities

| Domain | Target responsibility | Authentication |
|---|---|---|
| www | Public corporate website, company information, public notices and public-facing content | Public by default; no shared employee session required |
| app | Main employee/workspace experience, operational modules and personal work | Central SSO |
| admin | Authorized platform administration, identity/access administration and platform configuration | Central SSO + privileged authorization |
| finance | Finance-specific workflows, accounting, budget and financial reporting | Central SSO + finance permissions |
| portal | Shareholder portal for holdings, certificates, wallet, loans, proxies and other authorized shareholder self-service. The centralized employee/enterprise dashboard and launcher remain anchored in the Workspace; the shared shell provides cross-domain navigation. | Central SSO |

The A2 reconciliation must map the current deployed/source routes and business ownership to these target responsibilities. Existing business capabilities must not be removed or silently reassigned.

## 3. Platform architecture

- Keep `akefadaka-git/arna-app` and `akefadaka-git/arna-api` as the authoritative repositories.
- Keep one authoritative ARNA API and one identity authority.
- Keep the five domains independently addressable and independently deployable where their build/deployment model requires it.
- Share one versioned frontend design system and application-shell implementation; do not fork the shell per domain.
- Share identity, application registry, permission vocabulary, audit conventions and navigation contracts.
- Keep domain business logic and API authorization in their owning domains.
- Do not introduce a second identity provider, duplicate user store, parallel RBAC model or client-only access controls.

## 4. Frontend build target

The current four-entry Vite architecture is the baseline to reconcile. Target five deployable experiences:

| Domain | Target build artifact |
|---|---|
| app | `dist/` |
| admin | `dist-admin/` |
| www | `dist-public/` |
| finance | `dist-finance/` |
| portal | `dist-portal/` |

A2 must confirm current entry points, output paths, Plesk document roots, asset/base paths, build scripts, runtime configuration and existing deployment constraints before implementation. Do not assume a new artifact or document root is already configured.

## 5. Shared design system and application shell

All authenticated experiences use the same shell contract and shared components:
- consistent company identity, logo/wordmark, typography, color tokens and spacing;
- responsive top bar, role-aware sidebar, breadcrumb, page title and application switcher;
- user/account menu, notification center, search and help entry points;
- reusable buttons, cards, forms, tables, dialogs, empty states and status indicators;
- Amharic-first localization with English support and correct RTL/LTR behavior;
- consistent theme behavior and desktop/tablet/mobile breakpoints.

The public site shares brand tokens, typography, assets and components where appropriate, but remains a public information architecture and does not inherit the authenticated employee sidebar.

Finance and Admin retain domain-specific workflows and specialist UI, while consuming the shared shell and design system.

## 6. Identity, SSO and session behavior

- One central identity authority and one successful login for all four authenticated application hosts: app, admin, finance and portal.
- Preserve and extend the existing ARNA authentication/SSO implementation after A2 confirms its exact contract.
- Preserve ARNA's existing custom SSO transport: a revocable Sanctum personal-access token carried in the HttpOnly `arna_sso_token` parent-domain cookie. This is not a shared Laravel web-guard session. Never expose the SSO token to browser JavaScript.
- Explicitly allow-list trusted first-party SPA origins; do not trust arbitrary subdomains.
- Require HTTPS, Secure and HttpOnly session cookies, appropriate SameSite policy, CSRF protection, credentialed CORS restricted to exact origins, session rotation, expiry, revocation and logout propagation.
- The public www host is not automatically a trusted stateful SPA and must not receive internal session privileges.
- Cross-domain application navigation must preserve the authenticated identity through the browser-managed HttpOnly SSO cookie without placing bearer tokens in URLs, local storage or session storage.
- Authentication and authorization are separate: successful login never implies access to every application.

## 7. Authorization and launcher

- The API is authoritative for user identity, active status, organization/tenant scope, roles, permissions and application eligibility.
- The application registry is the authoritative catalogue of application slug, name, domain, icon, category, status, frontend readiness and launch metadata.
- Launcher visibility is derived from active application status, frontend readiness and effective user authorization.
- Hide inaccessible or unavailable applications from the launcher, but enforce authorization independently on every route and API.
- Sidebar items and dashboard widgets are permission-filtered; backend policies remain authoritative.
- Privileged administration, financial approvals and other consequential actions require their existing domain-specific permission and approval controls.
- No implicit direct user grants or privilege escalation through launcher metadata.

## 8. Dashboard and navigation

The Workspace provides the central role-aware enterprise dashboard and application launcher. The Shareholder Portal retains its shareholder-specific landing experience. Each authenticated application offers consistent access to the launcher and relevant dashboard surface through the shared shell. Dashboard cards, tasks, KPIs, notifications and shortcuts are selected by effective permissions and relevant role/domain context. A user without a permission must not receive its underlying data merely because a widget is hidden.

## 9. Localization and accessibility

Amharic is the primary platform language; English is supported. Preserve existing E.C.-first calendar behavior with G.C. support where applicable. Validate keyboard navigation, focus visibility, contrast, accessible labels, responsive layouts and language-direction behavior.

## 10. Scope boundaries and non-goals

- No production mutation or deployment during A1/A2/A3/A4.
- No Plesk configuration/property changes or new deployment automation.
- No paid services or required top-ups.
- No replacement of the existing backend, identity provider or RBAC model without evidence and separate approval.
- No merge to main as part of implementation or verification.
- No unrelated domain redesign or business-rule changes.
- No independent reviewer during A2, A3 or A4. Independent review, if required, is reserved for immediately before deployment.
- No marking an application frontend-ready until its exact build, route, API, authorization and browser checks pass.

## 11. Delivery gates

A1: this target architecture and scope are frozen.  
A2: read-only reconciliation of current main, branch lineage, routes, build scripts, application registry, SSO/CORS/CSRF/session configuration, permissions, tests, CI, assets and deployment constraints. No source changes.  
A3: implement only the reconciled and frozen scope on the authorized existing integration branches.  
A4: verify exact commit SHAs, all five builds, automated tests, SSO/security matrix, role/tenant boundaries, browser flows and deployable artifacts. No merge/deploy.  
A5: separately authorized production deployment using the existing Plesk native Git process, followed by production smoke tests and rollback evidence.

## 12. A2 acceptance checklist

- [ ] Current main SHAs re-read and recorded.
- [ ] Existing branch/PR lineage and conflicts mapped.
- [ ] Current domain-to-entry/build/document-root mapping verified.
- [ ] Existing AppShell, launcher, navigation and design tokens mapped.
- [ ] Exact Sanctum/stateful SPA, cookie, session, CORS and CSRF behavior mapped.
- [ ] User/role/permission/application-registry schema and policies mapped.
- [ ] Finance/Admin/Portal frontend readiness and API route coverage checked.
- [ ] Existing workflows, test commands, artifacts and deployment constraints recorded.
- [ ] Gaps classified P0/P1/P2 with evidence and implementation sequence.
- [ ] A2 remains read-only; no branch rebasing, PR retargeting, merge or deployment.
