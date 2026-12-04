<script setup lang="ts">
import { resolveCorporateMediaUrl, type CorporateLocale, type CorporateSiteSection } from '@/features/public-site/api';
import CorporateMediaAsset from './CorporateMediaAsset.vue';

const props = defineProps<{ sections: readonly CorporateSiteSection[]; locale: CorporateLocale; pageTitle?: string }>();
function isVisibleSection(section: CorporateSiteSection): boolean {
  const type = section.type.toLowerCase();
  const requiredCommunitySection = ['community_responsibility', 'community-responsibility', 'responsibility'].includes(type);
  return requiredCommunitySection || section.content.visible !== false;
}
type LocalizedBlock = { eyebrow?: string; title?: string; accent?: string; body?: string; intro?: string; note?: string; image_url?: string; image_alt?: string; media_url?: string; media_mime?: string; media_caption?: string; cta_label?: string; cta_url?: string; items?: Array<Record<string, unknown>>; projects?: Array<Record<string, unknown>>; [key: string]: unknown };
function content(section: CorporateSiteSection): LocalizedBlock {
  const value = section.content[props.locale];
  return value && typeof value === 'object' && !Array.isArray(value) ? value as LocalizedBlock : {};
}
function text(value: unknown): string { return typeof value === 'string' ? value : ''; }
function safeHref(value: unknown): string {
  return resolveCorporateMediaUrl(value);
}
function external(value: unknown): boolean { return safeHref(value).toLowerCase().startsWith('https://'); }
function items(section: CorporateSiteSection): Array<Record<string, unknown>> {
  const value = content(section).items;
  const cards = Array.isArray(value) ? value.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object' && !Array.isArray(item)) : [];
  const projects = Array.isArray(content(section).projects)
    ? content(section).projects!.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object' && !Array.isArray(item) && item.public_approved === true)
    : [];
  return [...cards, ...projects];
}
function sectionId(section: CorporateSiteSection, index: number): string { return text(section.id).trim() || `content-section-${index + 1}`; }
function isHero(type: string): boolean { return ['hero', 'banner'].includes(type.toLowerCase()); }
function isResponsibility(type: string): boolean { return ['community_responsibility', 'community-responsibility', 'responsibility'].includes(type.toLowerCase()); }
function isDivider(type: string): boolean { return ['divider', 'separator'].includes(type.toLowerCase()); }
function isCallToAction(type: string): boolean { return ['call_to_action', 'call-to-action', 'cta'].includes(type.toLowerCase()); }
</script>

