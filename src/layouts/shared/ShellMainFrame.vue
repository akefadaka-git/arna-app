<script setup lang="ts">
withDefaults(defineProps<{
  id?: string;
  testId?: string;
  tabindex?: number;
}>(), {
  id: undefined,
  testId: 'arna-shell-main',
  tabindex: -1,
});

defineSlots<{
  default(): unknown;
}>();
</script>

<template>
  <main
    :id="id"
    class="arna-shell-main-frame"
    :tabindex="tabindex"
    :data-testid="testId"
  >
    <slot />
  </main>
</template>

<style>
.arna-shell-main-frame {
  flex: 1 1 auto;
  min-width: 0;
}
.arna-shell-main-frame:focus-visible {
  outline: 3px solid var(--arna-color-focus-ring, currentColor);
  outline-offset: 3px;
}
</style>
