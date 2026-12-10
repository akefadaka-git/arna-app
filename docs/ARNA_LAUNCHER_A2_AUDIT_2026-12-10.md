# ARNA Launcher A2 Read-Only Design and Integration Audit

- Date: 2026-12-10
- Repository: akefadaka-git/arna-app
- Audited ref: main
- Audited commit: ee6d7db2413706d49e0451fa55a6b67bb8e64fdc
- Scope: authenticated launcher, five application identity surfaces, brand assets, icon registry, design specifications, frontend/API registry contract, responsive/accessibility tests.
- Mode: read-only source inspection. No runtime or production UI was changed during A2.

## 1. Governing decisions

1. `docs/ARNA_DESIGN_SPEC_V2.0_LIGHT_FUSION.md` is the frozen A1 authority (2026-12-06): Light Fusion only, Amharic-first, Inter for English, Noto Sans Ethiopic for Amharic, warm ivory/enterprise blue/action blue/restrained gold, WCAG 2.2 AA.
2. `docs/ARNA_BRAND_IDENTITY_CONTRACT_A3.md` is the active application identity contract: user-facing product name ዓርና; canonical namespace ARNA; five surface names ወርክስፔስ, ባለአክሲዮን ፖርታል, አድሚንስትሬሽን, ፋይናንስ, የድርጅት ድረ-ገጽ.
3. `docs/ARNA_DESIGN_SYSTEM_2.0_IMPLEMENTATION_GUIDE.md` explicitly marks itself SUPERSEDED and its dark/system theme instructions must not be reintroduced.
4. `docs/ARNA_UI_UX_Enhancement_Master_Strategy_v1.2.md` predates Light Fusion and contains dual-theme instructions; retain as historical context only where conflicting.
5. `docs/BRAND_IDENTITY_MASTER_SPEC_V1.0.md` establishes The Living Path as a conceptual design language, not an asserted traditional Maale symbol. It forbids unapproved replacement/redrawing of the corporate emblem. Apply only where consistent with frozen Light Fusion.
6. `docs/ARNA_VISUAL_MEDIA_MOTION_LIBRARY_SPEC_v1.0.md` permits controlled 2D/CSS visual treatments and reduced-motion-aware effects; WebGL 3D models and 3D logo animation are deferred.

## 2. Source inventory and findings

### Launcher components
- `src/layouts/AppShell/LauncherGrid/LauncherGrid.vue` (blob 909402186cacd7c08b383073ce8e5580cec0c0ed): responsive semantic list grid, search, derived category filters, empty/no-results/error/loading states, Amharic labels, 280px min tile width, forced composition with existing state components.
- `src/layouts/AppShell/LauncherTile/LauncherTile.vue` (blob 2444ad1c429a2210ff7db4423f3699b1aa7ccc2b): bilingual labels, cross-origin anchor, launchability requires both is_active and is_frontend_ready, icon precedence API icon_key > optional prop > layout-grid, disabled state and forced-colors treatment.
- `src/features/launcher/service.ts` (blob 96f9be6e74876a86eb2e1c84a1e5c1b5c24c8a94): GET /api/launcher service; snapshots user/tenant identity to discard stale responses; does not decide authorization.
- `src/stores/launcher.ts` (blob c887951c5d431874260f7189a584e1df237e8622): tenant-scoped authorized application cache and typed registry metadata.
- `src/router/pages/LauncherRoute.vue` (blob f82596335da4530251e79b944696f4667183eaf8): launcher mounted inside authenticated shell; label source is `src/router/launcher-labels.ts`.
- `src/components/primitives/BaseIcon/BaseIcon.vue` (blob 06e8cc1fe40372da6bf07fe2315494bab4461f78): 56-entry Lucide-based icon registry; suitable for functional UI glyphs, not a substitute for bespoke application identity artwork.

### Brand and assets
- `src/layouts/AppShell/AranaBrand/AranaBrand.vue` (blob d2959a4d8135933db70d43465d59bbf628b9af9a): currently displays the full-resolution approved corporate emblem `/logo.png` at 36–56px; component history explicitly calls this an interim Path A and documents a future compact derivative. Preserve the emblem unchanged pending explicit review.
- Checked-in brand image inventory is limited to `public/logo.png`, `public/favicon.png`, `public/favicon.svg`, and `public/media/arna-visual-preview.svg`. No five-app icon/illustration family exists in the public asset tree.
- The five HTML entry documents use the same canonical `/favicon.png`; `public/favicon.svg` exists but is not approved as the canonical favicon and must not be activated.
- The current brand lockup is shared. No source-backed app-specific logo/lockup registry was found.

### Five application entry points
- Workspace: `workspace-entry/index.html`, `workspace-entry/main.ts`; imports shared `themes.css`.
- Shareholder Portal: `portal-entry/index.html`, `portal-entry/main.ts`; imports shared `themes.css`.
- Administration: `admin-entry/index.html`, `admin-entry/main.ts`; imports shared `themes.css`.
- Finance: `finance-entry/index.html`, `finance-entry/main.ts`; imports shared `themes.css`.
- Public Website: `public-entry/index.html`, `public-entry/main.ts`; separate public router and no authenticated shell; imports `themes.css` and calls `initializeThemePreference()`, whose current implementation hard-sets light. Public header must remain public-only.

## 3. API registry reconciliation