<template>
  <div class="corporate-content-renderer" data-testid="corporate-content-renderer">
    <section v-for="(section, index) in sections.filter(isVisibleSection)" :id="sectionId(section, index)" :key="section.id || index"
      class="corporate-content-block" :class="{ 'corporate-content-block--hero': isHero(section.type), 'corporate-content-block--responsibility': isResponsibility(section.type), 'corporate-content-block--divider': isDivider(section.type) }">
      <hr v-if="isDivider(section.type)" class="corporate-content-block__divider">
      <template v-else>
        <p v-if="text(content(section).eyebrow)" class="corporate-content-block__eyebrow">{{ content(section).eyebrow }}</p>
        <h2 v-if="text(content(section).title) || (index === 0 && props.pageTitle)" :id="`${sectionId(section, index)}-title`">
          {{ text(content(section).title) || props.pageTitle }}<span v-if="text(content(section).accent)">{{ content(section).accent }}</span>
        </h2>
        <p v-if="text(content(section).intro) || text(content(section).body)" class="corporate-content-block__copy">{{ text(content(section).intro) || text(content(section).body) }}</p>
        <figure v-if="safeHref(content(section).image_url)" class="corporate-content-block__figure">
          <img :src="safeHref(content(section).image_url)" :alt="text(content(section).image_alt) || text(content(section).title)" loading="lazy">
        </figure>
        <CorporateMediaAsset
          v-if="safeHref(content(section).media_url)"
          :url="safeHref(content(section).media_url)"
          :mime="text(content(section).media_mime)"
          :alt="text(content(section).media_caption) || text(content(section).title)"
          :caption="text(content(section).media_caption)"
          :locale="props.locale"
        />
        <div v-if="items(section).length" class="corporate-content-block__grid">
          <article v-for="(item, itemIndex) in items(section)" :key="text(item.id) || itemIndex" class="corporate-content-block__card">
            <img v-if="safeHref(item.image_url)" :src="safeHref(item.image_url)" :alt="text(item.image_alt) || text(item.title)" loading="lazy">
            <CorporateMediaAsset v-if="safeHref(item.media_url)" :url="safeHref(item.media_url)" :mime="text(item.media_mime)" :alt="text(item.media_caption) || text(item.title)" :caption="text(item.media_caption)" :locale="props.locale" />
            <p v-if="text(item.label)" class="corporate-content-block__eyebrow">{{ item.label }}</p>
            <strong v-if="text(item.value)" class="corporate-content-block__value">{{ item.value }}</strong>
            <h3 v-if="text(item.title)">{{ item.title }}</h3>
            <p v-if="text(item.body) || text(item.description) || text(item.summary)">{{ text(item.body) || text(item.description) || text(item.summary) }}</p>
            <p v-if="text(item.partner)"><strong>{{ props.locale === 'am' ? 'አጋር' : 'Partner' }}:</strong> {{ item.partner }}</p>
            <p v-if="text(item.budget)"><strong>{{ props.locale === 'am' ? 'በጀት' : 'Budget' }}:</strong> {{ item.budget }}</p>
            <p v-if="text(item.outcome)"><strong>{{ props.locale === 'am' ? 'ውጤት' : 'Outcome' }}:</strong> {{ item.outcome }}</p>
            <span v-if="text(item.status)" class="corporate-content-block__status">{{ item.status }}</span>
            <a v-if="safeHref(item.url)" :href="safeHref(item.url)" :target="external(item.url) ? '_blank' : undefined" :rel="external(item.url) ? 'noopener noreferrer' : undefined">{{ props.locale === 'am' ? 'ተጨማሪ ይወቁ' : 'Learn more' }}</a>
          </article>
        </div>
        <p v-if="text(content(section).note)" class="corporate-content-block__note">{{ content(section).note }}</p>
        <a v-if="safeHref(content(section).cta_url) && text(content(section).cta_label)" class="corporate-content-block__cta" :href="safeHref(content(section).cta_url)">{{ content(section).cta_label }}</a>
        <a v-else-if="isCallToAction(section.type) && safeHref(content(section).url) && text(content(section).label)" class="corporate-content-block__cta" :href="safeHref(content(section).url)">{{ content(section).label }}</a>
      </template>
    </section>
  </div>
</template>

<style scoped>
.corporate-content-renderer { display: grid; gap: clamp(1.5rem, 4vw, 3.5rem); }
.corporate-content-block { min-width: 0; }
.corporate-content-block--hero { padding: clamp(2rem, 7vw, 6rem) clamp(1.25rem, 5vw, 4rem); color: var(--arna-public-surface); background: linear-gradient(135deg, var(--arna-public-brand-anchor), var(--arna-public-action)); border-radius: var(--arna-radius-lg); }
.corporate-content-block--hero h2 span { color: inherit; }
.corporate-content-block--hero .corporate-content-block__eyebrow { color: inherit; opacity: .88; }
.corporate-content-block--responsibility { padding: clamp(1.5rem, 4vw, 3rem); background: var(--arna-public-surface-soft); border-radius: var(--arna-radius-lg); }
.corporate-content-block h2 { max-width: 22ch; margin: 0 0 .75rem; font-size: clamp(1.8rem, 4vw, 3.25rem); line-height: 1.12; }
.corporate-content-block h2 span { display: block; color: var(--arna-public-text-secondary); }
.corporate-content-block__eyebrow { color: var(--arna-public-text-secondary); font-size: .85rem; font-weight: 700; letter-spacing: .06em; }
.corporate-content-block__copy, .corporate-content-block__note { max-width: 76ch; line-height: 1.75; }
.corporate-content-block__figure { margin: 1.25rem 0; }
.corporate-content-block__figure img, .corporate-content-block__card img { display: block; max-width: 100%; height: auto; border-radius: .75rem; }
.corporate-content-block__figure img { max-height: 34rem; width: 100%; object-fit: cover; }
.corporate-content-block__grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr)); gap: 1rem; margin-block: 1.25rem; }
.corporate-content-block__card { min-width: 0; padding: 1.25rem; border: 1px solid var(--arna-public-border-subtle); border-radius: .75rem; }
.corporate-content-block__card h3 { margin-block: .65rem; }
.corporate-content-block__value { display: block; font-size: 1.5rem; }
.corporate-content-block__status { display: inline-block; margin-block: .5rem; }
.corporate-content-block__cta { display: inline-flex; align-items: center; min-height: 2.75rem; padding: .65rem 1rem; border: 1px solid var(--arna-public-border-strong); border-radius: .5rem; text-decoration: none; }
.corporate-content-block__divider { border: 0; border-top: 1px solid var(--arna-public-border-subtle); }
</style>
