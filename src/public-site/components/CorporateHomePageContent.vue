<script setup lang="ts">
import { computed } from 'vue';
import type { CorporateLocale, CorporateSitePage, CorporateSiteSection } from '@/features/public-site/api';
import CorporateContentRenderer from '@/public-site/components/CorporateContentRenderer.vue';
import CorporateAbstractArtwork from '@/public-site/components/CorporateAbstractArtwork.vue';
import CorporateActionButton from '@/public-site/components/CorporateActionButton.vue';
import CorporateSectionHeading from '@/public-site/components/CorporateSectionHeading.vue';

const props = defineProps<{ page: CorporateSitePage; locale: CorporateLocale }>();
const visibleSections = computed<readonly CorporateSiteSection[]>(() => (props.page.sections ?? []).filter((section) => {
  const type = section.type.toLowerCase();
  const requiredCommunitySection = ['community_responsibility', 'community-responsibility', 'responsibility'].includes(type);
  return requiredCommunitySection || section.content.visible !== false;
}));
const hasHero = computed(() => visibleSections.value.some((section) => ['hero', 'banner'].includes(section.type.toLowerCase())));
const hasSections = computed(() => visibleSections.value.length > 0);
</script>

<template>
  <div class="corporate-home-page-content" data-testid="corporate-home-page-content">
    <section v-if="!hasHero" class="corporate-home-fallback-hero">
      <CorporateAbstractArtwork />
      <div class="corporate-home-fallback-hero__content">
        <CorporateSectionHeading
          :eyebrow="locale === 'am' ? 'ማሌ ዓርና · አክሲዮን ማኅበር' : 'MAALE ARNA · SHARE COMPANY'"
          :title="page.title"
          :description="page.summary || page.body"
        />
        <div class="corporate-home-fallback-hero__actions">
          <CorporateActionButton href="#corporate-home-content" :label="locale === 'am' ? 'የበለጠ ይወቁ' : 'Explore the company'" />
          <CorporateActionButton href="#corporate-contact" variant="secondary" :label="locale === 'am' ? 'ያግኙን' : 'Contact us'" />
        </div>
      </div>
    </section>
    <div id="corporate-home-content">
      <CorporateContentRenderer :sections="visibleSections" :locale="locale" :page-title="page.title" />
      <p v-if="!hasSections && page.body" class="corporate-home-page-content__fallback-copy">{{ page.body }}</p>
    </div>
  </div>
</template>

<style scoped>
.corporate-home-fallback-hero{position:relative;isolation:isolate;display:flex;align-items:center;min-height:clamp(25rem,55vw,39rem);margin-block-end:clamp(2rem,6vw,5rem);padding:clamp(2rem,7vw,6rem);overflow:hidden;color:#fff;background:radial-gradient(circle at 80% 48%,color-mix(in srgb,var(--arna-public-accent) 30%,transparent),transparent 32%),linear-gradient(120deg,var(--arna-public-brand-anchor) 0%,color-mix(in srgb,var(--arna-public-brand-anchor) 82%,white) 58%,color-mix(in srgb,var(--arna-public-brand-anchor) 68%,var(--arna-public-action)) 100%);border-radius:1.5rem}
.corporate-home-fallback-hero__content{position:relative;z-index:1;max-width:48rem}
.corporate-home-fallback-hero :deep(.corporate-section-heading__eyebrow){color:var(--arna-public-accent)}
.corporate-home-fallback-hero :deep(.corporate-section-heading h2){font-size:clamp(2.5rem,6vw,5.25rem);color:#fff}
.corporate-home-fallback-hero :deep(.corporate-section-heading__description){color:rgb(255 255 255 / 82%)}
.corporate-home-fallback-hero__actions{display:flex;flex-wrap:wrap;gap:.8rem;margin-block-start:1.75rem}
.corporate-home-fallback-hero :deep(.corporate-action-button--secondary){color:#fff!important;border-color:rgb(255 255 255 / 42%)}
.corporate-home-page-content__fallback-copy{max-width:75ch;margin:2rem auto;color:var(--arna-public-text-secondary);line-height:1.8}
@media(max-width:760px){.corporate-home-fallback-hero{min-height:32rem;padding:1.5rem;border-radius:1rem}.corporate-home-fallback-hero :deep(.corporate-section-heading h2){font-size:clamp(2.1rem,11vw,3.5rem)}}
</style>
