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
