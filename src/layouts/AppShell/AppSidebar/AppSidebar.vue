<!--
=============================================================================
 ARNA Phase 2 UI — AppSidebar
=============================================================================

 File:      src/layouts/AppShell/AppSidebar/AppSidebar.vue
 Layer:     4 (Shell — AppShell family)
 Version:   1.2.0
 Status:    ENHANCEMENT — forced-colors accessibility
 Authority: MASES_PHASE_2_UI_COMPONENT_CATALOG.md §7.2
            MASES_PHASE_2_UI_DESIGN_SYSTEM.md v1.0.0
            MASES_PHASE_2_UI_ARCHITECTURE_FREEZE.md §7, §15.1, §18.2, §22

 -----------------------------------------------------------------------------
 Revision history
 -----------------------------------------------------------------------------
 1.0.0  — initial delivery.
 1.0.1  — type-check fix:
          · The three BaseIcon `:name` bindings (group toggle, child
            leaf, top-level leaf) received `string` from the item
            definitions, but BaseIcon's `name` prop is typed
            `IconName`. Added an `iconName()` helper that casts at the
            binding point — same pattern as DropdownMenu's icon
            handling. The runtime registry check inside BaseIcon still
            runs unchanged.


 1.1.0  — align navigation chrome with ARNA palette:
          · Use the raised surface token for the sidebar so it visually
            separates from the page canvas without introducing a literal color.
          · Add a token-driven action blue selection rail to the active route link;
            preserve the existing selected surface and text roles.
          · Permission filtering, route matching, navigation contracts, and
            collapsed-mode behavior are unchanged.

 1.2.1  — clarify collapsed group-toggle affordance:
          · In icon-only mode, group toggles remain focusable and
            aria-disabled so assistive-technology users can discover
            that the group cannot expand in this mode.
          · Suppress the hover surface and pointer cursor for these
            no-op controls, avoiding a misleading interactive affordance.
          · Expanded-mode navigation, focus visibility, and group
            disclosure behavior are unchanged.

 1.0.2  — reveal active child route:
          · When the current route matches a child leaf, its parent
            navigation group is expanded automatically. This prevents
            a valid active destination from being hidden inside a
            collapsed group after direct navigation, refresh, or a
            deep link.
          · Expansion remains local UI state: users can still collapse
            groups manually, and existing permission filtering and
            collapsed-sidebar behavior remain intact.
          · Matching uses Vue Router's resolved route record and route
            params rather than string-prefix checks, avoiding false
            matches for similarly prefixed paths.

 -----------------------------------------------------------------------------
 Purpose
 -----------------------------------------------------------------------------
 The shell's primary navigation sidebar. Renders a vertical tree of
 leaves and groups, filtered by the current user's permissions (read
 from @/stores/auth, Unit 11.4). Active state is delegated to
 RouterLink's own classes.

 Composed by AppShell as the shell's left region on desktop and tablet.
 On mobile, the shell renders AppMobileDrawer (Unit 11.17) instead.

 -----------------------------------------------------------------------------
 Permission filtering (Catalog §7.2)
 -----------------------------------------------------------------------------
 Items may carry an optional `permission` field:

   permission: 'wallet.view'                    → single slug
   permission: ['wallet.view', 'wallet.view_own'] → array
   permissionMode: 'any' (default) | 'all'      → for arrays

 The component calls authStore.hasPermission / hasAnyPermission /
 hasAllPermissions (Unit 11.4) to decide visibility. Items without a
 permission field are always visible.

 This is UX gating only. See the file header's §"Composition" of the
 response preamble and Architecture Freeze §7.1 / §29.1. The backend
 remains the sole authorization authority.

 Groups whose children are all filtered out are themselves hidden.

 -----------------------------------------------------------------------------
 Collapsed mode (Freeze §18.2 — tablet)
 -----------------------------------------------------------------------------
 collapsed=true hides top-level labels (icon-only). Group buttons remain
 interactive and open an anchored popover containing only the already
 permission-filtered child links. The popover is dismissible by Escape,
 outside pointer interaction, route selection, or unmount; Escape restores
 focus to its trigger.

 -----------------------------------------------------------------------------
 Border ownership
 -----------------------------------------------------------------------------
 The sidebar does NOT declare its own border-inline-end. The aside in
 AppShell.vue declares the border, so that the rule spans both the
 sidebar column and the calendar sub-region below it. A single author
 for a single border.

 -----------------------------------------------------------------------------
 Icon-name typing — see the file header comment §"Revision history"
 -----------------------------------------------------------------------------
 The item `icon` fields are typed `string` (not `IconName`) so consumers
 can populate them from arbitrary data — a nav config file, a backend
 payload — without a compile-time cast. The `iconName()` helper below
 performs a TypeScript-only narrowing at the binding point; the
 runtime registry check inside BaseIcon still guards against
 unregistered names and emits a dev warning when one is supplied.

 This matches the pattern used by DropdownMenu (Unit 9.11) for its
 `MenuItem.icon` field.

 -----------------------------------------------------------------------------
 No hardcoded user-facing string
 -----------------------------------------------------------------------------
 Every visible label comes from `items[].label` or `items[].children[].label`.
 The single a11y string (navigationAriaLabel) comes from `labels`. The
 component fabricates no strings.

 -----------------------------------------------------------------------------
 Token discipline
 -----------------------------------------------------------------------------
 Every visual value is a Tier 2 token from tokens.css. The only
 non-token CSS values are structural (display, flex, align-items, gap
 via tokens, padding via tokens, width via a token, overflow, position,
 transition property names, transform).

 No hex value appears in this file.

 -----------------------------------------------------------------------------
 Test hooks
 -----------------------------------------------------------------------------
 data-testid="app-sidebar-root"          on the <nav>
 data-testid="app-sidebar-list"          on the top-level <ul>
 data-testid="app-sidebar-leaf"          on each leaf <li>
 data-testid="app-sidebar-leaf-link"     on each leaf's RouterLink
 data-testid="app-sidebar-group"         on each group <li>
 data-testid="app-sidebar-group-toggle"  on each group's <button>
 data-testid="app-sidebar-group-list"    on each group's nested <ul>
                                         (rendered only when the group
                                         is expanded and not collapsed)
 data-testid="app-sidebar-icon"          on each item's BaseIcon

 Each <li> carries:
   data-item-id="<id>"

 Each group <li> carries:
   data-expanded="true" | "false"

 The <nav> carries:
   data-collapsed="true"  (present only when collapsed)

 -----------------------------------------------------------------------------
 Accessibility
 -----------------------------------------------------------------------------
 BASIC + COMPOSITE:

   - Root is <nav role="navigation"> with aria-label from
     labels.navigationAriaLabel. Explicit role so the landmark survives
     AppShell's wrapper element.
   - Leaves are <RouterLink> rendered as <a>. Vue Router applies
     aria-current="page" on the exact-active link; screen readers
     announce it. The shared link styles the is-active class
     for the visual indicator. Leaf links carry an explicit
     :focus-visible outline (matching the group toggle's ring).
   - Groups use a <button>. aria-expanded reflects the disclosure state.
     aria-controls references the expanded nested list or the collapsed
     popover only while that controlled element is rendered.
   - Icons are decorative (no aria-label on BaseIcon); the label is
     the accessible name.
   - In collapsed mode, labels are hidden via CSS (display: none) and
     removed from the accessibility tree; the RouterLink's `aria-label`
     is set from the item's label so the link remains named. This is
     the same technique as NotificationsBell's badge (aria-hidden) and
     TenantSwitcher's name (display: none).
   - Reduced motion: this file defines no animation.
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
 * Permission check mode for array-valued `permission` fields.
 */
export type NavPermissionMode = 'any' | 'all';

/**
 * A navigation leaf — a single routable item.
 */
import type { ShellNavigationMetadata } from '@/layouts/shared/navigation';

export interface NavLeaf extends ShellNavigationMetadata {
  readonly id: string;
  readonly label: string;
  /**
   * A Vue Router path (e.g. '/wallet'). The component renders this as
   * a <RouterLink :to="path">. External URLs are not supported — if a
   * consumer needs them, that is a CR.
   */
  readonly to: string;
  /**
   * An optional Lucide icon name. Must be one of the frozen 56-icon
   * registry keys (Unit 8.19) at runtime; typed as `string` so it can
   * be populated from arbitrary consumer data. See the file header
   * comment §"Icon-name typing".
   */
  readonly icon?: string;
  /**
   * An optional permission requirement. When the field is absent, the
   * item is always visible. When present, the check depends on the
   * field's shape:
   *   - string          →  authStore.hasPermission
   *   - readonly string[] →  hasAnyPermission or hasAllPermissions,
   *                          per permissionMode
   */
  readonly permission?: string | readonly string[];
  /**
   * For array `permission`, whether the user needs any (default) or
   * all of the listed permissions.
   */
  readonly permissionMode?: NavPermissionMode;
  /** UX-level audience hint; the API remains authoritative. */
  readonly requiredRoles?: readonly string[];
}

/**
 * A navigation group — a non-navigating container of leaves.
 */
export interface NavGroup extends ShellNavigationMetadata {
  readonly id: string;
  readonly label: string;
  /**
   * An optional Lucide icon name. Typed as `string` for the same
   * reason as NavLeaf.icon. See the file header comment §"Icon-name
   * typing".
   */
  readonly icon?: string;
  /**
   * The group's children. A group whose children are all filtered out
   * by permissions is itself hidden.
   */
  readonly children: ReadonlyArray<NavLeaf>;
  /**
   * An optional permission requirement on the group itself. When
   * present, the group is hidden entirely if the check fails,
   * regardless of the children.
   */
  readonly permission?: string | readonly string[];
  readonly permissionMode?: NavPermissionMode;
  /** UX-level audience hint; the API remains authoritative. */
  readonly requiredRoles?: readonly string[];
}

/**
 * A navigation item — either a leaf or a group.
 */
export type NavItem = NavLeaf | NavGroup;

/**
 * Type guard: is the given item a group?
 */
export function isNavGroup(item: NavItem): item is NavGroup {
  return 'children' in item;
}

/**
 * Consumer-supplied, translated labels.
 */
export interface AppSidebarLabels {
  /**
   * The <nav> element's aria-label. Typically "Primary navigation" /
   * "ዋና ዳሰሳ".
   */
  readonly navigationAriaLabel: string;
}

/*
 * Module-level counter for group disclosure ids. Ensures each
 * aria-controls value is unique even when the same component renders
 * twice (e.g. AppShell + AppMobileDrawer).
 */
let __arnaSidebarIdCounter = 0;
</script>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import ShellNavigationLink from '@/layouts/shared/ShellNavigationLink.vue';
import { useAuthStore } from '@/stores/auth';
import { useLocaleStore } from '@/stores/locale';
import { useAppTranslations } from '@/core/localization/useTranslations';
import { resolveNavigationLabel } from '@/core/localization/navigation';
import BaseIcon from '@/components/primitives/BaseIcon';
import type { IconName } from '@/components/primitives/BaseIcon';

interface Props {
  /**
   * The navigation tree. Required. Consumer-supplied — see the
   * response preamble §"Design note — items are consumer-supplied".
   */
  items: ReadonlyArray<NavItem>;

  /**
   * Consumer-supplied, translated labels. Required.
   */
  labels: AppSidebarLabels;

  /**
   * Icon-only mode (Freeze §18.2, tablet). Defaults to false.
   *
   * When true: labels are hidden, and group children are not rendered.
   * See the response preamble §"Notice 2".
   */
  collapsed?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  collapsed: false,
});

