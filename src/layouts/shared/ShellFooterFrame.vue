<script setup lang="ts">
withDefaults(defineProps<{
  label?: string;
  testId?: string;
}>(), {
  label: undefined,
  testId: 'arna-shell-footer',
});

defineSlots<{
  default(): unknown;
}>();
</script>

<template>
  <footer class="arna-shell-footer-frame" :aria-label="label" :data-testid="testId">
    <slot />
  </footer>
</template>

<style>
.arna-shell-footer-frame {
  width: 100%;
  min-width: 0;
  margin-block-start: auto;
}
</style>
