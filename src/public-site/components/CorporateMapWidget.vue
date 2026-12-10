<script setup lang="ts">
import { computed } from 'vue';
import CorporateSectionHeading from './CorporateSectionHeading.vue';

type MapPoint = Record<string, unknown>;
const props = defineProps<{ items: readonly MapPoint[]; locale: 'am' | 'en'; title?: string; description?: string }>();
const points = computed(() => props.items.flatMap((item, index) => {
  const rawLatitude = item.latitude ?? item.lat;
  const rawLongitude = item.longitude ?? item.lng ?? item.lon;
  if (rawLatitude === null || rawLatitude === undefined || String(rawLatitude).trim() === '' || rawLongitude === null || rawLongitude === undefined || String(rawLongitude).trim() === '') return [];
  const latitude = Number(rawLatitude);
  const longitude = Number(rawLongitude);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) return [];
  return [{ id: String(item.id ?? index), title: String(item.title ?? item.location ?? (props.locale === 'am' ? 'ቦታ' : 'Location')), description: String(item.body ?? item.description ?? ''), latitude, longitude }];
}));
const mapUrl = computed(() => {
  if (!points.value.length) return '';
  const latitudes = points.value.map((point) => point.latitude);
  const longitudes = points.value.map((point) => point.longitude);
  const padLat = Math.max((Math.max(...latitudes) - Math.min(...latitudes)) * .18, .012);
  const padLon = Math.max((Math.max(...longitudes) - Math.min(...longitudes)) * .18, .012);
  const bbox = [
    Math.min(...longitudes) - padLon,
    Math.min(...latitudes) - padLat,
    Math.max(...longitudes) + padLon,
    Math.max(...latitudes) + padLat,
  ].map((value) => value.toFixed(6)).join(',');
  const first = points.value[0];
  return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${first.latitude},${first.longitude}`;
});
function pointUrl(point: (typeof points.value)[number]): string {
  return `https://www.openstreetmap.org/?mlat=${point.latitude}&mlon=${point.longitude}#map=15/${point.latitude}/${point.longitude}`;
}
</script>

<template>
  <section v-if="points.length" class="corporate-map-widget" :aria-label="title || (locale === 'am' ? 'የቦታ ካርታ' : 'Location map')">
    <CorporateSectionHeading :eyebrow="locale === 'am' ? 'አካባቢያዊ መገኛ' : 'LOCATION INTELLIGENCE'" :title="title || (locale === 'am' ? 'የማኅበሩ መገኛ' : 'Where to find us')" :description="description" compact />
    <div class="corporate-map-widget__layout">
      <iframe :src="mapUrl" :title="locale === 'am' ? 'የአካባቢ ካርታ' : 'Interactive location map'" loading="lazy" referrerpolicy="no-referrer" />
      <ol class="corporate-map-widget__points">
        <li v-for="point in points" :key="point.id">
          <a :href="pointUrl(point)" target="_blank" rel="noopener noreferrer">
            <span class="corporate-map-widget__pin" aria-hidden="true">↗</span>
            <span><strong>{{ point.title }}</strong><small v-if="point.description">{{ point.description }}</small></span>
          </a>
        </li>
      </ol>
    </div>
    <p class="corporate-map-widget__attribution">{{ locale === 'am' ? 'የካርታ መረጃ ከOpenStreetMap ይመጣል።' : 'Map data © OpenStreetMap contributors.' }}</p>
  </section>
</template>

<style scoped>
.corporate-map-widget{display:grid;gap:1rem;margin-block:1.5rem;padding:clamp(1rem,3vw,1.6rem);border:1px solid var(--arna-public-border-subtle);border-radius:1.25rem;background:var(--arna-public-surface)}
.corporate-map-widget__layout{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(14rem,1fr);gap:1rem}
.corporate-map-widget iframe{display:block;width:100%;min-height:20rem;border:0;border-radius:.9rem;background:var(--arna-public-surface-soft)}
.corporate-map-widget__points{display:grid;align-content:start;gap:.5rem;margin:0;padding:0;list-style:none}
.corporate-map-widget__points a{display:flex;align-items:flex-start;gap:.75rem;padding:.9rem;border:1px solid var(--arna-public-border-subtle);border-radius:.8rem;color:inherit;text-decoration:none}
.corporate-map-widget__points a:hover{border-color:var(--arna-public-border-strong);background:var(--arna-public-surface-soft)}
.corporate-map-widget__points strong,.corporate-map-widget__points small{display:block}
.corporate-map-widget__points small{margin-top:.25rem;color:var(--arna-public-text-secondary);line-height:1.5}
.corporate-map-widget__pin{display:grid;place-items:center;flex:0 0 2rem;width:2rem;height:2rem;border-radius:50%;color:#fff;background:var(--arna-public-brand-anchor)}
.corporate-map-widget__attribution{margin:0;color:var(--arna-public-text-secondary);font-size:.75rem}
@media(max-width:760px){.corporate-map-widget__layout{grid-template-columns:1fr}.corporate-map-widget iframe{min-height:16rem}}
</style>
