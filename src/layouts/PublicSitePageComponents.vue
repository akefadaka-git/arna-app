<script setup lang="ts">
import { RouterLink, useRoute } from 'vue-router';
import CorporateMediaAsset from '@/public-site/components/CorporateMediaAsset.vue';
import { resolveCorporateMediaUrl, type CorporateLocale, type PublicLayoutConfig } from '@/features/public-site/api';

const props = defineProps<{
  components: readonly PublicLayoutConfig['components'][number][];
  locale: CorporateLocale;
}>();
const route = useRoute();
function componentContent(component: PublicLayoutConfig['components'][number]): Record<string, unknown> {
  const value = component.content?.[props.locale];
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
function componentUrl(value: unknown): string {
  return resolveCorporateMediaUrl(value);
}
function isInternal(href: string): boolean {
  return href.startsWith('/') && !href.startsWith('//');
}
</script>

<template>
  <div v-if="components.length" class="public-site-layout__page-components" :data-route="route.path" data-testid="public-site-page-components">
    <section v-for="component in components" :key="component.id" class="public-site-layout__page-component" :data-component-type="component.type">
      <hr v-if="component.type === 'divider'">
      <div v-else-if="component.type === 'spacer'" aria-hidden="true" class="public-site-layout__component-spacer"></div>
      <blockquote v-else-if="component.type === 'quote'">
        <p v-if="componentContent(component).body">{{ componentContent(component).body }}</p>
        <cite v-if="componentContent(component).title">{{ componentContent(component).title }}</cite>
      </blockquote>
      <aside v-else-if="component.type === 'notice'" class="public-site-layout__component-notice" role="note">
        <h2 v-if="componentContent(component).title">{{ componentContent(component).title }}</h2>
        <p v-if="componentContent(component).body">{{ componentContent(component).body }}</p>
      </aside>
      <template v-else>
        <img v-if="component.type === 'image' && componentUrl(componentContent(component).image_url)" :src="componentUrl(componentContent(component).image_url)" :alt="String(componentContent(component).image_alt || '')" loading="lazy">
        <CorporateMediaAsset v-if="component.type === 'image' && componentUrl(componentContent(component).media_url)" :url="componentUrl(componentContent(component).media_url)" :mime="String(componentContent(component).media_mime || '')" :alt="String(componentContent(component).media_caption || componentContent(component).title || '')" :caption="String(componentContent(component).media_caption || '')" :locale="locale" />
        <h2 v-if="componentContent(component).title">{{ componentContent(component).title }}</h2>
        <p v-if="componentContent(component).body">{{ componentContent(component).body }}</p>
        <RouterLink v-if="componentContent(component).cta_label && componentUrl(componentContent(component).cta_url) && isInternal(componentUrl(componentContent(component).cta_url))" :to="componentUrl(componentContent(component).cta_url)">{{ componentContent(component).cta_label }}</RouterLink>
        <a v-else-if="componentContent(component).cta_label && componentUrl(componentContent(component).cta_url)" :href="componentUrl(componentContent(component).cta_url)" target="_blank" rel="noopener noreferrer">{{ componentContent(component).cta_label }}</a>
      </template>
    </section>
  </div>
</template>

<style scoped>
.public-site-layout__page-components{display:grid;gap:1.25rem;padding-block:1.5rem}
.public-site-layout__page-component{display:grid;gap:.65rem;padding:clamp(1rem,3vw,2rem);border:1px solid var(--arna-public-border-subtle);border-radius:var(--public-layout-radius,var(--arna-radius-md));background:var(--arna-public-surface)}
.public-site-layout__page-component h2,.public-site-layout__page-component p{margin:0}
.public-site-layout__page-component img{max-width:100%;height:auto;border-radius:var(--arna-radius-md)}
</style>