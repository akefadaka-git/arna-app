# ARNA Profile & Personal Services — A2 App Reconciliation

**Assessment date:** 2026-12-16  
**Status:** Read-only source reconciliation; implementation not started  
**Repository baseline:** `main` `34b0e7ba13eabe545aed52e5a329b7c0ba863d5e`  
**Related API baseline:** `main` `f1358f22efd16d7dd48c510af2802a1d632be6e4`

## 1. Decision

Extend the existing shared AppShell, Account Center, BaseAvatar, auth store, Shareholder Portal, People and Communication Hub. Preserve the existing multi-app architecture, Light Fusion design system, Amharic-first localization and server-side authorization. Do not create a parallel profile shell or duplicate account state.

## 2. Existing frontend source inventory

| Area | Source | Finding |
|---|---|---|
| Header account menu | `src/layouts/AppShell/UserMenu/UserMenu.vue` | Shared dropdown component uses the auth store and BaseAvatar; menu actions are consumer-supplied and permission filtering is UX-only. |
| Avatar primitive | `src/components/primitives/BaseAvatar/BaseAvatar.vue` | Already supports image, initials and generic-user fallback, with accessible alt text and image-load fallback. |
| Account page | `src/features/account/AccountCenterView.vue` | Existing profile/preferences/security tabs, bilingual name fields, single free-form address, preferences, password change and recognized sessions. |
| Account API | `src/features/account/api.ts` | Profile contract currently exposes name, bilingual name fields, address, email, locale and default tenant. |
| Auth store | `src/stores/auth.ts` | Shared authenticated identity/permissions state; use as the shell identity source and refresh it after approved changes. |
| Shareholder self-service | `src/features/portal/useMyShareholder.ts`, `src/features/shareholders/api.ts` | Existing server-resolved own-shareholder state; do not accept client-supplied shareholder IDs for self-service. |
| People | `src/features/people/PeopleProfileView.vue` | Existing manager-facing Person profile, relationship linking and document links; not a self-service account profile. |
| Communication | `src/features/communications/CommunicationHubView.vue`, `api.ts` | Unified notification inbox and announcement surface. |
| Communication contract | `docs/COMMUNICATION-HUB.md` | Explicitly excludes direct/group chat, attachments, external transport and analytics in the existing slice. |
| Notifications | `src/features/notifications`, shell NotificationsBell | Existing notification center and shared shell indicator. |

## 3. UI gaps

1. Account Center hero currently displays the first character in a styled span rather than using BaseAvatar; replace with shared BaseAvatar and server-backed avatar metadata.
2. The profile page exposes only bilingual name components and one free-form address; no full demographic/structured address, social links, linked Person view, shareholder summary or pending-change history.
3. Current profile save calls PATCH `/api/profile` and refreshes auth state immediately. Once the API classifies a register-sensitive change, the UI must display pending status and must not imply the authoritative shareholder register has changed.
4. Account tabs are only profile, preferences and security. Extend the page navigation to include shareholder profile, social connections, private Vault, communication preferences and change history, with route-level permissions where appropriate.
5. Shareholder data should come from the existing `/api/shareholders/me` contract and show linked/unlinked/inactive states; never resolve it from a client-provided user/shareholder ID.
6. UserMenu's avatar binding must be checked against the actual auth payload contract; the AccountProfile interface currently has no avatar field. Do not fabricate a URL or use an arbitrary public upload URL.
7. Communication Hub currently presents notifications and announcements. Chat UI must not be added as a fixture-only front end before real API membership, message and attachment authorization contracts exist.
8. No Vault UI should call generic tenant file endpoints as if those files were private.

## 4. Proposed Profile experience

### Header and profile entry
- Circular server-backed photo or generated initials/avatar via BaseAvatar.
- Display name, verified status and accessible account menu.
- Shared avatar/name across Workspace, Portal, Administration and Finance shells, subject to each app's existing identity visibility rules.

### Profile sections
1. Overview — avatar, display name, contact verification and account status.
2. Personal information — bilingual legal name, preferred name, date of birth only if approved, nationality/citizenship and other purpose-limited demographics.
3. Address — structured country/region/zone/woreda/kebele/town/street/postal fields with locale-aware rendering.
4. Shareholder profile — own shareholder link, shareholder number, approved name and address, certificate/holding/dividend summaries only where existing domain permissions allow.
5. Change requests — submitted values, pending/review/approved/rejected state, decision note and evidence status.
6. Security — password, recognized devices/sessions, existing device PIN and TOTP enrollment/status; do not imply that device PIN is an account-wide PIN.
7. Social connections — supported URLs and per-link visibility.
8. Personal Vault — owner-only storage UI, only after the dedicated API and privacy boundary pass tests.
9. Communication — inbox, chats, groups, invitations and contact controls, progressively enabled as APIs become available.
10. Preferences — locale, timezone, notification and privacy settings.

## 5. Change-request UX

- Show a field-level diff before submission.
- Distinguish immediately saved account preferences from verified contact changes and authoritative Person/Shareholder changes.
- For register-sensitive fields, show “Submitted for review” and the request reference; do not show the new value as approved.
- Display who must review only when the server returns the authorized approver workflow label; do not infer approval rights from client roles.
- On approval, refresh profile, People and shareholder projections from server sources.
- On rejection, preserve approved values and show the reason/next allowed action.
- Provide accessible status, loading, validation and error states in Amharic and English.

## 6. Cross-app and security UX

- AppShell is the common entry point; reuse shared components and token system.
- Keep each app's existing route guards and application-entry plus page/feature permissions.
- UI permission checks are presentation only; API is authoritative.
- Profile preview in people lists and communication must reveal only fields permitted by the server.
- Vault must not be exposed in global search, shared file pickers, group attachments or admin file listings.
- Social URLs open externally and do not create authentication trust.
- Support responsive desktop/tablet/mobile layouts, keyboard navigation, reduced motion, high contrast and screen-reader labels.

## 7. A3 App work packages

| Package | Scope | Acceptance |
|---|---|---|
| APP-A3.1 | Header avatar and Profile overview | Shared BaseAvatar, verified payload contract, all authenticated shells |
| APP-A3.2 | Personal information and structured address | Amharic/English, validation, pending/approved field state |
| APP-A3.3 | Shareholder identity card and change-request UI | Server-resolved own shareholder only, CEO/Governance workflow state from API |
| APP-A3.4 | Security settings | Existing password/session/PIN/TOTP APIs; no duplicate credential store |
| APP-A3.5 | Social links and privacy | Per-link visibility, server validation and accessible UI |
| APP-A3.6 | Vault client | Only after owner-isolation and encryption API acceptance |
| APP-A3.7 | Communication extension | Chat/group/invitation UI only after real API contract and negative authorization tests |
| APP-A4 | Exact App/API pair verification | Immutable API SHA pin, exact App SHA, all app builds and browser/contract tests |

## 8. A2 disposition

**PARTIAL / implementation entry blocked pending API contracts.** Existing Account Center, AppShell UserMenu, BaseAvatar, Shareholder self-service, People and notifications are reusable. Direct/group chat, Vault, avatar persistence, profile-change approval and richer demographic/address contracts are not confirmed as implemented.

No frontend source, dependency, production configuration, API contract or deployment was changed by this assessment.