// -----------------------------------------------------------------------------
// Auth store
// -----------------------------------------------------------------------------
const auth = useAuthStore();
const localeStore = useLocaleStore();
const { t } = useAppTranslations();
const route = useRoute();
const router = useRouter();

// -----------------------------------------------------------------------------
// Icon-name narrowing
// -----------------------------------------------------------------------------
/*
 * The NavItem `icon` fields are typed `string` so consumers can pass
 * values sourced from arbitrary data — a config file, a backend
 * payload — without a compile-time cast. BaseIcon's `name` prop is
 * typed `IconName` (the frozen 56-icon registry union). This helper
 * performs a TypeScript-only assertion at the binding point.
 *
 * BaseIcon's own runtime check still runs and emits a deduplicated dev
 * warning for unregistered names, so an invalid value degrades
 * gracefully (icon missing, warning logged) rather than throwing.
 *
 * Mirrors the pattern used by DropdownMenu (Unit 9.11) for its
 * MenuItem.icon field.
 */
function iconName(value: string): IconName {
  return value as IconName;
}

function localizedLabel(item: NavItem | NavLeaf): string {
  return resolveNavigationLabel(item.id, item.label, localeStore.locale, t);
}

// -----------------------------------------------------------------------------
// Permission filtering
// -----------------------------------------------------------------------------
function passesPermissionCheck(
  permission: string | readonly string[] | undefined,
  mode: NavPermissionMode = 'any',
): boolean {
  if (permission === undefined) return true;
  if (typeof permission === 'string') return auth.hasPermission(permission);
  // Array
  return mode === 'all'
    ? auth.hasAllPermissions(permission)
    : auth.hasAnyPermission(permission);
}

