# ARNA shared-component behavior increment (A3)

**Dependency base:** `b9c8437ce3a4e0d1473b25c45dafb25cd1355318` (verified PR #200 head; PR #200 remains open and unmerged).  
**Branch:** `feature/arna-component-behavior-a3-pr200`  
**Scope:** shared BaseButton, Modal, Drawer and DataTable behavior, mounted browser verification, and consumer compatibility checks.

## Implemented behavior

### BaseButton accessible-name fail-closed behavior
- Icon-only controls require a non-empty `ariaLabel` or `ariaLabelledBy`.
- If neither is supplied, the native button is disabled in every build and exposes `data-accessibility-error="missing-name"`.
- The component does not invent a translated label. Consumers must correct the missing accessible name.

### Modal and Drawer focus and close controls
- Native `<dialog>.showModal()` remains responsible for the modal focus trap, Escape behavior, top-layer semantics and focus restoration.
- On opening, the component explicitly honors a visible enabled `autofocus` target; otherwise it focuses the first visible enabled focusable element. The dialog itself is the fallback focus target.
- A dismissible close button renders only when `closeLabel` is a non-empty translated string. When missing, the close button is omitted and the root exposes `data-close-control-unavailable="missing-label"`; Escape and backdrop dismissal remain available.
- No English or Amharic fallback text is fabricated.

### DataTable typed selection identity
- Selection now uses the original `string | number` key values rather than coercing all keys to strings.
- Numeric `1` and string `"1"` are distinct selection identities.
- Select-all and deselect-all continue to operate on the current page and preserve off-page selections.

## Verification added

- Mounted Playwright checks for Modal and Drawer keyboard focus cycling.
- Mounted checks for missing icon-only accessible names and missing dialog close labels.
- Mounted DataTable checks for numeric/string key identity and page navigation.
- Static consumer compatibility census covers 17 discovered feature consumers and verifies one `:row-key`, `:rows` and `:columns` binding per DataTable instance. Conditional selection/pagination labels are checked when those features are enabled.
- Existing Modal consumer checks retain the 19 previously reconciled close-label call sites.
- Generic Drawer has no feature consumer in the indexed repository snapshot; the separate AppMobileDrawer is not this generic Drawer component.

## Guardrails and acceptance boundary

- No API routes, backend behavior, authentication, SSO, tenant isolation, business rules, database data, or production deployment are changed.
- Existing component props and emitted event contracts remain unchanged.
- Canonical corporate `logo.png` and `favicon.png` remain authoritative.
- This is not a claim of full WCAG 2.2 AA certification or closure of the full A4 component API audit.
- The increment is accepted only after exact-head frontend CI, five application builds, mounted A4 browser tests, and relevant integration gates pass. Repair any failure on a new SHA and rerun the exact-SHA gate.
- PR #200 must merge before this dependent branch can be rebased/merged to `main`. Do not merge PR #200 or this dependent change without the user's explicit merge instruction.
- No deployment is included.
