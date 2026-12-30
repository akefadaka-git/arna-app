# ARNA App — Ethiopian Calendar API Integration

**Status:** A3 implementation increment; draft for review. This document does not declare A4 complete or authorize merge/deployment.

## API dependency

This App increment consumes the Calendar API contract in [arna-api PR #109](https://github.com/akefadaka-git/arna-api/pull/109), currently draft and unmerged. The App must not assume those endpoints are available in production until the API change is separately reviewed, merged and deployed through its own gates.

## Civil-date and instant rules

- All-day E.C. events submit `starts_on_ec` and `ends_on_ec` objects with integer `year`, `month`, and `day` fields. The API validates and converts these using its canonical Ethiopian calendar implementation.
- All-day G.C. events submit `starts_on` and `ends_on` date-only strings.
- Timed events remain explicit ISO-8601 instants with offsets plus an IANA timezone. The App uses the selected E.C./G.C. preference for date entry; the API returns authoritative `starts_at_ec` / `ends_at_ec` representations for E.C. display.
- Event list and occurrence-range requests send either Gregorian `from`/`to` values or E.C. `from_ec`/`to_ec` objects, never both. The API interprets E.C. event-list filters as inclusive Addis Ababa civil-day boundaries and converts those boundaries to UTC before querying timed instants.
- E.C. date display prefers API-provided `formatted_am` / `formatted_en` values. Timed E.C. display uses the API-provided `ethiopian_time` value, retaining `local_time` and timezone metadata in the typed contract.
- Gregorian canonical storage, absolute instants, timezone retention, tenant context and server authorization remain API-owned.

## Recurrence and exceptions

- The composer supports one-time and recurring all-day events.
- E.C. recurrence sets `calendar_system: ethiopian`; monthly recurrence follows the 13-month E.C. cycle and yearly recurrence follows the E.C. year boundary.
- An optional E.C. recurrence end date is sent as `recurrence_rule.until_ec`; it is omitted when no end date is selected.
- The App retrieves bounded occurrences through the API and supports cancelling a single occurrence using `original_starts_on_ec`.
- E.C. all-day occurrence moves submit the original, override-start and override-end E.C. date objects together. The API converts and persists the exception using its canonical civil-date path.
- Timed recurrence remains Gregorian-rule based in this API version; the App does not label timed recurrence as Ethiopian-native.

## Security and compatibility

- No tenant identifier is supplied by the browser; the shared API transport and server tenant context remain authoritative.
- Client permission checks are UX gating only. Calendar API middleware and domain authorization remain authoritative.
- No local E.C. persistence engine, runtime dependency, database migration, production database operation, merge, signing, or deployment is introduced by this App increment.
- The existing browser conversion helper remains only for local date validation and constructing timed-event instants; E.C. civil-date create/filter/exception operations use native API fields.

## Verification gates

- Frontend TypeScript check and all four static builds must pass on the exact PR head.
- Calendar contract tests must cover E.C. input/output/filtering, recurrence metadata, occurrence cancellation/move payloads, and preservation of tenant-context transport.
- Browser-level review must verify Pagume day 5/6 boundaries, E.C. month/year transitions, Amharic and English formatted payloads, timezone display, keyboard access and mobile layouts.
- API PR #109 exact-head A4 and independent security review remain separate prerequisites for release readiness.


## Current-main reconciliation — Governance and Organization links

This reconciliation is based directly on App main `f74815d3fcc66f6c5d353821cf1466e81a3e3bed`, not the stale PR #27 branch. It preserves the current Calendar workspace's task-deadline integration, resource reservations, recurrence handling, date/time conversion and navigation.

### Linked domain references

- The event composer can attach one or more Governance bodies as `governance:body` references with the `agenda` relationship. This supports existing Board, Committee, Subcommittee, Assembly and ad-hoc body records.
- The event composer can attach one or more existing Governance meetings as `governance:meeting` references with the `agenda` relationship. The current meeting API creates formal meeting records for Board and General Assembly bodies.
- The event composer can attach one or more active Organization units as `organization:unit` references with the `context` relationship.
- The event composer can attach D08 follow-up tasks as `task:task` references with the `related` relationship.
- Governance body options are loaded only when the authenticated user has `governance.body.view`.
- Governance meeting options are loaded only when the authenticated user has `governance.meeting.view`.
- Organization unit options are loaded only when the authenticated user has `organization.unit.view`.
- Follow-up task options use the existing task-deadline query and are loaded only when the authenticated user has `task.view`.
- The API remains authoritative. Calendar links do not grant access to a linked meeting or unit; the event response includes only references the actor is allowed to view.

### Companion API dependency

API PR #335 adds the missing `governance:meeting` allowlist adapter and requires the owning Governance `governance.meeting.view` permission. Organization-unit links already use `OrganizationUnitPolicy::view`. This App candidate pins the exact API PR #335 head in `docs/account/ARNA_NEXUS_ACCOUNT_SHA_PAIR.json`. Do not merge the App candidate until API PR #335 is merged and the exact-pair workflow passes.

### Governance classification boundary

The current Governance meeting API's `meeting_kind` vocabulary is `general_assembly` and `board`. The meeting's `governance_body_id` remains the authoritative body association. Calendar can schedule appointments against any existing Governance body (including Board, Committee, Subcommittee, Assembly and ad-hoc bodies) without inventing a new Governance meeting kind. Department and management structures are represented through Organization units; the active-unit selector is not limited to departments. The Calendar UI must preserve that ownership boundary.


- Browser acceptance selects a Committee body, a Board meeting, a Department unit and a D08 follow-up task in one Calendar event and verifies all four typed link references.

### Still outside this candidate

- Committee-specific meeting-kind expansion, management meeting workflow semantics, department meeting workflow semantics, quorum/agenda/minutes/resolution UI and meeting-pack generation require their own owning-domain contracts.
- This candidate links existing canonical meetings and units; it does not duplicate or create Governance meeting records.
- External calendar synchronization and production reminder delivery remain separate work.
