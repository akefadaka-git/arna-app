<script lang="ts">
export interface LanguageSelectorLabels {
  readonly triggerAriaLabel: Readonly<Record<'am' | 'en', string>>;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { useLocaleStore, isSupportedLocale } from '@/stores/locale';
import { useAppTranslations } from '@/core/localization/useTranslations';
import type { SupportedLocale } from '@/stores/locale';

interface Props {
  labels: LanguageSelectorLabels;
  disabled?: boolean;
}

const props = withDefaults(defineProps<Props>(), { disabled: false });
const emit = defineEmits<{
  (event: 'select', payload: { code: SupportedLocale }): void;
}>();

const locale = useLocaleStore();
const { t } = useAppTranslations();
const names = computed(() => ({ am: t('language.amharic'), en: t('language.english') }));

function select(code: SupportedLocale): void {
  if (props.disabled || !isSupportedLocale(code) || code === locale.locale) return;
  emit('select', { code });
}
</script>

<template>
  <div
    class="language-selector"
    role="group"
    :aria-label="labels.triggerAriaLabel[locale.locale]"
    data-testid="language-selector"
  >
    <button
      type="button"
      class="language-selector__option"
      :class="{ 'is-active': locale.locale === 'am' }"
      :aria-label="names.am"
      :aria-pressed="locale.locale === 'am'"
      :title="names.am"
      data-tooltip
      data-testid="language-selector-am"
      :disabled="disabled"
      @click="select('am')"
    >
      <span aria-hidden="true">🇪🇹</span>
    </button>
    <button
      type="button"
      class="language-selector__option"
      :class="{ 'is-active': locale.locale === 'en' }"
      :aria-label="names.en"
      :aria-pressed="locale.locale === 'en'"
      :title="names.en"
      data-tooltip
      data-testid="language-selector-en"
      :disabled="disabled"
      @click="select('en')"
    >
      <span aria-hidden="true">🇺🇸</span>
    </button>
  </div>
</template>

<style scoped>
.language-selector {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border: 1px solid var(--arna-color-border-subtle);
  border-radius: 999px;
  background: var(--arna-color-surface-page);
}
.language-selector__option {
  display: inline-grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font: inherit;
  line-height: 1;
  cursor: pointer;
}
.language-selector__option.is-active {
  background: var(--arna-color-surface-raised);
  box-shadow: inset 0 0 0 1px var(--arna-color-border-strong);
}
.language-selector__option:focus-visible {
  outline: 2px solid var(--arna-color-state-focus-ring);
  outline-offset: 2px;
}
.language-selector__option:disabled {
  cursor: wait;
  opacity: .6;
}
</style>
