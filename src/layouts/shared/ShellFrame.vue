<script setup lang="ts">
/**
 * Canonical ARNA application frame.
 *
 * Owns only the outer page frame. Experience-specific regions remain
 * supplied by slots so public and authenticated shells can share the
 * same composition without sharing session or authorization state.
 */
defineSlots<{
  default(): unknown;
}>();
</script>

<template>
  <div class="arna-shell-frame" data-arna-shell-frame>
    <slot />
  </div>
</template>

<style>
.arna-shell-frame {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 100vh;
  min-height: 100dvh;
}
</style>
