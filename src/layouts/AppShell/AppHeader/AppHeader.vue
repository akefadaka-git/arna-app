<!--
=============================================================================
 ARNA Phase 2 UI — AppHeader
=============================================================================

 File:      src/layouts/AppShell/AppHeader/AppHeader.vue
 Layer:     4 (Shell — AppShell family)
 Version:   1.2.0
 Status:    ENHANCEMENT — forced-colors accessibility
 Authority: ARNA unified five-host integration contract A2 §4
            ARNA GUI design specification v1.1

 -----------------------------------------------------------------------------
 Revision history
 -----------------------------------------------------------------------------
 1.0.0  — initial delivery (Stage 11, Unit 11.10).

 1.0.1  — import-path correction:
          · Primitives now imported via the '@/' alias
            ('@/components/primitives/...') instead of the prior
            relative paths ('../../primitives/...'), which resolved to
            a non-existent src/layouts/primitives/ directory.
          · No logic, template, or style change.

 1.0.2  — documentation-only PATCH (CR-DOCS1, item 1):
          · The Purpose section's reference to "the response preamble
            §'Design note — why this is a slot-based frame'" is
            replaced with an inline rationale. A "response preamble"
            is a chat-delivery artifact, not a document in the
            repository; the reference had no navigable target for a
            reader opening the source.
          · The inline rationale states:
              – why the frame is slot-based rather than prop-driven;
              – which controls AppShell composes into each slot;
              – where a future maintainer can find the current set of
                composed controls (AppShell.vue §"Composition").
          · A new §"Ownership" section documents the boundary between
            what this file owns and what consumers of the slot supply.
            It has no runtime consequence; it exists so a future
            reader can determine at a glance whether a proposed change
            belongs in this file or in a consumer of it.
          · No code lines changed. Script, template, and scoped
            styles are byte-for-byte identical to v1.0.1.
          · No consumer of AppHeader is affected. AppShell.vue
            v1.0.4, AuthenticatedLayout.vue v1.0.3, and
            PortalLayout.vue v1.1.0 continue to bind the same slots
            with the same content and receive identical DOM output.


 1.0.3  — accessible mobile-menu affordance:
          · The default mobile-menu button now declares
            aria-haspopup="dialog", indicating that activation opens
            the shell's native dialog drawer.
          · This is an additive accessibility hint; props, slots,
            emitted events, layout, and consumer contracts are unchanged.

 1.1.0  — ARNA brand palette alignment:
          · Header uses the semantic raised-surface role to establish
            a clear layer above the page canvas.
          · The lower divider uses the brand-border role and a slim
            gold top accent reinforces the ARNA palette without
            hardcoding colors.
          · Existing header dimensions, breakpoints, slots, props,
            events, and z-index behavior are unchanged.

 1.2.1  — responsive navigation overflow correction:
          · The mobile navigation's intended full-row flex basis was
            overridden by a later duplicate `flex` shorthand. The
            duplicate is removed so the navigation receives its own
            row below the brand/actions row at widths below 640px.
          · Long navigation and breadcrumb content is no longer
            silently clipped. The bounded nav region becomes a
            horizontally scrollable area with a thin token-colored
            scrollbar and contained inline overscroll.
          · Duplicate `align-items` in the actions region is removed.
          · No prop, slot, event, route, DOM test hook or consumer
            contract changes.

 -----------------------------------------------------------------------------
 Purpose
 -----------------------------------------------------------------------------
 The ARNA AppShell header bar. Renders a normal-flow, non-sticky
 four-row composition:

   1. Application identity and authenticated account actions
   2. Company identity and Addis Ababa date/time metadata
   3. Corporate motto and global navigation search
   4. Route-derived Home / module / current-page breadcrumbs

 The mobile-menu toggle shares the first row below the desktop breakpoint.

 This is a FRAME. Every visible control in the header — the brand
 mark, the breadcrumbs, the notifications bell, the tenant switcher,
 the user menu, and any future control — is supplied by AppShell
 into one of this component's slots. AppHeader itself renders no
 store-driven content, no route-aware navigation, and no
 user-identity affordance.

 -----------------------------------------------------------------------------
 Why this file is slot-based, not prop-driven
 -----------------------------------------------------------------------------
 The design decision is deliberate, and it has three consequences
 that a future maintainer should understand before proposing a prop
 for any of the slot contents.

   1. THIS FILE'S DEPENDENCY SURFACE STAYS SMALL.
      The controls AppShell composes into the header today — the
      notifications bell, the tenant switcher, the user menu, the
      brand mark, and the eventual breadcrumbs — each depend on a
      store, the router, or per-page context that belongs to the
      consumer, not to a generic header. If AppHeader accepted a prop
      per control, this file would have to import each control's type
      (and, for anything more than a boolean, each control's data
      shape). That would couple the frame to every store the shell
      touches, and would make the frame impossible to reuse for a
      second product variant whose controls differ.

   2. THE FRAME STAYS GENERIC.
      AppHeader is imported by AppShell. AppShell is imported by both
      AuthenticatedLayout and PortalLayout — and will be imported by
      any future shell that wants the same chrome. A prop-driven
      design would force every shell to route its controls through
      the same interface; a slot-driven design lets each consumer
      compose whatever controls it has, and the frame forwards them.

   3. THE CONSUMER OWNS COMPOSITION.
      The header's visual output — which control sits where, what the
      bell shows, whether the tenant switcher renders for a given
      caller — is a composition decision. Composition belongs to the
      shell, not to the frame. This file decides the four-row
      skeleton; the shell decides what fills it. The current fill is
      documented in AppShell.vue's §"Composition": ArnaBrand into
      #brand, breadcrumbs into #nav, and the notifications bell +
      tenant switcher + user menu into #actions. A future revision
      of that composition (reordering, adding a language selector)
      changes AppShell, not this file.

 The same reasoning applies to AppShell's own #brand, #breadcrumbs,
 #header-actions, and #footer regions: every one of them is a slot,
 and every one of them exists so that the shell's frame files stay
 layout primitives rather than aggregators of their consumers'
 dependencies.

 -----------------------------------------------------------------------------
 Ownership
 -----------------------------------------------------------------------------
 This file owns:
   · The <header role="banner"> element and its landmark semantics.
   · The responsive four-row grid ([brand/actions], [identity/meta],
     [tagline/search], [nav]) and its breakpoint-specific layout,
     including the mobile menu toggle.
   · The mobile-menu toggle's visibility rules (present when either
     a label or an override slot is supplied; hidden on desktop via
     CSS, so it does not enter the tab order there).
   · The sticky/relative variant, selected by the `sticky` prop, and
     the z-index token that variant consumes.
   · The optional default mobile-menu toggle, which composes
     BaseButton and BaseIcon rather than reimplementing either.
   · The scoped CSS that expresses the above.

 This file does NOT own:
   · Any user-facing string except the default toggle's aria-label,
     which is consumer-supplied via the `mobileMenuLabel` prop.
   · Any store reads, route reads, or user-identity affordances.
   · The decision of which controls render in each region. That is
     AppShell's composition decision (see its §"Composition").
   · The brand mark. When AppShell supplies ArnaBrand into #brand,
     that component owns the brand strings; this file forwards
     whatever #brand receives.
   · Any navigation behaviour. A slot-rendered control that navigates
     (a RouterLink breadcrumb, a user-menu action) owns its own
     navigation; this file does not intercept it.

 A proposed change to this file should be evaluated against the
 ownership list above: if the change would add a store read, a route
 read, a user-facing string, or a composition decision, it belongs in
 AppShell (or in a consumer of AppShell), not here.

 -----------------------------------------------------------------------------
 z-index constraint (from Unit 11.1)
 -----------------------------------------------------------------------------
 Uses --arna-z-raised (10). Must be at or below that token so the
 SkipToContent link (--arna-z-sticky, 200) renders above the header
 when focused.

 The constraint is stated here because the header is the most likely
 surface for a future contributor to raise a z-index — a "the dropdown
 is behind the header" report, for example, that gets fixed by
 bumping this file's value instead of the dropdown's. Raising the
 header above --arna-z-sticky would break the skip link's visibility
 for keyboard users, which is a WCAG 2.4.1 concern. If a specific
 component needs to render above the header, that component's
 z-index token is the correct place to change.

 -----------------------------------------------------------------------------
 Composition
 -----------------------------------------------------------------------------
 COMPOSES:
   BaseButton (Unit 8.2)  — the default mobile-menu toggle
   BaseIcon   (Unit 8.19) — the toggle's hamburger glyph

 Does not reimplement either primitive.

 -----------------------------------------------------------------------------
 No hardcoded user-facing string
 -----------------------------------------------------------------------------
 The only user-facing string this component renders is the default
 toggle's aria-label, sourced from `mobileMenuLabel`. Every other
 visible string is slot content supplied by the consumer.

 The values `'menu'` (the BaseIcon name) and `'ghost'` / `'sm'` (the
 BaseButton variants) are not user-facing strings; they are component
 API identifiers.

 -----------------------------------------------------------------------------
 Token discipline
 -----------------------------------------------------------------------------
 Every visual value is a Tier 2 token from tokens.css. The only
 non-token CSS values are structural (display, flex, align-items,
 gap via tokens, padding via tokens, height via a token, position,
 flex-shrink, min-width, border-block-end width).

 No hex value appears in this file.

 The inline padding consumes --arna-shell-chrome-padding-inline-*,
 the shared chrome rhythm also used by AppFooter and SkipToContent
 (tokens.css v1.2.0 §"Shell chrome inline padding"). Selecting the
 mobile or tablet variant of that token pair is this file's choice;
 the values themselves are the token layer's.

 -----------------------------------------------------------------------------
 Test hooks
 -----------------------------------------------------------------------------
 data-testid="app-header-root"            on the <header>
 data-testid="app-header-mobile-toggle"   on the default toggle (only
                                          when the default branch is
                                          rendered — see §"Mobile
                                          toggle — a note on the
                                          override path" below)
 data-testid="app-header-brand"           on the brand region wrapper
 data-testid="app-header-nav"             on the nav region wrapper
 data-testid="app-header-actions"         on the actions region wrapper

 The <header> carries:
   data-sticky="true"  (present only when sticky is true)

 -----------------------------------------------------------------------------
 Mobile toggle — a note on the override path
 -----------------------------------------------------------------------------
 The toggle region renders when either (a) the consumer supplies a
 #mobile-menu-trigger slot, or (b) the consumer supplies a non-empty
 mobileMenuLabel prop. In case (a) the slot content wins and the
 default BaseButton is not rendered; in case (b) the default renders
 with the supplied label as its aria-label.

 When the override path is taken, the `data-testid="app-header-
 mobile-toggle"` hook is not present in the DOM, because the hook is
 bound on the default BaseButton. A test that asserts on the toggle's
 presence should therefore either assert on the outer
 `.app-header__mobile-toggle` wrapper (which is rendered in both
 cases) or supply a mobileMenuLabel and rely on the default branch.

 The alternative — moving the testid to the wrapper — was considered
 and rejected: it would change the hook's semantics from "the toggle
 button" to "the toggle's container", which is a different surface to
 test against and would confuse the reading of an existing test that
 expects a button element at that selector.

 -----------------------------------------------------------------------------
 Accessibility
 -----------------------------------------------------------------------------
 BASIC + COMPOSITE:

   - <header role="banner"> — the page's banner landmark, set
     explicitly so it survives AppShell's wrapper element. HTML5's
     spec assigns an implicit banner role to a top-level <header>,
     but the implicit role is scoped to the element's ancestry and
     would be lost if the header were ever nested inside a <main> or
     an <article>. Setting the role explicitly decouples the
     landmark from that ancestry rule and makes the intent visible.
   - Consumers MUST NOT nest this component inside another banner
     landmark. A page has exactly one banner; a second header element
     in the same page would create a second one, and screen readers
     would announce both. If a feature page needs a header-like
     region (a card header, a section header), it uses a plain
     <header> without the role, or a <div>.
   - The default mobile toggle uses BaseButton with an explicit
     aria-label from mobileMenuLabel. The hamburger glyph inside it
     is decorative — BaseIcon defaults to aria-hidden="true" when no
     ariaLabel is supplied, which is the correct behaviour here
     because the button element already carries the accessible name.
   - The mobile toggle is hidden on desktop via CSS (display: none),
     so it does not appear in the tab order on desktop. A screen
     reader running on a desktop viewport does not encounter it.
   - The `brand`, `nav`, and `actions` regions carry no ARIA attributes
     of their own — their slot content owns its own semantics. A
     control that navigates is a RouterLink and is announced as a
     link; the user menu's trigger is a button with its own
     aria-label; a future breadcrumbs component placed into #nav
     would carry its own <nav> semantics. This file does not, and
     should not, apply an aria-label to any of the regions.
   - Reduced motion: this file defines no animation. A defensive
     no-op block is kept so a future revision that adds a transition
     has a documented place to gate it on the user's motion
     preference.
=============================================================================
-->

<script setup lang="ts">
import { computed, useSlots } from 'vue';
import BaseButton from '@/components/primitives/BaseButton';
import BaseIcon from '@/components/primitives/BaseIcon';
import ShellHeaderFrame from '@/layouts/shared/ShellHeaderFrame.vue';

interface Props {
  /**
   * Whether the header sticks to the top of the viewport when the page
   * scrolls. Defaults to false.
   *
   * When false, the header is position: relative and scrolls with the
   * content. Useful for shells that place the header inside a
   * fixed-height grid layout where only <main> scrolls.
   *
   * The sticky variant consumes --arna-z-raised (10). See the file
   * header §"z-index constraint" before changing this value's
   * companion token.
   */
  sticky?: boolean;

  /**
   * The aria-label for the default mobile-menu toggle. When supplied
   * and non-empty, the default toggle is rendered. When omitted, no
   * default toggle is rendered — but a `mobile-menu-trigger` slot can
   * still provide one.
   *
   * Consumer-supplied, translated. An empty or whitespace-only string
   * is treated the same as an omitted value: the default toggle does
   * not render, because a button without an accessible name is a
   * worse outcome than no button at all. See `hasLabel` below for the
   * precise predicate.
   */
  mobileMenuLabel?: string;

  /** Whether the controlled mobile drawer is open. */
  mobileMenuExpanded?: boolean;

  /** Stable ID of the controlled mobile drawer dialog. */
  mobileMenuControls?: string;
}

const props = withDefaults(defineProps<Props>(), {
  sticky: false,
  mobileMenuLabel: undefined,
  mobileMenuExpanded: false,
  mobileMenuControls: undefined,
});

const emit = defineEmits<{
  /**
   * Fires when the user activates the mobile-menu toggle. The
   * consumer (AppShell) opens the drawer in response.
   *
   * Fires only from the default toggle. A consumer that supplies its
   * own #mobile-menu-trigger slot owns its own click handling and
   * should emit this event from its own component to reach AppShell.
   */
  (event: 'open-mobile-menu'): void;
}>();

/**
 * Slots.
 *
 * brand                 — the brand/logo region (left). Typically the
 *                         ArnaBrand component; AppShell supplies it
 *                         as the fallback content when no consumer
 *                         overrides the slot.
 * nav                   — the navigation region (center). Typically
 *                         breadcrumbs; currently unpopulated in the
 *                         ARNA shell (see shell-labels.ts §"Future
 *                         hooks — breadcrumbs aria label").
 * actions               — the actions region (right). AppShell
 *                         composes the notifications bell, the
 *                         tenant switcher, and the user menu into
 *                         this slot.
 * mobile-menu-trigger   — override for the default mobile toggle;
 *                         when supplied, the default is not rendered.
 *                         See the file header §"Mobile toggle — a
 *                         note on the override path" for the
 *                         consequence on the data-testid hook.
 */
defineSlots<{
  brand?(): unknown;
  identity?(): unknown;
  meta?(): unknown;
  tagline?(): unknown;
  nav?(): unknown;
  search?(): unknown;
  actions?(): unknown;
  'mobile-menu-trigger'?(): unknown;
}>();

const slots = useSlots();

// -----------------------------------------------------------------------------
// Toggle visibility
// -----------------------------------------------------------------------------

/**
 * Whether a consumer-supplied override for the mobile toggle is
 * present. Vue's `useSlots()` returns a record whose keys exist only
 * for the slots that were actually passed; a slot that was declared
 * in `defineSlots` but not supplied by the consumer is `undefined`.
 */
const hasToggleSlot = computed<boolean>(
  () => slots['mobile-menu-trigger'] !== undefined,
);

/**
 * Whether a usable `mobileMenuLabel` was supplied.
 *
 * The predicate is `!== undefined && trim() !== ''` rather than a
 * simple truthiness check because a whitespace-only string would
 * produce a button with a visually-blank aria-label — a state that
 * fails a screen reader's accessible-name computation and would be
 * caught by an axe scan on the rendered page. Rejecting whitespace
 * here means the default toggle simply does not render in that case,
 * which is the more graceful failure.
 */
const hasLabel = computed<boolean>(() => {
  const l = props.mobileMenuLabel;
  return l !== undefined && l.trim() !== '';
});

/*
 * The toggle region renders when EITHER a consumer-supplied override
 * is present OR a usable label is provided for the default toggle.
 * The two cases are mutually exclusive in effect: when the override
 * slot is present, the slot wins (see the template's <slot> fallback
 * below), and `hasLabel` is not consulted for rendering decisions.
 *
 * The computed exists as a single source of truth for the outer
 * wrapper's v-if, so the wrapper's presence cannot disagree with the
 * template's internal slot fallback. Without it, a reader would have
 * to trace both branches to determine when the wrapper renders.
 */
const showToggle = computed<boolean>(
  () => hasToggleSlot.value || hasLabel.value,
);

// -----------------------------------------------------------------------------
// Event forwarding
// -----------------------------------------------------------------------------
/**
 * Forward the default toggle's click as the component's
 * `open-mobile-menu` emit. The consumer (AppShell) reacts by opening
 * the mobile drawer.
 *
 * The handler is intentionally a one-line forwarder — it performs no
 * state mutation, no store write, and no navigation. All of that is
 * the consumer's responsibility. Keeping it thin here means a future
 * consumer that wants different toggle behaviour (a route-aware
 * toggle, an analytics hook) can either supply its own
 * #mobile-menu-trigger slot or wrap this component; it does not have
 * to modify this file.
 */
function onToggleClick(): void {
  emit('open-mobile-menu');
}
</script>

<template>
  <ShellHeaderFrame
    class="app-header"
    role="banner"
    :data-sticky="sticky ? 'true' : undefined"
    data-testid="app-header-root"
  >
    <span class="app-header__motif" aria-hidden="true" data-testid="app-header-motif">
      <span></span><span></span><span></span>
    </span>
    <!-- ============================================================
         Mobile menu toggle

         Rendered only when the consumer has signalled — by supplying
         a non-empty mobileMenuLabel, or by supplying a
         #mobile-menu-trigger slot — that it wants a toggle present.
         An unconfigured AppHeader renders no toggle; the region is
         omitted from the DOM entirely rather than rendered empty.
         ============================================================ -->
    <div
      v-if="showToggle"
      class="app-header__mobile-toggle"
    >
      <slot name="mobile-menu-trigger">
        <BaseButton
          variant="ghost"
          size="sm"
          :aria-label="mobileMenuLabel"
          :title="mobileMenuLabel"
          aria-haspopup="dialog"
          :aria-expanded="mobileMenuExpanded"
          :aria-controls="mobileMenuControls"
          id="app-header-mobile-toggle"
          data-testid="app-header-mobile-toggle"
          @click="onToggleClick"
        >
          <BaseIcon name="menu" size="md" />
        </BaseButton>
      </slot>
    </div>

    <!-- ============================================================
         Brand region

         Left-anchored, does not shrink. AppShell supplies ArnaBrand
         as its fallback content; a consumer of AppShell that wants a
         different brand supplies its own #brand and this region
         receives that instead. See the file header §"Ownership" for
         what this region does and does not own.
         ============================================================ -->
    <div
      class="app-header__brand"
      data-testid="app-header-brand"
    >
      <slot name="brand" />
    </div>

    <!-- ============================================================
         Navigation region

         Center-anchored, absorbs free space, shrinks under pressure.
         The flex rules on this region are the reason a long
         breadcrumb trail or a wide tenant name does not push the
         actions region off the trailing edge — see the scoped style
         block below for the specific properties and their reasoning.
         ============================================================ -->
    <div class="app-header__identity" data-testid="app-header-identity">
      <slot name="identity" />
    </div>

    <div class="app-header__meta" data-testid="app-header-meta">
      <slot name="meta" />
    </div>

    <div class="app-header__tagline" data-testid="app-header-tagline">
      <slot name="tagline" />
    </div>

    <div
      class="app-header__nav"
      data-testid="app-header-nav"
    >
      <slot name="nav" />
    </div>

    <div class="app-header__search" data-testid="app-header-search">
      <slot name="search" />
    </div>

    <!-- ============================================================
         Actions region

         Right-anchored, does not shrink. AppShell composes the
         notifications bell (disabled until §20.2 endpoints exist),
         the tenant switcher, and the user menu here. A future
         language selector would be added between the tenant switcher
         and the user menu — see AppShell.vue §"Composition" for the
         current set and its ordering.
         ============================================================ -->
    <div
      class="app-header__actions"
      data-testid="app-header-actions"
    >
      <slot name="actions" />
    </div>
  </ShellHeaderFrame>
</template>

<style scoped>
/* ============================================================================
   Root <header>
   ---------------------------------------------------------------------------
   BASE LAYOUT: the shared shell-chrome padding, spacing and surface
   treatment are established here. The NEXUS A3.2 grid below defines
   the current four-row composition and responsive region placement.

   MOBILE: brand and actions share the first row; company identity and
   Addis Ababa date/time share the second; the motto and global search
   occupy the third; route breadcrumbs occupy the fourth. The mobile
   drawer remains the primary navigation surface.

   DESKTOP: the toggle is hidden and the same four-row hierarchy is
   retained, with the same identity, metadata, motto/search and
   breadcrumb ordering.

   The inline padding consumes --arna-shell-chrome-padding-inline-*,
   the shared chrome rhythm used by AppFooter and SkipToContent. See
   tokens.css v1.2.0 for the value provenance; the header widens by
   one spacing step on desktop relative to its own pre-1.2.0 value as
   part of that extraction.
   ============================================================================ */
 .app-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--arna-space-2);
  width: 100%;
  min-height: var(--arna-shell-header-height);
  height: auto;
  padding-block: var(--arna-space-2);
  padding-inline: var(--arna-shell-chrome-padding-inline-mobile);
  /*
   * A single subtle rule separates the header from the content below.
   * Matches the rule treatment used by MaintenanceBanner (Unit 11.3).
   * The rule is drawn on the header, not as a border on the content,
   * so a page whose content begins without a border still gets a
   * clean transition under the header.
   */
  border-block-start: 3px solid var(--arna-color-gold);
  border-block-end: 1px solid var(--arna-color-border-brand);
  background-color: var(--arna-color-surface-raised);
  color: var(--arna-color-text-primary);
  font-family: inherit;
}

