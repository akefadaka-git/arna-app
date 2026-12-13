# ARNA NEXUS A3.3 — Account Security UI

Date: 2026-12-13  
Branch: `feat/account-nexus-a3-3-2026-12-13`

The shared Account Center Security tab is extended for the same four authenticated shells: Workspace, Shareholders Portal, Administration and Finance.

## User flows

- MFA status is loaded with the account profile, preferences and recognized device sessions.
- Enrollment requires the current password. The one-time setup secret is displayed for manual authenticator-app entry; the six-digit code confirms enrollment.
- Recovery codes are displayed only after enrollment confirmation or successful rotation. They remain in view state until the user acknowledges storage; they are never persisted by the client.
- Recovery-code rotation requires a current TOTP or unused recovery code.
- MFA disable requires a current six-digit TOTP code.
- Device session rows show platform, app version, last activity and expiry. Only active recognized device sessions are presented; the UI does not claim to list every browser context.
- Amharic and English labels are provided for MFA and session-security controls.

A3.5 social-provider authorization and A3.6 secure sharing are unchanged and remain deferred.
