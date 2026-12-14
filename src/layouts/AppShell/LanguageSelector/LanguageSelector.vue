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
const targetLocale = computed<SupportedLocale>(() => locale.locale === 'am' ? 'en' : 'am');
const targetName = computed(() => locale.locale === 'am' ? `ወደ ${t('language.english')} ቀይር` : `Switch to ${t('language.amharic')}`);
const accessibleName = computed(() => `${locale.locale.toUpperCase()} — ${targetName.value}`);

function toggleLanguage(): void {
  if (props.disabled || !isSupportedLocale(targetLocale.value)) return;
  emit('select', { code: targetLocale.value });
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
      class="language-selector__option is-active"
      :aria-label="accessibleName"
      :title="targetName"
      data-tooltip
      data-testid="language-selector-toggle"
      :disabled="disabled"
      @click="toggleLanguage"
    >
      <span aria-hidden="true">{{ locale.locale === 'am' ? 'AM' : 'EN' }}</span>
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