/* Desktop and up (900px+): the wider single-row chrome rhythm. */
@media (min-width: 900px) {
  .app-header__nav,
  .app-header__actions {
    order: 0;
  }

  .app-header__nav {
    flex-basis: auto;
  }

  .app-header__actions {
    flex: 0 0 auto;
    min-width: auto;
    max-width: none;
    overflow: visible;
    justify-content: flex-end;
  }

  .app-header {
    flex-wrap: nowrap;
    gap: var(--arna-space-4);
    padding-block: var(--arna-space-3);
    padding-inline: var(--arna-shell-chrome-padding-inline-tablet);
  }
}

/* ---------------------------------------------------------------------------
   Sticky variant
   ---------------------------------------------------------------------------
   Uses --arna-z-raised (10) — see the file header §"z-index
   constraint". The value must remain at or below this token so the
   SkipToContent link (--arna-z-sticky, 200) renders above the header
   when focused. Raising it above --arna-z-sticky would put the header
   above the skip link and hide the link from keyboard users, which is
   a WCAG 2.4.1 concern.

   The `position: sticky; top: 0` combination with a fixed height
   makes the header occupy exactly its own height in the normal flow
   and then remain pinned during scroll. The sibling <main> in
   AppShell is unaffected — it flows underneath as if the header were
   not sticky, which is the correct behaviour for a two-dimensional
   scroll model.
   --------------------------------------------------------------------------- */
