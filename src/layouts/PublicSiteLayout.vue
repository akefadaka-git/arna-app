<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { aranaBrandLabels } from '@/router/shell-labels';
import ThemePreferenceControl from '@/layouts/ThemePreferenceControl.vue';
import CorporateApplicationLinks from '@/public-site/components/CorporateApplicationLinks.vue';
import { fetchPublishedPublicLayout, type CorporateLocale, type PublicLayoutConfig } from '@/features/public-site/api';

const route = useRoute();
const props = withDefaults(defineProps<{ locale?: 'am' | 'en'; corporate?: boolean; localeControl?: boolean }>(), { corporate: false, localeControl: false });
const emit = defineEmits<{ (event: 'switch-locale'): void }>();
const locale = computed(() => props.locale ?? (route.query.locale === 'en' ? 'en' : 'am'));
const layoutConfig = ref<PublicLayoutConfig | null>(null);
const copy = computed(() => locale.value === 'en' ? {
  skip: 'Skip to main content',
  navigation: 'Main navigation',
  verification: 'Document verification',
  legal: 'Legal information',
  footer: 'Footer navigation',
  switchLocale: 'አማርኛ',
  sidebar: 'Section navigation',
} : {
  skip: 'ወደ ዋናው ይዘት ዝለል',
  navigation: 'ዋና አሰሳ',
  verification: 'ሰነድ ማረጋገጫ',
  legal: 'ሕጋዊ መረጃ',
  footer: 'የግርጌ አሰሳ',
  switchLocale: 'English',
  sidebar: 'የገጽ አሰሳ',
});
const appName: string = import.meta.env.VITE_APP_NAME || 'ARNA';
const visibleHeaderLinks = computed(() => (layoutConfig.value?.header.navigation ?? []).filter((item) => item.visible !== false));
const visibleSidebarGroups = computed(() => (layoutConfig.value?.sidebar.groups ?? []).map((group) => ({ ...group, links: group.links.filter((item) => item.visible !== false) })));
const visibleFooterColumns = computed(() => layoutConfig.value?.footer.columns ?? []);
const headerSticky = computed(() => layoutConfig.value?.header.sticky === true);
const showBrand = computed(() => layoutConfig.value?.header.show_brand !== false);
const showLocaleSwitcher = computed(() => layoutConfig.value?.header.show_locale_switcher !== false);
const sidebarEnabled = computed(() => layoutConfig.value?.sidebar.enabled === true && visibleSidebarGroups.value.length > 0);
const widthClass = computed(() => `public-site-layout--width-${layoutConfig.value?.theme.content_width ?? 'wide'}`);
const densityClass = computed(() => `public-site-layout--density-${layoutConfig.value?.theme.density ?? 'comfortable'}`);
const radiusClass = computed(() => `public-site-layout--radius-${layoutConfig.value?.theme.radius ?? 'medium'}`);
function label(value: Partial<Record<CorporateLocale, string>> | undefined): string {
  return value?.[locale.value] || value?.[locale.value === 'am' ? 'en' : 'am'] || '';
}
function isInternal(href: string): boolean {
  return href.startsWith('/') && !href.startsWith('//');
}
function switchLocaleRoute(): Record<string, unknown> {
  return { path: route.path, query: { ...route.query, locale: locale.value === 'am' ? 'en' : undefined } };
}
onMounted(async () => {
  try {
    const published = await fetchPublishedPublicLayout(locale.value);
    layoutConfig.value = published?.config ?? null;
  } catch {
    // A missing/unavailable layout service deliberately falls back to the accessible built-in shell.
    layoutConfig.value = null;
  }
});
</script>

