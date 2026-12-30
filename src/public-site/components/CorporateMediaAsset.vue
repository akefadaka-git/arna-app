<script setup lang="ts">
import { computed } from 'vue';
import { resolveCorporateMediaUrl, type CorporateLocale } from '@/features/public-site/api';

const props = defineProps<{
  url: string;
  mime: string;
  alt?: string;
  caption?: string;
  locale: CorporateLocale;
}>();

const allowedUrl = computed(() => {
  const resolved = resolveCorporateMediaUrl(props.url);
  if (!resolved) return '';
  try {
    const assetUrl = new URL(resolved, import.meta.env.VITE_API_BASE_URL);
    const apiUrl = new URL(import.meta.env.VITE_API_BASE_URL);
    if (assetUrl.origin !== apiUrl.origin) return '';
    if (!assetUrl.pathname.startsWith('/api/public/site/media/')) return '';
    return assetUrl.toString();
  } catch {
    return '';
  }
});
const isVideo = computed(() => props.mime.toLowerCase() === 'video/mp4');
const isPdf = computed(() => props.mime.toLowerCase() === 'application/pdf');
const supported = computed(() => isVideo.value || isPdf.value);
</script>

<template>
  <figure v-if="allowedUrl && supported" class="corporate-media-asset" data-testid="corporate-media-asset">
    <video
      v-if="isVideo"
      controls
      playsinline
      preload="metadata"
      :aria-label="alt || caption || (locale === 'am' ? 'የቪዲዮ ይዘት' : 'Video content')"
    >
      <source :src="allowedUrl" type="video/mp4">
      {{ locale === 'am' ? 'አሳሽዎ ቪዲዮን መጫወት አይችልም።' : 'Your browser cannot play this video.' }}
    </video>
    <a
      v-else-if="isPdf"
      :href="allowedUrl"
      target="_blank"
      rel="noopener noreferrer"
      class="corporate-media-asset__document"
    >{{ locale === 'am' ? 'ሰነዱን ይክፈቱ (PDF)' : 'Open document (PDF)' }}</a>
    <figcaption v-if="caption">{{ caption }}</figcaption>
  </figure>
</template>

<style scoped>
.corporate-media-asset{display:grid;gap:.5rem;margin:0;max-width:100%}
.corporate-media-asset video{display:block;width:100%;max-height:36rem;border-radius:var(--arna-radius-md);}
.corporate-media-asset__document{display:inline-flex;align-items:center;justify-content:center;min-height:2.75rem;width:fit-content;padding:.65rem 1rem;border:1px solid var(--arna-color-border-strong);border-radius:var(--arna-radius-md);color:var(--arna-color-text-primary);background:var(--arna-color-surface)}
.corporate-media-asset figcaption{color:var(--arna-color-text-secondary);font-size:var(--arna-font-size-caption)}
</style>