function passesRoleCheck(requiredRoles: readonly string[] | undefined): boolean {
  return requiredRoles === undefined || requiredRoles.some((role) => auth.hasRole(role));
}

function isLeafVisible(leaf: NavLeaf): boolean {
  return passesPermissionCheck(leaf.permission, leaf.permissionMode)
    && passesRoleCheck(leaf.requiredRoles);
}

/*
 * A group is visible when:
 *   - its own permission passes (if any), AND
 *   - at least one of its children is visible.
 */
function groupVisibleChildren(group: NavGroup): ReadonlyArray<NavLeaf> {
  return group.children.filter(isLeafVisible);
}

function isGroupVisible(group: NavGroup): boolean {
  if (
    !passesPermissionCheck(group.permission, group.permissionMode)
    || !passesRoleCheck(group.requiredRoles)
  ) {
    return false;
  }
  return groupVisibleChildren(group).length > 0;
}

/*
 * The filtered tree — what actually renders. A computed so it
 * re-evaluates when the user's permission list changes (login,
 * logout, role change).
 */
interface FilteredGroup extends NavGroup {
  readonly visibleChildren: ReadonlyArray<NavLeaf>;
}

const filteredItems = computed<
  ReadonlyArray<NavLeaf | FilteredGroup>
>(() => {
  const out: Array<NavLeaf | FilteredGroup> = [];
  for (const item of props.items) {
    if (isNavGroup(item)) {
      if (!isGroupVisible(item)) continue;
      out.push({
        ...item,
        visibleChildren: groupVisibleChildren(item),
      });
    } else {
      if (!isLeafVisible(item)) continue;
      out.push(item);
    }
  }
  return out;
});

