<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api } from '@/core/api/client';
import { composeDocumentTitle } from '@/core/document-title';
import PublicSiteLayout from '@/layouts/PublicSiteLayout.vue';
import CorporateHomeEngagement from '@/public-site/components/CorporateHomeEngagement.vue';
import CorporateHomeFeeds from '@/public-site/components/CorporateHomeFeeds.vue';
import CorporateHomeNavigation from '@/public-site/components/CorporateHomeNavigation.vue';
import CorporateHomePageContent from '@/public-site/components/CorporateHomePageContent.vue';
import CorporateHomeStatus from '@/public-site/components/CorporateHomeStatus.vue';
import type { CorporateFeedGroup } from '@/public-site/components/CorporateEntryFeed.vue';
import {
  fetchCorporateHome,
  fetchCorporatePages,
  fetchCorporateEntries,
  type CorporateLocale,
  type CorporateSitePage,
  type CorporatePublicEntry,
} from '@/features/public-site/api';

type PublishedContributorContent = {
  id: string;
  type: string;
  title: string;
  body: string;
  published_at: string | null;
};

const route = useRoute();
const router = useRouter();
const locale = ref<CorporateLocale>(route.query.locale === 'en' ? 'en' : 'am');
const page = ref<CorporateSitePage | null>(null);
const pages = ref<CorporateSitePage[]>([]);
const loading = ref(true);
const error = ref(false);
const contributorContent = ref<PublishedContributorContent[]>([]);
const contributorContentFailed = ref(false);
const entryCollections = ref<Record<string, CorporatePublicEntry[]>>({});
const feedFailures = ref<Record<string, boolean>>({});
let homeRequestVersion = 0;

const feedTypes = [
  'news', 'announcement', 'publication', 'media', 'business',
  'service', 'career', 'opportunity', 'marketplace', 'advertisement', 'blog',
] as const;

const feedGroups = computed<CorporateFeedGroup[]>(() => [
  { type: 'news', title: locale.value === 'am' ? 'ዜና' : 'News', entries: entryCollections.value.news ?? [], failed: feedFailures.value.news ?? false },
  { type: 'blog', title: locale.value === 'am' ? 'ብሎግ' : 'Insights & blog', entries: entryCollections.value.blog ?? [], failed: feedFailures.value.blog ?? false },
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

function applyHomepageSeo(home: CorporateSitePage | null): void {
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
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.append(canonical);
    }
    canonical.href = home.seo.canonical_url;
  }
}

async function load(): Promise<void> {
  const requestVersion = ++homeRequestVersion;
  loading.value = true;
  error.value = false;
  document.documentElement.lang = locale.value;
  try {
    const home = await fetchCorporateHome(locale.value);
    if (requestVersion !== homeRequestVersion) return;
    page.value = home;

    if (!home) {
      pages.value = [];
      entryCollections.value = {};
      feedFailures.value = {};
      contributorContent.value = [];
      contributorContentFailed.value = false;
      applyHomepageSeo(home);
      return;
    }

    const contributorRequest = api.get<PublishedContributorContent[]>('/api/public/content', {
      params: { per_page: 3 },
    }).then((items) => {
      if (requestVersion !== homeRequestVersion) return;
      contributorContent.value = items;
      contributorContentFailed.value = false;
    }).catch(() => {
      if (requestVersion !== homeRequestVersion) return;
      contributorContent.value = [];
      contributorContentFailed.value = true;
    });
    const [publishedPages, results] = await Promise.all([
      fetchCorporatePages(locale.value).catch(() => []),
      Promise.allSettled(feedTypes.map((type) => fetchCorporateEntries(type, locale.value))),
      contributorRequest,
    ]);
    if (requestVersion !== homeRequestVersion) return;
    pages.value = publishedPages.filter((item) => item.page_key !== 'home' && Boolean(item.slug));
    entryCollections.value = Object.fromEntries(feedTypes.map((type, index) => [
      type,
      results[index].status === 'fulfilled' ? results[index].value : [],
    ]));
    feedFailures.value = Object.fromEntries(feedTypes.map((type, index) => [
      type,
      results[index].status === 'rejected',
    ]));
    applyHomepageSeo(home);
  } catch {
    if (requestVersion === homeRequestVersion) {
      error.value = true;
      page.value = null;
    }
  } finally {
    if (requestVersion === homeRequestVersion) loading.value = false;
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
      <CorporateHomeNavigation :locale="locale" :sections="page?.sections ?? []" :pages="pages" />
    </template>

    <CorporateHomeStatus :locale="locale" :loading="loading" :error="error" :has-page="Boolean(page)" />

    <template v-if="!loading && !error && page">
      <CorporateHomePageContent :page="page" :locale="locale" />
      <CorporateHomeFeeds
        :groups="feedGroups"
        :locale="locale"
        :contributor-content="contributorContent"
        :contributor-content-failed="contributorContentFailed"
      />
      <CorporateHomeEngagement :locale="locale" />
    </template>
  </PublicSiteLayout>
</template>
