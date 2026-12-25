# ARNA Admin Access Control — Frontend Contract R1

**Target App main observed:** `a1bcafe76d179f5d13278017b9603952f97cc285`

This is the frontend implementation contract for the tenant-access R1 backend. It extends the existing Admin route tree; it does not replace AdminLayout, shared authentication guards, or the frozen dashboard landing route. It must not be treated as an API implementation until the API R1 merge candidate exposes and passes the matching contract.

## 1. Permission registry — exact backend slugs

Import these identifiers from one typed registry. Do not create UI-only aliases.

```ts
export const ACCESS_PERMISSIONS = {
  read: 'platform.access.assignments.read',
  manage: 'platform.access.assignments.manage',
  overrides: 'platform.access.overrides.manage',
  audit: 'platform.access.audit.read',
} as const

export type AccessPermission =
  typeof ACCESS_PERMISSIONS[keyof typeof ACCESS_PERMISSIONS]
```

The Admin application shell still requires `app.admin.access`. Each page/operation additionally checks its matching access permission. The backend remains authoritative; route guards are a navigation/UX boundary only and never replace API authorization.

## 2. API envelope and DTOs

The API base path is `/api/admin/tenant-access`. Tenant context is supplied through the existing trusted tenant-context mechanism (`X-Tenant-ID` in the current HTTP contract). Do not put tenant_id, assigned_by, revoked_by, or effective permission results in client-controlled request bodies.

```ts
export interface ApiEnvelope<T> {
  success: true
  data: T
}

export interface ApiFailure {
  success: false
  error: { code: string; message: string; request_id?: string }
}

export interface Page<T> {
  data: T[]
  current_page: number
  per_page: number
  last_page: number
  total: number
  from: number | null
  to: number | null
}

export type AssignmentStatus = 'active' | 'revoked' | 'expired'

export interface TenantAccessGroup {
  id: number
  tenant_id: number
  name: string
  slug: string
  is_active: boolean
  active_memberships_count?: number
  created_at: string
  updated_at: string
}

export interface TenantAccessGroupMember {
  id: number
  user_id: number
  first_name_am?: string | null
  first_name_en?: string | null
  father_name_am?: string | null
  father_name_en?: string | null
  grandfather_name_am?: string | null
  grandfather_name_en?: string | null
  email?: string | null
  status: AssignmentStatus
  valid_from?: string | null
  valid_until?: string | null
}

export interface TenantRoleSummary {
  id: number
  slug: string
  name_am: string
  name_en: string
  description_am?: string | null
  description_en?: string | null
  permissions_count?: number
}

export interface TenantPermissionSummary {
  id: number
  slug: string
  name_am: string
  name_en: string
  category: string
  scope: 'tenant'
}

export interface AssignmentLifecycle {
  id: number
  tenant_id: number
  status: AssignmentStatus
  assigned_at: string
  assigned_by: number
  reason: string
  valid_from: string
  valid_until: string | null
  revoked_at: string | null
  revoked_by: number | null
  revocation_reason: string | null
  expired_at: string | null
}

export interface UserRoleAssignment extends AssignmentLifecycle {
  user_id: number
  role_id: number
}

export interface GroupRoleAssignment extends AssignmentLifecycle {
  group_id: number
  role_id: number
}

export interface ScopedPermissionAssignment extends AssignmentLifecycle {
  subject_type: 'user' | 'group'
  subject_id: number
  permission_id: number
  scope_type: 'tenant'
}

export interface TenantPolicyAssignment extends AssignmentLifecycle {
  assignment_type: 'role' | 'permission'
  target_id: number
  role_id: number | null
  permission_id: number | null
}

export interface EffectiveGrant {
  permission: TenantPermissionSummary
  source_type:
    | 'user_role'
    | 'group_role'
    | 'tenant_policy'
    | 'direct_permission'
    | 'group_permission'
  source_assignment_id: number
  role_id?: number
  group_id?: number
  valid_from: string
  valid_until: string | null
}

export interface UserEffectiveAccess {
  user_id: number
  tenant_id: number
  roles: Array<TenantRoleSummary & {
    source_type: 'user' | 'group' | 'tenant_policy'
    source_assignment_id: number
    group_id?: number
  }>
  grants: EffectiveGrant[]
}

export interface AccessAuditEntry {
  id: number
  tenant_id: number
  actor: { id: number; display_name: string }
  action: string
  target_type: string
  target_id: number
  reason: string
  before: Record<string, unknown> | null
  after: Record<string, unknown> | null
  created_at: string
}
```

All timestamps are ISO-8601. IDs remain numeric. Never use role names, translated labels, or display text as permission identifiers.

## 3. Typed API client

Create `src/features/admin/access-control/api/tenantAccessApi.ts` with one method per endpoint. All calls use the existing authenticated API client, attach the active tenant context, normalize the ARNA envelope, and preserve server error codes/request IDs.