// -----------------------------------------------------------------------------
// Group expansion state (local, not persisted)
// -----------------------------------------------------------------------------
const expandedGroups = ref<Set<string>>(new Set());
const openCollapsedGroupId = ref<string | null>(null);
const collapsedPopoverPosition = ref({ top: 8, left: 8 });

function isGroupExpanded(id: string): boolean {
  return expandedGroups.value.has(id);
}

function toggleGroup(id: string): void {
  if (props.collapsed) {
    openCollapsedGroupId.value = openCollapsedGroupId.value === id ? null : id;
    if (openCollapsedGroupId.value) void positionCollapsedPopover(id);
    return;
  }
  openCollapsedGroupId.value = null;
  const next = new Set(expandedGroups.value);
  if (next.has(id)) {
    next.delete(id);
  } else {
    next.add(id);
  }
  expandedGroups.value = next;
}

/*
 * Keep the active child discoverable after direct links, refreshes, and
 * route transitions. Compare resolved route records and params instead
 * of path prefixes, so '/people/1' cannot accidentally activate
 * '/people/10'. This only opens the matching group; users retain manual
 * control to collapse it afterward.
 */
function routeParamsMatch(
  left: Record<string, unknown>,
  right: Record<string, unknown>,
): boolean {
  const leftKeys = Object.keys(left).sort();
  const rightKeys = Object.keys(right).sort();
  if (leftKeys.length !== rightKeys.length) return false;
  return leftKeys.every((key, index) => {
    if (key !== rightKeys[index]) return false;
    const leftValue = left[key];
    const rightValue = right[key];
    if (Array.isArray(leftValue) || Array.isArray(rightValue)) {
      return Array.isArray(leftValue)
        && Array.isArray(rightValue)
        && leftValue.length === rightValue.length
        && leftValue.every((value, valueIndex) => value === rightValue[valueIndex]);
    }
    return leftValue === rightValue;
  });
}

function isGroupActive(group: NavGroup): boolean {
  const currentRecord = route.matched[route.matched.length - 1];
  return group.children.some((child) => {
    if (!isLeafVisible(child)) return false;
    const target = router.resolve(child.to);
    const targetRecord = target.matched[target.matched.length - 1];
    return Boolean(targetRecord)
      && targetRecord === currentRecord
      && routeParamsMatch(target.params, route.params);
  });
}

watch(
  () => route.fullPath,
  () => {
    const current = route;
    const next = new Set(expandedGroups.value);
    for (const item of props.items) {
      if (!isNavGroup(item)) continue;
      const hasActiveChild = item.children.some((child) => {
        if (!isLeafVisible(child)) return false;
        const target = router.resolve(child.to);
        const targetRecord = target.matched[target.matched.length - 1];
        const currentRecord = current.matched[current.matched.length - 1];
        return Boolean(targetRecord)
          && targetRecord === currentRecord
          && routeParamsMatch(target.params, current.params);
      });
      if (hasActiveChild) next.add(item.id);
    }
    expandedGroups.value = next;
  },
  { immediate: true },
);

// -----------------------------------------------------------------------------
// Stable aria-controls ids
// -----------------------------------------------------------------------------
const groupListIdPrefix = `arna-sidebar-groups-${++__arnaSidebarIdCounter}`;

function groupListId(groupId: string): string {
  return `${groupListIdPrefix}-${groupId}`;
}

// -----------------------------------------------------------------------------
// Collapsed-state labels for a11y
// -----------------------------------------------------------------------------
/*
 * In collapsed mode, the leaf label is hidden visually (display: none)
 * so the RouterLink would otherwise have no accessible name. We set
 * aria-label from the item's own label in that case. This mirrors the
 * technique used by NotificationsBell (badge is aria-hidden; the
 * accessible name is on the button) and TenantSwitcher (name is
 * display: none on mobile; the trigger has an aria-label).
 */
function leafAriaLabel(label: string): string | undefined {
  return props.collapsed ? label : undefined;
}

// -----------------------------------------------------------------------------
// Group-toggle ARIA helpers
// -----------------------------------------------------------------------------
/*
 * The nested <ul> for a group renders only when the group is expanded
 * AND the sidebar is not collapsed. aria-controls must reference a
 * present element, so it is emitted only when that condition holds.
 * See the file header comment §"Accessibility".
 */
function groupToggleAriaExpanded(groupId: string): 'true' | 'false' {
  return props.collapsed
    ? String(openCollapsedGroupId.value === groupId) as 'true' | 'false'
    : String(isGroupExpanded(groupId)) as 'true' | 'false';
}

