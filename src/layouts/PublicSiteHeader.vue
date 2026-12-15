<script setup lang="ts">
import { computed, nextTick, ref, useSlots, watch } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import ShellNavigationLink from '@/layouts/shared/ShellNavigationLink.vue';
import PublicSiteMobileDrawer from '@/layouts/PublicSiteMobileDrawer.vue';
import { resolveShellNavigationLabel } from '@/layouts/shared/navigation';
import AranaBrand from '@/layouts/AppShell/AranaBrand/AranaBrand.vue';
import ShellHeaderFrame from '@/layouts/shared/ShellHeaderFrame.vue';
import type { CorporateLocale, PublicLayoutLink } from '@/features/public-site/api';
import { resolvePublicNavigationHref } from '@/features/public-site/public-links';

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
const slots = useSlots();
const menuOpen = ref(false);
const menuToggleRef = ref<HTMLButtonElement | null>(null);
const navigationPanelRef = ref<HTMLDivElement | null>(null);
const AUTHENTICATED_PLATFORM_HOSTS = new Set(['app.maalearna.com.et', 'portal.maalearna.com.et', 'admin.maalearna.com.et', 'finance.maalearna.com.et', 'api.maalearna.com.et']);
const copy = computed(() => props.locale === 'en' ? {
  navigation: 'Main navigation',
  verification: 'Document verification',
  legal: 'Legal information',
  switchLocale: 'Switch language to Amharic',
  openMenu: 'Open navigation menu',
  closeMenu: 'Close navigation menu',
} : {
  navigation: 'ዋና አሰሳ',
  verification: 'ሰነድ ማረጋገጫ',
  legal: 'ሕጋዊ መረጃ',
  switchLocale: 'ወደ እንግሊዝኛ ቀይር',
  openMenu: 'የአሰሳ ምናሌ ክፈት',
  closeMenu: 'የአሰሳ ምናሌ ዝጋ',
});
function label(value: Partial<Record<CorporateLocale, string>>): string {
  return resolveShellNavigationLabel(value, props.locale);
}
function isAuthenticatedPlatformLink(href: string): boolean {
  try {
    const url = new URL(href, 'https://www.maalearna.com.et');
    return AUTHENTICATED_PLATFORM_HOSTS.has(url.hostname.toLowerCase());
  } catch {
    return true;
  }
}
const visibleLinks = computed(() => props.navigation.filter(
  (item) => item.visible !== false && Boolean(label(item.label)) && Boolean(resolvePublicNavigationHref(item.href)) && !isAuthenticatedPlatformLink(publicHref(item)),
));
function publicHref(item: PublicLayoutLink): string { return resolvePublicNavigationHref(item.href); }
function isInternal(href: string): boolean { return (href.startsWith('/') && !href.startsWith('//')) || href.startsWith('#'); }
function switchLocaleRoute(): Record<string, unknown> {
  return { path: route.path, query: { ...route.query, locale: props.locale === 'am' ? 'en' : undefined } };
}
function closeMenu(restoreFocus = false): void {
  if (!menuOpen.value) return;
  menuOpen.value = false;
  if (restoreFocus) {
    void nextTick(() => {
      if (menuToggleRef.value?.isConnected) menuToggleRef.value.focus();
    });
  }
}
function restoreMenuFocus(): void {
  void nextTick(() => {
    if (menuToggleRef.value?.isConnected) menuToggleRef.value.focus();
  });
}
watch(() => route.fullPath, () => { closeMenu(); });
</script>

