# ARNA Launcher A3.2 — Identity Integration and Launcher Transformation

Date: 2026-12-10
Repository: `akefadaka-git/arna-app`
Authority: `ARNA_DESIGN_SPEC_V2.0_LIGHT_FUSION.md` and `ARNA_FIVE_APP_IDENTITY_A3_1.md`

## Scope delivered

A3.2 connects the A3.1 application identity foundation to the authenticated launcher.

- Known authenticated API slugs use their dedicated identity SVG: `app`, `portal`, `admin`, and `finance`.
- Unknown API slugs retain the existing API `icon_key` / Lucide fallback. The registry is not an allow-list and cannot add an application to the launcher.
- The public website identity is explicitly excluded from authenticated launcher rendering. Public navigation remains outside the SSO and authenticated launcher boundary.
- The launcher still renders only the applications returned by the authenticated API. Client-side search and category filters narrow that returned list; they do not grant or infer access.
- Every registered active application is launchable when returned by the authenticated API; `is_frontend_ready` is retained as compatibility metadata and never suppresses a platform application. The destination remains derived from the API-provided application domain.
- Category sections preserve the first-seen category order from the API response and preserve application order within each section. Filtering does not mutate the source list.
- Search, category controls, category headings, and tiles retain semantic and keyboard-accessible structures. Controls use a 44px minimum target; reduced-motion and forced-colors behavior are preserved.
- The tile uses the active locale's API-provided bilingual name and description. Identity SVGs are decorative; accessible names remain the visible application text.

## Deliberately excluded

- The API registry and application enablement policy are updated in the companion API change; user authorization and SSO boundaries remain enforced.
- No fabricated favorites, recent applications, activity, notification counts, or personalization. These require real API-backed data contracts.
- No public website entry in the authenticated launcher.
- No replacement or modification of the corporate emblem or canonical `favicon.png`; the existing SVG favicon remains unapproved and inactive.
- No production deployment, Plesk configuration, or live-site changes.

## Verification

- `tests/launcher-grid-enhancement.test.mjs` now covers grouped category rendering, identity art resolution, public identity exclusion, active application launchability, unknown-slug fallback, touch targets, reduced motion, and forced-colors contract.
- Existing `test:launcher-grid-enhancement` workflow step executes this contract on main-branch CI.
- A3.1 asset/security test remains `test:brand-app-identities`.
- A3.2 browser rendering at 320/375/390/640/768/1024/1440px, Amharic line wrapping, focus navigation, forced-colors, and screen-reader acceptance remain A4 gates. Source-level contracts are not visual acceptance.

## Acceptance status

Implementation source is committed. Do not mark A3.2 verified until type-check, all five builds, the new launcher contract, and relevant browser checks pass on the exact final SHA.
