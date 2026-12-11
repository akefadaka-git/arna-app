<script setup lang="ts">
import { resolveCorporateMediaUrl, type CorporateLocale, type CorporateSiteSection } from '@/features/public-site/api';
import CorporateMediaAsset from './CorporateMediaAsset.vue';
import CorporateAbstractArtwork from './CorporateAbstractArtwork.vue';
import CorporateActionButton from './CorporateActionButton.vue';
import CorporateFeatureCard from './CorporateFeatureCard.vue';
import CorporateMapWidget from './CorporateMapWidget.vue';
import CorporateMetricGrid from './CorporateMetricGrid.vue';
import CorporateSectionHeading from './CorporateSectionHeading.vue';

const props = defineProps<{ sections: readonly CorporateSiteSection[]; locale: CorporateLocale; pageTitle?: string }>();
function isVisibleSection(section: CorporateSiteSection): boolean {
  const type = section.type.toLowerCase();
  const requiredCommunitySection = ['community_responsibility', 'community-responsibility', 'responsibility'].includes(type);
  return requiredCommunitySection || section.content.visible !== false;
}
type LocalizedBlock = {
  eyebrow?: string; title?: string; accent?: string; body?: string; intro?: string; note?: string;
  image_url?: string; image_alt?: string; media_url?: string; media_mime?: string; media_caption?: string;
  cta_label?: string; cta_url?: string; url?: string; label?: string; items?: Array<Record<string, unknown>>;
  projects?: Array<Record<string, unknown>>; latitude?: number | string; longitude?: number | string;
  [key: string]: unknown;
};
function content(section: CorporateSiteSection): LocalizedBlock {
  const value = section.content[props.locale];
  return value && typeof value === 'object' && !Array.isArray(value) ? value as LocalizedBlock : {};
}
function text(value: unknown): string { return typeof value === 'string' || typeof value === 'number' ? String(value) : ''; }
function safeHref(value: unknown): string { return resolveCorporateMediaUrl(value); }
function items(section: CorporateSiteSection): Array<Record<string, unknown>> {
  const value = content(section).items;
  const cards = Array.isArray(value)
    ? value.filter((item): item is Record<string, unknown> =>
      Boolean(item) && typeof item === 'object' && !Array.isArray(item) &&
      ['title', 'body', 'description', 'summary', 'image_url', 'value', 'url', 'location', 'latitude', 'longitude', 'lat', 'lng', 'lon', 'date', 'partner', 'budget', 'outcome'].some((key) => text(item[key]).trim() !== '')
    )
    : [];
  const projects = Array.isArray(content(section).projects)
    ? content(section).projects!.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object' && !Array.isArray(item) && item.public_approved === true && ['title', 'body', 'description', 'summary', 'image_url', 'value', 'url', 'location'].some((key) => text(item[key]).trim() !== ''))
    : [];
  return [...cards, ...projects];
}
function cardDetails(item: Record<string, unknown>): string[] {
  const labels = props.locale === 'am'
    ? [['partner', 'አጋር'], ['budget', 'በጀት'], ['outcome', 'ውጤት'], ['date', 'ቀን'], ['location', 'ቦታ']]
    : [['partner', 'Partner'], ['budget', 'Budget'], ['outcome', 'Outcome'], ['date', 'Date'], ['location', 'Location']];
  return labels.flatMap(([key, label]) => text(item[key]) ? [`${label}: ${text(item[key])}`] : []);
}
function sectionId(section: CorporateSiteSection, index: number): string { return text(section.id).trim() || `content-section-${index + 1}`; }
function isHero(type: string): boolean { return ['hero', 'banner'].includes(type.toLowerCase()); }
function isResponsibility(type: string): boolean { return ['community_responsibility', 'community-responsibility', 'responsibility'].includes(type.toLowerCase()); }
function isDivider(type: string): boolean { return ['divider', 'separator'].includes(type.toLowerCase()); }
function isCallToAction(type: string): boolean { return ['call_to_action', 'call-to-action', 'cta'].includes(type.toLowerCase()); }
function isMetricGrid(type: string): boolean { return ['metric_grid', 'metrics', 'statistics', 'stats'].includes(type.toLowerCase()); }
function isMap(type: string): boolean { return ['map', 'location_map', 'locations'].includes(type.toLowerCase()); }
function isFeatureGrid(type: string): boolean { return ['feature_grid', 'business_areas', 'gallery', 'timeline'].includes(type.toLowerCase()); }
</script>

