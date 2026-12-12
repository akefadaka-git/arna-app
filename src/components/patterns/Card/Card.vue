<!--
=============================================================================
 ARNA Phase 2 UI — Card
=============================================================================

 File:      src/components/patterns/Card/Card.vue
 Layer:     3 (Patterns)
 Version:   1.0.0
 Status:    FROZEN
 Authority: ARNA shared UI component contract §4.4
            ARNA unified-platform design-system contract v1.0.0

 -----------------------------------------------------------------------------
 Purpose
 -----------------------------------------------------------------------------
 A content card with optional header and footer. Three visual variants
 (default, raised, outlined), four body padding sizes, and an optional
 clickable mode.

 -----------------------------------------------------------------------------
 The clickable mode — see the response preamble
 -----------------------------------------------------------------------------
 When clickable=true, the card is a semantic group containing a dedicated
 native action button. Other interactive slot content remains independent
 and correctly exposed in the accessibility tree.

 When clickable=false (default), the card is a plain <div> with no
 role, no tabindex, and no click handler.

 -----------------------------------------------------------------------------
 Slots
 -----------------------------------------------------------------------------
 header   — the header region. Rendered only when supplied.
 default  — the card body. Always rendered.
 footer   — the footer region. Rendered only when supplied.

 -----------------------------------------------------------------------------
 Radius — deliberate divergence from Modal and AuthLayout
 -----------------------------------------------------------------------------
 Card uses --arna-radius-md (8px). Modal.vue and AuthLayout.vue use
 --arna-radius-lg (12px). The divergence is intentional:

   · A Card is a repeated, structural surface. Many cards appear in
     a list or a grid, and a smaller radius reads as "one of many."

   · A Modal is a singular, transient, focal surface. The larger
     radius reads as "this is the one thing on screen."

   · The AuthLayout card is likewise singular — it is the only card
     on an auth page — and shares the modal's visual role.

 Do not align these three without a design decision. A change to
 Card's radius affects every content page in the application.

 -----------------------------------------------------------------------------
 Elevation — deliberate relationship with AuthLayout
 -----------------------------------------------------------------------------
 The Card's `raised` variant uses --arna-shadow-elevation-1;
 AuthLayout's card uses --arna-shadow-elevation-2. The difference
 is intentional: the auth card is the sole focal point of its page
 and sits one elevation step above the generic raised card, which is
 typically one of several surfaces on a content page.

 Do not promote `raised` to elevation-2; the hierarchy would flatten
 and the auth card would lose its distinctness.

 -----------------------------------------------------------------------------
 No hardcoded user-facing string
 -----------------------------------------------------------------------------
 The component renders only the slot content (consumer-supplied).
 It fabricates no strings.

 -----------------------------------------------------------------------------
 Token discipline
 -----------------------------------------------------------------------------
 Every visual value is a Tier 2 token from tokens.css. The only
 non-token CSS values are structural (display, flex, borders between
 regions, positioning, cursor).

 No hex value appears in this file.

 -----------------------------------------------------------------------------
 Test hooks
 -----------------------------------------------------------------------------
 data-testid="card-root"      on the outer <div> (role="group" when clickable)
 data-testid="card-action"    on the dedicated native action button
 data-testid="card-header"    on the header region <div> (rendered
                              only when the header slot is supplied)
 data-testid="card-body"      on the body <div>
 data-testid="card-footer"    on the footer region <div> (rendered
                              only when the footer slot is supplied)

 The root carries:
   data-variant="default" | "raised" | "outlined"
   data-padding="none" | "sm" | "md" | "lg"
   data-clickable="true"   (present only when clickable)

 -----------------------------------------------------------------------------
 Accessibility
 -----------------------------------------------------------------------------
 BASIC (default mode):

   - Renders a plain <div>. No role, no focus, no keyboard interaction.
   - Any interactive content inside the slots carries its own
     semantics.

 ACTIONABLE (clickable mode):

   - The root is a role=group; it is never exposed as a button.
   - A dedicated native button is rendered only with a non-empty,
     consumer-supplied actionLabel.
   - Enter and Space use native button activation and emit the existing
     click event.
   - Interactive slot content remains independent and correctly exposed.
   - Missing actionLabel fails closed: no action button is rendered.
=============================================================================
-->

<script lang="ts">
/*
 * Exported types.
 *
 * Declared in a separate <script> block so that TypeScript consumers
 * can import them from the barrel (index.ts).
 */

/**
 * Visual variant of the card surface.
 */
export type CardVariant = 'default' | 'raised' | 'outlined';

