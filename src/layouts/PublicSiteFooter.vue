<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import AranaCopyright from '@/layouts/shared/AranaCopyright.vue';
import type { CorporateLocale, PublicLayoutLink } from '@/features/public-site/api';
import { resolvePublicNavigationHref } from '@/features/public-site/public-links';

type FooterColumn = {
  readonly id: string;
  readonly title?: Partial<Record<CorporateLocale, string>>;
  readonly links: readonly PublicLayoutLink[];
};
const props = withDefaults(defineProps<{
  locale: CorporateLocale;
  columns?: readonly FooterColumn[];
  copyright?: Partial<Record<CorporateLocale, string>>;
  socialLinks?: readonly PublicLayoutLink[];
  showSocial?: boolean;
  showContact?: boolean;
}>(), {
  columns: () => [],
  copyright: () => ({}),
  socialLinks: () => [],
  showSocial: false,
  showContact: false,
});
function label(value: Partial<Record<CorporateLocale, string>> | undefined): string {
  return value?.[props.locale] || '';
}
function publicHref(item: PublicLayoutLink): string { return resolvePublicNavigationHref(item.href); }
const visibleSocialLinks = computed(() => props.showSocial ? props.socialLinks.filter((item) => item.visible !== false && Boolean(label(item.label)) && /^https:\/\//i.test(publicHref(item))) : []);
function isInternal(href: string): boolean {
  return (href.startsWith('/') && !href.startsWith('//')) || href.startsWith('#');
}
</script>

<template>
  <footer class="public-site-layout__footer" data-testid="public-site-footer">
    <div v-if="columns.length" class="public-site-layout__footer-columns">
      <section v-for="column in columns" :key="column.id">
        <h2 v-if="label(column.title)">{{ label(column.title) }}</h2>
        <template v-for="item in column.links.filter((entry) => entry.visible !== false && Boolean(label(entry.label)) && Boolean(publicHref(entry)))" :key="item.id">
          <RouterLink v-if="isInternal(publicHref(item))" :to="publicHref(item)">{{ label(item.label) }}</RouterLink>
          <a v-else :href="publicHref(item)" target="_blank" rel="noopener noreferrer">{{ label(item.label) }}</a>
        </template>
      </section>
    </div>
    <nav v-if="visibleSocialLinks.length" class="public-site-layout__social" :aria-label="locale === 'am' ? 'ማኅበራዊ ሚዲያ' : 'Social media links'">
      <a v-for="item in visibleSocialLinks" :key="item.id" :href="publicHref(item)" target="_blank" rel="noopener noreferrer" :aria-label="label(item.label)">{{ label(item.label) }}</a>
    </nav>
    <RouterLink v-if="showContact" class="public-site-layout__footer-contact" :to="locale === 'am' ? '/am/ያግኙን' : '/en/contact'">{{ locale === 'am' ? 'ያግኙን' : 'Contact' }}</RouterLink>
    <nav :aria-label="locale === 'am' ? 'የግርጌ አሰሳ' : 'Footer navigation'">
      <RouterLink to="/legal">{{ locale === 'am' ? 'ሕጋዊ መረጃ' : 'Legal information' }}</RouterLink>
      <span aria-hidden="true">·</span>
      <RouterLink to="/verify">{{ locale === 'am' ? 'ሰነድ ማረጋገጫ' : 'Document verification' }}</RouterLink>
    </nav>
    <AranaCopyright class="public-site-layout__copyright" :locale="locale" :override="label(copyright)" />
  </footer>
</template>

<style scoped>
.public-site-layout__footer{width:100%;margin-top:auto;border-color:var(--arna-public-border-subtle);border-style:solid;border-width:1px 0 0;padding:var(--arna-space-4) clamp(1rem,4vw,3rem);display:flex;justify-content:space-between;align-items:flex-start;gap:1rem;flex-wrap:wrap}
.public-site-layout__footer nav{display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap}
.public-site-layout__footer nav:not(.public-site-layout__social) a{display:inline-flex;align-items:center;min-height:2rem;padding:.3rem .45rem;line-height:1.25}
.public-site-layout__social{display:flex;align-items:center;gap:.5rem;flex-wrap:wrap}.public-site-layout__social a{display:inline-flex;align-items:center;min-height:2.4rem;padding:.5rem .8rem;border:1px solid var(--arna-public-border-subtle);border-radius:999px;text-decoration:none;font-size:.85rem;font-weight:700}.public-site-layout__social a:hover{background:var(--arna-public-surface)}
.public-site-layout__footer-columns{display:grid;grid-template-columns:repeat(auto-fit,minmax(9rem,1fr));gap:1.5rem;flex:1}
.public-site-layout__footer-columns section{display:grid;align-content:start;gap:.35rem}
.public-site-layout__footer-columns h2{font-size:.9rem;margin:0 0 .25rem}
.public-site-layout__footer-columns a{padding:.25rem 0;text-decoration:none;color:var(--arna-public-text-primary)}
.public-site-layout__footer-columns a:hover{text-decoration:underline}
.public-site-layout__footer-contact{align-self:center}
.public-site-layout__footer a{color:var(--arna-public-text-primary);text-underline-offset:.2em}
.public-site-layout__footer a:focus-visible{outline:3px solid var(--arna-public-action);outline-offset:3px}
@media(forced-colors:active){.public-site-layout__footer{border-color:CanvasText}.public-site-layout__footer a{color:LinkText}.public-site-layout__footer a:focus-visible{outline-color:Highlight}}
</style>