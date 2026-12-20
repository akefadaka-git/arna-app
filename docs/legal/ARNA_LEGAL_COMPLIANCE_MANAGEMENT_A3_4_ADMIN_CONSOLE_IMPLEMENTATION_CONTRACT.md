# ARNA Legal & Compliance Management — A3.4 Admin Console Implementation Contract

| Field | Value |
|---|---|
| Specification | ARNA-LEGAL-A1-001 v1.1 (Owner approved and frozen) |
| Stage | A3.4 — Admin Console |
| Branch | `feat/legal-content-a3-admin-console` |
| App base SHA | `9560558bce907ba3e4636c22fdd0f277839315f8` |
| API candidate SHA | `62b5ee5e5af591fc4ef3e1ebdfb58bb44519d056` |
| API verification | [Run #50621856659](https://github.com/akefadaka-git/arna-api/actions/runs/50621856659) — both jobs successful |
| Status | UI contract mapped; implementation not yet complete |

## 1. Scope

Implement the Legal & Compliance Management module inside the existing Admin Console shell. Preserve the existing public Legal Center routes and static content. The first UI slice may call only the verified draft/review/evidence API surface. Corporate approval, signing, publication, unpublication, public API integration and production cutover remain disabled.

## 2. Verified frontend integration conventions

- Admin shell: `src/layouts/AdminLayout/AdminLayout.vue`.
- Admin route registry: `src/router/routes-admin.ts`; each feature child uses `meta.permission`.
- Sidebar navigation: `src/router/admin-labels.ts`; each nav entry's permission must match its route.
- API transport: `src/core/api/client.ts` is the sole HTTP transport. Feature modules must use `api.get`, `api.getWithMeta`, `api.post`, `api.patch`; no direct Axios/fetch instances.
- Auth permissions: `src/stores/auth.ts`; use exact `hasPermission` / `hasAnyPermission` checks for affordances. The API remains the authorization boundary.
- Shared page patterns: `PageHeader`, `Card`, existing AppShell tokens, responsive layout and test IDs.
- Amharic-first: all new user-facing labels require Amharic and English variants through the existing locale store pattern.

## 3. Nine-page information architecture

Base route: `/admin/legal-compliance`.

| Page | Route | Required UI capability |
|---|---|---|
| Legal Dashboard | `/admin/legal-compliance` | Counts and queues only from authorized API data; explicit unresolved authority and operational blockers |
| Legal Content Library | `/admin/legal-compliance/library` | Search/filter/list by key, class, slug, state and timestamps |
| Version Editor | `/admin/legal-compliance/documents/:documentId/editor` | Create draft, edit allow-listed metadata, create immutable bilingual version |
| Review Workspace | `/admin/legal-compliance/documents/:documentId/review` | Exact version/locale review findings, disposition, issue severity and reason |
| Approval Workspace | `/admin/legal-compliance/approvals` | Read-only default-deny explanation; no active approval API or action |
| Publication Manager | `/admin/legal-compliance/publication` | Read-only default-deny explanation; no publication API or action |
| Evidence Register | `/admin/legal-compliance/evidence` | Display linked evidence metadata only; use File Management access for actual file viewing |
| Version & Archive Manager | `/admin/legal-compliance/documents/:documentId/versions` | Immutable version history, hashes, events; no destructive delete |
| Configuration | `/admin/legal-compliance/configuration` | Explain unavailable configuration and authority gates; no unverified role/retention controls |

Every route is authenticated and individually gated. Route permission and sidebar permission must be identical. No permission is inferred from a role name.

## 4. Verified API contract available to the UI

Base API prefix: `/api/admin/legal-content`.

| Method | Path | Permission |
|---|---|---|
| GET | `/` | `legal.content.view` |
| POST | `/` | `legal.content.create` |
| GET | `/{document}` | `legal.content.view` |
| PATCH | `/{document}/metadata` | `legal.content.update` |
| POST | `/{document}/versions` | `legal.content.version` |
| POST | `/{document}/submit` | `legal.content.submit` |
| POST | `/{document}/reviews` | `legal.content.review` |
| POST | `/{document}/return` | `legal.content.review` |
| POST | `/{document}/reject` | `legal.content.review` |
| POST | `/{document}/evidence-links` | `legal.content.evidence.link` |
| GET | `/{document}/events` | `legal.content.events.view` |

The API additionally requires `app.admin.access`, tenant membership, and for evidence links File Management authorization (`file.view` plus folder ACL). The UI must not attempt to bypass these controls.

## 5. Data and interaction rules

1. Treat API responses as authoritative; do not synthesize approval/publication states or counts from unrelated modules.
2. Preserve the Amharic and English snapshots exactly as returned. Never normalize or silently rewrite Amharic Unicode.
3. Show the manifest hash, locale hashes, version/revision, lifecycle state and event sequence where available.
4. A new version is a new immutable snapshot. Never edit an existing version in place.
5. Return/reject actions require a reason and remain separate from legal review findings.
6. Review actions require a reasoned finding for an exact locale/version. Show author/reviewer separation errors clearly.
7. Evidence references show file/version/immutable evidence ID/hash and classification metadata available from the API; never show storage paths or disk names.
8. Approval and publication pages must state that authority is unresolved and actions are unavailable. They must not show actionable controls.
9. Configuration must not expose unimplemented role grants, retention periods, legal-hold policy, authority assignments or signing-key controls as editable.
10. All mutations need loading, success, validation, conflict, forbidden, not-found and network-error states using the normalized API error contract.

## 6. Security and accessibility

- Sidebar filtering is a UX affordance only; server permission enforcement remains authoritative.
- Hide controls the user cannot invoke, but preserve explicit read-only explanations where the product requirement requires default-deny visibility.
- Never rely on a route guard alone for API security.
- No auto-grants, no platform-admin bypass, no role-derived authority assumptions.
- Keyboard operability, visible focus, semantic headings, labels and status announcements are required.
- Use stable `data-testid` hooks for route root, lists, forms, version rows, review actions and blocked-state notices.
- Support mobile layout and Amharic text wrapping without horizontal overflow.

## 7. Required frontend acceptance

- Route contract tests verify all nine route names/paths and permission alignment with navigation.
- API module tests verify exact endpoint/method/payload mappings and error propagation.
- Component tests cover bilingual editor, immutable version history, review, return/reject, evidence metadata, and default-deny approval/publication states.
- Permission tests cover absent/present permissions independently; UI visibility must not imply API authorization.
- Browser tests cover Amharic/English, mobile viewport, keyboard navigation, validation, conflict/403/404/network errors.
- Existing public `/legal` and `/legal/:slug` behavior must remain unchanged.
- Run frontend verification against the exact app candidate SHA; do not merge or deploy.

## 8. Explicit exclusions

No approval, signing, publication, public API, public cutover, role grants, retention configuration, legal-hold configuration, source authority assignment, production migration, merge or deployment is authorized by A3.4 UI work.
