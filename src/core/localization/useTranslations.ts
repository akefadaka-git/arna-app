import { computed, toValue, type MaybeRefOrGetter } from 'vue';
import { useLocaleStore, type SupportedLocale } from '@/stores/locale';
import { coreMessages, type CoreMessageKey } from './messages';

/**
 * Create a reactive translator for either an authenticated app locale store
 * or a route-derived public-site locale.
 *
 * The locale is read when each translation is evaluated, so Vue render and
 * computed contexts re-evaluate when the locale changes. Keep this API small:
 * feature catalogues can be added without creating per-page locale switches.
 */
export function useTranslations(locale: MaybeRefOrGetter<SupportedLocale>) {
  const messages = computed(() => coreMessages[toValue(locale)]);

  function t(key: CoreMessageKey): string {
    return messages.value[key];
  }

  return { messages, t };
}

/** Translator bound to the shared authenticated-app Pinia locale store. */
export function useAppTranslations() {
  const localeStore = useLocaleStore();
  return useTranslations(() => localeStore.locale);
}