<template>
  <div class="corporate-content-renderer" data-testid="corporate-content-renderer">
    <section
      v-for="(section, index) in sections.filter(isVisibleSection)"
      :id="sectionId(section, index)"
      :key="section.id || index"
      class="corporate-content-block"
      :class="{
        'corporate-content-block--hero': isHero(section.type),
        'corporate-content-block--responsibility': isResponsibility(section.type),
        'corporate-content-block--divider': isDivider(section.type),
        'corporate-content-block--feature-grid': isFeatureGrid(section.type),
      }"
    >
      <hr v-if="isDivider(section.type)" class="corporate-content-block__divider">
      <template v-else>
        <CorporateAbstractArtwork v-if="isHero(section.type)" />
        <div class="corporate-content-block__inner">
          <CorporateSectionHeading
            v-if="!isMap(section.type) && (text(content(section).title) || (index === 0 && props.pageTitle))"
            :eyebrow="text(content(section).eyebrow)"
            :title="text(content(section).title) || props.pageTitle || ''"
            :title-id="`${sectionId(section, index)}-title`"
            :accent="text(content(section).accent)"
            :description="text(content(section).intro) || text(content(section).body)"
          />
          <p v-else-if="!isMap(section.type) && (text(content(section).intro) || text(content(section).body))" class="corporate-content-block__copy">
            {{ text(content(section).intro) || text(content(section).body) }}
          </p>
          <figure v-if="safeHref(content(section).image_url)" class="corporate-content-block__figure">
            <img :src="safeHref(content(section).image_url)" :alt="text(content(section).image_alt) || text(content(section).title)" loading="lazy" decoding="async">
          </figure>
          <CorporateMediaAsset
            v-if="safeHref(content(section).media_url)"
            :url="safeHref(content(section).media_url)"
            :mime="text(content(section).media_mime)"
            :alt="text(content(section).media_caption) || text(content(section).title)"
            :caption="text(content(section).media_caption)"
            :locale="props.locale"
          />
          <CorporateMetricGrid v-if="isMetricGrid(section.type)" :items="items(section)" :locale="props.locale" />
          <CorporateMapWidget
            v-else-if="isMap(section.type)"
            :items="items(section)"
            :locale="props.locale"
            :title="text(content(section).title)"
            :description="text(content(section).intro) || text(content(section).body)"
          />
          <div v-else-if="items(section).length" class="corporate-content-block__grid">
            <CorporateFeatureCard
              v-for="(item, itemIndex) in items(section)"
              :key="text(item.id) || itemIndex"
              :index="itemIndex"
              :eyebrow="text(item.label)"
              :title="text(item.title) || (props.locale === 'am' ? 'ዝርዝር' : 'Details')"
              :description="text(item.body) || text(item.description) || text(item.summary)"
              :value="text(item.value)"
              :image-url="text(item.image_url)"
              :image-alt="text(item.image_alt) || text(item.title)"
              :href="safeHref(item.url)"
              :cta-label="safeHref(item.url) ? (props.locale === 'am' ? 'ተጨማሪ ይወቁ' : 'Learn more') : ''"
              :details="cardDetails(item)"
              :status="text(item.status)"
            />
          </div>
          <p v-if="text(content(section).note)" class="corporate-content-block__note">{{ content(section).note }}</p>
          <CorporateActionButton
            v-if="safeHref(content(section).cta_url) && text(content(section).cta_label)"
            :href="safeHref(content(section).cta_url)"
            :label="text(content(section).cta_label)"
          />
          <CorporateActionButton
            v-else-if="isCallToAction(section.type) && safeHref(content(section).url) && text(content(section).label)"
            :href="safeHref(content(section).url)"
            :label="text(content(section).label)"
          />
        </div>
      </template>
    </section>
  </div>
</template>

<style scoped>
.corporate-content-renderer{display:grid;gap:clamp(1.5rem,4vw,3.5rem)}
.corporate-content-block{position:relative;min-width:0;overflow:hidden}
.corporate-content-block__inner{position:relative;z-index:1}
.corporate-content-block--hero{isolation:isolate;min-height:clamp(24rem,52vw,37rem);display:flex;align-items:center;padding:clamp(2rem,7vw,6rem) clamp(1.25rem,5vw,4rem);color:#fff;background:radial-gradient(circle at 78% 48%,color-mix(in srgb,var(--arna-public-accent) 30%,transparent),transparent 32%),linear-gradient(120deg,var(--arna-public-brand-anchor) 0%,color-mix(in srgb,var(--arna-public-brand-anchor) 82%,white) 58%,color-mix(in srgb,var(--arna-public-brand-anchor) 68%,var(--arna-public-action)) 100%);border:1px solid rgb(255 255 255 / 10%);border-radius:1.5rem;box-shadow:0 24px 70px rgb(16 42 60 / 16%)}
.corporate-content-block--hero .corporate-section-heading{max-width:44rem}
.corporate-content-block--hero :deep(.corporate-section-heading__eyebrow){color:var(--arna-public-accent)}
.corporate-content-block--hero :deep(.corporate-section-heading h2){max-width:16ch;font-size:clamp(2.5rem,6vw,5.25rem);color:#fff}
.corporate-content-block--hero :deep(.corporate-section-heading h2 span){color:var(--arna-public-accent)}
.corporate-content-block--hero :deep(.corporate-section-heading__description){max-width:58ch;color:rgb(255 255 255 / 82%);font-size:clamp(1.05rem,1.6vw,1.25rem)}
.corporate-content-block--responsibility{padding:clamp(1.5rem,4vw,3rem);background:linear-gradient(145deg,var(--arna-public-surface-soft),var(--arna-public-surface));border:1px solid var(--arna-public-border-subtle);border-radius:1.4rem}
.corporate-content-block--feature-grid{padding-block:clamp(.5rem,2vw,1.5rem)}
.corporate-content-block__copy,.corporate-content-block__note{max-width:76ch;line-height:1.75}
.corporate-content-block__figure{margin:1.25rem 0}
.corporate-content-block__figure img{display:block;width:100%;max-height:34rem;object-fit:cover;border-radius:1rem}
.corporate-content-block__grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,17rem),1fr));gap:1.1rem;margin-block:1.5rem}
.corporate-content-block__divider{border:0;border-top:1px solid var(--arna-public-border-subtle)}
@media(max-width:760px){.corporate-content-block--hero{min-height:30rem;padding:1.5rem;border-radius:1rem}.corporate-content-block--hero :deep(.corporate-section-heading h2){font-size:clamp(2.1rem,11vw,3.5rem)}}
@media(prefers-reduced-motion:reduce){.corporate-content-block--hero{scroll-behavior:auto}}
</style>
