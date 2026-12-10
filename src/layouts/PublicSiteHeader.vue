<script setup lang="ts">
import { computed, ref, watch } from 'vue';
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
const menuOpen = ref(false);
const AUTHENTICATED_PLATFORM_HOSTS = new Set(['app.maalearna.com.et', 'portal.maalearna.com.et', 'admin.maalearna.com.et', 'finance.maalearna.com.et', 'api.maalearna.com.et']);
const copy = computed(() => props.locale === 'en' ? {
  navigation: 'Main navigation',
  verification: 'Document verification',
  legal: 'Legal information',
  switchLocale: 'አማርኛ',
  openMenu: 'Open navigation menu',
  closeMenu: 'Close navigation menu',
} : {
  navigation: 'ዋና አሰሳ',
  verification: 'ሰነድ ማረጋገጫ',
  legal: 'ሕጋዊ መረጃ',
  switchLocale: 'English',
  openMenu: 'የአሰሳ ምናሌ ክፈት',
  closeMenu: 'የአሰሳ ምናሌ ዝጋ',
});
function isAuthenticatedPlatformLink(href: string): boolean {
  try {
    const url = new URL(href, 'https://www.maalearna.com.et');
    return AUTHENTICATED_PLATFORM_HOSTS.has(url.hostname.toLowerCase());
  } catch { return true; }
}
function label(value: Partial<Record<CorporateLocale, string>>): string {
  return value[props.locale] || '';
}
const visibleLinks = computed(() => props.navigation.filter(
  (item) => item.visible !== false && !isAuthenticatedPlatformLink(item.href) && Boolean(label(item.label)),
));
function isInternal(href: string): boolean { return href.startsWith('/') && !href.startsWith('//'); }
function switchLocaleRoute(): Record<string, unknown> {
  return { path: route.path, query: { ...route.query, locale: props.locale === 'am' ? 'en' : undefined } };
}
watch(() => route.fullPath, () => { menuOpen.value = false; });
</script>

<template>
  <header class="public-site-layout__header" :class="{ 'public-site-layout__header--sticky': sticky, 'public-site-layout__header--corporate': corporate }" data-testid="public-site-header">
    <div class="public-site-layout__nav">
      <RouterLink v-if="showBrand" class="public-site-layout__brand" :to="{ path: '/', query: locale === 'en' ? { locale: 'en' } : {} }" @click="menuOpen = false">
        <AranaBrand :locale="locale" />
      </RouterLink>
      <button
        v-if="corporate"
        type="button"
        class="public-site-layout__menu-toggle"
        :aria-expanded="menuOpen"
        aria-controls="public-site-navigation-panel"
        :aria-label="menuOpen ? copy.closeMenu : copy.openMenu"
        @click="menuOpen = !menuOpen"
      >
        <span aria-hidden="true">{{ menuOpen ? '×' : '☰' }}</span>
      </button>
      <div id="public-site-navigation-panel" class="public-site-layout__links" :class="{ 'public-site-layout__links--open': menuOpen }" @click="menuOpen = false">
        <nav v-if="visibleLinks.length" class="public-site-layout__configured-navigation" :aria-label="copy.navigation">
          <template v-for="item in visibleLinks" :key="item.id">
            <RouterLink v-if="isInternal(item.href)" :to="item.href">{{ label(item.label) }}</RouterLink>
            <a v-else :href="item.href" target="_blank" rel="noopener noreferrer">{{ label(item.label) }}</a>
          </template>
        </nav>
        <slot name="navigation" />
        <nav v-if="!corporate && !visibleLinks.length" class="public-site-layout__utility-navigation" :aria-label="copy.navigation">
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
.public-site-layout__header{position:relative;z-index:20;width:100%;padding:1rem clamp(1rem,4vw,3rem);border-bottom:1px solid var(--arna-public-border-subtle);background:var(--arna-public-page-surface)}
.public-site-layout__header--sticky{position:sticky;top:0}
.public-site-layout__nav{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:clamp(1rem,3vw,2.5rem);width:100%;max-width:1440px;margin-inline:auto}
.public-site-layout__brand{display:inline-flex;align-items:center;gap:var(--arna-space-3);min-width:0;color:var(--arna-public-text-primary);font-weight:var(--arna-font-weight-semibold);text-decoration:none}
.public-site-layout__links{display:flex;align-items:center;justify-content:flex-end;gap:clamp(1rem,2vw,2rem);min-width:0}
.public-site-layout__configured-navigation{display:flex;align-items:center;justify-content:flex-end;gap:clamp(.8rem,1.8vw,1.5rem);flex-wrap:wrap;min-width:0}
.public-site-layout__utility-navigation{display:flex;align-items:center;gap:1.25rem}
.public-site-layout__header a{color:var(--arna-public-text-primary);text-underline-offset:.25em;text-decoration:none}
.public-site-layout__header a:hover{text-decoration:underline;text-decoration-color:var(--arna-public-action);text-underline-offset:.4em}
.public-site-layout__header a:focus-visible,.public-site-layout__menu-toggle:focus-visible,.public-site-layout__locale:focus-visible{outline:3px solid var(--arna-public-action);outline-offset:3px}
.public-site-layout__locale{flex:0 0 auto;min-height:2.65rem;padding:.55rem 1rem;border:1px solid var(--arna-public-border-strong);border-radius:999px;background:var(--arna-public-surface);color:var(--arna-public-text-primary);font:inherit;font-weight:700;cursor:pointer}
.public-site-layout__menu-toggle{display:none;justify-self:end;place-items:center;width:2.8rem;height:2.8rem;border:1px solid var(--arna-public-border-subtle);border-radius:.8rem;background:var(--arna-public-surface);color:var(--arna-public-text-primary);font-size:1.35rem;cursor:pointer}
@media(max-width:980px){
 .public-site-layout__header--corporate .public-site-layout__nav{grid-template-columns:minmax(0,1fr) auto}
 .public-site-layout__header--corporate .public-site-layout__menu-toggle{display:grid}
 .public-site-layout__header--corporate .public-site-layout__links{display:none;position:absolute;inset-block-start:calc(100% + 1px);inset-inline:0;align-items:stretch;flex-direction:column;gap:1rem;padding:1rem clamp(1rem,4vw,2rem) 1.4rem;border-bottom:1px solid var(--arna-public-border-subtle);background:var(--arna-public-page-surface);box-shadow:0 18px 35px rgb(20 38 52 / 9%)}
 .public-site-layout__header--corporate .public-site-layout__links--open{display:flex}
 .public-site-layout__header--corporate .public-site-layout__configured-navigation{align-items:stretch;flex-direction:column;gap:0}
 .public-site-layout__header--corporate .public-site-layout__configured-navigation a{padding:.8rem .25rem;border-bottom:1px solid var(--arna-public-border-subtle)}
 .public-site-layout__header--corporate .public-site-layout__locale{align-self:flex-start}
}
@media(forced-colors:active){.public-site-layout__header{border-color:CanvasText}.public-site-layout__header a{color:LinkText}.public-site-layout__header a:focus-visible,.public-site-layout__menu-toggle:focus-visible,.public-site-layout__locale:focus-visible{outline-color:Highlight}}
</style>