function groupToggleAriaControls(groupId: string): string | undefined {
  if (props.collapsed) return openCollapsedGroupId.value === groupId ? collapsedGroupPopoverId(groupId) : undefined;
  if (!isGroupExpanded(groupId)) return undefined;
  return groupListId(groupId);
}

function collapsedGroupPopoverId(groupId: string): string {
  return `${groupListIdPrefix}-${groupId}-popover`;
}

async function positionCollapsedPopover(id: string): Promise<void> {
  await nextTick();
  if (openCollapsedGroupId.value !== id) return;
  const trigger = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-sidebar-group-id]'))
    .find((element) => element.dataset.sidebarGroupId === id
      && element.closest('[data-testid="app-sidebar-root"]')?.getAttribute('data-sidebar-instance') === groupListIdPrefix);
  if (!trigger) return;
  const rect = trigger.getBoundingClientRect();
  const maxPopoverHeight = Math.min(window.innerHeight * 0.7, 512);
  collapsedPopoverPosition.value = {
    top: Math.min(Math.max(8, rect.top), Math.max(8, window.innerHeight - maxPopoverHeight - 8)),
    left: Math.min(Math.max(8, rect.right + 8), Math.max(8, window.innerWidth - 296)),
  };
}

function updateCollapsedPopoverPosition(): void {
  const id = openCollapsedGroupId.value;
  if (id) void positionCollapsedPopover(id);
}

function closeCollapsedPopover(restoreFocus = false): void {
  const id = openCollapsedGroupId.value;
  if (!id) return;
  openCollapsedGroupId.value = null;
  if (restoreFocus) {
    requestAnimationFrame(() => {
      const trigger = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-sidebar-group-id]'))
        .find((element) => element.dataset.sidebarGroupId === id
          && element.closest('[data-testid="app-sidebar-root"]')?.getAttribute('data-sidebar-instance') === groupListIdPrefix);
      trigger?.focus();
    });
  }
}

function onDocumentPointerDown(event: PointerEvent): void {
  if (!openCollapsedGroupId.value) return;
  const target = event.target;
  const insideSidebar = target instanceof Node
    && Array.from(document.querySelectorAll('[data-testid="app-sidebar-root"]')).some((root) => root.contains(target));
  const insidePopover = target instanceof Element && Boolean(target.closest('[data-testid="app-sidebar-group-popover"]'));
  if (target instanceof Node && !insideSidebar && !insidePopover) {
    closeCollapsedPopover();
  }
}

function onDocumentKeyDown(event: KeyboardEvent): void {
  if (event.key !== 'Escape' || !openCollapsedGroupId.value) return;
  event.preventDefault();
  closeCollapsedPopover(true);
}

onMounted(() => {
  document.addEventListener('pointerdown', onDocumentPointerDown);
  document.addEventListener('keydown', onDocumentKeyDown);
  document.addEventListener('scroll', updateCollapsedPopoverPosition, true);
  window.addEventListener('resize', updateCollapsedPopoverPosition);
});
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocumentPointerDown);
  document.removeEventListener('keydown', onDocumentKeyDown);
  document.removeEventListener('scroll', updateCollapsedPopoverPosition, true);
  window.removeEventListener('resize', updateCollapsedPopoverPosition);
});
watch(() => props.collapsed, (collapsed) => {
  if (!collapsed) openCollapsedGroupId.value = null;
});
watch(() => route.fullPath, () => closeCollapsedPopover());
</script>