.app-header[data-sticky='true'] {
  position: sticky;
  top: 0;
  z-index: var(--arna-z-raised);
}

/* ============================================================================
   Regions
   ============================================================================ */

/* ---------------------------------------------------------------------------
   Mobile toggle
   ---------------------------------------------------------------------------
   Visible on mobile, hidden on desktop. `display: none` at the
   tablet-and-up breakpoint removes the button from the tab order —
   the alternative (visibility: hidden) would keep it focusable and
   produce a keyboard trap-like effect where Tab lands on an
   invisible element.
   --------------------------------------------------------------------------- */
.app-header__mobile-toggle {
  display: inline-flex;
  flex-shrink: 0;
}

@media (min-width: 640px) {
  .app-header__mobile-toggle {
    display: none;
  }
}

/* ---------------------------------------------------------------------------
   Brand region
   ---------------------------------------------------------------------------
   Left-anchored. `flex-shrink: 0` reserves the brand's intrinsic
   width so a long nav or a wide actions cluster cannot squeeze it;
   `min-width: 0` is retained as a defensive declaration in case a
   future revision changes the shrink policy. At current ARNA brand
   widths the region fits within the mobile budget without overflow;
   the smoke test at 375px and 320px confirmed this.
   --------------------------------------------------------------------------- */
