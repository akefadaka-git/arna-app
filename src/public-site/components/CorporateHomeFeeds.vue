<script setup lang="ts">
import type { CorporateLocale, CorporatePublicEntry } from '@/features/public-site/api';
import CorporateEntryFeed, { type CorporateFeedGroup } from '@/public-site/components/CorporateEntryFeed.vue';

type PublishedContributorContent = {
  id: string;
  type: string;
  title: string;
  body: string;
  published_at: string | null;
};
defineProps<{
  groups: readonly CorporateFeedGroup[];
  locale: CorporateLocale;
  contributorContent: readonly PublishedContributorContent[];
  contributorContentFailed: boolean;
}>();
</script>

<template>
  <div class="corporate-home-feeds" data-testid="corporate-home-feeds">
    <CorporateEntryFeed :groups="groups" :locale="locale" />
    <section v-if="contributorContent.length || contributorContentFailed" class="content-section" aria-labelledby="contributor-content-title">
      <div class="content-section__inner">
        <h2 id="contributor-content-title" class="section-title">{{ locale === 'am' ? 'የማኅበረሰብ ይዘት' : 'Community contributions' }}</h2>
        <div v-if="contributorContent.length" class="content-grid">
          <article v-for="item in contributorContent" :key="item.id" class="content-card">
            <h3>{{ item.title }}</h3>
            <p>{{ item.body }}</p>
          </article>
        </div>
        <p v-else role="status">{{ locale === 'am' ? 'የማኅበረሰብ ይዘት ለጊዜው አልተገኘም።' : 'Community contributions are temporarily unavailable.' }}</p>
      </div>
    </section>
  </div>
</template>

<style scoped>
.content-section{padding:clamp(3rem,7vw,6rem) 1.5rem;border-bottom:1px solid var(--arna-public-border-subtle)}
.content-section__inner{max-width:1100px;margin:auto}
.section-title{font-size:clamp(2rem,5vw,4rem);line-height:1.12;max-width:900px;margin:.5rem 0 1.25rem}
.content-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:1rem;margin-top:2rem}
.content-card{padding:1.5rem;background:var(--arna-public-surface);border:1px solid var(--arna-public-border-subtle);border-radius:1rem;display:flex;flex-direction:column;gap:.65rem}
.content-card h3,.content-card p{margin:0}
.content-card h3{font-size:1.2rem}
.content-card p{line-height:1.65}
@media(max-width:760px){.content-section{padding-inline:1rem}}
</style>
