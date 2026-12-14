# ARNA Calendar A3.1 — Dashboard App implementation progress

Status: **IN PROGRESS — exact-SHA verification pending**

Base contract: API A3.0 application and expanded API contract freeze.  
A3.0 Launcher and access gate: verified on App SHA `40b63219fea91e819101e486657c5ae4b0eea4f8`.

## Implemented in this increment

- Added a typed `CalendarDashboardRecord` and `listCalendarDashboard` client for the authenticated tenant-context API.
- Added a personalized dashboard overview for today's events, upcoming events, appointments and pending invitations.
- Added explicit source availability display for deadlines, approvals, organization activity, project, plan, performance and reminder projections.
- Preserved the existing Calendar workspace, event composer, recurrence behavior, date preferences and Launcher route.
- Extended the Calendar workspace contract test for the dashboard API and visible source status.

## Verification to complete

- Type-check and all five platform builds on the exact A3.1 App head SHA.
- Calendar workspace contract and browser regression tests.
- Confirm graceful fallback if the dashboard endpoint is temporarily unavailable; the existing Calendar workspace remains usable.

## Boundaries

No merge or deployment is part of this increment. The A3.1 PR remains draft until exact-SHA evidence is complete.

## Additional source-backed dashboard sections

- Typed and rendered overdue tasks and upcoming deadlines from the D08-owned Task projection.
- Added Calendar-category notifications from the canonical notification inbox and scheduled pending reminders from the Calendar reminder outbox.
- Added Team activity and Department activity panels from the permission-scoped Organization audit projection.
- Added visible source-availability handling for each new panel; unavailable sources do not render fabricated empty business records.
- Extended the workspace contract tests for all added payload types and panels.

## Remaining source-backed work

- Pending approvals remain gated on authoritative workflow-specific approver policies and separation-of-duties checks.
- Project milestones, Plan checkpoints and Performance checkpoints remain unavailable because no authoritative source adapters are established in the API repository.
