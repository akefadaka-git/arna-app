<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import PublicSiteHeader from '@/layouts/PublicSiteHeader.vue';
import ShellFrame from '@/layouts/shared/ShellFrame.vue';
import ShellBodyFrame from '@/layouts/shared/ShellBodyFrame.vue';
import ShellMainFrame from '@/layouts/shared/ShellMainFrame.vue';
import PublicSiteSidebar from '@/layouts/PublicSiteSidebar.vue';
import PublicSiteFooter from '@/layouts/PublicSiteFooter.vue';
import PublicSitePageComponents from '@/layouts/PublicSitePageComponents.vue';
import { fetchPublishedPublicLayout, type PublicLayoutConfig } from '@/features/public-site/api';

const route = useRoute();
const props = withDefaults(defineProps<{ locale?: 'am' | 'en'; corporate?: boolean; localeControl?: boolean }>(), {
  corporate: false,
  localeControl: false,
});
const emit = defineEmits<{ (event: 'switch-locale'): void }>();
const locale = computed(() => props.locale ?? (route.query.locale === 'en' ? 'en' : 'am'));
const layoutConfig = ref<PublicLayoutConfig | null>(null);
const visibleSidebarGroups = computed(() => (layoutConfig.value?.sidebar.groups ?? []).map((group) => ({
  ...group,
  links: group.links.filter((item) => item.visible !== false),
})));
const pageComponents = computed(() => {
  const config = layoutConfig.value;
  if (!config) return [];
  const assignedTemplate = config.page_template_assignments?.[route.path];
  const ids = assignedTemplate
    ? config.template_library?.[assignedTemplate] ?? []
    : config.page_templates[route.path] ?? [];
  return ids.flatMap((id) => {
    const component = config.components.find((item) => item.id === id);
    return component && component.visible !== false ? [component] : [];
  });
});
const headerSticky = false;
const showLocaleSwitcher = computed(() => layoutConfig.value?.header.show_locale_switcher !== false);
const showBrand = computed(() => layoutConfig.value?.header.show_brand !== false);
const sidebarEnabled = computed(() => layoutConfig.value?.sidebar.enabled === true && visibleSidebarGroups.value.length > 0);
const widthClass = computed(() => `public-site-layout--width-${layoutConfig.value?.theme.content_width ?? 'wide'}`);
const densityClass = computed(() => `public-site-layout--density-${layoutConfig.value?.theme.density ?? 'comfortable'}`);
const radiusClass = computed(() => `public-site-layout--radius-${layoutConfig.value?.theme.radius ?? 'medium'}`);

let layoutRequestVersion = 0;

async function loadLayout(): Promise<void> {
  const requestVersion = ++layoutRequestVersion;
  try {
    const published = await fetchPublishedPublicLayout(locale.value);
    if (requestVersion !== layoutRequestVersion) return;
    layoutConfig.value = published?.config ?? null;
  } catch {
    // A missing/unavailable layout service deliberately falls back to the accessible built-in shell.
    if (requestVersion === layoutRequestVersion) layoutConfig.value = null;
  }
}

onMounted(() => void loadLayout());
watch(locale, () => void loadLayout());
</script>

<template>
  <ShellFrame class="public-site-layout" data-testid="public-site-layout" :lang="locale" :class="[widthClass, densityClass, radiusClass]">
    <a class="public-site-layout__skip-link" href="#public-site-main">
      {{ locale === 'am' ? 'ወደ ዋናው ይዘት ዝለል' : 'Skip to main content' }}
    </a>
    <PublicSiteHeader
      :locale="locale"
      :corporate="props.corporate"
      :locale-control="props.localeControl"
      :sticky="headerSticky"
      :show-locale-switcher="showLocaleSwitcher"
      :show-brand="showBrand"
      :navigation="layoutConfig?.header.navigation ?? []"
      @switch-locale="emit('switch-locale')"
    >
      <template v-if="$slots.navigation" #navigation>
        <slot name="navigation" />
      </template>
    </PublicSiteHeader>
    <ShellBodyFrame class="public-site-layout__body" :sidebar-position="layoutConfig?.sidebar.position === 'end' ? 'end' : 'start'">
      <template #sidebar>
        <PublicSiteSidebar
        :locale="locale"
        :enabled="sidebarEnabled"
        :position="layoutConfig?.sidebar.position ?? 'start'"
        :width="layoutConfig?.sidebar.width ?? 'normal'"
        :groups="visibleSidebarGroups"
        />
      </template>
      <ShellMainFrame id="public-site-main" class="public-site-layout__content" test-id="public-site-main">
        <slot />
        <PublicSitePageComponents :components="pageComponents" :locale="locale" />
      </ShellMainFrame>
    </ShellBodyFrame>
    <PublicSiteFooter
      :locale="locale"
      :columns="layoutConfig?.footer.columns ?? []"
      :copyright="layoutConfig?.footer.copyright ?? {}"
      :social-links="layoutConfig?.footer.social_links ?? []"
      :show-social="layoutConfig?.footer.show_social === true"
    />
  </ShellFrame>
</template>

<style scoped>
.public-site-layout{min-height:100vh;min-height:100dvh;display:flex;flex-direction:column;color:var(--arna-public-text-primary);background:var(--arna-public-page-surface)}
.public-site-layout__skip-link{position:absolute;z-index:1000;inset-block-start:.5rem;inset-inline-start:.5rem;padding:.65rem .9rem;color:var(--arna-public-text-primary);background:var(--arna-public-page-surface);border:2px solid currentColor;border-radius:var(--arna-radius-sm);transform:translateY(calc(-100% - 1rem))}
.public-site-layout__skip-link:focus{transform:translateY(0)}
.public-site-layout a{color:var(--arna-public-text-primary);text-underline-offset:.2em}
.public-site-layout a:focus-visible,.public-site-layout__content:focus-visible{outline:3px solid var(--arna-public-action);outline-offset:3px}
.public-site-layout__body{display:flex;align-items:stretch;gap:clamp(1rem,3vw,2.5rem);flex:1;min-width:0;padding-inline:clamp(1rem,4vw,3rem)}
.public-site-layout__body--sidebar-end{flex-direction:row-reverse}
.public-site-layout__content{flex:1;min-width:0}
.public-site-layout--radius-small{--public-layout-radius:.25rem}.public-site-layout--radius-medium{--public-layout-radius:var(--arna-radius-md)}.public-site-layout--radius-large{--public-layout-radius:1.25rem}
.public-site-layout--width-narrow .public-site-layout__content{max-width:850px;margin-inline:auto}
.public-site-layout--width-wide .public-site-layout__content{max-width:1280px;margin-inline:auto}
.public-site-layout--width-full .public-site-layout__content{max-width:none}
.public-site-layout--density-compact .public-site-layout__body{gap:1rem}
.public-site-layout--density-spacious .public-site-layout__body{gap:3rem}
@media(max-width:760px){.public-site-layout__body,.public-site-layout__body--sidebar-end{display:flex;flex-direction:column;gap:0}}
@media(forced-colors:active){.public-site-layout{background:Canvas;color:CanvasText}.public-site-layout a{color:LinkText}.public-site-layout a:focus-visible,.public-site-layout__content:focus-visible{outline-color:Highlight}.public-site-layout__skip-link,.public-site-layout__skip-link:focus{color:HighlightText;background:Highlight;border-color:Highlight}}
</style>