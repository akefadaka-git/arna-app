<script setup lang="ts">
import { computed } from 'vue';
import { formatCalendarDate } from '@/core/dates/calendar';
import { aranaFooterLabels } from '@/router/shell-labels';

const props = withDefaults(defineProps<{
  locale?: 'am' | 'en';
  override?: string;
}>(), {
  locale: 'am',
  override: '',
});

const currentYear = formatCalendarDate(new Date(), { year: 'numeric' });
const copyrightText = computed(() => {
  const template = props.override.trim() || (
    props.locale === 'en'
      ? '© 2016 - {year} Maale Arna Share Company. All rights reserved.'
      : aranaFooterLabels.copyrightTemplate
  );
  return template.replace('{year}', currentYear);
});
</script>

<template>
  <span class="arana-copyright" data-testid="arana-copyright">{{ copyrightText }}</span>
</template>

<style scoped>
.arana-copyright {
  display: inline-block;
  color: var(--arna-color-text-secondary, currentColor);
  font-size: var(--arna-font-size-caption, .8125rem);
  line-height: var(--arna-line-height-body, 1.5);
}
</style>
