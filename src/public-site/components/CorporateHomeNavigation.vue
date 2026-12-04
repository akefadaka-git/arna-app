<script setup lang="ts">
import { computed } from 'vue';
import type { CorporateLocale, CorporateSitePage, CorporateSiteSection } from '@/features/public-site/api';

type SectionContent = { title?: string; nav_label?: string; [key: string]: unknown };
const props = defineProps<{
  locale: CorporateLocale;
  sections: readonly CorporateSiteSection[];
  pages: readonly CorporateSitePage[];
}>();
const visibleSections = computed(() => props.sections.filter((section) => {
  const type = section.type.toLowerCase();
  const requiredCommunitySection = ['community_responsibility', 'community-responsibility', 'responsibility'].includes(type);
  return requiredCommunitySection || section.content.visible !== false;
}));
const navigationSections = computed(() => visibleSections.value.filter((section) => {
  const localized = section.content[props.locale] as SectionContent | undefined;
  return Boolean(localized?.title && section.id);
}));
function sectionContent(section: CorporateSiteSection): SectionContent {
  return (section.content[props.locale] as SectionContent | undefined) ?? {};
}
function sectionId(section: CorporateSiteSection, index: number): string {
  return section.id || `section-${index + 1}`;
}
</script>

<template>
  <nav
    v-if="navigationSections.length || pages.length"
    class="corporate-home-navigation"
    :aria-label="locale === 'am' ? 'ዋና አሰሳ' : 'Main navigation'"
    data-testid="corporate-home-navigation"
  >
    <a v-for="(section, index) in navigationSections" :key="section.id || index" :href="`#${sectionId(section, index)}`">
      {{ sectionContent(section).nav_label || sectionContent(section).title }}
    </a>
    <a v-for="item in pages" :key="item.public_id" :href="`/${locale}/${item.slug}`">{{ item.title }}</a>
  </nav>
</template>

<style scoped>
.corporate-home-navigation{display:flex;flex:1;align-items:center;flex-wrap:wrap;gap:.8rem;justify-content:center;min-width:0}
.corporate-home-navigation a{color:inherit;text-decoration:none}
.corporate-home-navigation a:hover{text-decoration:underline}
@media(max-width:760px){.corporate-home-navigation{flex-basis:100%;justify-content:flex-start}}
</style>
