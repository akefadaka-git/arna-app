# ARNA NEXUS A3.1 — Exact-SHA Verification Record

This record tracks the final A3.1 foundation candidate and its free GitHub Actions evidence.

- Verified main baseline: `183c207e28d70434bc18cd9607575eb87dcb867b`
- Candidate parent: `ce2e6b2055d4d29d2f5e0a4ec82c3cfa89433ae1`
- Verification target: the exact commit that adds this record to the candidate branch.
- Workflow: `.github/workflows/frontend-ci.yml`
- Required evidence: checked-out SHA assertion, type-check, five application builds, all contract gates, Chromium browser tests, visual screenshots, accessibility, and artifact upload.

## Focused A3.1 assertions

- Every ARNA custom-property reference in the shared visual primitive set resolves to either the frozen token substrate or a locally scoped custom property.
- MotionReveal and VisualPanel use the canonical duration/easing tokens.
- VisualPanel 3D variants use the canonical elevation scale.
- ChartPanel and MetricWidget use the canonical spacing scale.
- Reduced-motion disables reveal animation and panel transitions in the rendered fixture.

## Scope boundary

A3.1 changes no token values, no shell component APIs, no backend behavior, and no public/authenticated route boundaries. The draft PR is not to be merged until exact-SHA Actions evidence and screenshot artifacts have been reviewed.
