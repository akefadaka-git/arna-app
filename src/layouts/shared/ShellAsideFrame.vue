<script setup lang="ts">
withDefaults(defineProps<{
  label?: string;
  testId?: string;
}>(), {
  label: undefined,
  testId: 'arna-shell-sidebar',
});

defineSlots<{
  default(): unknown;
}>();
</script>

<template>
  <aside class="arna-shell-aside-frame" :aria-label="label" :data-testid="testId">
    <slot />
  </aside>
</template>

<style>
.arna-shell-aside-frame {
  display: flex;
  flex: 0 0 auto;
  flex-direction: column;
  min-width: 0;
}
</style>