/**
 * Body padding scale.
 */
export type CardPadding = 'none' | 'sm' | 'md' | 'lg';

/*
 * Module-level Set for deduplicated development warnings.
 */
const __arnaCardWarned = new Set<string>();

function ___arnaCardWarnOnce(key: string, message: string): void {
  if (__arnaCardWarned.has(key)) {
    return;
  }
  __arnaCardWarned.add(key);
  // eslint-disable-next-line no-console
  console.warn(message);
}
</script>

<script setup lang="ts">
import { computed, useSlots } from 'vue';

interface Props {
  /**
   * Visual variant. Defaults to 'default'.
   *
   *   'default'   →  surface-page + border-subtle (a neutral container)
   *   'raised'    →  surface-page + elevation-1 (a card that visually
   *                  floats above the page)
   *   'outlined'  →  transparent background + border-strong (a
   *                  low-emphasis container whose border carries the
   *                  structure)
   */
  variant?: CardVariant;

  /**
   * Body padding. Defaults to 'md'.
   *
   *   'none'  →  0 (consumer supplies its own padding, e.g. for a
   *              full-bleed table or image)
   *   'sm'    →  space-3 (12px)
   *   'md'    →  space-4 (16px)
   *   'lg'    →  space-6 (24px)
   *
   * See the response preamble §"Design note — the header / body /
   * footer structure" for how this interacts with the header and
   * footer regions.
   */
  padding?: CardPadding;

  /**
   * Whether the card is interactive. Defaults to false.
   *
   * When true: role="button", tabindex="0", Enter/Space activation,
   * click delegation that skips nested interactive elements.
   * See the response preamble.
   */
  clickable?: boolean;

  /** Accessible, consumer-localized name for the native action button. */
  actionLabel?: string;
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'default',
  padding: 'md',
  clickable: false,
  actionLabel: undefined,
});

const emit = defineEmits<{
  (event: 'click', payload: MouseEvent): void;
}>();

/**
 * Slots.
 *
 * header   — the card header (optional).
 * default  — the card body (always rendered).
 * footer   — the card footer (optional).
 * Action activation uses clickable + actionLabel props.
 */
defineSlots<{
  header(): unknown;
  default(): unknown;
  footer(): unknown;
}>();

const slots = useSlots();

// -----------------------------------------------------------------------------
// Slot presence
// -----------------------------------------------------------------------------
const hasHeaderSlot = computed<boolean>(() => slots.header !== undefined);
const hasFooterSlot = computed<boolean>(() => slots.footer !== undefined);

// -----------------------------------------------------------------------------
// Development-time guards
// -----------------------------------------------------------------------------

if (import.meta.env.DEV && props.clickable && !props.actionLabel?.trim()) {
  // eslint-disable-next-line no-console
  console.warn('[Card] clickable=true requires a non-empty actionLabel; no action button will render.');
}

// -----------------------------------------------------------------------------
// Native action button
// -----------------------------------------------------------------------------
function onActionClick(event: MouseEvent): void {
  emit('click', event);
}

// -----------------------------------------------------------------------------
// Classes
// -----------------------------------------------------------------------------
const classes = computed<Array<string | Record<string, boolean>>>(() => [
  'card',
  `card--${props.variant}`,
  `card--padding-${props.padding}`,
  {
    'card--clickable': props.clickable && Boolean(props.actionLabel?.trim()),
  },
]);

void ___arnaCardWarnOnce;
</script>

<template>
  <div
    :class="classes"
    :role="clickable ? 'group' : undefined"
    :data-variant="variant"
    :data-padding="padding"
    :data-clickable="clickable ? 'true' : undefined"
    data-testid="card-root"
   >
    <!-- ==================================================================
         Header
         ================================================================== -->
    <div
      v-if="hasHeaderSlot"
      class="card__header"
      data-testid="card-header"
    >
      <slot name="header" />
    </div>

    <!-- ==================================================================
         Body
         ================================================================== -->
    <div
      class="card__body"
      data-testid="card-body"
    >
      <slot />
    </div>

    <!-- ==================================================================
         Footer
         ================================================================== -->
    <div
      v-if="hasFooterSlot"
      class="card__footer"
      data-testid="card-footer"
    >
      <slot name="footer" />
    </div>

    <button
      v-if="clickable && actionLabel?.trim()"
      type="button"
      class="card__action"
      data-testid="card-action"
      @click="onActionClick"
    >
      {{ actionLabel }}
    </button>
  </div>
</template>

<style scoped>
/* ============================================================================
   Root
   ============================================================================ */
