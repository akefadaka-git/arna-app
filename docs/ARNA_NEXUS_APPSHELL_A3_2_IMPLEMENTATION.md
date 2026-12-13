# ARNA NEXUS A3.2 — AppHeader and command search

**Status:** implementation candidate; verification pending  
**Parent A3.1 candidate:** `67837fe8b97b9149302e4263385d0d034e145761`  
**Scope:** shared AppHeader and AppHeaderNavigation only, plus focused contract/browser tests.

## Decisions

1. Keep `AppHeader` as the composition-only shell primitive. Preserve its existing slots, `sticky=false` default, mobile-menu event and drawer ownership.
2. Reduce the header's four visual rows to three: brand/actions, company identity/tagline-search, and breadcrumbs. Retain Light Fusion semantic colors, spacing/elevation tokens, scroll-safe action controls, reduced-motion and forced-colors handling.
3. Extend the existing native `dialog` search in `AppHeaderNavigation`; do not add a second command-palette implementation.
4. Search both existing account-visible navigation destinations and the authenticated launcher catalogue supplied by AppShell.
5. Treat the API-filtered launcher catalogue as the authorization source. Include only active, frontend-ready applications and validate every destination with `resolvePlatformApplicationDestination`. The destination helper accepts only approved `*.maalearna.com.et` hosts and excludes the public website and API host.
6. Preserve Ctrl/Cmd+K, arrow-key selection, Enter activation, Escape closure, focus restoration and localized Amharic/English labels.

## Implementation

- `AppHeader.vue`: compact three-row responsive grid; existing controls and slot contracts unchanged.
- `AppHeaderNavigation.vue`: typed page/application result model; localized app name/description; slug/name/description search; validated application navigation; catalogue loading/error states; keyboard shortcut metadata.
- `PlatformAccessLinks.vue`: share the same destination validator rather than maintaining a duplicate host-validation implementation.
- Tests: responsive header contract, command-search contract, fixture data containing one approved application and one rejected external host, and mounted browser coverage for localized authorized results.

## Explicit exclusions

- No server-side authorization or API contract change.
- No client-side invention of permissions; search consumes only the authenticated API catalogue.
- No arbitrary URL/scheme navigation.
- No public-site links in authenticated command search.
- No new design tokens or token-value changes.
- No new command actions that mutate data.
- No merge, deployment, or production database changes.

## A4 acceptance gates

- Exact checked-out SHA assertion and ancestry confirmation.
- Type-check and all five platform builds.
- Existing contracts plus the new AppHeader/search contracts.
- Mounted browser test for authorized app results, Amharic/English labels, rejected hosts, keyboard selection, Escape and focus restoration.
- All authenticated host/browser and public boundary checks.
- Responsive screenshots at 320, 360, 390, 640, 768, 1024, 1280 and 1440px; inspect header height, no horizontal page overflow, visible controls and open search dialog.
- WCAG 2.2 AA serious/critical scan, reduced-motion and forced-colors checks.
- Inspect every workflow job, step, skip reason, log and screenshot artifact before accepting A3.2.

A3.2 remains a draft candidate until those exact-SHA gates pass and independent review is complete.
