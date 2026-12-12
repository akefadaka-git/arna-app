# ARNA UI — self-hosted typography foundation (A3)

**Date:** 2026-12-12  
**Repository:** `akefadaka-git/arna-app`  
**Base:** `93539b9132b678786270f41052b183b516fc4b4f`  
**Branch:** `feature/arna-ui-font-foundation-current-main`  
**Authority:** `ARNA_DESIGN_SPEC_V2.0_LIGHT_FUSION.md` (frozen A1) and `ARNA_BRAND_IDENTITY_CONTRACT_A3.md`.

## Scope

This bounded Design System 2.0 increment makes the approved typography stacks real, same-origin assets across all five independent frontend builds:

- Amharic: Noto Sans Ethiopic variable font.
- English: Inter variable font.
- Monospaced technical/data text: JetBrains Mono variable font.
- All faces use `font-display: swap`; system fallbacks remain available.
- Complete SIL Open Font License 1.1 notices ship beside the font assets.
- No external font CDN, paid provider, runtime external request, service worker, or user-data caching is introduced.

The frozen Light Fusion palette and theme remain unchanged. The corporate logo and favicon are not touched: `public/logo.png` and `public/favicon.png` remain authoritative.

## Pinned asset identity

| Family | Release/source record | Target | Bytes | SHA-256 |
|---|---|---|---:|---|
| Noto Sans Ethiopic | v2.102; upstream source commit `1cc6933c58b7c42bbade15d6c7173897c24759e3` | `public/fonts/noto-sans-ethiopic-variable.ttf` | 577,464 | `e8ca9997dce667c842130375bb66f952392f7a51decd5dd7c9e8b649bcc2215e` |
| Inter | v4.1; source commit `e3a3d4c57d5ecc01453a575621882a384c1995a3` | `public/fonts/inter-variable.woff2` | 352,240 | `693b77d4f32ee9b8bfc995589b5fad5e99adf2832738661f5402f9978429a8e3` |
| JetBrains Mono | v2.304; source commit `cd5227bd1f61dff3bbd6c814ceaf7ffd95e947d9` | `public/fonts/jetbrains-mono-variable.ttf` | 303,144 | `662a196d58f1183bf2d77428b6d5283fe3f45161ab021bea4036bc98e5cac016` |

Checksums are pinned from the recorded binary acquisition and independent SHA-256 verification record. This increment adds automated byte-length and SHA-256 assertions so future asset drift fails CI.

## Implementation

- Added `src/styles/fonts.css` with three variable `@font-face` declarations.
- Imported the font layer from shared `src/styles/themes.css`, used by all five entry points.
- Added all three font binaries and matching OFL 1.1 licence texts under `public/fonts/`.
- Added source and build-output checksum/licence tests.
- Added a Chromium test that verifies actual same-origin HTTP delivery and browser font-face loading for Amharic, English and monospaced samples.
- All five build outputs are checked for each font and licence file.

## Acceptance boundary

This is the typography asset-delivery increment only. It does not claim completion of the full semantic-token census, all shared component API contracts, manual screen-reader/assistive-technology review, or full WCAG 2.2 AA certification. Those remain separate A3/A4 work items.

No API, route, business logic, permission, authentication, database, production hosting, merge-to-main or deployment change is included.
