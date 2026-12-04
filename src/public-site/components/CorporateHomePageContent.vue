<script setup lang="ts">
import { computed } from 'vue';
import type { CorporateLocale, CorporateSitePage, CorporateSiteSection } from '@/features/public-site/api';
import CorporateContentRenderer from '@/public-site/components/CorporateContentRenderer.vue';

const props = defineProps<{ page: CorporateSitePage; locale: CorporateLocale }>();
const visibleSections = computed<readonly CorporateSiteSection[]>(() => (props.page.sections ?? []).filter((section) => {
  const type = section.type.toLowerCase();
  const requiredCommunitySection = ['community_responsibility', 'community-responsibility', 'responsibility'].includes(type);
  return requiredCommunitySection || section.content.visible !== false;
}));
</script>

<template>
  <div class="corporate-home-page-content" data-testid="corporate-home-page-content">
    <p v-if="page.body" class="section-copy">{{ page.body }}</p>
    <CorporateContentRenderer :sections="visibleSections" :locale="locale" :page-title="page.title" />
    <p v-if="!visibleSections.length" class="state-panel" role="status">
      {{ locale === 'am' ? 'የታተሙ የይዘት ክፍሎች የሉም።' : 'No published page sections are available.' }}
    </p>
  </div>
</template>

<style scoped>
.section-copy{font-size:clamp(1rem,2vw,1.2rem);line-height:1.8;max-width:850px}
.state-panel{max-width:900px;margin:3rem auto;padding:2rem;text-align:center}
</style>
