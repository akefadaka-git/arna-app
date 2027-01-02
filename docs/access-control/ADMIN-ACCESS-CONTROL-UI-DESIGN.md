# ARNA Administration — Access Control UI Design

Status: A3 implementation contract
Branch: `a3/access-control-admin-ui-20261217`
Base: `a1bcafe76d179f5d13278017b9603952f97cc285`

## 1. Information architecture

Add a central **Access Control** navigation group to the Administration application:

1. Overview
2. Applications
3. Permissions
4. Roles
5. User Assignments
6. Access Adjustments
7. Audit & Reviews

The existing Administration shell and visual tokens are retained. The UI is Amharic-first with English fallback and responsive table/card layouts. Every page uses the API as the source of truth; the frontend never computes authoritative permissions.

## 2. Page specifications

### 2.1 Access Control Overview — `/admin/access`

Purpose: operational summary and risk review.

Cards:
- Registered applications / active / frontend-ready
- Active roles / custom roles
- Active users with roles
- Temporary grants expiring within 7/30 days
- Pending approvals
- Recent access changes

Sections:
- Application readiness and permission coverage
- Recent role/user changes
- Expiring grants and assignments
- High-risk permissions and unreviewed access

Actions: Open applications, manage roles, review expiring access. No direct mutation from summary cards.

### 2.2 Applications — `/admin/access/applications`

Table fields: Amharic/English name, slug, domain/path, active state, frontend-ready state, required app permission, number of roles granted, last verified build/evidence reference.

Detail drawer/page:
- Enable/disable application
- Set frontend readiness only with build/deployment evidence
- Inspect required app-level permission
- Inspect role coverage
- Preview which roles/users will see the app in Launcher

Safety: disabling an application hides it from Launcher and blocks destination access; do not delete registry identities. Launcher itself remains universally accessible to active authenticated tenant members. Public corporate website is not an authenticated application.

### 2.3 Permission Catalogue — `/admin/access/permissions`

Search/filter by application, module/category, scope, system/custom, active state.

Hierarchy:
Application → Module → Feature/Resource → Actions.

Permission detail:
- Immutable slug
- Amharic/English name and description
- Application and scope
- System-critical indicator
- Roles using it
- Direct user overrides using it

Only authorized administrators may create tenant-scoped custom permissions or change display metadata. System permission slugs are immutable; do not allow deleting permissions in use.

### 2.4 Role Management — `/admin/access/roles`

List: role name, slug, scope, tenant/application, active state, users assigned, permission count, system/custom marker.

Create/edit flow:
- Name and description in Amharic and English
- Scope: platform / tenant / application
- Application or tenant binding when relevant
- Active state
- Permission matrix

Role detail tabs:
- Summary
- Application access
- Module/action permissions
- Assigned users
- Audit history

Permission matrix:
- Rows grouped by application/module/resource
- Columns: View, Create, Update, Delete, Approve, Post, Export, Configure where those canonical permissions exist
- Search and bulk selection
- Show system-protected permissions and why they cannot be granted
- Show current vs proposed differences before save
- Save transactionally with mandatory reason and optional approval reference

Actions: create, duplicate, edit, deactivate; do not hard-delete roles with assignments. Protect system roles and last administrator roles.

### 2.5 User Role Assignments — `/admin/access/assignments`

Search users by name/email/username/status/tenant. User detail panel shows current roles, scope, assigner, assigned date, start date, expiry, and status.

Assignment flow:
- Select one or more roles
- Choose tenant context where applicable
- Optional start and expiry
- Required business reason
- Approval reference for privileged roles
- Preview effective applications and sensitive authorities before saving

Support multiple roles. Do not silently replace existing roles unless the administrator explicitly selects a replace operation.

### 2.6 Individual Access Adjustments — `/admin/access/users/:id/access`

Three panes:
- Inherited role permissions
- Direct user grants
- Direct user denials

Each adjustment includes permission, effect, tenant scope, reason, start date, expiry, creator, approval reference, and status.

Show effective result and source:
- Granted by role
- Granted directly
- Denied directly
- Blocked by mandatory policy
- Not granted

Require a reason for every grant, denial, renewal, or revocation. Denials override normal role grants; user grants never bypass mandatory system/data policies. Revocation is soft/audited.

### 2.7 Effective Access Simulator

Available from role and user detail pages.

Inputs: selected user, tenant context, proposed role changes, proposed user overrides, target application/action, optional record ownership attributes.

Output:
- Allow / deny
- Effective permission
- Grant/denial source
- Data-scope result
- Mandatory policy blocks
- Explanation and evaluation timestamp

Simulation is read-only and does not impersonate the user or create a session.

### 2.8 Audit & Reviews — `/admin/access/audit`

Filters: actor, target user/role, permission, application, action, tenant, date range, outcome, reason.

Display before/after changes, reason, approval reference, timestamp, request ID, IP, actor. Append-only; no edit/delete controls.

Review queues:
- Expiring role assignments
- Expiring user overrides
- High-risk permissions
- Privileged role membership review

## 3. API integration contract

Use API endpoints documented in the API repository's `docs/access-control/ADMIN-ACCESS-CONTROL-BACKEND-DESIGN.md`. All data is fetched through the shared API client. Use typed DTOs, loading/empty/error states, pagination, server-side filtering, confirmation for privileged changes, and no-store responses.

No fake hardcoded success state. Mutations update the UI only after the API confirms success. Show validation errors returned by the API.

## 4. Route and permission contract

Routes are added to `src/router/routes-admin.ts` only after matching backend permission slugs are confirmed. Proposed route-level capabilities:
- `platform.access.read`
- `platform.access.applications.manage`
- `platform.access.permissions.read`
- `platform.access.permissions.manage`
- `platform.access.roles.read`
- `platform.access.roles.manage`
- `platform.access.assignments.read`
- `platform.access.assignments.manage`
- `platform.access.overrides.manage`
- `platform.access.audit.read`

These are design identifiers until added to the canonical API permission catalogue. Never ship frontend guards referencing unregistered permission slugs. Backend endpoints remain the enforcement boundary.

## 5. Accessibility and usability

- Amharic-first labels with English fallback.
- Keyboard-operable matrix and dialogs.
- Explicit text labels in addition to color/status indicators.
- Confirmation for high-impact actions.
- Responsive layout; matrix may use horizontal scroll on narrow screens.
- Clear distinction between app access, action permission, and data scope.
- Show why access is granted or denied, not just a green check or red cross.

## 6. Acceptance tests

- Routes appear only for authorized administrators.
- Unauthorized direct navigation is denied by API even if the UI is bypassed.
- Role permission changes display a before/after diff and persist only after API success.
- Multiple role assignments and expiry are represented correctly.
- Direct user denial visibly overrides role grant.
- Shareholder scope never exposes another shareholder's data.
- Application readiness and activation control Launcher visibility and destination access.
- Audit history is visible but immutable.
- Existing Applications page behavior remains intact.
- Type-check, unit/contract tests, admin route authorization tests, and production builds pass for workspace, portal, admin, and finance targets as applicable.
