<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import type { CorporateLocale, CorporateSitePage, CorporateSiteSection } from '@/features/public-site/api';

const props = defineProps<{
  locale: CorporateLocale;
  sections: readonly CorporateSiteSection[];
  pages: readonly CorporateSitePage[];
}>();
const contactPage = computed(() => props.pages.find((item) => item.page_key === 'contact' || item.slug === 'contact'));
</script>

<template>
  <nav class="corporate-home-navigation" :aria-label="locale === 'am' ? 'ዋና አሰሳ' : 'Main navigation'" data-testid="corporate-home-navigation">
    <RouterLink :to="{ path: '/', query: locale === 'en' ? { locale: 'en' } : {} }">{{ locale === 'am' ? 'መነሻ' : 'Home' }}</RouterLink>
    <details v-if="pages.length" class="corporate-home-navigation__pages">
      <summary>{{ locale === 'am' ? 'ስለ ማኅበሩ' : 'The company' }}</summary>
      <div class="corporate-home-navigation__page-menu">
        <RouterLink v-for="item in pages" :key="item.public_id" :to="`/${locale}/${item.slug}`">{{ item.title }}</RouterLink>
      </div>
    </details>
    <RouterLink :to="`/${locale}/news`">{{ locale === 'am' ? 'ዜና' : 'News' }}</RouterLink>
    <RouterLink :to="`/${locale}/announcements`">{{ locale === 'am' ? 'ማስታወቂያ' : 'Announcements' }}</RouterLink>
    <RouterLink :to="`/${locale}/blog`">{{ locale === 'am' ? 'ብሎግ' : 'Insights' }}</RouterLink>
    <RouterLink :to="`/${locale}/media`">{{ locale === 'am' ? 'ሚዲያ' : 'Media' }}</RouterLink>
    <RouterLink class="corporate-home-navigation__commerce" :to="`/${locale}/marketplace`">{{ locale === 'am' ? 'ዓርና ኮሜርስ' : 'ARNA Commerce' }}</RouterLink>
    <RouterLink v-if="contactPage" class="corporate-home-navigation__contact" :to="`/${locale}/${contactPage.slug}`">{{ locale === 'am' ? 'ያግኙን' : 'Contact' }}</RouterLink>
  </nav>
</template>

<style scoped>
.corporate-home-navigation{display:flex;flex:1;align-items:center;justify-content:center;gap:clamp(.7rem,1.5vw,1.35rem);min-width:0}
.corporate-home-navigation>a,.corporate-home-navigation summary{display:inline-flex;align-items:center;min-height:2.65rem;padding:.45rem .7rem;border-radius:999px;color:var(--arna-public-text-primary);font-size:.9rem;font-weight:650;text-decoration:none;white-space:nowrap;cursor:pointer}
.corporate-home-navigation>a:hover,.corporate-home-navigation summary:hover{background:var(--arna-public-surface)}
.corporate-home-navigation__commerce{background:var(--arna-public-surface);font-weight:800!important}.corporate-home-navigation__contact{background:var(--arna-public-action)!important;color:var(--arna-public-page-surface)!important;font-weight:800!important}.corporate-home-navigation__contact:hover{filter:brightness(.94)}
.corporate-home-navigation a.router-link-active{color:var(--arna-public-action);background:var(--arna-public-surface)}
.corporate-home-navigation__pages{position:relative}
.corporate-home-navigation__pages summary{list-style:none}
.corporate-home-navigation__pages summary::-webkit-details-marker{display:none}
.corporate-home-navigation__pages summary::after{content:'⌄';margin-inline-start:.4rem;font-size:1rem}
.corporate-home-navigation__page-menu{position:absolute;z-index:40;inset-block-start:calc(100% + .5rem);inset-inline-start:0;display:grid;gap:.2rem;min-width:15rem;max-height:70vh;overflow:auto;padding:.5rem;border:1px solid var(--arna-public-border-subtle);border-radius:1rem;background:var(--arna-public-page-surface);box-shadow:0 18px 45px rgb(20 38 52 / 13%)}
.corporate-home-navigation__page-menu a{padding:.75rem;border-radius:.65rem;text-decoration:none}
.corporate-home-navigation__page-menu a:hover{background:var(--arna-public-surface)}
@media(max-width:980px){.corporate-home-navigation{align-items:stretch;flex-direction:column;gap:.25rem}.corporate-home-navigation>a,.corporate-home-navigation summary{width:100%;justify-content:flex-start;padding:.75rem .5rem;border-bottom:1px solid var(--arna-public-border-subtle)}.corporate-home-navigation__page-menu{position:static;max-height:18rem;box-shadow:none;margin:.25rem 0 .5rem}}
</style>