.app-header__brand {
  display: flex;
  align-items: center;
  gap: var(--arna-space-2);
  flex-shrink: 0;
  min-width: 0;
}

/* ---------------------------------------------------------------------------
   Nav region
   ---------------------------------------------------------------------------
   Center-anchored, this is the elastic region between the brand and
   actions. On mobile it occupies a dedicated second row; at desktop
   widths it grows into the space between the fixed brand and actions.
   `min-width: 0` prevents a long unbreakable child from forcing the
   entire header wider than the viewport. Inline overflow is scrollable
   rather than clipped, so every breadcrumb/navigation item remains
   reachable by touch, trackpad, mouse wheel and keyboard focus. The
   scroll boundary prevents the nav content from painting over actions.
   --------------------------------------------------------------------------- */
.app-header__nav {
  display: flex;
  order: 4;
  flex: 1 1 100%;
  align-items: center;
  gap: var(--arna-space-2);
  min-width: 0;
  overflow-x: auto;
  overflow-y: hidden;
  overscroll-behavior-inline: contain;
  scroll-padding-inline: var(--arna-space-2);
  scrollbar-color: var(--arna-color-border-strong) transparent;
  scrollbar-width: thin;
}

/* ---------------------------------------------------------------------------
   Actions region
   ---------------------------------------------------------------------------
   MOBILE: a full-width wrapping action row beneath the brand row.
   Overflow remains visible so profile and tenant dropdown panels are
   never clipped; controls retain their intrinsic touch targets and
   wrap into additional lines when needed.
   DESKTOP AND UP (900px+): returns to its intrinsic width at the trailing edge.
   --------------------------------------------------------------------------- */
