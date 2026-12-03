<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { api } from '@/core/api/client';
import { composeDocumentTitle } from '@/core/document-title';
import PublicSiteLayout from '@/layouts/PublicSiteLayout.vue';
import CorporateContentRenderer from '@/public-site/components/CorporateContentRenderer.vue';
import CorporateEntryFeed from '@/public-site/components/CorporateEntryFeed.vue';
import CorporateInquiryForm from '@/public-site/components/CorporateInquiryForm.vue';
import CorporateOpportunityForm from '@/public-site/components/CorporateOpportunityForm.vue';
import { fetchCorporateHome, fetchCorporatePages, fetchCorporateEntries, type CorporateLocale, type CorporateSitePage, type CorporateSiteSection, type CorporatePublicEntry } from '@/features/public-site/api';

type SectionContent = {
  eyebrow?: string;
  title?: string;
  accent?: string;
  body?: string;
  intro?: string;
  note?: string;
  image_url?: string;
  image_alt?: string;
  cta_label?: string;
  cta_url?: string;
  items?: Array<{ title?: string; body?: string; description?: string; image_url?: string; image_alt?: string; label?: string; value?: string; status?: string; url?: string }>;
  projects?: Array<{ public_id?: string; title?: string; summary?: string; body?: string; approval_status?: string; evidence_reference?: string; public_approved?: boolean; partner?: string; budget?: string; outcome?: string }>;
  [key: string]: unknown;
};

const route = useRoute();
const router = useRouter();
const locale = ref<CorporateLocale>(route.query.locale === 'en' ? 'en' : 'am');
const page = ref<CorporateSitePage | null>(null);
const pages = ref<CorporateSitePage[]>([]);
const loading = ref(true);
const error = ref(false);
type PublishedContributorContent = { id: string; type: string; title: string; body: string; published_at: string | null };
const contributorContent = ref<PublishedContributorContent[]>([]);
const contributorContentFailed = ref(false);
const entryCollections = ref<Record<string, CorporatePublicEntry[]>>({});
const feedFailures = ref<Record<string, boolean>>({});
const feedGroups = computed(() => [
  { type: 'news', title: locale.value === 'am' ? 'ዜና' : 'News', entries: entryCollections.value.news ?? [], failed: feedFailures.value.news ?? false },
  { type: 'announcement', title: locale.value === 'am' ? 'ማስታወቂያዎች' : 'Announcements', entries: entryCollections.value.announcement ?? [], failed: feedFailures.value.announcement ?? false },
  { type: 'publication', title: locale.value === 'am' ? 'ህትመቶች' : 'Publications', entries: entryCollections.value.publication ?? [], failed: feedFailures.value.publication ?? false },
  { type: 'media', title: locale.value === 'am' ? 'ሚዲያ' : 'Media', entries: entryCollections.value.media ?? [], failed: feedFailures.value.media ?? false },
  { type: 'business', title: locale.value === 'am' ? 'የንግድ ክፍሎች' : 'Business areas', entries: entryCollections.value.business ?? [], failed: feedFailures.value.business ?? false },
  { type: 'service', title: locale.value === 'am' ? 'አገልግሎቶች' : 'Services', entries: entryCollections.value.service ?? [], failed: feedFailures.value.service ?? false },
  { type: 'career', title: locale.value === 'am' ? 'የሥራ እድሎች' : 'Careers', entries: entryCollections.value.career ?? [], failed: feedFailures.value.career ?? false },
  { type: 'opportunity', title: locale.value === 'am' ? 'እድሎች' : 'Opportunities', entries: entryCollections.value.opportunity ?? [], failed: feedFailures.value.opportunity ?? false },
  { type: 'marketplace', title: locale.value === 'am' ? 'ገበያ' : 'Marketplace', entries: entryCollections.value.marketplace ?? [], failed: feedFailures.value.marketplace ?? false },
  { type: 'advertisement', title: locale.value === 'am' ? 'ማስታወቂያ' : 'Advertising', entries: entryCollections.value.advertisement ?? [], failed: feedFailures.value.advertisement ?? false },
]);
const communitySection = (section: CorporateSiteSection) =>
  ['community_responsibility', 'community-responsibility', 'responsibility'].includes(section.type.toLowerCase());
const visibleSections = computed(() => (page.value?.sections ?? []).filter((section) =>
  communitySection(section) || section.content.visible !== false
));
const navSections = computed(() => visibleSections.value.filter((section) => {
  const data = section.content[locale.value] as SectionContent | undefined;
  return Boolean(data?.title && section.id);
}));
const sectionData = (section: CorporateSiteSection): SectionContent =>
  (section.content[locale.value] as SectionContent | undefined) ?? {};
const sectionId = (section: CorporateSiteSection, index: number) =>
  section.id || `section-${index + 1}`;

