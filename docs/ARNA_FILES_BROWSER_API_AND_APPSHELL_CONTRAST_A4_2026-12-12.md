# ARNA Files browser/API integration and AppShell contrast verification

Date: 2026-12-12

## Exact repository pair

- App candidate: the exact pull-request head SHA selected by the workflow.
- API candidate: `e8fa312e6105a9bedffe1de6c8f126dc0ace2907` (PR #317; multipart visibility boolean fix).
- The workflow checks both checked-out SHAs before installing or running the integration environment.
- MySQL is a disposable GitHub Actions service. No production endpoint, database, credential, or Plesk environment is used.

## Files coverage added

The workflow now creates disposable tenant, user, role, permission and Sanctum-token fixtures, starts the pinned Laravel API and App Vite server, and drives real HTTP requests from Chromium to the running API.

Covered operations:
- Multipart PDF upload and persisted file identity.
- Tenant-scoped file listing and metadata read.
- Streamed file download and payload verification.
- Metadata update.
- Permission-denied download and upload for a limited user.
- A second tenant's upload and proof that it is absent from the first tenant's list.
- Rejection when a user attempts to select a tenant for which they have no membership.
- Soft delete, recycle-bin listing and restore.

The existing Laravel `FileSecurityTest` suite and App permission-workflow contract suite remain in the gate.

### Coverage boundary

This is live browser-to-API HTTP integration coverage with real CORS, Sanctum bearer authentication, MySQL persistence, tenant selection and API authorization. The API candidate also normalizes multipart `is_public=0|1` to a PHP boolean, with dedicated API regression coverage. The fixture page is a browser harness, not the production Files list/detail UI. It therefore does not certify every Files UI interaction, preview renderer, public share lifecycle, folder/tag/favorite workflow, or every file format. Those remain separate UI/API coverage candidates.

## AppShell contrast findings

The prior AppShell launcher Axe output contained no Axe violations. Axe reported 23 `color-contrast` nodes as *incomplete* because the text sits over CSS gradient backgrounds; Axe could not resolve the composite background automatically. This is not evidence of 23 confirmed contrast failures.

The added Chromium gate:
- Requires Axe to continue reporting zero actual violations.
- Requires every contrast-incomplete node to be specifically attributable to a gradient-background limitation.
- Resolves each target's foreground color and the computed gradient stop colors in the browser.
- Calculates contrast against every sampled stop.
- Applies WCAG AA thresholds: 4.5:1 for normal text and 3:1 for large/bold text.
- Runs in both Amharic and English.

If any measured ratio fails, the gate fails and the affected semantic color token or component surface must be corrected before acceptance. The existing Light Fusion palette and PNG brand assets remain unchanged.

## Acceptance and limitations

- A green Files workflow is evidence for the tested Files API lifecycle and authorization paths on the exact App/API SHA pair, not full API certification of all five applications.
- A green contrast gate resolves the Axe gradient-incomplete cases only for the mounted launcher/AppShell states and locales tested. It does not replace a complete WCAG 2.2 AA audit of every route and interaction.
- No production deployment, migration, seeding, or data mutation is performed.