.app-header__actions {
  display: flex;
  order: 3;
  align-items: center;
  gap: var(--arna-space-2);
  flex: 1 1 100%;
  flex-wrap: wrap;
  justify-content: flex-start;
  min-width: 0;
  max-width: 100%;
  overflow: visible;
}

/* ============================================================================
   Reduced motion
   ---------------------------------------------------------------------------
   No animation is defined in this file. A defensive no-op block is
   kept, matching the convention in AppFooter.vue, SkipToContent.vue,
   and AppShell.vue, so a future revision that adds a transition has a
   documented place to gate it on the user's motion preference.
   ============================================================================ */
@media (prefers-reduced-motion: reduce) {
  .app-header {
    /* no-op placeholder — see comment above */
  }
}
/* ============================================================================
   Windows High Contrast / forced-colors
   ---------------------------------------------------------------------------
   Retain a clear header boundary and legible text when brand tokens are
   overridden by the user's operating-system contrast settings.
   ============================================================================ */
@media (forced-colors: active) {
  .app-header {
    color: CanvasText;
    border-block-start-color: Highlight;
    border-block-end-color: CanvasText;
  }
}


/* NEXUS A3.4 — layered command header, mapped to the approved A–J layout. */
.app-header {
  position: relative;
  isolation: isolate;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) minmax(0, auto);
  grid-template-areas:
    "toggle brand actions"
    "identity identity meta"
    "tagline tagline tagline"
    "nav nav nav"
    "motif search search";
  align-items: center;
  column-gap: var(--arna-space-3);
  row-gap: var(--arna-space-2);
  min-height: 0;
  padding-block: var(--arna-space-3);
  padding-inline: var(--arna-shell-chrome-padding-inline-mobile);
  border-block-start: 2px solid var(--arna-color-gold);
  border-block-end: 1px solid var(--arna-color-border-brand);
  background:
    linear-gradient(112deg, color-mix(in srgb, var(--arna-color-gold) 7%, transparent), transparent 34%),
    var(--arna-color-surface-raised);
  box-shadow: var(--arna-shadow-elevation-1);
}
.app-header__mobile-toggle { grid-area: toggle; }
.app-header__brand {
  grid-area: brand;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
}
.app-header__identity {
  grid-area: identity;
  display: flex;
  align-items: center;
  min-width: 0;
  min-height: 2rem;
  padding-inline-start: var(--arna-space-3);
  border-inline-start: 2px solid var(--arna-color-gold);
  color: var(--arna-color-text-brand);
  font-size: var(--arna-font-size-body);
  font-weight: var(--arna-font-weight-semibold);
  letter-spacing: .01em;
}
.app-header__meta {
  grid-area: meta;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  min-width: 0;
  white-space: nowrap;
  color: var(--arna-color-text-secondary);
  font-size: var(--arna-font-size-caption);
}
.app-header__tagline {
  grid-area: tagline;
  display: flex;
  align-items: center;
  min-width: 0;
  min-height: 1.65rem;
  padding-inline-start: var(--arna-space-3);
  border-inline-start: 2px solid color-mix(in srgb, var(--arna-color-gold) 55%, transparent);
  color: var(--arna-color-text-secondary);
  font-size: var(--arna-font-size-caption);
  letter-spacing: .025em;
}
.app-header__nav {
  grid-area: nav;
  display: flex;
  align-items: center;
  min-width: 0;
  min-height: 2rem;
  padding-inline-start: var(--arna-space-3);
  border-inline-start: 2px solid var(--arna-color-border-subtle);
  overflow-x: auto;
  overflow-y: hidden;
  overscroll-behavior-inline: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--arna-color-border-strong) transparent;
}
.app-header__search {
  grid-area: search;
  display: flex;
  align-items: center;
  width: 100%;
  min-width: 0;
  min-height: 2.75rem;
}
.app-header__search :deep(.app-header-navigation) {
  width: 100%;
  min-width: 0;
}
.app-header__search :deep(.app-header-navigation__search-trigger) {
  width: 100%;
  justify-content: flex-start;
}
.app-header__motif {
  grid-area: motif;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--arna-space-1);
  align-self: stretch;
  min-width: 2.5rem;
  min-height: 2.75rem;
  overflow: hidden;
  pointer-events: none;
}
.app-header__motif span {
  display: block;
  width: 3px;
  height: 1.65rem;
  border-radius: var(--arna-radius-full);
  background: var(--arna-color-gold);
  transform: skew(-24deg);
  box-shadow: 0 0 14px color-mix(in srgb, var(--arna-color-gold) 24%, transparent);
}
.app-header__motif span:nth-child(2) {
  height: 2rem;
  background: var(--arna-color-text-brand);
  opacity: .8;
}
.app-header__motif span:nth-child(3) {
  height: 1.25rem;
  background: var(--arna-color-border-strong);
  opacity: .9;
}
.app-header__actions {
  grid-area: actions;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: var(--arna-space-2);
  min-width: 0;
  max-width: min(48vw, 38rem);
  min-height: 2.75rem;
  overflow: visible;
}
.app-header__actions :deep(a),
.app-header__actions :deep(button) {
  flex: 0 0 auto;
}
.app-header__brand :deep(.arna-brand__symbol-image) {
  border: 2px solid var(--arna-color-gold);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--arna-color-gold) 13%, transparent), var(--arna-shadow-elevation-1);
}
.app-header__brand :deep(.arna-brand__application strong) {
  letter-spacing: .09em;
}
.app-header__brand :deep(.arna-brand__application-name) {
  font-size: var(--arna-font-size-caption);
}
.app-header__actions :deep(.app-shell__communications-link) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.35rem;
  height: 2.35rem;
  flex: 0 0 auto;
  border: 1px solid var(--arna-color-border-subtle);
  border-radius: var(--arna-radius-lg);
  background: color-mix(in srgb, var(--arna-color-surface-raised) 82%, var(--arna-color-gold));
  color: var(--arna-color-text-brand);
  text-decoration: none;
  transition: border-color var(--arna-duration-fast) var(--arna-easing-standard),
    background-color var(--arna-duration-fast) var(--arna-easing-standard),
    transform var(--arna-duration-fast) var(--arna-easing-standard);
}
.app-header__actions :deep(.app-shell__communications-link:hover) {
  border-color: var(--arna-color-gold);
  background: var(--arna-color-surface-overlay);
  transform: translateY(-1px);
}
.app-header__actions :deep(.app-shell__communications-link:focus-visible) {
  outline: 2px solid var(--arna-color-state-focus-ring);
  outline-offset: 2px;
}
@media (max-width: 899px) {
  .app-header {
    column-gap: var(--arna-space-2);
    row-gap: var(--arna-space-2);
    padding-block: var(--arna-space-2);
  }
  .app-header__identity { font-size: var(--arna-font-size-body-sm); }
  .app-header__actions {
    max-width: min(48vw, 22rem);
    flex-wrap: wrap;
    overflow: visible;
  }
}
@media (max-width: 639px) {
  .app-header {
    grid-template-columns: auto minmax(0, 1fr) auto;
    grid-template-areas:
      "toggle brand brand"
      "actions actions actions"
      "identity identity meta"
      "tagline tagline tagline"
      "nav nav nav"
      "motif search search";
    padding-inline: var(--arna-shell-chrome-padding-inline-mobile);
  }
  .app-header__brand { max-width: 100%; }
  .app-header__identity {
    min-height: 1.65rem;
    padding-inline-start: var(--arna-space-2);
    font-size: var(--arna-font-size-caption);
  }
  .app-header__meta {
    white-space: normal;
    max-width: 38vw;
    text-align: end;
    font-size: 0.68rem;
  }
  .app-header__tagline {
    min-height: 1.4rem;
    padding-inline-start: var(--arna-space-2);
    font-size: 0.68rem;
    line-height: 1.3;
  }
  .app-header__nav {
    min-height: 1.7rem;
    padding-inline-start: var(--arna-space-2);
  }
  .app-header__search { min-height: 2.5rem; }
  .app-header__motif { min-width: 2rem; min-height: 2.5rem; }
  .app-header__motif span { height: 1.35rem; }
  .app-header__motif span:nth-child(2) { height: 1.7rem; }
  .app-header__actions {
    width: 100%;
    max-width: none;
    min-height: 2.35rem;
    gap: var(--arna-space-1);
    flex-wrap: wrap;
    justify-content: flex-start;
    overflow: visible;
  }
  .app-header__actions :deep(.app-shell__communications-link) {
    width: 2rem;
    height: 2rem;
  }
  .app-header__actions :deep(.user-menu__name) { display: none; }
}
@media (max-width: 359px) {
  .app-header {
    grid-template-columns: auto minmax(0, 1fr) auto;
    column-gap: var(--arna-space-1);
  }
  .app-header__meta { font-size: .62rem; }
  .app-header__actions { max-width: none; }
}
@media (min-width: 640px) {
  .app-header__mobile-toggle { display: none; }
  .app-header { padding-inline: var(--arna-shell-chrome-padding-inline-tablet); }
}
@media (min-width: 900px) {
  .app-header {
    grid-template-columns: minmax(0, 1fr) auto minmax(0, auto);
    grid-template-areas:
      "brand brand actions"
      "identity identity meta"
      "tagline tagline tagline"
      "nav nav nav"
      "motif search search";
    column-gap: var(--arna-space-4);
    row-gap: var(--arna-space-2);
    padding-block: var(--arna-space-3);
    padding-inline: var(--arna-shell-chrome-padding-inline-tablet);
  }
  .app-header__actions { max-width: none; flex-wrap: wrap; overflow: visible; }
  .app-header__search { min-height: 2.85rem; }
}
@media (min-width: 1200px) {
  .app-header {
    padding-inline: var(--arna-shell-chrome-padding-inline-desktop);
    row-gap: var(--arna-space-2);
  }
  .app-header__identity { min-height: 2.2rem; }
  .app-header__tagline { min-height: 1.85rem; }
  .app-header__actions { flex-wrap: nowrap; }
}
@media (prefers-reduced-motion: reduce) {
  .app-header,
  .app-header__actions :deep(.app-shell__communications-link) {
    scroll-behavior: auto;
    transition: none;
    transform: none;
  }
}
@media (forced-colors: active) {
  .app-header {
    background: Canvas;
    color: CanvasText;
    border-block-start-color: Highlight;
    border-block-end-color: CanvasText;
    box-shadow: none;
  }
  .app-header__identity,
  .app-header__tagline { color: CanvasText; }
  .app-header__motif span { background: Highlight; box-shadow: none; }
  .app-header__actions :deep(.app-shell__communications-link) {
    border-color: ButtonText;
    background: Canvas;
    color: LinkText;
  }
}
</style>