<template>
  <ShellHeaderFrame class="public-site-layout__header" :class="{ 'public-site-layout__header--sticky': sticky, 'public-site-layout__header--corporate': corporate }" data-testid="public-site-header">
    <div class="public-site-layout__nav">
      <RouterLink v-if="showBrand" class="public-site-layout__brand" :to="{ path: '/', query: locale === 'en' ? { locale: 'en' } : {} }" @click="closeMenu()">
        <AranaBrand :locale="locale" />
      </RouterLink>
      <button
        v-if="corporate"
        type="button"
        class="public-site-layout__menu-toggle"
        :aria-expanded="menuOpen"
        aria-controls="public-site-navigation-panel"
        ref="menuToggleRef"
        :aria-label="menuOpen ? copy.closeMenu : copy.openMenu"
        @click="menuOpen = !menuOpen"
      >
        <span aria-hidden="true">{{ menuOpen ? '×' : '☰' }}</span>
      </button>
      <div id="public-site-navigation-panel" ref="navigationPanelRef" class="public-site-layout__links">
        <nav v-if="!slots.navigation && (visibleLinks.length || corporate)" class="public-site-layout__configured-navigation" :aria-label="copy.navigation">
          <template v-for="item in visibleLinks" :key="item.id">
            <ShellNavigationLink v-if="isInternal(publicHref(item))" :to="publicHref(item)" :label="label(item.label)" tone="public" />
            <ShellNavigationLink v-else :href="publicHref(item)" :label="label(item.label)" tone="public" target="_blank" />
          </template>
        </nav>
        <slot v-else name="navigation" />
        <nav v-if="!corporate && !visibleLinks.length && !slots.navigation" class="public-site-layout__utility-navigation" :aria-label="copy.navigation">
          <RouterLink to="/verify" :aria-label="copy.verification">{{ copy.verification }}</RouterLink>
          <RouterLink to="/legal" :aria-label="copy.legal">{{ copy.legal }}</RouterLink>
        </nav>
      </div>
      <PublicSiteMobileDrawer
        v-if="corporate"
        :open="menuOpen"
        :label="copy.navigation"
        :close-label="copy.closeMenu"
        @update:open="menuOpen = $event"
        @close="restoreMenuFocus"
      >
        <nav v-if="!slots.navigation && (visibleLinks.length || corporate)" class="public-site-layout__configured-navigation" :aria-label="copy.navigation">
          <template v-for="item in visibleLinks" :key="item.id">
            <ShellNavigationLink v-if="isInternal(publicHref(item))" :to="publicHref(item)" :label="label(item.label)" tone="public" />
            <ShellNavigationLink v-else :href="publicHref(item)" :label="label(item.label)" tone="public" target="_blank" />
          </template>
        </nav>
        <slot v-else name="navigation" />
        <nav v-if="!corporate && !visibleLinks.length && !slots.navigation" class="public-site-layout__utility-navigation" :aria-label="copy.navigation">
          <RouterLink to="/verify" :aria-label="copy.verification">{{ copy.verification }}</RouterLink>
          <RouterLink to="/legal" :aria-label="copy.legal">{{ copy.legal }}</RouterLink>
        </nav>
      </PublicSiteMobileDrawer>
      <button v-if="showLocaleSwitcher && corporate && localeControl" type="button" class="public-site-layout__locale" :aria-label="copy.switchLocale" :title="copy.switchLocale" data-testid="public-language-switcher" @click="emit('switch-locale')">
        {{ locale === 'am' ? '🇺🇸' : '🇪🇹' }}
      </button>
      <RouterLink v-else-if="showLocaleSwitcher && !corporate" class="public-site-layout__locale" :to="switchLocaleRoute()" :aria-label="copy.switchLocale" :title="copy.switchLocale" data-testid="public-language-switcher">
        {{ locale === 'am' ? '🇺🇸' : '🇪🇹' }}
      </RouterLink>
    </div>
  </ShellHeaderFrame>
</template>

