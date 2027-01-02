<script setup lang="ts">
import { computed } from 'vue';
const props = defineProps<{ values: number[]; ariaLabel: string }>();
const safe = computed(() => props.values.map(v => Number.isFinite(v) ? v : 0));
const points = computed(() => { const min=Math.min(...safe.value,0), max=Math.max(...safe.value,1); return safe.value.map((v,i)=>{const x=safe.value.length<2?50:4+i*92/(safe.value.length-1), y=44-(v-min)/Math.max(1,max-min)*36; return x+','+y;}).join(' '); });
</script>
<template><figure class="sparkline" data-testid="sparkline-chart"><svg viewBox="0 0 100 48" role="img" :aria-label="ariaLabel"><polyline :points="points" class="sparkline__line"/></svg><figcaption>{{safe.length}} data points</figcaption></figure></template>
<style scoped>.sparkline{display:grid;gap:.25rem;min-width:0;margin:0}.sparkline svg{width:100%;height:3.5rem;overflow:visible}.sparkline__line{fill:none;stroke:var(--arna-color-action-primary);stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}.sparkline figcaption{color:var(--arna-color-text-secondary);font-size:.75rem}</style>