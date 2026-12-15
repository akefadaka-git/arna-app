<script setup lang="ts">
withDefaults(defineProps<{
  label?: string;
  testId?: string;
}>(), {
  label: undefined,
  testId: 'arna-shell-header',
});

defineSlots<{
  brand?(): unknown;
  identity?(): unknown;
  navigation?(): unknown;
  utilities?(): unknown;
  default?(): unknown;
}>();
</script>

<template>
  <header class="arna-shell-header-frame" :aria-label="label" :data-testid="testId">
    <div v-if="$slots.brand || $slots.identity" class="arna-shell-header-frame__identity">
      <slot name="brand" />
      <slot name="identity" />
    </div>
    <div v-if="$slots.navigation" class="arna-shell-header-frame__navigation">
      <slot name="navigation" />
    </div>
    <div v-if="$slots.utilities" class="arna-shell-header-frame__utilities">
      <slot name="utilities" />
    </div>
    <slot />
  </header>
</template>

<style>
.arna-shell-header-frame {
  position: relative;
  z-index: 20;
  display: flex;
  flex-direction: column;
  min-width: 0;
  width: 100%;
}
.arna-shell-header-frame__identity,
.arna-shell-header-frame__navigation,
.arna-shell-header-frame__utilities {
  display: flex;
  align-items: center;
  min-width: 0;
}
.arna-shell-header-frame__identity,
.arna-shell-header-frame__utilities {
  flex-wrap: wrap;
}
</style>
