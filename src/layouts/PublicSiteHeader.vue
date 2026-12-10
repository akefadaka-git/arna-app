<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import AranaBrand from '@/layouts/AppShell/AranaBrand/AranaBrand.vue';
import type { CorporateLocale, PublicLayoutLink } from '@/features/public-site/api';

const props = withDefaults(defineProps<{
  locale: CorporateLocale;
  corporate?: boolean;
  localeControl?: boolean;
  sticky?: boolean;
  showLocaleSwitcher?: boolean;
  showBrand?: boolean;
  navigation?: readonly PublicLayoutLink[];
}>(), {
  corporate: false,
  localeControl: false,
  sticky: false,
  showLocaleSwitcher: true,
  showBrand: true,
  navigation: () => [],
});
const emit = defineEmits<{ (event: 'switch-locale'): void }>();
const route = useRoute();
const AUTHENTICATED_PLATFORM_HOSTS = new Set(['app.maalearna.com.et', 'portal.maalearna.com.et', 'admin.maalearna.com.et', 'finance.maalearna.com.et', 'api.maalearna.com.et']);
const copy = computed(() => props.locale === 'en' ? {
  navigation: 'Main navigation',
  verification: 'Document verification',
  legal: 'Legal information',
  switchLocale: 'Switch language to Amharic',
} : {
  navigation: 'ዋና አሰሳ',
  verification: 'ሰነድ ማረጋገጫ',
  legal: 'ሕጋዊ መረጃ',
  switchLocale: 'ወደ እንግሊዝኛ ቀይር',
});
function isAuthenticatedPlatformLink(href: string): boolean {
  try {
    const url = new URL(href, 'https://www.maalearna.com.et');
    return AUTHENTICATED_PLATFORM_HOSTS.has(url.hostname.toLowerCase());
  } catch {
    return true;
  }
}
const visibleLinks = computed(() => props.navigation.filter(
  (item) => item.visible !== false && !isAuthenticatedPlatformLink(item.href),
));
function label(value: Partial<Record<CorporateLocale, string>>): string {
  // Never fall back to the opposite language: an untranslated item stays hidden.
  return value[props.locale] || '';
}
function isInternal(href: string): boolean {
  return href.startsWith('/') && !href.startsWith('//');
}
function switchLocaleRoute(): Record<string, unknown> {
  return { path: route.path, query: { ...route.query, locale: props.locale === 'am' ? 'en' : undefined } };
}
</script>

<template>
  <header class="public-site-layout__header" :class="{ 'public-site-layout__header--sticky': sticky }" data-testid="public-site-header">
    <div class="public-site-layout__nav">
      <RouterLink v-if="showBrand" class="public-site-layout__brand" :to="{ path: '/', query: locale === 'en' ? { locale: 'en' } : {} }">
        <AranaBrand :locale="locale" />
      </RouterLink>
      <div class="public-site-layout__links">
        <nav v-if="visibleLinks.length" class="public-site-layout__configured-navigation" :aria-label="copy.navigation">
          <template v-for="item in visibleLinks" :key="item.id">
            <RouterLink v-if="isInternal(item.href)" :to="item.href">{{ label(item.label) }}</RouterLink>
            <a v-else :href="item.href" target="_blank" rel="noopener noreferrer">{{ label(item.label) }}</a>
          </template>
        </nav>
        <slot name="navigation" />
        <nav v-if="!corporate && !visibleLinks.length" :aria-label="copy.navigation">
          <RouterLink to="/verify" :aria-label="copy.verification">{{ copy.verification }}</RouterLink>
          <RouterLink to="/legal" :aria-label="copy.legal">{{ copy.legal }}</RouterLink>
        </nav>
        <button v-if="showLocaleSwitcher && corporate && localeControl" type="button" class="public-site-layout__locale" :aria-label="copy.switchLocale" :title="copy.switchLocale" data-testid="public-language-switcher" @click="emit('switch-locale')">
          {{ locale === 'am' ? '🇺🇸' : '🇪🇹' }}
        </button>
        <RouterLink v-else-if="showLocaleSwitcher && !corporate" :to="switchLocaleRoute()" :aria-label="copy.switchLocale" :title="copy.switchLocale" class="public-site-layout__locale" data-testid="public-language-switcher">
          {{ locale === 'am' ? '🇺🇸' : '🇪🇹' }}
        </RouterLink>
      </div>
    </div>
  </header>
</template>

<style scoped>
.public-site-layout__header{width:100%;border-color:var(--arna-public-border-subtle);border-style:solid;border-width:0 0 1px;padding:var(--arna-space-4) clamp(1rem,4vw,3rem)}
.public-site-layout__header--sticky{position:sticky;top:0;z-index:50;background:var(--arna-public-page-surface)}
.public-site-layout__nav,.public-site-layout__links,.public-site-layout__configured-navigation{display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap}
.public-site-layout__brand{display:inline-flex;align-items:center;gap:var(--arna-space-3);color:var(--arna-public-text-primary);font-weight:var(--arna-font-weight-semibold);text-decoration:none}
.public-site-layout__header a{color:var(--arna-public-text-primary);text-underline-offset:.2em}
.public-site-layout__header a:focus-visible{outline:3px solid var(--arna-public-action);outline-offset:3px}
.public-site-layout__locale{min-height:2.5rem;padding:.5rem .85rem;border:1px solid var(--arna-public-border-strong);border-radius:999px;background:transparent;color:inherit;font:inherit;cursor:pointer}
.public-site-layout__locale:focus-visible{outline:3px solid var(--arna-public-action);outline-offset:3px}
@media(max-width:760px){.public-site-layout__nav{align-items:flex-start;flex-direction:column}.public-site-layout__links{justify-content:flex-start}}
@media(forced-colors:active){.public-site-layout__header{border-color:CanvasText}.public-site-layout__header a{color:LinkText}.public-site-layout__header a:focus-visible{outline-color:Highlight}}
</style>