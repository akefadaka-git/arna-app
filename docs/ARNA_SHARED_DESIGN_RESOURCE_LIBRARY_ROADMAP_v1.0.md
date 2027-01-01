# ARNA Shared Design Resource Library — implementation roadmap v1.0

**Repository:** `akefadaka-git/arna-app`  
**Asset foundation branch:** `feat/appshell-10-10-a3`  
**Scope:** Shared resources for Workspace, Administration, Finance, Shareholder Portal and Public Site.  
**Principle:** reuse and extend the current design system; do not fork platform-specific copies or imply unimplemented assets are available.

## Baseline inventory

The current source already includes:

- **Typography:** Noto Sans Ethiopic, Inter and JetBrains Mono, self-hosted with OFL 1.1 notices and recorded SHA-256 checksums.
- **Icons:** Fluent UI 20,404 + Tabler 7,059 = **27,463 base icons**, plus 684 aliases. The packs are lazy-loaded and searchable. The source packs are primarily monochrome; a separately curated multicolour library is still needed.
- **Reusable components:** primitives, composites, patterns and visual components are now exposed through a source-discovered, lazy-loading component catalogue. The catalogue reports its actual source count and carries a **1,000-component growth target**; it must never pad the count with placeholders.
- **Charts:** accessible bar, line and donut chart panel with text legend.
- **Visuals:** responsive image frames, local abstract background, CSS perspective surfaces, text effects, reduced-motion-aware reveal, and a promotional banner.

## Resource tracks

| Track | Target capability | Delivery and acceptance gate |
|---|---|---|
| Ethiopic typography | More Amharic/Ethiopic families, weights, shaping and mixed-script metrics | Only OFL/approved licences; local font files, hashes, glyph coverage and Amharic/English browser snapshots |
| Icon packs | 10,000+ usable icons, including colour, duotone and semantic variants | Exact pinned packages, attribution/licence inventory, accessible names, lazy loading and bundle budgets; do not count aliases as base icons |
| Component library | 1,000+ reusable UI components | Catalogue by primitive/composite/pattern/template; documented props, states, variants, keyboard behavior, RTL/bidi and Amharic/English; count only tested source components |
| Charts | Line, area, bar, stacked, pie/donut, scatter, radar, heatmap, waterfall, funnel, gauge and financial series | Accessible descriptions, text tables/legends, empty/loading/error states, responsive rendering and consumer-owned data |
| Maps | Geographic map, markers, routes, clusters, choropleth and layers | Define offline/local tile strategy, data provenance, attribution, keyboard alternatives and no tracking before selecting a renderer |
| Images and backgrounds | Abstract, corporate, gradient, geometric, texture, illustration and photographic sets | Local optimized assets, source/creator, licence, alt/decorative metadata, aspect ratio and responsive variants |
| Slides | Executive, financial, shareholder, project, training and announcement templates | Shared theme, Amharic/English typography, chart embedding, notes and export fidelity |
| GIF and animation | Animated icons, loading, transitions, explainers and GIF assets | Reduced-motion alternative, pause/stop where motion persists, file-size limits and static fallback |
| Video | Video player, posters, captions, transcripts, chapters and presentation clips | User controls, captions/transcripts, poster, responsive streaming and privacy review |
| Futuristic graphics | 3D-like brand motifs, isometric panels, particles, abstract meshes, data-driven visuals | Start with CSS/SVG; any WebGL/3D model engine requires an explicit performance, device fallback and security review |

## Architecture rules

1. All resource metadata lives in a shared, typed catalogue; consuming applications import the same catalogue.
2. Large packs and components load on demand. Avoid eagerly importing the full icon set or visual media library.
3. No paid APIs, hosted font services, remote tracking or runtime CDN dependency is introduced.
4. Every third-party resource has a pinned version, immutable source, licence, attribution and integrity record.
5. Every visual resource is tagged as decorative or meaningful; meaningful content has alt text, caption, transcript or data summary as appropriate.
6. Amharic is a first-class locale. Test Ethiopic shaping, punctuation, mixed-script wrapping, number formatting and RTL-safe layout behavior.
7. Components use semantic design tokens and must pass keyboard, contrast, reduced-motion and 320px viewport checks.
8. PR #303 remains limited to the AppHeader responsive fix. This resource library continues only on the existing asset-foundation branch and its existing draft PR.

## Current increment

- Added a lazy-loading component catalogue that discovers actual checked-in Vue sources under primitives, composites, patterns and visual.
- Added a typed resource catalogue with explicit available/partial/planned status.
- Added a bilingual searchable resource explorer, embedded in the existing visual-library showcase, with category filters and a live count of actual source components versus the 1,000-component target.
- Added contract tests preventing the 1,000-component target or planned resource categories from being misrepresented as complete.

## Completion policy

A catalogue entry is not proof of production readiness. A resource is promoted from planned/partial to available only after its assets, licence, integrity, accessibility, localization, responsive behavior and build/runtime evidence pass. The 1,000+ component target and multicolour icon target remain open until the actual verified catalogue reaches them.