function upsertMeta(key: string, content: string, attribute: 'name' | 'property' = 'name'): void {
  const selector = `meta[${attribute}="${key}"]`;
  let element = document.querySelector<HTMLMetaElement>(selector);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.append(element);
  }
  element.content = content;
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = false;
  document.documentElement.lang = locale.value;
  try {
    const [home, publishedPages] = await Promise.all([
      fetchCorporateHome(locale.value),
      fetchCorporatePages(locale.value),
    ]);
    page.value = home;
    pages.value = publishedPages.filter((item) => item.page_key !== 'home');
    const types = ['news', 'announcement', 'publication', 'media', 'business', 'service', 'career', 'opportunity', 'marketplace', 'advertisement'];
    const results = await Promise.allSettled(types.map((type) => fetchCorporateEntries(type, locale.value)));
    entryCollections.value = Object.fromEntries(types.map((type, index) => [type, results[index].status === 'fulfilled' ? results[index].value : []]));
    feedFailures.value = Object.fromEntries(types.map((type, index) => [type, results[index].status === 'rejected']));
    try {
      const response = await api.get<PublishedContributorContent[]>('/api/public/content', { params: { per_page: 3 } });
      contributorContent.value = response;
      contributorContentFailed.value = false;
    } catch {
      contributorContent.value = [];
      contributorContentFailed.value = true;
    }
    if (home?.seo?.title) document.title = composeDocumentTitle(home.seo.title);
    else document.title = composeDocumentTitle(home?.title ?? (locale.value === 'am' ? 'የድርጅት ድረ-ገጽ' : 'Official Website'));
    let description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!description) {
      description = document.createElement('meta');
      description.name = 'description';
      document.head.append(description);
    }
    description.content = home?.seo?.description || home?.summary || '';
    if (home?.seo?.robots) upsertMeta('robots', home.seo.robots);
    if (home?.seo?.title) {
      upsertMeta('og:title', document.title, 'property');
      upsertMeta('og:site_name', 'ዓርና', 'property');
      upsertMeta('twitter:title', document.title);
    }
    if (home?.seo?.description || home?.summary) {
      const summary = home?.seo?.description || home?.summary || '';
      upsertMeta('og:description', summary, 'property');
      upsertMeta('twitter:description', summary);
    }
    if (home?.seo?.og_image) {
      upsertMeta('og:image', home.seo.og_image, 'property');
      upsertMeta('twitter:card', 'summary_large_image');
    }
    if (home?.seo?.canonical_url) {
      let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.append(canonical); }
      canonical.href = home.seo.canonical_url;
    }
  } catch {
    error.value = true;
    page.value = null;
  } finally {
    loading.value = false;
  }
}
async function switchLocale(): Promise<void> {
  const next = locale.value === 'am' ? 'en' : 'am';
  await router.replace({ query: { ...route.query, locale: next } });
}
onMounted(() => void load());
watch(() => route.query.locale, (value) => {
  locale.value = value === 'en' ? 'en' : 'am';
  void load();
});
</script>

