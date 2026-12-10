# ARNA Five-Application Identity and Icon Foundation — A3.1

- Date: 2026-12-10
- Authority: `ARNA_DESIGN_SPEC_V2.0_LIGHT_FUSION.md`, `ARNA_BRAND_IDENTITY_CONTRACT_A3.md`
- Parent audit: `ARNA_LAUNCHER_A2_AUDIT_2026-12-10.md`
- Scope: static identity assets and typed frontend identity registry only.

## Governing rules

1. The five application surfaces are Workspace, Shareholder Portal, Administration, Finance, and Public Website.
2. The product name remains ዓርና. The corporate emblem in `public/logo.png` is authoritative and is not redrawn, recolored, cropped, or replaced in this tranche.
3. The canonical favicon remains `public/favicon.png`. The existing unapproved `public/favicon.svg` is not activated or referenced.
4. All five application identities share the same 128px square canvas, 24px corner radius, optical balance, geometric line language, and Light Fusion palette. Each has a unique central glyph and supporting composition.
5. These marks are application identity icons, not substitutes for the corporate emblem and not a claim of five separate corporate brands.
6. The Living Path is used only as an abstract conceptual motif (path, node, connection, horizon); no motif is represented as a traditional Maale cultural symbol.
7. SVGs are static, self-contained, script-free, font-free and contain no external references. The approved palette values are embedded in the asset because standalone SVG image resources cannot inherit host CSS custom properties.
8. Use the registry as the frontend presentation source for the five known surface identities. Keep backend `GET /api/launcher` authoritative for authenticated visibility, URL, readiness and permissions. Do not add Public Website to authenticated launcher results.
9. Backend slugs are `app` (Workspace), `portal`, `admin`, and `finance`. Public Website is a public-only surface, not an authenticated application registry entry.
10. The API's generic `icon_key` remains backward-compatible metadata and may continue to drive functional BaseIcon fallback where no brand asset is mapped. No backend schema, seeder, permission, access, or frontend-readiness changes are part of A3.1.

## Identity directions

| Surface | Registry key | Visual metaphor | Distinctive treatment |
|---|---|---|---|
| Workspace | `app` | Modular connected workspace | Four operational modules around a central connection |
| Shareholder Portal | `portal` | People and participation | Three people nodes inside an open protective arc |
| Administration | `admin` | Stewardship and control | Geometric shield with a precise central key/axis |
| Finance | `finance` | Ledger and measured value | Ledger columns and balanced value bars |
| Public Website | `public` | Horizon and public access | Open horizon, rising path and destination node |

## Asset contract

- `public/brand/apps/workspace.svg`
- `public/brand/apps/portal.svg`
- `public/brand/apps/admin.svg`
- `public/brand/apps/finance.svg`
- `public/brand/apps/public.svg`
- `src/brand/application-identities.ts`

The identity registry provides stable slug, bilingual display name, short label, asset path, and accent token metadata. UI components may consume it in A3.2. This tranche does not yet change LauncherGrid or LauncherTile.

## A3.1 acceptance

- Five unique, valid, static SVGs exist.
- Every SVG uses the shared canvas and palette discipline.
- Each identity has a unique composition and is named in the registry.
- The registry includes exact backend slug mappings for the four authenticated applications.
- Public identity is explicitly marked public-only.
- Tests reject missing assets, unregistered keys, external references, script content, and accidental public-to-authenticated mapping.
- Existing launcher authorization, readiness and cross-domain URL behavior remain unchanged.

## Deferred

- Corporate compact-mark proposal: separate explicit review and approval.
- Production favicon changes: not included.
- App-specific entry logos and wordmarks: later integration after owner review of the five icon family.
- Launcher tile/grid visual redesign: A3.2.
- Favorites, recent activity, command palette and live task summaries: later integration tranches.
- Runtime visual regression and browser viewport matrix: A4.
