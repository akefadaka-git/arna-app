# ARNA NEXUS Account Experience — A3.4 Preferences and Notifications

Date: 2026-12-13  
Status: Implementation candidate; acceptance requires exact-SHA App/API evidence.  
Sequence: A3.4, following A3.3; A3.5 social-provider authorization and A3.6 secure sharing remain separate.

## Scope

The shared Account Center and shell notification center are consumed by Workspace, Shareholders Portal, Administration and Finance. Public corporate-site pages remain outside authenticated account controls.

## Preferences

The authenticated `/api/preferences` resource remains user-scoped and accepts only allowlisted preference keys. The existing fields remain:
- Content density: `comfortable` or `compact`.
- Dashboard default: `overview` or `calendar`.
- Email and device-delivery preference flags.
- In-app notification inbox filter: `notifications.in_app_unread_only` (boolean; default false).

The new unread-only setting is persisted in the existing `user_preferences` JSON record. Partial updates merge with stored preferences and safe defaults; unknown keys and non-boolean filter values are rejected. No user or tenant identifier is accepted from the client.

Locale is persisted through the existing authenticated `POST /api/locale` endpoint. The current canonical appearance remains the light theme; this package does not introduce unsupported dark/system variants.

## Notifications

The shared in-shell inbox remains tenant- and user-scoped and supports:
- Paginated notification retrieval and authoritative unread count.
- Mark one notification read and mark all read.
- Amharic/English localized titles and bodies.
- Allowlisted internal navigation targets only; resource references are never treated as URLs.
- Saved unread-only filtering, passed as the server-side `unread_only` query parameter.
- Reload after read mutations while the unread-only filter is active.

The unread-only preference is a presentation filter. It does not disable security notifications or suppress server-side notification creation.

Email and device-delivery flags are persisted preferences only. The UI explicitly discloses that outbound delivery depends on the corresponding provider being configured; this package does not claim to implement email or push delivery providers.

## Acceptance

API:
- Feature tests cover defaults, authenticated writes, partial-merge preservation, per-user isolation and boolean validation.
- Include `tests/Feature/AccountPreferencesTest.php` in the focused MySQL acceptance workflow.
- Verify exact checked-out SHA, full PHPUnit suite, focused MySQL acceptance and skipped-step evidence.

App:
- Extend the existing Account Center contract test for the saved inbox filter and provider-availability disclosure.
- Verify Amharic/English rendering, shared route parity and all five application builds.
- Verify exact checked-out SHA and App/API pair manifest.

## Release exceptions and boundaries

- API issue #327: unresolved MySQL-only `AdminPlatformDomainInventoryTest` pagination discrepancy (expected 2, actual 4). This package does not suppress or claim to resolve it.
- API issue #329: A3.3 password-only login policy conflicts with the frozen MFA contract; resolve or amend by explicit owner decision before A3.3 production approval.
- Social-provider authorization remains A3.5.
- Secure sharing remains A3.6.
- No merge, production migration, seed or deployment is authorized by this package.