<template>
  <nav
    class="app-sidebar"
    role="navigation"
    :aria-label="labels.navigationAriaLabel"
    :data-collapsed="collapsed ? 'true' : undefined"
    :data-sidebar-instance="groupListIdPrefix"
    data-testid="app-sidebar-root"
  >
    <ul
      class="app-sidebar__list"
      data-testid="app-sidebar-list"
    >
      <li
        v-for="item in filteredItems"
        :key="item.id"
        class="app-sidebar__item"
        :data-item-id="item.id"
        :data-expanded="isNavGroup(item) ? String(collapsed ? openCollapsedGroupId === item.id : isGroupExpanded(item.id)) : undefined"
        :data-testid="isNavGroup(item) ? 'app-sidebar-group' : 'app-sidebar-leaf'"
      >
        <!-- ============================================================
             Group
             ============================================================ -->
        <template v-if="isNavGroup(item)">
          <button
            type="button"
            class="app-sidebar__group-toggle"
            :aria-expanded="groupToggleAriaExpanded(item.id)"
            :class="{ 'is-active': isGroupActive(item) }"
            :aria-controls="groupToggleAriaControls(item.id)"
            :data-sidebar-group-id="item.id"
            aria-haspopup="true"
            :aria-label="collapsed ? localizedLabel(item) : undefined"
            data-testid="app-sidebar-group-toggle"
            @click="toggleGroup(item.id)"
          >
            <BaseIcon
              v-if="item.icon"
              :name="iconName(item.icon)"
              size="sm"
              class="app-sidebar__icon"
              data-testid="app-sidebar-icon"
            />
            <span class="app-sidebar__label">{{ localizedLabel(item) }}</span>
            <BaseIcon
              v-if="!collapsed"
              name="chevron-down"
              size="xs"
              class="app-sidebar__group-chevron"
            />
          </button>

          <Teleport to="body">
            <div
              v-if="collapsed && openCollapsedGroupId === item.id"
              :id="collapsedGroupPopoverId(item.id)"
              class="app-sidebar__group-popover"
              :style="{ top: collapsedPopoverPosition.top + 'px', left: collapsedPopoverPosition.left + 'px' }"
              role="group"
              :aria-label="localizedLabel(item)"
              data-testid="app-sidebar-group-popover"
              @keydown.esc.stop.prevent="closeCollapsedPopover(true)"
            >
            <span class="app-sidebar__group-popover-title">{{ localizedLabel(item) }}</span>
            <ul class="app-sidebar__group-popover-list">
              <li v-for="child in item.visibleChildren" :key="child.id" class="app-sidebar__leaf">
                <ShellNavigationLink
                  class="app-sidebar__link"
                  :to="child.to"
                  :label="localizedLabel(child)"
                  :aria-label="localizedLabel(child)"
                  data-testid="app-sidebar-popover-link"
                  @click="closeCollapsedPopover()"
                >
                  <BaseIcon v-if="child.icon" :name="iconName(child.icon)" size="sm" class="app-sidebar__icon" />
                  <span class="app-sidebar__label">{{ localizedLabel(child) }}</span>
                </ShellNavigationLink>
              </li>
            </ul>
            </div>
          </Teleport>

          <ul
            v-if="!collapsed && isGroupExpanded(item.id)"
            :id="groupListId(item.id)"
            class="app-sidebar__group-list"
            data-testid="app-sidebar-group-list"
          >
            <li
              v-for="child in item.visibleChildren"
              :key="child.id"
              class="app-sidebar__leaf"
              :data-item-id="child.id"
              data-testid="app-sidebar-leaf"
            >
              <ShellNavigationLink
                class="app-sidebar__link"
                :to="child.to"
                :label="localizedLabel(child)"
                :aria-label="leafAriaLabel(localizedLabel(child))"
                data-testid="app-sidebar-leaf-link"
              >
                <BaseIcon
                  v-if="child.icon"
                  :name="iconName(child.icon)"
                  size="sm"
                  class="app-sidebar__icon"
                  data-testid="app-sidebar-icon"
                />
                <span class="app-sidebar__label">{{ localizedLabel(child) }}</span>
              </ShellNavigationLink>
            </li>
          </ul>
        </template>

        <!-- ============================================================
             Leaf
             ============================================================ -->
        <template v-else>
          <ShellNavigationLink
            class="app-sidebar__link"
            :to="item.to"
            :label="localizedLabel(item)"
            :aria-label="leafAriaLabel(localizedLabel(item))"
            data-testid="app-sidebar-leaf-link"
          >
            <BaseIcon
              v-if="item.icon"
              :name="iconName(item.icon)"
              size="sm"
              class="app-sidebar__icon"
              data-testid="app-sidebar-icon"
            />
            <span class="app-sidebar__label">{{ localizedLabel(item) }}</span>
          </ShellNavigationLink>
        </template>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
/* ============================================================================
   Root <nav>
   ---------------------------------------------------------------------------
   No border-inline-end. The aside in AppShell.vue owns the border so
   that the rule spans both the sidebar column and the calendar
   sub-region below it. See the file header comment §"Border
   ownership".
   ============================================================================ */
.app-sidebar {
  display: flex;
  flex-direction: column;
  width: var(--arna-shell-sidebar-width);
  height: 100%;
  padding-block: var(--arna-space-4);
  padding-inline: var(--arna-space-2);
  background-color: var(--arna-color-surface-raised);
  color: var(--arna-color-text-primary);
  font-family: inherit;
  overflow-y: auto;
}

/* Collapsed (icon-only) mode — narrower width. */
.app-sidebar[data-collapsed='true'] {
  width: var(--arna-shell-sidebar-width-collapsed);
}

/* ============================================================================
   List
   ============================================================================ */
.app-sidebar__list {
  display: flex;
  flex-direction: column;
  gap: var(--arna-space-1);
  list-style: none;
  margin: 0;
  padding: 0;
}

.app-sidebar__item {
  position: relative;
  display: flex;
  flex-direction: column;
}