<template>
  <div class="public-site-layout" data-testid="public-site-layout" :lang="locale" :class="[widthClass, densityClass, radiusClass]">
    <a class="public-site-layout__skip-link" href="#public-site-main">{{ copy.skip }}</a>
    <header class="public-site-layout__header" :class="{ 'public-site-layout__header--sticky': headerSticky }">
      <div class="public-site-layout__nav">
        <RouterLink v-if="showBrand" class="public-site-layout__brand" :to="{ path: '/', query: locale === 'en' ? { locale: 'en' } : {} }" :aria-label="`${aranaBrandLabels.fullCorporateIdentity} ARNA`"><img class="public-site-layout__emblem" src="/logo.png" alt="" width="40" height="40" /><span>{{ aranaBrandLabels.fullCorporateIdentity }} <small>ARNA</small></span></RouterLink>
        <div class="public-site-layout__links">
          <nav v-if="visibleHeaderLinks.length" class="public-site-layout__configured-navigation" :aria-label="copy.navigation">
            <template v-for="item in visibleHeaderLinks" :key="item.id">
              <RouterLink v-if="isInternal(item.href)" :to="item.href">{{ label(item.label) }}</RouterLink>
              <a v-else :href="item.href" target="_blank" rel="noopener noreferrer">{{ label(item.label) }}</a>
            </template>
          </nav>
          <slot v-else name="navigation" />
          <CorporateApplicationLinks v-if="props.corporate" :locale="locale" />
          <nav v-if="!props.corporate && !visibleHeaderLinks.length" :aria-label="copy.navigation">
            <RouterLink to="/verify" :aria-label="copy.verification">{{ copy.verification }}</RouterLink>
            <RouterLink to="/legal" :aria-label="copy.legal">{{ copy.legal }}</RouterLink>
          </nav>
          <button v-if="showLocaleSwitcher && props.corporate && props.localeControl" type="button" class="public-site-layout__locale" @click="emit('switch-locale')">{{ copy.switchLocale }}</button>
          <RouterLink v-else-if="showLocaleSwitcher && !props.corporate" :to="switchLocaleRoute()" :aria-label="copy.switchLocale">{{ copy.switchLocale }}</RouterLink>
          <ThemePreferenceControl />
        </div>
      </div>
    </header>
    <div class="public-site-layout__body" :class="{ 'public-site-layout__body--sidebar-end': layoutConfig?.sidebar.position === 'end' }">
      <aside v-if="sidebarEnabled" class="public-site-layout__sidebar" :class="`public-site-layout__sidebar--${layoutConfig?.sidebar.width ?? 'normal'}`">
        <nav :aria-label="copy.sidebar">
          <section v-for="group in visibleSidebarGroups" :key="group.id">
            <h2 v-if="group.title">{{ label(group.title) }}</h2>
            <template v-for="item in group.links" :key="item.id">
              <RouterLink v-if="isInternal(item.href)" :to="item.href">{{ label(item.label) }}</RouterLink>
              <a v-else :href="item.href" target="_blank" rel="noopener noreferrer">{{ label(item.label) }}</a>
            </template>
          </section>
        </nav>
      </aside>
      <main id="public-site-main" class="public-site-layout__content" tabindex="-1">
        <slot />
      </main>
    </div>
    <footer class="public-site-layout__footer">
      <template v-if="visibleFooterColumns.length">
        <div class="public-site-layout__footer-columns">
          <section v-for="column in visibleFooterColumns" :key="column.id">
            <h2 v-if="column.title">{{ label(column.title) }}</h2>
            <template v-for="item in column.links.filter((entry) => entry.visible !== false)" :key="item.id">
              <RouterLink v-if="isInternal(item.href)" :to="item.href">{{ label(item.label) }}</RouterLink>
              <a v-else :href="item.href" target="_blank" rel="noopener noreferrer">{{ label(item.label) }}</a>
            </template>
          </section>
        </div>
      </template>
      <nav v-else :aria-label="copy.footer">
        <RouterLink to="/legal">{{ copy.legal }}</RouterLink>
        <span aria-hidden="true">·</span>
        <RouterLink to="/verify">{{ copy.verification }}</RouterLink>
      </nav>
      <div v-if="layoutConfig?.footer.show_contact" class="public-site-layout__footer-contact"><RouterLink to="/#contact">{{ locale === 'am' ? 'ያግኙን' : 'Contact us' }}</RouterLink></div>
      <small>© {{ new Date().getFullYear() }} {{ appName }} · {{ label(layoutConfig?.footer.copyright) || (locale === 'am' ? 'መብቱ በሕግ የተጠበቀ ነው' : 'All rights reserved') }}</small>
    </footer>
  </div>
</template>

