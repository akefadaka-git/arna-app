<script setup lang="ts">
import { RouterLink } from 'vue-router';
import { formatCalendarDate } from '@/core/dates/calendar';
import type { CorporateLocale, CorporatePublicEntry } from '@/features/public-site/api';

export interface CorporateFeedGroup {
  readonly type: string;
  readonly title: string;
  readonly entries: readonly CorporatePublicEntry[];
  readonly failed: boolean;
}

defineProps<{ groups: readonly CorporateFeedGroup[]; locale: CorporateLocale }>();
</script>

<template>
  <section v-for="group in groups" :key="group.type" class="content-section" :aria-labelledby="`feed-${group.type}`">
    <div class="content-section__inner">
      <h2 :id="`feed-${group.type}`" class="section-title">{{ group.title }}</h2>
      <div v-if="group.entries.length" class="content-grid">
        <article v-for="entry in group.entries" :key="entry.public_id" class="content-card">
          <img v-if="entry.asset_url && group.type === 'media'" :src="entry.asset_url" :alt="entry.title" loading="lazy">
          <h3>{{ entry.title }}</h3>
          <p>{{ entry.summary || entry.body }}</p>
          <RouterLink v-if="entry.slug" :to="`/${locale}/content/${group.type}/${entry.slug}`">{{ locale === 'am' ? 'ሙሉ ይዘት ይመልከቱ' : 'Read full item' }}</RouterLink>
          <small v-if="entry.published_at">{{ formatCalendarDate(entry.published_at, { dateStyle: 'medium' }, locale) }}</small>
        </article>
      </div>
      <p v-else-if="group.failed" class="section-note" role="status">{{ locale === 'am' ? 'ይዘቱን ለጊዜው ማምጣት አልተቻለም።' : 'This content feed is temporarily unavailable.' }}</p>
      <p v-else class="section-note">{{ locale === 'am' ? 'በአሁኑ ጊዜ የተጸደቀ ይዘት የለም።' : 'No approved content is currently published.' }}</p>
    </div>
  </section>
</template>