/* ============================================================================
   Leaf link
   ---------------------------------------------------------------------------
   RouterLink renders as <a>. The component styles the auto-applied
   shared `is-active` class for the current-section indicator.

   :focus-visible — parallel to the group toggle's own ring. Without
   this rule, focus lands on leaf links with only the UA default
   outline, which varies by browser and can be clipped by the aside's
   overflow.
   ============================================================================ */
 .app-sidebar__link {
  display: flex;
  min-height: 44px;
  border-inline-start: var(--arna-space-1) solid transparent;
  align-items: center;
  gap: var(--arna-space-3);
  padding-block: var(--arna-space-2);
  padding-inline: var(--arna-space-3);
  border-radius: var(--arna-radius-md);
  color: var(--arna-color-text-secondary);
  text-decoration: none;
  font-size: var(--arna-font-size-body-sm);
  line-height: var(--arna-line-height-body-sm);
  font-weight: var(--arna-font-weight-medium);
  transition:
    background-color var(--arna-duration-fast) var(--arna-easing-standard),
    color var(--arna-duration-fast) var(--arna-easing-standard);
}

.app-sidebar__link:hover {
  background-color: var(--arna-color-state-hover);
  color: var(--arna-color-text-primary);
}

.app-sidebar__link:focus-visible {
  outline: var(--arna-focus-ring-width) solid var(--arna-focus-ring-color);
  outline-offset: var(--arna-focus-ring-offset);
}

/*
 * Active state — The shared link applies `is-active` on prefix
 * match (parent stays active while a child route is shown), and
 * `router-link-exact-active` on exact match. We style the broader
 * `is-active` so a section stays highlighted while the user
 * navigates within it.
 */
.app-sidebar__link.is-active {
  border-inline-start-color: var(--arna-color-state-selected-accent);
  background-color: var(--arna-color-state-selected);
  color: var(--arna-color-text-brand);
}

/* ============================================================================
   Leaf wrapper in a group
   ============================================================================ */
.app-sidebar__leaf {
  display: flex;
  flex-direction: column;
}

/* ============================================================================
   Group toggle
   ---------------------------------------------------------------------------
   A button, not a link — the group does not navigate. See the
   response preamble §"Design note — why the group disclosure button
   is a <button>".
   ============================================================================ */
.app-sidebar__group-toggle {
  display: flex;
  align-items: center;
  gap: var(--arna-space-3);
  width: 100%;
  padding-block: var(--arna-space-2);
  padding-inline: var(--arna-space-3);
  border: 0;
  border-radius: var(--arna-radius-md);
  background-color: transparent;
  color: var(--arna-color-text-secondary);
  cursor: pointer;
  text-align: start;
  font-family: inherit;
  font-size: var(--arna-font-size-body-sm);
  line-height: var(--arna-line-height-body-sm);
  font-weight: var(--arna-font-weight-semibold);
  transition: background-color var(--arna-duration-fast) var(--arna-easing-standard);
}

.app-sidebar__group-toggle.is-active {
  background-color: var(--arna-color-state-selected);
  color: var(--arna-color-text-brand);
}

.app-sidebar__group-toggle:hover {
  background-color: var(--arna-color-state-hover);
}

.app-sidebar__group-toggle:focus-visible {
  outline: var(--arna-focus-ring-width) solid var(--arna-focus-ring-color);
  outline-offset: var(--arna-focus-ring-offset);
}

/* ============================================================================
   Group chevron
   ---------------------------------------------------------------------------
   Rotates 180° when the group is expanded. The transition duration is
   a token; the substrate collapses it under prefers-reduced-motion.
   ============================================================================ */
.app-sidebar__group-chevron {
  margin-inline-start: auto;
  color: var(--arna-color-icon-secondary);
  transition: transform var(--arna-duration-fast) var(--arna-easing-standard);
}

[data-expanded='true'] .app-sidebar__group-chevron {
  transform: rotate(180deg);
}

/* ============================================================================
   Group list (nested <ul>)
   ============================================================================ */
.app-sidebar__group-list {
  display: flex;
  flex-direction: column;
  gap: var(--arna-space-1);
  list-style: none;
  margin: 0;
  padding: 0;
  /*
   * A small inline padding-start indents the children relative to the
   * group toggle. The value is half of the icon width, which is the
   * amount of leading whitespace the child needs to visually align
   * under the group's own icon.
   */
  padding-inline-start: var(--arna-space-5);
}

/* ============================================================================
   Icon and label
   ============================================================================ */
.app-sidebar__icon {
  color: var(--arna-color-icon-secondary);
  flex-shrink: 0;
}

.app-sidebar__label {
  /*
   * Amharic-safe: the label can wrap in the full-width sidebar. In
   * collapsed mode the label is display: none, so wrapping is moot.
   */
  overflow-wrap: break-word;
  word-break: normal;
  min-width: 0;
}

/* ============================================================================
   Collapsed mode
   ---------------------------------------------------------------------------
   Labels are hidden. The RouterLink keeps its aria-label (set from the
   item's label in the template) so the link remains named for
   assistive technology. Group children are not rendered at all when
   collapsed — see the response preamble §"Notice 2".
   ============================================================================ */
.app-sidebar[data-collapsed='true'] .app-sidebar__label {
  display: none;
}

