<script setup lang="ts">
import type { CorporateLocale, CorporateSitePage } from '@/features/public-site/api';
import CorporateContentRenderer from '@/public-site/components/CorporateContentRenderer.vue';

defineProps<{ page: CorporateSitePage; locale: CorporateLocale }>();
</script>

<template>
  <article class="corporate-page-article" data-testid="corporate-page-article">
    <p class="eyebrow">{{ page.page_key }}</p>
    <h1>{{ page.title }}</h1>
    <p v-if="page.summary">{{ page.summary }}</p>
    <p v-if="page.body" class="corporate-page-article__body">{{ page.body }}</p>
    <CorporateContentRenderer :sections="page.sections" :locale="locale" :page-title="page.title" />
  </article>
</template>

<style scoped>
.corporate-page-article__body{max-width:76ch;line-height:1.75}
</style>
