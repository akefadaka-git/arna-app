# ARNA shared-component behavior increment (A3)

**Dependency base:** `db23449b5847167480bfeb265b2b80b3f82d96d7` (PR #200 merge commit on `main`).  
**Branch:** `feat/arna-component-behavior-a3-pr200`  
**Scope:** shared BaseButton, Modal, Drawer and DataTable behavior, mounted browser verification, and consumer compatibility checks.

## Implemented behavior

### BaseButton accessible-name fail-closed behavior
- Icon-only controls require a non-empty `ariaLabel` or `ariaLabelledBy`.
- If neither is supplied, the native button is disabled in every build and exposes `data-accessibility-error="missing-name"`.
- The component does not invent a translated label. Consumers must correct the missing accessible name.

### Modal and Drawer focus and close controls
- Native `<dialog>.showModal()` remains responsible for modal focus containment, Escape behavior, top-layer semantics and native focus restoration.
- Initial focus honors a visible, enabled consumer `autofocus` target; otherwise it focuses the first visible enabled control, falling back to the dialog.
- A lifecycle-scoped `MutationObserver` handles delayed slot/API content: if the dialog itself still owns focus, a newly inserted visible `autofocus` target receives focus. It does not steal focus after the user has moved into the dialog.
- The observer is disconnected on close and unmount. Hidden, inert, `aria-hidden`, display-none and visibility-hidden candidates are excluded.
- The opener is captured before opening. If it remains mounted and focusable, close restores focus to it; if it is removed, close moves focus to the next connected visible control captured at open (or the first remaining visible control). This supplements native dialog restoration without leaving focus on a closed dialog.
- A dismissible close button renders only when `closeLabel` is a non-empty translated string. When missing, it is omitted and the root exposes `data-close-control-unavailable="missing-label"`; Escape and backdrop dismissal remain available.
- Native focus restoration is tested when the original opener is removed while the dialog is open. No English or Amharic fallback text is fabricated.

### DataTable row identity and interaction integrity
- Selection preserves the original `string | number` key type; numeric `1` and string `"1"` remain distinct.
- Each render snapshots row keys once. Duplicate, empty, non-finite, or unstable identities are diagnosed; duplicate/invalid rows receive index-scoped fallback Vue keys to avoid duplicate-key patching.
- Rows with invalid identities are marked with `data-row-identity-error` and their selection controls are disabled. Select-all excludes invalid rows while retaining valid and off-page selection semantics.
- Development checks detect non-deterministic key functions and changes to the key of the same reactive row object across updates.
- Sort, selection, pagination and row-action keyboard activation are covered by mounted tests.
- Interactive Card mode uses a semantic group rather than assigning role=button to a container that may contain other controls. The additive actionLabel prop supplies a localized name for a dedicated native action button; only that button emits the existing click event and supports native Enter/Space activation. Nested interactive slot controls remain independently exposed and operable. Missing/blank actionLabel fails closed and renders no action button.
- The mounted Playwright test asserts Card accessibility roles and accessible name, exercises native keyboard activation of both the dedicated action and nested control, and runs axe WCAG 2.2 AA tags against the Card subtree. No current `src/` consumer opts into clickable Card mode.

## Verification added

- Mounted Playwright checks for Modal and Drawer focus entry, Tab/Shift+Tab containment, Escape/close-button behavior, focus restoration, opener removal, and delayed dynamic autofocus content.
- Mounted checks for unnamed icon-only BaseButton fail-closed behavior and keyboard operation of a named icon-only button.
- Mounted DataTable checks for typed key identity, duplicate keys, key mutation on the same reactive row, keyboard sort/selection/row actions, pagination and mobile-card semantics.
- Repository-wide source census covers **25 DataTable instances across 17 feature files**. Each opening tag is checked independently for `:row-key`, `:rows`, and `:columns`; key bindings must resolve to a declared deterministic helper and may not depend on randomness, time, or array position. Conditional selection/pagination labels are checked on the exact instance that enables those features.
- Repository-wide Modal census checks every discovered direct Modal instance for a translated close label, including ConfirmDialog and ConfirmDeleteDialog wrappers. The generic Drawer has no direct consumer in `src/`; AppMobileDrawer is a separate shell component.
- Button wrapper compatibility checks verify PrimaryButton, SecondaryButton, DangerButton, GhostButton, LinkButton and IconButton preserve accessible-name forwarding; a source census checks every direct icon-only BaseButton binding for an accessible label or labelled-by reference.
- Interactive Card consumers are audited to keep the native-action mode opt-in; its group/action semantics, accessible name, nested-control keyboard behavior, and axe results are mounted and tested.

## Guardrails and acceptance boundary

- No API routes, backend behavior, authentication, SSO, tenant isolation, business rules, database data, or production deployment are changed.
- Existing emitted event contracts remain unchanged. Card adds the optional `actionLabel` prop; clickable Card activation now occurs through its dedicated native action button rather than a non-native interactive container.
- Canonical corporate `logo.png` and `favicon.png` remain authoritative.
- This is not a claim of full WCAG 2.2 AA certification or closure of the full A4 component API audit.
- The increment is accepted only after exact-head frontend CI, five application builds, mounted A4 browser tests, and relevant integration gates pass. Repair any failure on a new SHA and rerun the exact-SHA gate.
- PR #200 is already merged into `main` at `db23449b5847167480bfeb265b2b80b3f82d96d7`; PR #201 is based on that merge commit. Merge of PR #201 remains subject to the user's explicit decision.
- No deployment is included.
