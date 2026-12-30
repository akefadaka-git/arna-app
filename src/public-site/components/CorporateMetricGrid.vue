<script setup lang="ts">
import { computed } from 'vue';
type MetricItem = Record<string, unknown>;
const props = defineProps<{ items: readonly MetricItem[]; locale: 'am' | 'en' }>();
function value(item: MetricItem, key: string): string {
  const candidate = item[key];
  return typeof candidate === 'string' || typeof candidate === 'number' ? String(candidate) : '';
}
function label(item: MetricItem): string { return value(item, 'label').trim() || value(item, 'title').trim(); }
const visibleItems = computed(() => props.items.filter((item) => Boolean(value(item, 'value').trim()) && Boolean(label(item))));
</script>

<template>
  <div v-if="visibleItems.length" class="corporate-metric-grid" :aria-label="locale === 'am' ? 'ዋና መለኪያዎች' : 'Key metrics'">
    <article v-for="(item, index) in visibleItems" :key="value(item, 'id') || index" class="corporate-metric-grid__item">
      <p class="corporate-metric-grid__label">{{ label(item) }}</p>
      <strong class="corporate-metric-grid__value">{{ value(item, 'value') }}</strong>
      <p v-if="value(item, 'description') || value(item, 'body')" class="corporate-metric-grid__description">{{ value(item, 'description') || value(item, 'body') }}</p>
    </article>
  </div>
</template>

<style scoped>
.corporate-metric-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,12rem),1fr));gap:1rem;margin-block:1.5rem}
.corporate-metric-grid__item{position:relative;min-width:0;padding:1.5rem 1.35rem;overflow:hidden;border:1px solid var(--arna-public-border-subtle);border-radius:1rem;background:linear-gradient(145deg,var(--arna-public-surface),var(--arna-public-surface-soft))}
.corporate-metric-grid__item::after{position:absolute;inset-inline-end:-1.5rem;inset-block-end:-2rem;width:6rem;height:6rem;border:1px solid var(--arna-public-border-subtle);border-radius:50%;content:''}
.corporate-metric-grid__label{margin:0;color:var(--arna-public-text-secondary);font-size:.85rem;font-weight:700}
.corporate-metric-grid__value{display:block;margin-block:.65rem;font-size:clamp(1.8rem,3vw,2.7rem);letter-spacing:-.04em;line-height:1.1}
.corporate-metric-grid__description{margin:0;color:var(--arna-public-text-secondary);font-size:.9rem;line-height:1.6}
</style>
