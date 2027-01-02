<script lang="ts">export interface MapPoint { id: string; label: string; latitude: number; longitude: number; description?: string; }</script>
<script setup lang="ts">
import { computed } from 'vue';
const props = withDefaults(defineProps<{ points: MapPoint[]; ariaLabel: string; route?: string[]; selectedId?: string; }>(), { route: () => [], selectedId: '' });
const valid = computed(() => props.points.filter(p => Number.isFinite(p.latitude) && Number.isFinite(p.longitude) && p.latitude >= -90 && p.latitude <= 90 && p.longitude >= -180 && p.longitude <= 180));
const bounds = computed(() => {
 const lats = valid.value.map(p => p.latitude), lngs = valid.value.map(p => p.longitude);
 const minLat = Math.min(...lats, -90), maxLat = Math.max(...lats, 90), minLng = Math.min(...lngs, -180), maxLng = Math.max(...lngs, 180);
 return { minLat: minLat - (maxLat-minLat)*.08, maxLat: maxLat + (maxLat-minLat)*.08, minLng: minLng - (maxLng-minLng)*.08, maxLng: maxLng + (maxLng-minLng)*.08 };
});
const plotted = computed(() => valid.value.map(p => ({ ...p, x: 8 + (p.longitude-bounds.value.minLng)/(bounds.value.maxLng-bounds.value.minLng)*84, y: 92 - (p.latitude-bounds.value.minLat)/(bounds.value.maxLat-bounds.value.minLat)*84 })));
const routePoints = computed(() => props.route.map(id => plotted.value.find(p => p.id === id)).filter((p): p is (typeof plotted.value)[number] => Boolean(p)).map(p => p.x+','+p.y).join(' '));
</script>
<template>
<section class="map-panel" data-testid="map-panel">
 <svg v-if="plotted.length" viewBox="0 0 100 100" role="img" :aria-label="ariaLabel" class="map-panel__canvas">
  <path d="M0 25H100 M0 50H100 M0 75H100 M25 0V100 M50 0V100 M75 0V100" class="map-panel__grid"/>
  <polyline v-if="routePoints" :points="routePoints" class="map-panel__route"/>
  <g v-for="p in plotted" :key="p.id" :transform="'translate('+p.x+' '+p.y+')'"><circle r="3.2" :class="['map-panel__marker',{'map-panel__marker--selected':selectedId===p.id}]"/><circle r="1" class="map-panel__core"/></g>
 </svg>
 <p v-else class="map-panel__empty">No locations to display</p>
 <ol class="map-panel__list" aria-label="Mapped locations"><li v-for="p in valid" :key="p.id" :class="{'map-panel__selected':selectedId===p.id}"><strong>{{p.label}}</strong><span v-if="p.description">{{p.description}}</span><small>{{p.latitude.toFixed(4)}}, {{p.longitude.toFixed(4)}}</small></li></ol>
 <p v-if="points.length!==valid.length" role="status" class="map-panel__warning">Invalid coordinates were omitted.</p>
</section>
</template>
<style scoped>
.map-panel{display:grid;gap:1rem;min-width:0;padding:1rem;border:1px solid var(--arna-color-border-subtle);border-radius:var(--arna-radius-md);background:var(--arna-color-surface-raised);color:var(--arna-color-text-primary)}
.map-panel__canvas{width:100%;min-height:180px;max-height:360px;border-radius:.6rem;background:var(--arna-color-surface)}
.map-panel__grid{fill:none;stroke:var(--arna-color-border-subtle);stroke-width:.35;stroke-dasharray:1.2 1.8}.map-panel__route{fill:none;stroke:var(--arna-color-action-primary);stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}.map-panel__marker{fill:var(--arna-color-action-primary);stroke:var(--arna-color-surface-raised);stroke-width:1}.map-panel__marker--selected{fill:var(--arna-color-text-success)}.map-panel__core{fill:var(--arna-color-surface-raised)}
.map-panel__list{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:.6rem;margin:0;padding:0;list-style:none}.map-panel__list li{display:grid;gap:.15rem;padding:.6rem;border:1px solid var(--arna-color-border-subtle);border-radius:.5rem;min-width:0}.map-panel__list strong{overflow-wrap:anywhere}.map-panel__list span,.map-panel__list small,.map-panel__empty,.map-panel__warning{color:var(--arna-color-text-secondary);font-size:.82rem}.map-panel__selected{border-color:var(--arna-color-border-focus)!important}
</style>