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
  switchLocale: 'አማርኛ',
  siteLabel: 'OFFICIAL CORPORATE WEBSITE',
} : {
  navigation: 'ዋና አሰሳ',
  verification: 'ሰነድ ማረጋገጫ',
  legal: 'ሕጋዊ መረጃ',
  switchLocale: 'English',
  siteLabel: 'የማኅበሩ ይፋዊ ድረ-ገጽ',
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
  return value[props.locale] || value[props.locale === 'am' ? 'en' : 'am'] || '';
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
      <div class="public-site-layout__identity">
        <RouterLink v-if="showBrand" class="public-site-layout__brand" :to="{ path: '/', query: locale === 'en' ? { locale: 'en' } : {} }" :aria-label="locale === 'am' ? 'ዓርና መነሻ ገጽ' : 'ARNA home'">
          <AranaBrand :locale="locale" />
        </RouterLink>
        <span v-if="corporate" class="public-site-layout__site-label">{{ copy.siteLabel }}</span>
      </div>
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
        <button v-if="showLocaleSwitcher && corporate && localeControl" type="button" class="public-site-layout__locale" @click="emit('switch-locale')">
          {{ copy.switchLocale }}
        </button>
        <RouterLink v-else-if="showLocaleSwitcher && !corporate" class="public-site-layout__locale" :to="switchLocaleRoute()" :aria-label="copy.switchLocale">
          {{ copy.switchLocale }}
        </RouterLink>
      </div>
    </div>
  </header>
</template>

<style scoped>
.public-site-layout__header{position:relative;isolation:isolate;width:100%;padding:clamp(.85rem,2vw,1.35rem) clamp(1rem,4vw,3rem);background:linear-gradient(112deg,color-mix(in srgb,var(--arna-public-brand-anchor) 7%,var(--arna-public-page-surface)),var(--arna-public-page-surface) 58%,color-mix(in srgb,var(--arna-public-accent) 9%,var(--arna-public-page-surface)));border-bottom:1px solid var(--arna-public-border-subtle);box-shadow:0 8px 28px var(--arna-public-card-shadow)}
.public-site-layout__header::before{position:absolute;z-index:-1;inset-inline:0;inset-block-start:0;height:2px;content:"";background:linear-gradient(90deg,var(--arna-public-brand-anchor),var(--arna-public-action),var(--arna-public-accent));opacity:.9}
.public-site-layout__header--sticky{position:sticky;top:0;z-index:50;background:var(--arna-public-surface-overlay);backdrop-filter:blur(18px) saturate(145%)}
.public-site-layout__nav{display:flex;align-items:center;justify-content:space-between;gap:clamp(1rem,2.5vw,2.5rem);max-width:var(--arna-container-page-wide);min-height:4.25rem;margin-inline:auto}
.public-site-layout__identity{display:flex;align-items:center;gap:1rem;min-width:max-content}
.public-site-layout__brand{display:inline-flex;align-items:center;gap:var(--arna-space-3);color:var(--arna-public-text-primary);font-weight:var(--arna-font-weight-semibold);text-decoration:none}
.public-site-layout__site-label{display:inline-flex;align-items:center;min-height:1.9rem;padding:.3rem .7rem;border-inline-start:1px solid var(--arna-public-border-strong);color:var(--arna-public-text-secondary);font-size:.68rem;font-weight:var(--arna-font-weight-semibold);letter-spacing:var(--arna-letter-spacing-caption);line-height:1.3}
.public-site-layout__links,.public-site-layout__configured-navigation{display:flex;align-items:center;justify-content:flex-end;gap:.45rem;flex-wrap:wrap}
.public-site-layout__header a{color:var(--arna-public-text-primary);text-underline-offset:.2em}
.public-site-layout__configured-navigation a,.public-site-layout__links nav a{display:inline-flex;align-items:center;min-height:2.65rem;padding:.55rem .85rem;border:1px solid transparent;border-radius:999px;text-decoration:none;font-size:.9rem;font-weight:var(--arna-font-weight-medium);transition:background-color var(--arna-duration-fast),border-color var(--arna-duration-fast),transform var(--arna-duration-fast)}
.public-site-layout__configured-navigation a:hover,.public-site-layout__links nav a:hover{background:var(--arna-public-action-wash);border-color:var(--arna-public-brand-border);transform:translateY(-1px)}
.public-site-layout__locale{display:inline-flex;align-items:center;justify-content:center;min-height:2.65rem;padding:.55rem 1rem;border:1px solid var(--arna-public-border-strong);border-radius:999px;background:var(--arna-public-surface);color:var(--arna-public-brand-anchor);font:inherit;font-size:.88rem;font-weight:var(--arna-font-weight-semibold);text-decoration:none;cursor:pointer;box-shadow:0 5px 16px var(--arna-public-card-shadow)}
.public-site-layout__locale:hover{background:var(--arna-public-accent-wash);border-color:var(--arna-public-accent)}
.public-site-layout__header a:focus-visible,.public-site-layout__locale:focus-visible{outline:3px solid var(--arna-public-action);outline-offset:3px}
@media(max-width:900px){.public-site-layout__nav{align-items:flex-start;flex-direction:column;gap:.85rem}.public-site-layout__links{width:100%;justify-content:flex-start}.public-site-layout__identity{flex-wrap:wrap}}
@media(max-width:520px){.public-site-layout__site-label{font-size:.62rem}.public-site-layout__configured-navigation a,.public-site-layout__links nav a{min-height:2.4rem;padding:.45rem .65rem;font-size:.84rem}}
@media(prefers-reduced-motion:reduce){.public-site-layout__configured-navigation a,.public-site-layout__links nav a{transition:none}.public-site-layout__configured-navigation a:hover,.public-site-layout__links nav a:hover{transform:none}}
@media(forced-colors:active){.public-site-layout__header{background:Canvas;border-color:CanvasText}.public-site-layout__header::before{background:Highlight}.public-site-layout__header a{color:LinkText}.public-site-layout__configured-navigation a,.public-site-layout__links nav a,.public-site-layout__locale{border-color:ButtonText}.public-site-layout__header a:focus-visible,.public-site-layout__locale:focus-visible{outline-color:Highlight}}
</style>