<style scoped>
.public-site-layout{min-height:100vh;min-height:100dvh;display:flex;flex-direction:column;color:var(--arna-public-text-primary);background:var(--arna-public-page-surface)}
.public-site-layout__header,.public-site-layout__footer{width:100%;border-color:var(--arna-public-border-subtle);border-style:solid;border-width:0 0 1px;padding:var(--arna-space-4) clamp(1rem,4vw,3rem)}
.public-site-layout__header--sticky{position:sticky;top:0;z-index:50;background:var(--arna-public-page-surface)}
.public-site-layout__footer{margin-top:auto;border-width:1px 0 0;display:flex;justify-content:space-between;align-items:flex-start;gap:1rem;flex-wrap:wrap}
.public-site-layout__nav,.public-site-layout__links,.public-site-layout__footer nav,.public-site-layout__configured-navigation{display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap}
.public-site-layout__brand{display:inline-flex;align-items:center;gap:var(--arna-space-3);color:var(--arna-public-text-primary);font-weight:var(--arna-font-weight-semibold);text-decoration:none}
.public-site-layout__emblem{display:block;width:2.5rem;height:2.5rem;flex:0 0 auto;object-fit:contain}
.public-site-layout__skip-link{position:absolute;z-index:1000;inset-block-start:.5rem;inset-inline-start:.5rem;padding:.65rem .9rem;color:var(--arna-public-text-primary);background:var(--arna-public-page-surface);border:2px solid currentColor;border-radius:var(--arna-radius-sm);transform:translateY(calc(-100% - 1rem))}
.public-site-layout__skip-link:focus{transform:translateY(0)}
.public-site-layout a{color:var(--arna-public-text-primary);text-underline-offset:.2em}
.public-site-layout a:focus-visible,.public-site-layout__content:focus-visible{outline:3px solid var(--arna-public-action);outline-offset:3px}
.public-site-layout__body{display:flex;align-items:stretch;gap:clamp(1rem,3vw,2.5rem);flex:1;min-width:0;padding-inline:clamp(1rem,4vw,3rem)}
.public-site-layout__body--sidebar-end{flex-direction:row-reverse}
.public-site-layout__content{flex:1;min-width:0}
.public-site-layout--width-narrow .public-site-layout__content{max-width:850px;margin-inline:auto}
.public-site-layout--width-wide .public-site-layout__content{max-width:1280px;margin-inline:auto}
.public-site-layout--width-full .public-site-layout__content{max-width:none}
.public-site-layout--density-compact .public-site-layout__body{gap:1rem}
.public-site-layout--density-spacious .public-site-layout__body{gap:3rem}
.public-site-layout__sidebar{flex:0 0 13rem;padding-block:2rem}
.public-site-layout__sidebar--narrow{flex-basis:10rem}.public-site-layout__sidebar--wide{flex-basis:18rem}
.public-site-layout__sidebar nav,.public-site-layout__sidebar section{display:grid;align-content:start;gap:.6rem}
.public-site-layout__sidebar section+section{margin-top:1.5rem}
.public-site-layout__sidebar h2,.public-site-layout__footer-columns h2{font-size:.9rem;margin:0 0 .25rem}
.public-site-layout__sidebar a,.public-site-layout__footer-columns a{padding:.25rem 0;text-decoration:none}
.public-site-layout__sidebar a:hover,.public-site-layout__footer-columns a:hover{text-decoration:underline}
.public-site-layout__locale{min-height:2.5rem;padding:.5rem .85rem;border:1px solid var(--arna-public-border-strong);border-radius:999px;background:transparent;color:inherit;font:inherit;cursor:pointer}
.public-site-layout__locale:focus-visible{outline:3px solid var(--arna-public-action);outline-offset:3px}
.public-site-layout__footer-columns{display:grid;grid-template-columns:repeat(auto-fit,minmax(9rem,1fr));gap:1.5rem;flex:1}
.public-site-layout__footer-columns section{display:grid;align-content:start;gap:.35rem}
.public-site-layout__footer-contact{align-self:center}
@media(max-width:760px){.public-site-layout__nav{align-items:flex-start;flex-direction:column}.public-site-layout__links{justify-content:flex-start}.public-site-layout__body,.public-site-layout__body--sidebar-end{display:flex;flex-direction:column;gap:0}.public-site-layout__sidebar{flex-basis:auto;padding-block:1rem;border-bottom:1px solid var(--arna-public-border-subtle)}.public-site-layout__sidebar nav{display:flex;flex-wrap:wrap;gap:1rem}.public-site-layout__sidebar section{display:flex;flex-wrap:wrap;gap:.65rem}.public-site-layout__sidebar section+section{margin-top:0}}
@media(forced-colors:active){.public-site-layout{background:Canvas;color:CanvasText}.public-site-layout__header,.public-site-layout__footer{border-color:CanvasText}.public-site-layout a{color:LinkText}.public-site-layout a:focus-visible,.public-site-layout__content:focus-visible{outline-color:Highlight}.public-site-layout__skip-link,.public-site-layout__skip-link:focus{color:HighlightText;background:Highlight;border-color:Highlight}}
</style>
