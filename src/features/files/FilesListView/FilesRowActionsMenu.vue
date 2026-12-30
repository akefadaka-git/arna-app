<script lang="ts">
/**
 * Module-level identity counter.
 *
 * DataTable renders its row-actions slot in both the desktop table and
 * mobile-card trees. Each slot invocation mounts a distinct instance of
 * this component, even when both represent the same file row.
 */
let nextFilesRowActionsMenuId = 0;
</script>

<script setup lang="ts">
import { computed } from 'vue';
import DropdownMenu from '@/components/composites/DropdownMenu';
import type { MenuItem } from '@/components/composites/DropdownMenu';

interface Props {
  items: MenuItem[];
  ariaLabel: string;
  openMenuInstanceId: string | null;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  (event: 'open-change', instanceId: string, open: boolean): void;
  (event: 'select', key: string): void;
}>();

/*
 * Unique per mounted row-actions instance, not merely per file id.
 * This prevents the hidden responsive copy from opening alongside the
 * visible copy and registering a competing document-mousedown listener.
 */
const instanceId = `files-row-actions-menu-${++nextFilesRowActionsMenuId}`;
const isOpen = computed(() => props.openMenuInstanceId === instanceId);

function onOpenChange(open: boolean): void {
  emit('open-change', instanceId, open);
}

function onSelect(key: string): void {
  emit('select', key);
}
</script>

<template>
  <DropdownMenu
    :open="isOpen"
    :items="items"
    @update:open="onOpenChange"
    @select="onSelect"
  >
    <template
      #default="{
        triggerId,
        toggle,
        ariaHaspopup,
        ariaExpanded,
        ariaControls,
      }"
    >
      <button
        :id="triggerId"
        type="button"
        class="files-list-view__row-actions-trigger"
        :aria-haspopup="ariaHaspopup"
        :aria-expanded="ariaExpanded"
        :aria-controls="ariaControls"
        :aria-label="ariaLabel"
        @click="toggle"
      >
        ⋯
      </button>
    </template>
  </DropdownMenu>
</template>

<style scoped>
.files-list-view__row-actions-trigger {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--arna-space-6);
  height: var(--arna-space-6);
  padding: 0;
  border: 0;
  border-radius: var(--arna-radius-md);
  background-color: transparent;
  color: var(--arna-color-icon-secondary);
  font-family: inherit;
  font-size: var(--arna-font-size-body);
  line-height: 1;
  cursor: pointer;
}

.files-list-view__row-actions-trigger:hover {
  background-color: var(--arna-color-state-hover);
  color: var(--arna-color-text-primary);
}

.files-list-view__row-actions-trigger:focus-visible {
  outline: var(--arna-focus-ring-width) solid var(--arna-focus-ring-color);
  outline-offset: var(--arna-focus-ring-offset);
}
</style>
