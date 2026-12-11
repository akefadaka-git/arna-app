<script setup lang="ts">
withDefaults(defineProps<{
  eyebrow?: string;
  title: string;
  accent?: string;
  description?: string;
  compact?: boolean;
  titleId?: string;
}>(), { eyebrow: '', accent: '', description: '', compact: false, titleId: '' });
</script>

<template>
  <header class="corporate-section-heading" :class="{ 'corporate-section-heading--compact': compact }">
    <p v-if="eyebrow" class="corporate-section-heading__eyebrow">{{ eyebrow }}</p>
    <h2 :id="titleId || undefined">{{ title }}<span v-if="accent">{{ accent }}</span></h2>
    <p v-if="description" class="corporate-section-heading__description">{{ description }}</p>
  </header>
</template>

<style scoped>
.corporate-section-heading{max-width:58rem;margin-block-end:1.5rem}
.corporate-section-heading__eyebrow{margin:0 0 .8rem;color:var(--arna-public-action);font-size:.76rem;font-weight:800;letter-spacing:.14em;text-transform:uppercase}
.corporate-section-heading h2{margin:0;font-size:clamp(1.8rem,4vw,3.35rem);font-weight:750;letter-spacing:-.045em;line-height:1.08;text-wrap:balance}
.corporate-section-heading h2 span{display:block;color:var(--arna-public-text-secondary)}
.corporate-section-heading__description{max-width:72ch;margin:1rem 0 0;color:var(--arna-public-text-secondary);font-size:clamp(1rem,1.5vw,1.15rem);line-height:1.8}
.corporate-section-heading--compact{margin-block-end:1rem}
.corporate-section-heading--compact h2{font-size:clamp(1.35rem,2.5vw,2rem)}
</style>
