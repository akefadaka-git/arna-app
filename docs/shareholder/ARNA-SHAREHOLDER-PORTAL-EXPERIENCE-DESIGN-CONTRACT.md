# ARNA Shareholder Portal — Smart Experience and Media Design Contract

**Status:** Design baseline for the shareholder portal enhancement  
**App baseline:** ARNA shared visual/media/motion library on current `main`  
**Related specification:** `docs/ARNA_VISUAL_MEDIA_MOTION_LIBRARY_SPEC_v1.0.md`  
**Integration boundary:** Shareholder Portal consumes shared ARNA components; it does not create a parallel design system.

## 1. Design principle

Use one ARNA design system, one reusable widget ecosystem, one universal dashboard management engine and one permission-aware navigation system. The Shareholder Portal retains its own business rules, data ownership, routes and authorization boundaries.

The portal landing page combines a company-wide overview with a separately scoped personal shareholder view. Company aggregates must never be confused with the signed-in shareholder's own holdings, payments or dividends.

## 2. Reuse the existing visual foundation

Use and extend the existing components rather than introducing duplicates:

- `VisualPanel`: flat, raised, glass, split, tilt, isometric, floating and stacked panel treatments. Its 3D mode is CSS perspective, not a 3D model viewer.
- `AbstractBackdrop`: orb, mesh and ribbon decorative backgrounds. Decorative artwork remains hidden from assistive technology.
- `MotionReveal` and `TextEffect`: short, optional presentation motion and controlled text treatments.
- `MetricWidget` and `ChartPanel`: reusable KPI and chart surfaces.
- `ImageFrame`, `PromoBanner` and `VisualLibraryShowcase`: existing media and presentation patterns.
- Existing Card, DetailCard, DataTable, Timeline, FilePreview and FileUploader patterns remain authoritative.

Do not duplicate these components inside the Shareholder feature.

## 3. Smart panel behavior

Smart panels are context-aware presentation surfaces, not independent data stores. Each panel declares its title, data contract, reporting period, unit, data freshness, loading/empty/error state, drill-down destination and required permission.

Portal panels should include:

- Company share-capital overview: authorized, issued/sold, paid, unpaid and remaining shares.
- Company financial/reporting summaries: annual, half-year and quarterly periods.
- My shareholding: personal shares, ownership, paid/unpaid status and eligibility.
- My payments and contributions.
- My dividend entitlements, paid and pending amounts.
- Communications, announcements and notifications.
- Certificates, statements and shareholder documents.
- Meetings, voting and General Assembly activity when authorized.

Use clear visual grouping for company-level versus personal data. Do not present synthetic example values as live company metrics. Every operational value must come from an authorized API response.

## 4. Smart motion and animation

- Motion is opt-in, brief, non-essential and consistent with ARNA motion tokens.
- Respect `prefers-reduced-motion`; provide a no-motion rendering.
- Do not animate financial values in a way that obscures their final value or implies an unsupported change.
- Do not use parallax, hover-only information, flashing, continuous movement or auto-playing animation for essential information.
- Preserve keyboard focus, screen-reader order and stable layouts during transitions.
- Mobile layouts may simplify or remove CSS 3D transforms.

## 5. Abstract visual treatments

Use existing brand-token-based abstract backgrounds (orb, mesh, ribbon) sparingly behind section headers, empty states and non-sensitive overview panels. They are decorative, must not reduce text contrast, must not encode meaning by color alone, and must not interfere with controls or data readability.

## 6. Media and document integration

- Use `ImageFrame` for permitted image presentation with meaningful alternative text, captions and responsive dimensions.
- Use existing document preview and file workspace patterns for certificates, statements, reports and uploaded shareholder evidence.
- Video must be user-controlled, use a poster/preview, and never autoplay with sound.
- GIFs are media, not an essential information channel; honor reduced-motion preferences and offer a static alternative where appropriate.
- Public corporate media and private shareholder documents are separate security classes. The public-site `CorporateMediaAsset` endpoint must not be reused to expose private shareholder files.
- Private media must be retrieved through the authenticated, permission-checked file/document API; validate tenant, owner, resource and download permission on the server.
- Do not introduce remote tracking pixels, unapproved third-party media calls or ad-network scripts.

## 7. Accessibility, localization and responsive behavior

- Amharic-first labels and Ethiopian Calendar-first reporting periods; English and Gregorian support remain available.
- Support light and dark themes and the existing Ethiopic/Latin font stack.
- Keep the experience usable from 320 CSS pixels upward.
- Charts require accessible labels and a textual data summary or equivalent table.
- Images require appropriate alternative text; decorative visuals use empty alternatives or are hidden from assistive technology.
- Panels, menus, drawers, document controls and media controls must be keyboard accessible.

## 8. Permission and data contract

The frontend may hide unavailable panels, but the API is authoritative. Every panel request must enforce the authenticated user, tenant, role, explicit permission, resource relationship and reporting scope. Personal shareholder endpoints must derive the shareholder relationship server-side; the client must not supply another shareholder's identity to retrieve personal data.

Board, executive, finance, auditor, committee and employee views are assembled from explicit permissions and assignments. Role labels alone do not grant access.

## 9. Performance and operational constraints

- Lazy-load below-the-fold media and reserve aspect ratios to avoid layout shift.
- Avoid bundling a general-purpose 3D engine for CSS panel effects.
- Keep motion and media payloads within documented performance budgets.
- Show data freshness and a clear unavailable state when a data source is offline.
- Cache only data with correct tenant/user scoping and invalidation.
- The portal must remain usable when optional media or animation assets fail to load.

## 10. Acceptance boundary

This document establishes the shareholder portal design baseline and component reuse rules. It does not claim the complete shareholder dashboard, all role-specific views, private media workflows, visual QA or production performance gates are already implemented. Those remain implementation and exact-SHA validation work.