<style scoped>
.public-site-layout__header{position:relative;z-index:20;width:100%;padding:1.05rem clamp(1rem,4vw,3.25rem);border-bottom:1px solid var(--arna-public-border-subtle);background:linear-gradient(105deg,var(--arna-public-page-surface) 0%,var(--arna-public-surface) 54%,var(--arna-public-page-surface) 100%)}
.public-site-layout__header--corporate{isolation:isolate}
.public-site-layout__header--corporate::after{content:"";position:absolute;z-index:-1;inset-inline-end:clamp(1rem,7vw,7rem);inset-block:0;width:min(24vw,22rem);opacity:.24;background:radial-gradient(ellipse at 70% 45%,var(--arna-public-action) 0%,transparent 68%);pointer-events:none}
.public-site-layout__header--sticky{position:sticky;top:0}
.public-site-layout__nav{display:grid;grid-template-columns:minmax(11rem,auto) minmax(0,1fr) auto;align-items:center;gap:clamp(.8rem,2vw,2rem);width:100%;max-width:1480px;margin-inline:auto}
.public-site-layout__brand{display:inline-flex;align-items:center;min-width:0;color:var(--arna-public-text-primary);font-weight:var(--arna-font-weight-semibold);text-decoration:none}
.public-site-layout__links{display:flex;align-items:center;justify-content:center;gap:1rem;min-width:0}
.public-site-layout__configured-navigation{display:flex;align-items:center;justify-content:center;gap:.8rem;flex-wrap:wrap;min-width:0}
.public-site-layout__header a{color:var(--arna-public-text-primary);text-underline-offset:.25em;text-decoration:none}
.public-site-layout__header a:hover{text-decoration:underline;text-decoration-color:var(--arna-public-action);text-underline-offset:.4em}
.public-site-layout__header a:focus-visible,.public-site-layout__menu-toggle:focus-visible,.public-site-layout__locale:focus-visible{outline:3px solid var(--arna-public-action);outline-offset:3px}
.public-site-layout__utility-navigation{display:flex;align-items:center;gap:1rem;flex-wrap:wrap}.public-site-layout__utility-navigation a{display:inline-flex;align-items:center;min-height:2.7rem;padding:.45rem .7rem;border-radius:.65rem}
.public-site-layout__locale{display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;min-height:2.7rem;padding:.55rem 1rem;border:1px solid var(--arna-public-border-strong);border-radius:999px;background:var(--arna-public-page-surface);color:var(--arna-public-text-primary);font:inherit;font-size:.86rem;font-weight:750;cursor:pointer;box-shadow:0 4px 14px rgb(20 38 52 / 5%)}
.public-site-layout__menu-toggle{display:none;justify-self:end;place-items:center;width:2.8rem;height:2.8rem;border:1px solid var(--arna-public-border-subtle);border-radius:.85rem;background:var(--arna-public-page-surface);color:var(--arna-public-text-primary);font-size:1.25rem;cursor:pointer}
@media(max-width:980px){
 .public-site-layout__header--corporate .public-site-layout__nav{grid-template-columns:minmax(0,1fr) auto auto;gap:.65rem}
 .public-site-layout__header--corporate .public-site-layout__menu-toggle{display:grid}
 .public-site-layout__header--corporate .public-site-layout__links{display:none;position:absolute;inset-block-start:calc(100% + 1px);inset-inline:0;align-items:stretch;flex-direction:column;gap:.5rem;padding:1rem clamp(1rem,4vw,2rem) 1.4rem;border-bottom:1px solid var(--arna-public-border-subtle);background:var(--arna-public-page-surface);box-shadow:0 18px 35px rgb(20 38 52 / 9%)}
 .public-site-layout__header--corporate .public-site-layout__links--open{display:flex}
 .public-site-layout__header--corporate .public-site-layout__configured-navigation{align-items:stretch;flex-direction:column;gap:0}
 .public-site-layout__header--corporate .public-site-layout__configured-navigation a{padding:.8rem .25rem;border-bottom:1px solid var(--arna-public-border-subtle)}
 .public-site-layout__header--corporate .public-site-layout__locale{align-self:flex-start}
}
@media(max-width:520px){.public-site-layout__header{padding-block:.75rem}.public-site-layout__brand :deep(*){max-width:100%}}
@media(forced-colors:active){.public-site-layout__header{border-color:CanvasText}.public-site-layout__header a{color:LinkText}.public-site-layout__header a:focus-visible,.public-site-layout__menu-toggle:focus-visible,.public-site-layout__locale:focus-visible{outline-color:Highlight}}
</style>