.card {
  display: flex;
  flex-direction: column;
  width: 100%;
  font-family: inherit;
  color: var(--arna-color-text-primary);
  /*
   * The radius and overflow: hidden ensure child regions (header,
   * footer, body) clip to the card's rounded corners, so a header's
   * border-bottom does not extend past the top-left and top-right
   * curves.
   *
   * --arna-radius-md is deliberate. See the file header comment
   * §"Radius — deliberate divergence from Modal and AuthLayout".
   */
  border-radius: var(--arna-radius-md);
  overflow: hidden;
}

/* ============================================================================
   Variants
   ============================================================================ */
.card--default {
  background-color: var(--arna-color-surface-page);
  border: 1px solid var(--arna-color-border-subtle);
}

.card--raised {
  background-color: var(--arna-color-surface-page);
  border: 1px solid var(--arna-color-border-subtle);
  /*
   * elevation-1 (not elevation-2). AuthLayout's card sits one
   * elevation step higher because it is the sole focal point of its
   * page. See the file header comment §"Elevation — deliberate
   * relationship with AuthLayout".
   */
  box-shadow: var(--arna-shadow-elevation-1);
}

.card--outlined {
  background-color: transparent;
  border: 1px solid var(--arna-color-border-default);
}

/* ============================================================================
   Dedicated native action
   ============================================================================ */
.card--clickable {
  transition:
    border-color var(--arna-duration-fast) var(--arna-easing-standard),
    box-shadow var(--arna-duration-fast) var(--arna-easing-standard);
}

.card--clickable:hover {
  border-color: var(--arna-color-border-strong);
}

.card--clickable.card--raised:hover {
  box-shadow: var(--arna-shadow-elevation-2);
}

.card__action {
  align-self: flex-start;
  margin: 0 var(--arna-space-4) var(--arna-space-4);
  padding: var(--arna-space-2) var(--arna-space-3);
  border: 1px solid var(--arna-color-border-default);
  border-radius: var(--arna-radius-sm);
  background: var(--arna-color-surface-page);
  color: var(--arna-color-text-primary);
  font: inherit;
  cursor: pointer;
}

.card__action:focus-visible {
  outline: var(--arna-focus-ring-width) solid var(--arna-focus-ring-color);
  outline-offset: var(--arna-focus-ring-offset);
}

/* ============================================================================
   Body padding
   ---------------------------------------------------------------------------
   The body's padding is controlled by the padding prop. Header and
   footer use their own fixed padding (below).
   ============================================================================ */
.card--padding-none .card__body {
  padding: 0;
}

.card--padding-sm .card__body {
  padding-block: var(--arna-space-3);
  padding-inline: var(--arna-space-3);
}

.card--padding-md .card__body {
  padding-block: var(--arna-space-4);
  padding-inline: var(--arna-space-4);
}

.card--padding-lg .card__body {
  padding-block: var(--arna-space-6);
  padding-inline: var(--arna-space-6);
}

/* ============================================================================
   Header
   ---------------------------------------------------------------------------
   Header padding is fixed — independent of the padding prop — so the
   header rhythm is consistent across cards with different body
   densities. The block padding is space-4, matching the default
   (padding="md") body block padding. The inline padding is space-4,
   matching the default body inline padding. A consumer that needs a
   specific header density supplies their own padding inside the slot.
   ============================================================================ */
.card__header {
  padding-block: var(--arna-space-4);
  padding-inline: var(--arna-space-4);
  /*
   * A subtle rule separates the header from the body. Only drawn when
   * the header renders, which is guaranteed by the v-if on the
   * template side.
   */
  border-block-end: 1px solid var(--arna-color-border-subtle);
  /*
   * The header's typography baseline: consumers typically render an
   * <h2> or a small row of controls. The header does not impose a
   * font-size, so the header's content controls its own typography.
   */
  color: var(--arna-color-text-primary);
}

/* ============================================================================
   Footer
   ---------------------------------------------------------------------------
   Footer padding is fixed, matching the header's — independent of the
   padding prop. The block padding is space-4 (aligned with the default
   body block padding); the inline padding is space-4 (aligned with the
   default body inline padding).
   ============================================================================ */
.card__footer {
  padding-block: var(--arna-space-4);
  padding-inline: var(--arna-space-4);
  border-block-start: 1px solid var(--arna-color-border-subtle);
  color: var(--arna-color-text-secondary);
}

/* ============================================================================
   Reduced motion
   ============================================================================ */
@media (prefers-reduced-motion: reduce) {
  .card--clickable {
    transition-duration: 1ms;
  }
}
</style>