<template>
  <PublicSiteLayout :locale="locale" corporate locale-control @switch-locale="switchLocale">
    <template #navigation>
      <nav v-if="navSections.length || pages.length" class="corporate-home-navigation" :aria-label="locale === 'am' ? 'ዋና አሰሳ' : 'Main navigation'">
        <a v-for="(section, index) in navSections" :key="section.id || index" :href="`#${sectionId(section, index)}`">
          {{ sectionData(section).nav_label || sectionData(section).title }}
        </a>
        <a v-for="item in pages" :key="item.public_id" :href="`/${locale}/${item.slug}`">{{ item.title }}</a>
      </nav>
    </template>
      <div v-if="loading" class="state-panel" role="status">{{ locale === 'am' ? 'ይዘት በመጫን ላይ…' : 'Loading published content…' }}</div>
      <template v-else-if="error">
        <div class="state-panel" role="alert">{{ locale === 'am' ? 'ይዘቱን ማምጣት አልተቻለም። እባክዎ ቆይተው ይሞክሩ።' : 'Published content could not be loaded. Please try again later.' }}</div>
      </template>
      <div v-else-if="!page" class="state-panel" role="status">
        {{ locale === 'am' ? 'ገና የታተመ ዋና ገጽ የለም። ይዘቱ በዓርና አስተዳደር ማዕከል ከተገመገመና ከታተመ በኋላ እዚህ ይታያል።' : 'No corporate homepage has been published yet. Content will appear here after it is reviewed and published in the ዓርና Administration.' }}
      </div>
      <template v-else>
        <p v-if="page.body" class="section-copy">{{ page.body }}</p>
        <CorporateContentRenderer :sections="visibleSections" :locale="locale" :page-title="page.title" />
        <p v-if="!visibleSections.length" class="state-panel">{{ locale === 'am' ? 'የታተሙ የይዘት ክፍሎች የሉም።' : 'No published page sections are available.' }}</p>
        <CorporateEntryFeed :groups="feedGroups" :locale="locale" />
        <section v-if="contributorContent.length || contributorContentFailed" class="content-section" aria-labelledby="contributor-content-title">
          <div class="content-section__inner">
            <h2 id="contributor-content-title" class="section-title">{{ locale === 'am' ? 'የማኅበረሰብ ይዘት' : 'Community contributions' }}</h2>
            <div v-if="contributorContent.length" class="content-grid">
              <article v-for="item in contributorContent" :key="item.id" class="content-card"><h3>{{ item.title }}</h3><p>{{ item.body }}</p></article>
            </div>
            <p v-else role="status">{{ locale === 'am' ? 'የማኅበረሰብ ይዘት ለጊዜው አልተገኘም።' : 'Community contributions are temporarily unavailable.' }}</p>
          </div>
        </section>
        <section class="content-section" aria-labelledby="opportunity-form-title">
          <div class="content-section__inner">
            <h2 id="opportunity-form-title" class="section-title">{{ locale === 'am' ? 'የሥራና የትብብር እድሎች' : 'Careers & opportunity submissions' }}</h2>
            <CorporateOpportunityForm :locale="locale" />
          </div>
        </section>
        <section class="content-section" aria-labelledby="contact-form-title">
          <div class="content-section__inner">
            <h2 id="contact-form-title" class="section-title">{{ locale === 'am' ? 'ያግኙን' : 'Contact us' }}</h2>
            <CorporateInquiryForm :locale="locale" />
          </div>
        </section>
        <section class="content-section">
          <div class="content-section__inner"><h2 class="section-title">{{ locale === 'am' ? 'የአክሲዮን ሰነድ ማረጋገጫ' : 'Share certificate verification' }}</h2><p class="section-copy">{{ locale === 'am' ? 'የአክሲዮን ሰነድዎን በይፋዊ የማረጋገጫ ገጽ ያረጋግጡ።' : 'Verify a share certificate through the official verification page.' }}</p><RouterLink to="/verify">{{ locale === 'am' ? 'ሰነድ ያረጋግጡ' : 'Verify document' }}</RouterLink></div>
        </section>
      </template>
  </PublicSiteLayout>
</template>

<style scoped>
.corporate-home-navigation{display:flex;flex:1;align-items:center;flex-wrap:wrap;gap:.8rem;justify-content:center;min-width:0}
.corporate-home-navigation a,.content-card a{color:inherit;text-decoration:none}.corporate-home-navigation a:hover,.content-card a:hover{text-decoration:underline}
.section-cta{border:1px solid currentColor;border-radius:999px;padding:.65rem 1rem;background:transparent;color:inherit;text-decoration:none;cursor:pointer}
.content-section{padding:clamp(3rem,7vw,6rem) 1.5rem;border-bottom:1px solid var(--arna-public-border-subtle)}
.content-section__inner{max-width:1100px;margin:auto}
.content-section--hero{background:linear-gradient(135deg,var(--arna-public-brand-anchor),var(--arna-public-action));color:var(--arna-public-surface);padding-block:clamp(5rem,12vw,9rem)}
.content-section--hero .content-section__inner{max-width:1100px}
.content-section--responsibility{background:var(--arna-public-surface-soft)}
.eyebrow,.card-label{font-size:.78rem;letter-spacing:.12em;text-transform:uppercase}
.content-section:not(.content-section--hero) .eyebrow,.content-card .card-label,.content-card .card-status,.content-section--responsibility .section-note{color:var(--arna-public-text-secondary)}
.section-title{font-size:clamp(2rem,5vw,4rem);line-height:1.12;max-width:900px;margin:.5rem 0 1.25rem}
.section-title span{display:block;color:var(--arna-public-accent)}
.section-copy{font-size:clamp(1rem,2vw,1.2rem);line-height:1.8;max-width:850px}
.content-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:1rem;margin-top:2rem}
.content-card{padding:1.5rem;background:var(--arna-public-surface);border:1px solid var(--arna-public-border-subtle);border-radius:1rem;display:flex;flex-direction:column;gap:.65rem}
.content-card h3{font-size:1.2rem;margin:0}.content-card p{line-height:1.65;margin:0}.content-card img,.section-image img{width:100%;height:auto;object-fit:cover;border-radius:.7rem}
.card-value{font-size:2rem}.card-status,.section-note{font-size:.9rem;line-height:1.6}
.section-image{max-width:900px;margin-top:2rem}.section-cta{display:inline-block;margin-top:1.5rem}
.state-panel{max-width:900px;margin:5rem auto;padding:2rem;text-align:center}

.content-section{scroll-margin-top:6rem}
@media(max-width:760px){.corporate-home-navigation{flex-basis:100%;justify-content:flex-start}.content-section{padding-inline:1rem}}
</style>
