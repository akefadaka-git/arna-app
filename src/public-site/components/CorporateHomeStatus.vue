<script setup lang="ts">
import type { CorporateLocale } from '@/features/public-site/api';
import CorporateAbstractArtwork from './CorporateAbstractArtwork.vue';
import CorporateSectionHeading from './CorporateSectionHeading.vue';
defineProps<{ locale: CorporateLocale; loading: boolean; error: boolean; hasPage: boolean }>();
</script>

<template>
  <div v-if="loading" class="corporate-home-status corporate-home-status--loading" role="status" data-testid="corporate-home-loading">
    <span class="corporate-home-status__pulse" aria-hidden="true" />
    {{ locale === 'am' ? 'የማኅበሩን ይፋዊ ይዘት በመጫን ላይ…' : 'Loading the official corporate experience…' }}
  </div>
  <section v-else-if="error || !hasPage" class="corporate-home-status__empty" :class="{ 'corporate-home-status__empty--error': error }" :lang="locale" :aria-label="locale === 'am' ? 'ይፋዊ ድረ-ገጽ' : 'Official corporate website'" :data-testid="error ? 'corporate-home-error' : 'corporate-home-unpublished'" :role="error ? 'alert' : 'status'">
    <CorporateAbstractArtwork />
    <div class="corporate-home-status__content">
      <p class="corporate-home-status__eyebrow">{{ locale === 'am' ? 'ማሌ ዓርና · አክሲዮን ማኅበር' : 'MAALE ARNA · SHARE COMPANY' }}</p>
      <CorporateSectionHeading
        :title="error ? (locale === 'am' ? 'ይዘቱ ለጊዜው አልተገኘም' : 'The experience is temporarily unavailable') : (locale === 'am' ? 'ይፋዊ ድረ-ገጻችን በመዘጋጀት ላይ ነው' : 'Our corporate experience is being prepared')"
        :description="error ? (locale === 'am' ? 'ይፋዊ ይዘቱን ማምጣት አልተቻለም። እባክዎ ቆይተው ይሞክሩ።' : 'Published corporate content could not be retrieved. Please try again later.') : (locale === 'am' ? 'የማኅበሩ መረጃ በአስተዳደር ማዕከሉ ተገምግሞ ከታተመ በኋላ እዚህ ይታያል።' : 'Verified company information will appear here after it has been reviewed and officially published.')"
      />
    </div>
  </section>
</template>

<style scoped>
.corporate-home-status--loading{display:flex;align-items:center;justify-content:center;gap:.75rem;min-height:14rem;color:var(--arna-public-text-secondary)}
.corporate-home-status__pulse{width:.55rem;height:.55rem;border-radius:50%;background:var(--arna-public-action);box-shadow:0 0 0 .4rem color-mix(in srgb,var(--arna-public-action) 16%,transparent)}
.corporate-home-status__empty{position:relative;isolation:isolate;display:flex;align-items:center;min-height:clamp(25rem,55vw,39rem);margin:clamp(1rem,3vw,2rem);padding:clamp(2rem,7vw,6rem);overflow:hidden;color:#fff;background:radial-gradient(circle at 80% 48%,color-mix(in srgb,var(--arna-public-accent) 30%,transparent),transparent 32%),linear-gradient(120deg,var(--arna-public-brand-anchor) 0%,color-mix(in srgb,var(--arna-public-brand-anchor) 82%,white) 58%,color-mix(in srgb,var(--arna-public-brand-anchor) 68%,var(--arna-public-action)) 100%);border-radius:1.5rem}
.corporate-home-status__content{position:relative;z-index:1;max-width:48rem}
.corporate-home-status__eyebrow{color:var(--arna-public-accent);font-size:.76rem;font-weight:800;letter-spacing:.14em}
.corporate-home-status__empty :deep(.corporate-section-heading h2){color:#fff;font-size:clamp(2.3rem,5.5vw,4.6rem)}
.corporate-home-status__empty :deep(.corporate-section-heading__description){color:rgb(255 255 255 / 82%)}
.corporate-home-status__empty--error{background:linear-gradient(120deg,#332d2b,#4b3b34)}
@media(max-width:760px){.corporate-home-status__empty{min-height:30rem;margin:.75rem;padding:1.5rem;border-radius:1rem}}
</style>
