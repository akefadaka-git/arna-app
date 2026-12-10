# ARNA Brand Identity Contract — A3

**Status:** Owner-approved implementation baseline  
**Scope:** Frontend product identity across Workspace, Shareholder Portal, Administration, Finance and Public Website  
**Canonical user-facing application name:** ዓርና
**Canonical technical/product namespace:** ARNA

## Binding identity rules

1. ዓርና is the only user-facing application name. ARNA remains the canonical technical/product namespace used in package names, repositories, code identifiers and `--arna-*` tokens. Do not introduce alternate user-facing product identities. All active CSS custom properties must use canonical `--arna-*` identifiers. No non-canonical token declarations, aliases, fallbacks or compatibility layers may remain.
2. Use **Maale Arna Share Company** only when the legal corporate entity must be identified. The corporate identity may appear alongside the application name but must not replace it.
3. User-facing platform names are **ወርክስፔስ**, **ባለአክሲዮን ፖርታል**, **አድሚንስትሬሽን**, **ፋይናንስ**, and **የድርጅት ድረ-ገጽ**.
4. The shared brand mark uses the approved corporate emblem and displays **ዓርና** as the application name. The active platform name is shown alongside it. The full application display name is **Maale Arna Smart System** (Amharic: **ማሌ ዓርና ስማርት ሲስተም**).
5. Existing ARNA token names (`--arna-*`) are canonical. Each canonical token owns its value; no legacy token substrate or compatibility aliases are retained. Theme overrides must use ARNA token names.
6. User-facing display strings use the Amharic application and platform names above. ARNA remains valid in internal technical identifiers and source-level namespaces. Superseded historical display names must not be presented as current product identity or implemented as compatibility behavior.
7. The old locale storage key is not read or written. The application reads, writes and clears only the canonical `arna.locale` key.
8. This frontend identity migration does not rename legal entities, API hostnames, email domains, DNS records, repositories or backend namespaces. Those require separate decisions.

## Required implementation coverage

- Package manifest and lockfile.
- Shared shell exports, nav labels, brand and footer components.
- Workspace, Portal, Admin and Public Site metadata and page titles.
- Environment-provided application names.
- Preloader and accessibility utility CSS namespaces.
- Locale persistence migration.
- Route-level document titles and social metadata.
- Launcher, public-directory and shared-brand copy must use the canonical application/platform names and render only the active locale.
- Tests that prevent retired identities and compatibility behavior from returning.

## Acceptance gate

A3 is not complete until all five applications type-check and build, all mounted shells and public route families pass the approved viewport/locale/theme/accessibility matrix, and a repository-wide active-identity scan confirms that only canonical ARNA identifiers remain. Legacy compatibility behavior is not permitted.

No merge, release or deployment is included in this contract.
