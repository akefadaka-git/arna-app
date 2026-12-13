# ARNA NEXUS AppShell — A3.1 Foundation Audit

- Status: A3.1 started; foundation inventory in progress
- Baseline branch: `main`
- Exact baseline SHA: `183c207e28d70434bc18cd9607575eb87dcb867b`
- Exact frontend verification: [run 49046277184](https://github.com/akefadaka-git/arna-app/actions/runs/49046277184)
- Governing visual specification: `docs/ARNA_DESIGN_SPEC_V2.0_LIGHT_FUSION.md`
- Token source: `src/styles/tokens.css`
- Scope: shared semantic design foundation and existing visual primitives only

## 1. Baseline gate

The missing `test:admin-integration-center-contract` script is not a failure on the current baseline. The frontend workflow now checks whether the exact target SHA declares that script before invoking it. This preserves the feature-specific test when present and avoids failing older/current SHAs that predate the feature contract.

At baseline SHA `183c207e28d70434bc18cd9607575eb87dcb867b`, frontend verification run `49046277184` completed successfully. The workflow confirmed the checked-out SHA and completed all 59 listed steps, including type-check, all five builds, contract tests, Chromium browser checks, accessibility, visual rendering and artifact upload.

## 2. Existing semantic foundation — confirmed

The existing token substrate is already substantially complete. It contains:

- Light Fusion primitive palette and semantic surface, text, border, action and state roles.
- Four-pixel spacing scale and semantic radius scale.
- Four elevation/shadow levels.
- Motion durations and standard/decelerate/accelerate easing curves.
- Z-index scale, including overlay, ARNA assistant and command-palette reservations.
- Typography families, bilingual Amharic overrides, font sizes, line heights, weights and tracking.
- Focus-ring width, offset and color roles.
- Shell dimensions and existing chrome spacing roles.
- Reduced-motion overrides through `prefers-reduced-motion`.
- Forced-colors overrides through `forced-colors: active`.

The current source file reports token substrate version 2.0.0 and describes the Light Fusion palette as frozen.

## 3. Governance constraint

The token file explicitly states that token changes require a Change Request under the existing design-system governance. It also documents five shell dimension target tokens as inert and requires coordinated visual QA before adoption.

Therefore A3.1 will not add duplicate NEXUS-prefixed tokens, silently activate inert shell targets, alter the canonical palette, or modify existing token values merely to create visible diff. Any genuinely missing semantic role must be justified by a concrete consumer, reviewed against the existing token inventory, and introduced through the existing Change Request convention.

## 4. Foundation implementation sequence

1. Complete inventory of existing token consumers and shared visual primitives.
2. Identify concrete gaps against the NEXUS foundation requirements: semantic depth, ambient accents, graphic-grid treatment, overlay/scrim behavior and motion.
3. Reuse existing tokens and primitives wherever possible.
4. For any proven gap, add the smallest additive change under existing ARNA naming and governance; include reduced-motion and forced-colors behavior.
5. Add focused contract tests and visual fixtures before using the foundation in AppShell components.
6. Verify exact SHA with type-check, five builds, relevant contract tests, responsive rendering and accessibility evidence.

## 5. Guardrails

- Preserve Light Fusion as the sole theme.
- No dark theme, parallel token namespace, replacement identity, blanket glassmorphism or decorative gradient system.
- No AppShell header/sidebar/launcher/notification behavior changes in A3.1; those belong to later sequential packages.
- No new paid dependencies.
- Preserve public anonymous access and authenticated app boundaries.
- No merge or production deployment is authorized.

## 6. Current A3.1 status

A3.1 is open and its first foundation audit is committed. This document is an inventory checkpoint, not a claim that foundation implementation or A3.1 acceptance is complete. The next implementation change depends on completing the consumer/primitive inventory and proving a specific gap.
