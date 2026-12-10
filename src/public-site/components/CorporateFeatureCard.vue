<script setup lang="ts">
import { computed } from 'vue';
import { resolveCorporateMediaUrl } from '@/features/public-site/api';
import CorporateActionButton from './CorporateActionButton.vue';

const props = withDefaults(defineProps<{
  eyebrow?: string;
  title: string;
  description?: string;
  value?: string;
  imageUrl?: string;
  imageAlt?: string;
  href?: string;
  ctaLabel?: string;
  details?: readonly string[];
  status?: string;
  index?: number;
}>(), { eyebrow: '', description: '', value: '', imageUrl: '', imageAlt: '', href: '', ctaLabel: '', details: () => [], status: '', index: 0 });
const image = computed(() => resolveCorporateMediaUrl(props.imageUrl));
</script>

<template>
  <article class="corporate-feature-card" :class="{ 'corporate-feature-card--featured': index === 0 }">
    <div v-if="image" class="corporate-feature-card__media">
      <img :src="image" :alt="imageAlt || title" loading="lazy" decoding="async">
    </div>
    <div class="corporate-feature-card__body">
      <p v-if="eyebrow" class="corporate-feature-card__eyebrow">{{ eyebrow }}</p>
      <h3>{{ title }}</h3>
      <strong v-if="value" class="corporate-feature-card__value">{{ value }}</strong>
      <p v-if="description" class="corporate-feature-card__description">{{ description }}</p>
      <ul v-if="details.length" class="corporate-feature-card__details"><li v-for="detail in details" :key="detail">{{ detail }}</li></ul>
      <span v-if="status" class="corporate-feature-card__status">{{ status }}</span>
      <CorporateActionButton v-if="href && ctaLabel" :href="href" :label="ctaLabel" variant="quiet" />
    </div>
  </article>
</template>

<style scoped>
.corporate-feature-card{display:flex;flex-direction:column;min-width:0;overflow:hidden;background:var(--arna-public-surface);border:1px solid var(--arna-public-border-subtle);border-radius:1.2rem;box-shadow:0 10px 30px rgb(20 38 52 / 5%);transition:transform 180ms ease,border-color 180ms ease,box-shadow 180ms ease}
.corporate-feature-card:hover{transform:translateY(-4px);border-color:var(--arna-public-border-strong);box-shadow:0 20px 42px rgb(20 38 52 / 10%)}
.corporate-feature-card__media{aspect-ratio:16/9;overflow:hidden;background:var(--arna-public-surface-soft)}
.corporate-feature-card__media img{width:100%;height:100%;object-fit:cover}
.corporate-feature-card__body{display:flex;flex:1;flex-direction:column;align-items:flex-start;gap:.7rem;padding:clamp(1.1rem,2vw,1.6rem)}
.corporate-feature-card__eyebrow{margin:0;color:var(--arna-public-action);font-size:.76rem;font-weight:800;letter-spacing:.12em;text-transform:uppercase}
.corporate-feature-card h3{margin:0;font-size:1.2rem;line-height:1.3}
.corporate-feature-card__description{margin:0;color:var(--arna-public-text-secondary);line-height:1.7}
.corporate-feature-card__value{font-size:1.6rem;letter-spacing:-.04em}
.corporate-feature-card__details{display:grid;gap:.35rem;margin:0;padding-inline-start:1.1rem;color:var(--arna-public-text-secondary);font-size:.88rem;line-height:1.55}
.corporate-feature-card__status{display:inline-flex;align-items:center;padding:.3rem .65rem;border-radius:999px;background:var(--arna-public-surface-soft);font-size:.78rem;font-weight:700}
.corporate-feature-card :deep(.corporate-action-button){margin-top:auto}
@media(prefers-reduced-motion:reduce){.corporate-feature-card{transition:none}.corporate-feature-card:hover{transform:none}}
</style>
