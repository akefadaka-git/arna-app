<script setup lang="ts">
import { RouterLink } from 'vue-router';
import type { CorporateLocale, CorporateSitePage } from '@/features/public-site/api';

defineProps<{
  locale: CorporateLocale;
  pages: readonly CorporateSitePage[];
}>();
</script>

<template>
  <nav class="corporate-route-navigation" :aria-label="locale === 'am' ? 'ዋና አሰሳ' : 'Main navigation'" data-testid="corporate-page-navigation">
    <RouterLink :to="{ path: '/', query: { locale } }">{{ locale === 'am' ? 'መነሻ' : 'Home' }}</RouterLink>
    <RouterLink v-for="item in pages" :key="item.public_id" :to="`/${locale}/${item.slug}`">{{ item.title }}</RouterLink>
    <RouterLink :to="`/${locale}/marketplace`">{{ locale === 'am' ? 'ዓርና ኮሜርስ' : 'ARNA Commerce' }}</RouterLink>
  </nav>
</template>

<style scoped>
.corporate-route-navigation{display:flex;align-items:center;flex-wrap:wrap;gap:1rem}
</style>