The API `database/seeders/Data/ApplicationRegistry.php` registers seven rows, not five application frontends:
- `portal`: icon_key users; frontend ready true.
- `finance`: icon_key wallet; frontend ready false at the audited API main.
- `hr`: icon_key briefcase; frontend ready false.
- `admin`: icon_key null; frontend ready false.
- `arna`: icon_key null; frontend ready false.
- `app`: icon_key home; frontend ready true.
- `launcher`: icon_key layout-grid; frontend ready false.

The public website is intentionally not an authenticated launcher application. Do not add it to GET /api/launcher or grant it SSO. The app slug is `app`, not `workspace`. Finance/Admin frontend readiness remains API-owned and must not be changed by visual work. HR and ARNA AI are registered future products, not part of the five current frontend surfaces.

## 4. Defect and gap register

| ID | Priority | Finding | Required disposition |
|---|---|---|---|
| L-A2-01 | P0 | Five surfaces have no first-class app identity asset family; only shared emblem/favicon and one visual preview exist. | Add bespoke but related five-icon identity assets; preserve corporate emblem. |
| L-A2-02 | P0 | Icon fallback and API icon_key are functional Lucide glyphs, not branded app artwork. | Add explicit slug-to-brand-asset registry; keep API icon_key for generic/legacy fallback and avoid changing API authorization. |
| L-A2-03 | P0 | App slug mismatch risk: Workspace is `app`; public site is not launcher-authorized. | Registry maps app/portal/admin/finance/public separately; public excluded from authenticated launcher. |
| L-A2-04 | P0 | Admin icon_key is null and Finance/Admin frontend readiness false in API registry. | Brand metadata can be prepared now; do not present unavailable apps as launchable or modify API readiness. |
| L-A2-05 | P1 | category and display_order are present but category sections are not rendered; grid is a single filtered list. | Launcher transformation may introduce category sections while preserving server-returned ordering. |
| L-A2-06 | P1 | Tile uses same structural card and generic icon language; no app-specific launch artwork or accent treatment. | Apply shared tile anatomy with unique app artwork, not five unrelated UI patterns. |
| L-A2-07 | P1 | No source-backed favorites, pinned ordering, recent activity, task summary or notification aggregation found in launcher feature. | Separate follow-on integration tranche; do not fabricate live content. |
| L-A2-08 | P1 | Launcher labels are Amharic-only constants; bilingual app names are supplied by API. | Keep Amharic-first; add complete English translations when extending launcher-specific labels. |
| L-A2-09 | P1 | Current grid's 280px minimum may yield only one column in narrow viewports; browser/viewport proof is not included in this source audit. | Test 320/375/390/640/768/1024/1440 and long Amharic labels before visual acceptance. |
| L-A2-10 | P1 | Corporate emblem is rendered at compact header size despite its source comment describing it as an interim full emblem, not a compact derivative. | Keep unchanged in A3.1; prepare derivative proposal only as a separate approval item. |
| L-A2-11 | P2 | Generic 56-icon registry is broad but does not establish a visual family for app icons. | Use bespoke static SVG app marks; retain BaseIcon for functional controls. |
| L-A2-12 | P2 | The Living Path is documented but no five-app graphic grammar binds it to the launcher. | Use restrained, abstract path/node geometry without claiming traditional cultural provenance. |
| L-A2-13 | P2 | No source evidence of a five-app icon contract test or asset validation. | Add automated asset/registry contract tests in A3.1. |
| L-A2-14 | P2 | Older docs mention dark/system theme; active Light Fusion supersedes them. | Prevent dark mode/theme selector regression; no palette changes. |

## 5. Existing strengths to preserve

- API remains authoritative for authenticated application access.
- The frontend launcher only searches/filters the authorized list.
- Stale user/tenant responses are guarded.
- Application launchability checks both active and frontend-ready flags.
- Bilingual app names/descriptions resolve at render time.
- Semantic list structure, keyboard focus, forced-colors and reduced-motion accommodations exist.
- All five entry points share the same design tokens and typography.
- Public website navigation is isolated from authenticated platform links.

## 6. A3 implementation order

1. A3.1: add the app identity registry and five bespoke SVG identity marks (Workspace/app, Portal, Admin, Finance, Public). Add tests; do not change the approved corporate emblem, favicon, API authorization or frontend readiness.
2. A3.2: update launcher tile and grid presentation to consume the identity registry; add grouped categories and clear states.
3. A3.3: integrate favorites, recent activity, command palette and task/notification data only against real APIs and permission-filtered sources.
4. A3.4: validate five app shells and public boundary; preserve independent public router.
5. A4: exact-SHA typecheck, five builds, test suite, visual/browser viewport matrix, accessibility and performance evidence.
6. A5 remains separate and requires its own authorization.

## 7. Audit limitations

This is a source-level read-only audit of the repository and API registry. No authenticated production session, browser screenshots, live viewport measurements, screen-reader session or production API response was available in this pass. Those are explicit A4 visual/integration verification items; no claim of runtime visual acceptance is made.

## 8. A2 disposition

**Source audit: COMPLETE.** Defect register and implementation sequence are recorded above. The design baseline is frozen to Light Fusion and the active brand contract. Proceed with A3.1 identity/icon foundation only; launcher behavior and production UI remain unchanged in this tranche.

## 9. API evidence baseline

The API registry reconciliation was checked against `akefadaka-git/arna-api` main at `9228cf0d9ac94ff7054b2c7524300c060fa778e9` (2026-12-10). Relevant source files: `database/seeders/ApplicationSeeder.php`, `database/seeders/Data/ApplicationRegistry.php`, and `arna_core/src/Authorization/Models/PlatformApplication.php`. The registry's `icon_key` is documented as a Lucide icon name; it is metadata, not a branded artwork URL.
