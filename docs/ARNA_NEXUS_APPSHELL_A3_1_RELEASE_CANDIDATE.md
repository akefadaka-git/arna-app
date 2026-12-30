# A3.1 release-candidate verification

The visual token contract now separately extracts:
- declarations from the frozen token stylesheet and component-local custom properties;
- actual `var(--arna-*)` references from the shared visual primitive source set.

The assertion fails on any referenced ARNA custom property not declared in either allowed scope. The test is imported by the standard `test:visual-library-contract` command.

The rendered reduced-motion check accepts the canonical theme's global 0.01ms transition-duration floor and rejects any longer transition.
