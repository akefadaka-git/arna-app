<script setup lang="ts">
import { RouterLink } from 'vue-router';
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import { formatCalendarDate } from '@/core/dates/calendar';
import type { CorporateLocale, CorporatePublicEntry } from '@/features/public-site/api';

export interface CorporateFeedGroup {
  readonly type: string;
  readonly title: string;
  readonly entries: readonly CorporatePublicEntry[];
  readonly failed: boolean;
}

const props = defineProps<{ groups: readonly CorporateFeedGroup[]; locale: CorporateLocale }>();
const visibleGroups = computed(() => props.groups.filter((group) => ['news', 'announcement', 'blog'].includes(group.type) && (group.entries.length > 0 || group.failed)).slice(0, 3));
const directoryPath = (type: string): string => type === 'announcement' ? `/${props.locale}/announcements` : `/${props.locale}/${type}`;
</script>

<template>
  <section v-for="group in visibleGroups" :key="group.type" class="content-section" :aria-labelledby="`feed-${group.type}`">
    <div class="content-section__inner">
      <h2 :id="`feed-${group.type}`" class="section-title">{{ group.title }}</h2>
      <div v-if="group.entries.length" class="content-grid">
        <article v-for="entry in group.entries.slice(0, 3)" :key="entry.public_id" class="content-card">
          <img v-if="entry.asset_url && group.type === 'media'" :src="entry.asset_url" :alt="entry.title" loading="lazy">
          <h3>{{ entry.title }}</h3>
          <p>{{ entry.summary || entry.body }}</p>
          <RouterLink v-if="entry.slug" :to="`/${locale}/content/${group.type}/${entry.slug}`">{{ locale === 'am' ? 'ሙሉ ይዘት ይመልከቱ' : 'Read full item' }}</RouterLink>
          <small v-if="entry.published_at">{{ formatCalendarDate(entry.published_at, { dateStyle: 'medium' }, locale) }}</small>
        </article>
      </div>
      <p v-else-if="group.failed" class="section-note" role="status">{{ locale === 'am' ? 'ይዘቱን ለጊዜው ማምጣት አልተቻለም።' : 'This content feed is temporarily unavailable.' }}</p>
      <p v-else class="section-note">{{ locale === 'am' ? 'በአሁኑ ጊዜ የተጸደቀ ይዘት የለም።' : 'No approved content is currently published.' }}</p>
      <RouterLink class="content-section__all" :to="directoryPath(group.type)">{{ locale === 'am' ? 'ሁሉንም ይመልከቱ' : 'View all' }} <span aria-hidden="true">↗</span></RouterLink>
    </div>
  </section>
</template>


<style scoped>
.content-section{padding:clamp(3rem,7vw,6rem) 1.5rem;border-bottom:1px solid var(--arna-public-border-subtle)}
.content-section__inner{max-width:1100px;margin:auto}
.section-title{font-size:clamp(2rem,5vw,4rem);line-height:1.12;max-width:900px;margin:.5rem 0 1.25rem}
.content-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:1rem;margin-top:2rem}
.content-card{min-width:0;padding:1.5rem;background:var(--arna-public-surface);border:1px solid var(--arna-public-border-subtle);border-radius:1rem;display:flex;flex-direction:column;gap:.65rem}
.content-card h3{font-size:1.2rem;margin:0}
.content-card p{line-height:1.65;margin:0}
.content-card img{width:100%;height:auto;object-fit:cover;border-radius:.7rem}
.content-card a{color:inherit;text-decoration:none}
.content-card a:hover{text-decoration:underline}
.section-note{color:var(--arna-public-text-secondary);font-size:.9rem;line-height:1.6}\n.content-section__all{display:inline-flex;margin-top:1.2rem;padding:.7rem 1rem;border:1px solid var(--arna-public-border-subtle);border-radius:999px;text-decoration:none;font-weight:700}
@media(max-width:760px){.content-section{padding-inline:1rem}}
</style>