| Client method | HTTP endpoint |
|---|---|
| `listGroups(params)` | GET `/groups` |
| `getGroup(id)` | GET `/groups/{id}` |
| `createGroup(input)` | POST `/groups` |
| `addGroupMember(groupId,input)` | POST `/groups/{id}/members` |
| `revokeGroupMember(groupId,userId,reason)` | DELETE `/groups/{id}/members/{userId}` |
| `listRoles(params)` / `getRole(id)` | GET `/roles`, `/roles/{id}` |
| `listPermissions(params)` | GET `/permissions` |
| `listUsers(params)` / `getUser(id)` | GET `/users`, `/users/{id}` |
| `getUserAssignments(id)` | GET `/users/{id}/assignments` |
| `assignUserRole(userId,input)` | POST `/users/{id}/roles` |
| `revokeUserRole(assignmentId,reason)` | DELETE `/user-role-assignments/{id}` |
| `assignUserPermission(userId,input)` | POST `/users/{id}/permissions` |
| `assignGroupRole(groupId,input)` | POST `/groups/{id}/roles` |
| `revokeGroupRole(assignmentId,reason)` | DELETE `/group-role-assignments/{id}` |
| `assignGroupPermission(groupId,input)` | POST `/groups/{id}/permissions` |
| `revokePermission(assignmentId,reason)` | DELETE `/scoped-permission-assignments/{id}` |
| `assignPolicyRole(input)` / `assignPolicyPermission(input)` | POST `/policies/roles`, `/policies/permissions` |
| `revokePolicy(assignmentId,reason)` | DELETE `/tenant-policy-assignments/{id}` |
| `getAuditHistory(params)` | GET `/audit-history` |

Write payloads:
- group: `{ name: string; slug: string }`
- membership: `{ user_id: number; reason: string; starts_at?: string; ends_at?: string | null }`
- role assignment: `{ role_id: number; reason: string; starts_at?: string; ends_at?: string | null }`
- permission assignment: `{ permission_id: number; scope_type: 'tenant'; reason: string }`
- policy role: `{ role_id: number; reason: string; starts_at?: string; ends_at?: string | null }`
- policy permission: `{ permission_id: number; reason: string; starts_at?: string; ends_at?: string | null }`
- all revocations: `{ reason: string }`

Never retry a non-idempotent grant automatically after an ambiguous network failure. Refresh assignments and audit history first; treat HTTP 409 as a controlled active-assignment conflict.

## 4. Route tree and guards

Extend `src/router/routes-admin.ts` with feature routes as siblings of the existing `admin-home` child. Keep AdminLayout and current root/`launcher` redirects intact.

| Route | Page | Required permission |
|---|---|---|
| `/admin/access-control` | AccessControlOverviewPage | assignments.read |
| `/admin/access-control/groups` | AccessGroupsPage | assignments.read |
| `/admin/access-control/groups/:groupId` | AccessGroupDetailPage | assignments.read |
| `/admin/access-control/roles` | AccessRolesPage | assignments.read |
| `/admin/access-control/permissions` | AccessPermissionsPage | assignments.read |
| `/admin/access-control/users` | AccessUsersPage | assignments.read |
| `/admin/access-control/users/:userId` | UserAccessDetailPage | assignments.read |
| `/admin/access-control/simulator` | EffectiveAccessSimulatorPage | assignments.read |
| `/admin/access-control/audit` | AccessAuditHistoryPage | audit.read |

Use route metadata with stable identifiers:
```ts
meta: {
  requiresAuth: true,
  requiresTenant: true,
  permission: ACCESS_PERMISSIONS.read,
}
```

The shared guard must:
1. Require authentication before evaluating access metadata.
2. Require a resolved active tenant and active membership.
3. Fail closed while access context is loading, stale, missing, or unknown.
4. Redirect unauthenticated users through the existing safe-login redirect.
5. Show a dedicated forbidden state for a confirmed missing permission; do not redirect in a loop.
6. Re-check access after tenant switch, logout/login, and permission-cache/version changes.
7. Keep backend 401/403/404/409 responses authoritative; hiding a button is not authorization.

For write controls, check the corresponding manage/overrides permission in the page and still rely on the API to reject unauthorized writes.

## 5. Page implementation slices

1. **Overview** — active groups, active direct/group/policy assignments, pending lifecycle expirations, recent audit events. All cards link to permission-gated detail pages.
2. **Groups** — searchable/paginated list, create group, active state; detail tabs for members, role grants, and permission overrides. Revocation requires a reason dialog and displays retained history.
3. **Roles** — tenant-scoped role catalogue and role detail with permissions; read-only until role CRUD/role-permission endpoints are explicitly part of the API contract.
4. **Permissions** — searchable catalogue grouped by category and scope. Display exact slug, translated labels, and source registry; no UI-created permissions.
5. **Users** — tenant-scoped search and user access detail. Show direct role grants, inherited group roles, policy grants, direct permissions, validity windows, and lifecycle state.
6. **Effective-access simulator** — select a tenant member and render server-resolved roles/grants with source assignment links. Never calculate effective access only in the browser.
7. **Audit history** — tenant-filtered server pagination, actor/action/target/date filters, before/after snapshots, reason, and request correlation ID. Read-only.

Shared components: `AssignmentStatusBadge`, `ValidityWindow`, `AssignmentSourceChip`, `RevocationReasonDialog`, `PermissionSlug`, `TenantAccessDataTable`, `AuditDiffViewer`, `EffectiveGrantList`.

## 6. Acceptance and release gates

- Unit: DTO parsing, envelope/error normalization, pagination, route permission metadata.
- Component: loading/empty/error/forbidden states, required revocation reason, 409 conflict handling, no cross-tenant data rendering.
- Router: unauthenticated redirect, no tenant, inactive membership, each permission slug, stale permission cache, tenant switch.
- API integration: all read/write/revoke endpoints, tenant header, actor/tenant server authority, audit event visibility, lifecycle retention.
- Accessibility: keyboard navigation, labels, focus management, table semantics, Amharic/English text, responsive admin shell.
- Exact-SHA CI for App and API is a separate gate. A passing App build does not imply API contract acceptance. Merge and deployment are separate approvals.

## Current disposition

This document defines the DTO, permission, route, guard, page, and acceptance contract. It does not claim that the Vue pages or API integration already exist. Implement only after the API R1 schema, endpoint response shapes, permission catalogue, and authorization resolver are reconciled and frozen on a current-main candidate.
