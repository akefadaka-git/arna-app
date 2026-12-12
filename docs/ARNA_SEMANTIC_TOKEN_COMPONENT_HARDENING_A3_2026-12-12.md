# ARNA semantic-token and component-hardening increment (A3)

**Base:** `83c32a253cb5f7cfcaddde630cd716d3da430fd7`  
**Branch:** `feature/arna-semantic-tokens-component-hardening-current-main`  
**Authority:** frozen `ARNA_DESIGN_SPEC_V2.0_LIGHT_FUSION.md`; canonical PNG brand contract; shared Light Fusion theme.

## Scope and guardrails

This increment starts from the exact post-PR-197 `main` merge commit. It does not revive or cherry-pick the outdated PR #128 branch. It preserves the five independent frontend builds, existing route/API/business contracts, authentication, SSO, tenant isolation, and the PNG-only corporate logo/favicon requirement.

The first bounded slice adds executable semantic-token integrity checks and reinforces high-risk shared-component contract checks. It does not redesign component visuals or silently change public component props/events.

## Read-only baseline findings

- `src/styles/tokens.css` contains 241 unique custom-property names across 272 declarations.
- The 31 repeated declaration occurrences are scoped overrides, not duplicate declarations in one scope: 22 Amharic typography overrides, four reduced-motion overrides, and five forced-colors overrides.
- All `var(--...)` references in the token substrate resolve to a declared custom property at this baseline.
- The frozen token architecture has primitive, semantic, typography, spacing, radius, elevation, motion, z-index, icon, container, shell and focus groups.
- Shared component risks remain: BaseButton's icon-only accessible-name guard is development-only; FormField relies on consumers binding scoped-slot associations; DataTable requires stable row keys and translated labels; interactive Card mode must retain button-equivalent keyboard behavior.
- The A4 component API audit remains open. Modal/Drawer close-label behavior, full consumer census, and dedicated behavioral coverage remain separate follow-up work; this slice does not claim audit closure.

## Implementation in this slice

1. Add a token-substrate integrity test that verifies all custom-property references resolve and required semantic role families remain present.
2. Add focused component-contract assertions for icon-only buttons, FormField descriptions/errors, DataTable semantics and stable row identity, and Card keyboard activation.
3. Keep the tests source-contract oriented and deterministic; browser interaction and visual regression remain separate A4 evidence.
4. Run the complete existing frontend workflow on the exact resulting SHA before the slice can be accepted.

## Acceptance boundary

- No token values, existing public props/events, routes, business logic or API contracts are changed in this first slice.
- No app shell geometry or breakpoint targets are adopted; those require cross-shell visual QA.
- No claim of WCAG 2.2 AA certification, complete consumer census, A4 audit closure or production deployment is made.
- Corporate identity remains `logo.png` and `favicon.png`; do not replace either with SVG or generated artwork.

## Next bounded implementation after this contract gate

Use the new test evidence to prioritize one behavioral fix at a time, beginning with production-safe accessible-name enforcement for icon-only buttons, then dedicated Modal/Drawer focus and close-label behavior, DataTable selection/sort/pagination interactions, and full consumer compatibility mapping. Each behavioral change must retain backward compatibility or document a deliberate API migration and must pass all five builds.
