<script setup lang="ts">
import type { CorporateLocale } from '@/features/public-site/api';
defineProps<{ locale: CorporateLocale; loading: boolean; failed: boolean }>();
</script>

<template>
  <div v-if="loading" class="corporate-page-state" role="status" data-testid="corporate-page-loading">
    {{ locale === 'am' ? 'በመጫን ላይ…' : 'Loading…' }}
  </div>
  <section v-else-if="failed" class="corporate-page-state" role="status" data-testid="corporate-page-not-found">
    <h1>{{ locale === 'am' ? 'ይህ ገጽ አልተገኘም' : 'Page not found' }}</h1>
    <RouterLink :to="{ path: '/', query: { locale } }">{{ locale === 'am' ? 'ወደ መነሻ ይመለሱ' : 'Return home' }}</RouterLink>
  </section>
</template>

<script lang="ts">
import { RouterLink } from 'vue-router';
export default { components: { RouterLink } };
</script>

<style scoped>
.corporate-page-state{width:min(100% - 2rem,900px);margin:3rem auto}
</style>
