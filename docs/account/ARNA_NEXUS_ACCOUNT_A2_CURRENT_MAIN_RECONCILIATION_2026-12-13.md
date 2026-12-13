# ARNA NEXUS App — A2 Current-Main Reconciliation Addendum

Date: 2026-12-13

## Exact source and branch reconciliation

- Current App main: 9f4b46beb767fd89c93941a37c38466ceed6b6ce.
- Previous A2 branch merge base: 229e397e8a82814d8198c9226108b90e66b159ab.
- Previous account candidate was 19 commits behind current main and diverged; it is superseded for implementation.
- Current implementation branch is recreated from the exact current main SHA: feat/account-nexus-a3-2026-12-13-r2.
- No main ref was changed.

## Current-main account findings

1. Shared UserMenu remains in src/layouts/AppShell/UserMenu/UserMenu.vue. All four authenticated shells use getArnaUserMenuItems(localeStore.locale) and the shared shell labels. Current action IDs are profile, preferences, security and logout. Source comments still contain stale logout-only wording and should be corrected during the bounded runtime refactor.
2. Account profile client fields include id, name, first_name_am/en, father_name_am/en, grandfather_name_am/en, address, email, locale and default_tenant_id. Profile update type allows bilingual first/father/grandfather names and address only.
3. AccountCenterView still exposes profile, preferences and security sections. Password update and session list/revoke are present. No avatar, social profile, OAuth connection or generic share UI was found in the current account client.
4. tests/account-center-contract.test.mjs asserts the four existing menu IDs, all four authenticated shell routes, shared account center route registration, API paths and six-character password behavior. It does not yet assert the new social action or new features.
5. .github/workflows/frontend-ci.yml supports reusable workflow_call input target_sha and already runs the account contract test, type-check, five independent builds, build verification and browser checks. The main exact-sha-verification.yml is stale: it hardcodes a historical SHA and only runs on a main push. The r2 candidate must replace this wrapper with exact candidate push/PR/dispatch behavior.

## Frozen design decisions

- Five concise menu actions: profile, preferences, security, social, logout. The trigger itself carries the identity summary; no separate account menu row. Sharing is contextual, not a top-level menu action.
- Dropdown must consume a narrow summary read model; it must not display the broad legacy profile response or permission collection.
- Four-shell parity and public-site isolation are mandatory.
- All five builds remain required: Workspace, Portal, Administration, Finance and Public.
- No functional code or production changes are authorized by this A2 addendum.

## Status

A2 current-main source reconciliation: complete for the account menu, account client/view, four shell consumers, account contract test and frontend CI paths listed above. A3.0 contract freeze remains separate from implementation. The superseded candidate branch is retained for traceability; use r2 for future work.
