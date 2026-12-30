<script setup lang="ts">
withDefaults(defineProps<{
  testId?: string;
  sidebarPosition?: 'start' | 'end';
}>(), {
  testId: 'arna-shell-body',
  sidebarPosition: 'start',
});

defineSlots<{
  sidebar?(): unknown;
  default(): unknown;
}>();
</script>

<template>
  <div
    class="arna-shell-body-frame"
    :class="`arna-shell-body-frame--sidebar-${sidebarPosition}`"
    :data-testid="testId"
  >
    <slot name="sidebar" />
    <slot />
  </div>
</template>

<style>
.arna-shell-body-frame {
  display: flex;
  flex: 1 1 auto;
  align-items: stretch;
  min-width: 0;
  min-height: 0;
}
.arna-shell-body-frame--sidebar-end {
  flex-direction: row-reverse;
}
.arna-shell-body-frame > :last-child {
  min-width: 0;
}
</style>
