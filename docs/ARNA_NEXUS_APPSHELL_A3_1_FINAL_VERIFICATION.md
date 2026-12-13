# A3.1 final candidate verification

The candidate includes the shared visual primitive inventory and token-consumer corrections. The visual foundation token-contract suite is imported by the existing `test:visual-library-contract` command so it is executed by the standard free frontend workflow.

The rendered review fixture verifies the reduced-motion panel transition against the canonical theme's global `0.01ms` reduced-motion floor (rather than requiring the browser to serialize it as exactly `0s`).

Required final gate:
- Exact checked-out commit assertion.
- Type-check and all five application builds.
- Visual library and 2D/3D component contract suites.
- Browser rendering at 390px, 768px and 1440px in Amharic and English.
- WCAG 2.2 serious/critical scan, overflow checks and screenshot artifact publication.

No merge or deployment is authorized by this verification record.
