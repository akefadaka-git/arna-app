<script setup lang="ts">
import type { CorporateLocale } from '@/features/public-site/api';
defineProps<{ locale: CorporateLocale; loading: boolean; error: boolean; hasPage: boolean }>();
</script>

<template>
  <div v-if="loading" class="state-panel" role="status" data-testid="corporate-home-loading">
    {{ locale === 'am' ? 'ይዘት በመጫን ላይ…' : 'Loading published content…' }}
  </div>
  <div v-else-if="error" class="state-panel" role="alert" data-testid="corporate-home-error">
    {{ locale === 'am' ? 'ይዘቱን ማምጣት አልተቻለም። እባክዎ ቆይተው ይሞክሩ።' : 'Published content could not be loaded. Please try again later.' }}
  </div>
  <div v-else-if="!hasPage" class="state-panel" role="status" data-testid="corporate-home-unpublished">
    {{ locale === 'am' ? 'ገና የታተመ ዋና ገጽ የለም። ይዘቱ በዓርና አስተዳደር ማዕከል ከተገመገመና ከታተመ በኋላ እዚህ ይታያል።' : 'No corporate homepage has been published yet. Content will appear here after it is reviewed and published in the ዓርና Administration.' }}
  </div>
</template>

<style scoped>
.state-panel{max-width:900px;margin:5rem auto;padding:2rem;text-align:center}
</style>
