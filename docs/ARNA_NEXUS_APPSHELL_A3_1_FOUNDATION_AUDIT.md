# ARNA NEXUS AppShell — A3.1 Foundation Audit

- Status: A3.1 implementation and exact-SHA verification completed; independent review correction recorded below
- Baseline main SHA: `183c207e28d70434bc18cd9607575eb87dcb867b`
- Baseline frontend verification: [run 49046277184](https://github.com/akefadaka-git/arna-app/actions/runs/49046277184)
- A3.1 branch: `feat/arna-nexus-appshell-a3-1-foundation-20261213`
- Initial A3.1 audit SHA: `7e21bde44a8f1b8212f24ec8273ad77d2feda5a1`
- Governing visual specification: `docs/ARNA_DESIGN_SPEC_V2.0_LIGHT_FUSION.md`
- Token source: `src/styles/tokens.css`

## 1. Repository inventory

The recursive repository tree and current source were inspected at the A3.1 branch baseline.

### Canonical design substrate
`src/styles/tokens.css` is the single semantic token source (documented v2.0.0). It contains primitive and semantic colors, surface/text/border/action/state roles, 4px spacing, radii, four elevation levels, motion durations/easing, z-index, bilingual typography, focus-ring roles, shell dimensions and high-contrast/reduced-motion adaptations. `src/styles/themes.css` imports this token source and fonts and enforces the light-only color scheme. All five application entry points import the same theme layer.

### Shared component inventory
- Primitives: BaseAvatar, BaseBadge, BaseButton, BaseCheckbox, BaseChip, BaseDivider, BaseIcon, BaseInput, BaseLabel, BaseLink, BaseProgressBar, BaseRadio, BaseSelect, BaseSpinner, BaseTextarea, BaseTooltip, DangerButton, ErrorCodeBadge, ErrorSupportHint, GhostButton, IconButton, LinkButton, PrimaryButton and SecondaryButton.
- Composites: Accordion, Alert, Breadcrumbs, Combobox, ConfirmDialog, DatePicker, Drawer, DropdownMenu, EmptyState, ErrorActions, ErrorHeader, ErrorState, ErrorSupportPanel, FileInput, FormActions, FormField, FormSection, LoadingState, MetaList, Modal, Pagination, Popover, SearchBar, Skeleton, Stepper and Tabs.
- Patterns: AccessDeniedPage, Card, ConfirmDeleteDialog, DataTable, DetailCard, DownloadButton, ErrorPage, ErrorShell, FilePreview, FileUploader, FilterBar, PageHeader, PermissionGate, StatusBadge and Timeline.
- Visual primitives: AbstractBackdrop, ChartPanel, ImageFrame, MetricWidget, MotionReveal, PromoBanner, TextEffect, VisualLibraryShowcase and VisualPanel.

### Existing visual evidence
`tests/fixtures/visual-library.html` and `tests/fixtures/visual-library.ts` mount the real Vue visual showcase with the canonical theme and locale store. `tests/visual-library-rendered.spec.mjs` captures mobile (390px), tablet (768px) and desktop (1440px) in Amharic and English, checks overflow, 2D/3D separation, media loading, and serious/critical WCAG 2.2 violations. Existing tests also cover visual-library exports, accessible chart naming/legends, image alternative text/lazy decoding, decorative aria-hidden treatment, reduced motion and panel variants.

## 2. Concrete foundation gaps

The audit found inconsistent token consumption in four shared visual components:

1. `MotionReveal.vue` referenced `--arna-motion-duration-normal` and `--arna-motion-easing-standard`, neither of which is declared in the canonical token substrate. Its fallback values silently replaced the intended shared motion scale.
2. `VisualPanel.vue` hardcoded 260ms and `ease` for transitions instead of using canonical duration/easing tokens.
3. `VisualPanel.vue` hardcoded bespoke 3D shadow geometry despite the token contract requiring shared components to consume the elevation scale.
4. `ChartPanel.vue` and `MetricWidget.vue` used `--arna-spacing-4`, while the declared spacing token is `--arna-space-4`; fallback values masked the alias defect.

These are genuine consistency defects with concrete consumers. No evidence justified adding new color, spacing, typography, radius, overlay, grid, or shell-dimension tokens. Existing backdrop, media, chart, motion, banner, typography and 2D/3D panel primitives already cover those capabilities.

## 3. Implemented A3.1 corrections

- MotionReveal now uses `--arna-duration-base` and `--arna-easing-standard`, retaining safe fallbacks and its reduced-motion rule.
- VisualPanel transitions now use canonical duration/easing tokens; its 3D treatments use existing elevation-3/elevation-4 tokens rather than bespoke shadows.
- ChartPanel and MetricWidget now use canonical `--arna-space-4`.
- Existing public component props, exports, variants, layout contracts, theme, and app-shell behavior remain unchanged.
- No token values or new token declarations were added.

## 4. Focused verification added

- A visual-library contract test asserts canonical spacing, motion and elevation token consumption and rejects the known invalid aliases/hardcoded transition values.
- The rendered visual fixture asserts that reduced-motion disables MotionReveal animation and VisualPanel transitions.
- Existing visual screenshots and accessibility checks continue across the three viewport sizes and both supported locales.

## 5. Governance and guardrails

- Light Fusion remains the only theme.
- The isolated glass preview remains a showcase-only existing variant; it is not promoted as a general shell treatment.
- No parallel token namespace, dark theme, replacement identity, blanket glassmorphism, paid dependency, public/authenticated boundary change, or backend change.
- Inert shell dimension targets remain inert pending coordinated visual QA and explicit change governance.
- No merge or production deployment is authorized.

## 6. Current status

The source-level foundation corrections and focused test/fixture updates are committed on the A3.1 branch. A3.1 acceptance remains pending exact-SHA frontend workflow completion and inspection of all relevant step results and artifacts.