.app-sidebar[data-collapsed='true'] .app-sidebar__link,
.app-sidebar[data-collapsed='true'] .app-sidebar__group-toggle {
  justify-content: center;
  padding-inline: var(--arna-space-2);
}

.app-sidebar[data-collapsed='true'] .app-sidebar__group-chevron {
  display: none;
}

/* A collapsed group is intentionally non-expandable in this mode. */
.app-sidebar[data-collapsed='true'] .app-sidebar__group-toggle {
  cursor: default;
}

 .app-sidebar[data-collapsed='true'] .app-sidebar__group-toggle:hover {
  background-color: transparent;
}
.app-sidebar__group-popover {
  position: fixed;
  z-index: 1000;
  width: min(18rem, calc(100vw - 5rem));
  max-height: min(70vh, 32rem);
  overflow: auto;
  padding: var(--arna-space-3);
  border: 1px solid var(--arna-color-border-subtle);
  border-radius: var(--arna-radius-lg);
  background: var(--arna-color-surface-raised);
  color: var(--arna-color-text-primary);
  box-shadow: var(--arna-shadow-lg, 0 12px 32px rgb(0 0 0 / 18%));
}
.app-sidebar__group-popover-title {
  display: block;
  padding: var(--arna-space-2) var(--arna-space-3);
  color: var(--arna-color-text-secondary);
  font-size: var(--arna-font-size-body-sm);
  font-weight: var(--arna-font-weight-semibold);
}
.app-sidebar__group-popover-list { display: flex; flex-direction: column; gap: var(--arna-space-1); margin: 0; padding: 0; list-style: none; }
.app-sidebar__group-popover .app-sidebar__link { justify-content: flex-start; min-height: 44px; padding-inline: var(--arna-space-3); }
.app-sidebar__group-popover .app-sidebar__label { display: inline; overflow-wrap: anywhere; }
.app-sidebar__group-popover .app-sidebar__link:hover { transform: none; }

/* ============================================================================
   Reduced motion
   ---------------------------------------------------------------------------
   The link and group-toggle background transitions and the chevron's
   transform use token-driven durations, which the substrate collapses
   to 1ms under prefers-reduced-motion. No component-local media query
   is needed for those. This block is a defensive no-op placeholder.
   ============================================================================ */
@media (prefers-reduced-motion: reduce) {
  .app-sidebar {
    /* no-op placeholder — see comment above */
  }
}
/* ============================================================================
   Windows High Contrast / forced-colors
   ---------------------------------------------------------------------------
   Use system colors for navigation controls and make the active route
   distinguishable without relying on the brand palette alone.
   ============================================================================ */
@media (forced-colors: active) {
  .app-sidebar__link,
  .app-sidebar__group-toggle {
    color: LinkText;
  }

  .app-sidebar__link.is-active,
  .app-sidebar__group-toggle.is-active {
    color: HighlightText;
    background-color: Highlight;
    border-inline-start-color: Highlight;
  }

  .app-sidebar__link:focus-visible,
  .app-sidebar__group-toggle:focus-visible {
    outline: 2px solid Highlight;
    outline-offset: 2px;
  }
}



/* Fusion refinement — navigation hierarchy and tactile states. */
.app-sidebar {
  gap: var(--arna-space-3);
  padding-block: var(--arna-space-5);
  padding-inline: var(--arna-space-3);
  background:
    linear-gradient(180deg, var(--arna-color-surface-raised), var(--arna-color-surface-page));
}
.app-sidebar__list { gap: var(--arna-space-2); }
.app-sidebar__link,
.app-sidebar__group-toggle {
  position: relative;
  min-height: 46px;
  border-radius: var(--arna-radius-lg);
  transition:
    background-color var(--arna-duration-fast) var(--arna-easing-standard),
    color var(--arna-duration-fast) var(--arna-easing-standard),
    transform var(--arna-duration-fast) var(--arna-easing-standard),
    box-shadow var(--arna-duration-fast) var(--arna-easing-standard);
}
.app-sidebar__link:hover,
.app-sidebar__group-toggle:hover {
  transform: translateX(2px);
}
.app-sidebar__link.is-active {
  box-shadow: inset 0 0 0 1px var(--arna-color-border-brand);
  font-weight: var(--arna-font-weight-semibold);
}
.app-sidebar__link.is-active .app-sidebar__icon {
  color: var(--arna-color-action-primary);
}
.app-sidebar__group-toggle {
  font-weight: var(--arna-font-weight-semibold);
}
.app-sidebar__group-list {
  margin-block-start: var(--arna-space-1);
  margin-inline-start: var(--arna-space-3);
  padding-inline-start: var(--arna-space-3);
  border-inline-start: 1px solid var(--arna-color-border-subtle);
}
.app-sidebar[data-collapsed='true'] { padding-inline: var(--arna-space-2); }
@media (prefers-reduced-motion: reduce) {
  .app-sidebar__link,
  .app-sidebar__group-toggle { transition: none; }
}

</style>