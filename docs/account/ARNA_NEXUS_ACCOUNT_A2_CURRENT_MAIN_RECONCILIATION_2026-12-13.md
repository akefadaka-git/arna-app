# ARNA NEXUS App — A2 Current-Main Reconciliation Addendum

Date: 2026-12-13

## Exact source and branch reconciliation

- Current App main at reconciliation: 7fa94037ea58fc060a868ef445ba301e16dc41c1.
- Prior r2 candidate base: 9f4b46beb767fd89c93941a37c38466ceed6b6ce.
- Main advanced 38 commits after r2 was created. The compare showed changes in package.json, src/core/api/client.ts, AdminLayout.vue, routes-admin.ts and new Administration integration-center files/tests.
- Reconciliation of the changed account-adjacent files: AdminLayout still calls getArnaUserMenuItems(localeStore.locale) and getArnaShellLabels(localeStore.locale); the admin account route still resolves AccountCenterView.vue; API client additions preserve the existing api.get/api.patch surface used by account/api.ts; package.json retains test:account-center-contract and adds the Administration integration-center test.
- Current implementation branch is recreated from the exact current main SHA: feat/account-nexus-a3-2026-12-13-r3.
- No main ref was changed. r1/r2 candidates are retained for traceability; r3 is authoritative for future App work.

## Current-main account findings

1. Shared UserMenu remains src/layouts/AppShell/UserMenu/UserMenu.vue. All four authenticated shells consume the shared locale-aware menu definition. Current IDs are profile, preferences, security and logout. Stale comments still refer to logout-only behavior.
2. Account profile client fields include id, name, first_name_am/en, father_name_am/en, grandfather_name_am/en, address, email, locale and default_tenant_id. Profile update permits bilingual first/father/grandfather names and address only.
3. AccountCenterView exposes profile, preferences and security sections. Password update and session list/revoke exist. No avatar, social profile, OAuth connection or generic share UI is present in the account client.
4. tests/account-center-contract.test.mjs asserts the four existing IDs, all four shell consumers, account route registration, API paths, handlers and six-character password behavior. It does not yet test the proposed social menu action or new features.
5. The API profile GET remains a broad compatibility response; the dropdown must consume a narrow summary read model. The four authenticated applications are Workspace, Shareholders Portal, Administration and Finance. Public site remains separate.

## Frozen design decisions

- Five concise menu actions: profile, preferences, security, social, logout. The trigger itself carries the compact identity summary; no separate account row.
- Sharing is contextual, not a top-level menu action. Share-management settings may be reachable under Social & Privacy, but actual share authorization is resource-specific and server-enforced.
- Dropdown consumes a minimal summary endpoint/read model, not the broad legacy profile response or permission collection.
- Four-shell parity and public-site isolation are mandatory.
- All five independent builds remain required: Workspace, Portal, Administration, Finance and Public.
- No functional code, merge or production changes are authorized by this A2 addendum.

## Status

A2 current-main reconciliation: complete for the account menu, account client/view, four shell consumers, account contract test, API client compatibility and frontend CI paths listed above. A3.0 contract freeze is separate from implementation. Use r3 for App work.
