<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { fetchCorporatePage, fetchCorporatePages, type CorporateLocale, type CorporateSitePage } from '@/features/public-site/api';
import { composeDocumentTitle } from '@/core/document-title';
import PublicSiteLayout from '@/layouts/PublicSiteLayout.vue';
import CorporatePageArticle from '@/public-site/components/CorporatePageArticle.vue';
import CorporateHomeNavigation from '@/public-site/components/CorporateHomeNavigation.vue';
import CorporatePageState from '@/public-site/components/CorporatePageState.vue';

const route = useRoute();
const router = useRouter();
const page = ref<CorporateSitePage | null>(null);
const pages = ref<CorporateSitePage[]>([]);
const loading = ref(true);
const failed = ref(false);
const locale = ref<CorporateLocale>('am');
let pageRequestVersion = 0;

async function switchLocale(): Promise<void> {
  const nextLocale: CorporateLocale = locale.value === 'am' ? 'en' : 'am';
  const nextSlug = page.value?.alternate_slug || String(route.params.slug);
  await router.push(`/${nextLocale}/${nextSlug}`);
}

async function loadPage(): Promise<void> {
  const requestVersion = ++pageRequestVersion;
  const routeLocale = route.params.locale;
  const slug = route.params.slug;
  if ((routeLocale !== 'am' && routeLocale !== 'en') || typeof slug !== 'string') {
    failed.value = true;
    loading.value = false;
    return;
  }

  locale.value = routeLocale;
  document.documentElement.lang = locale.value;
  page.value = null;
  loading.value = true;
  failed.value = false;
  pages.value = [];
  try {
    const [loadedPage, publishedPages] = await Promise.all([
      fetchCorporatePage(locale.value, slug),
      fetchCorporatePages(locale.value).catch(() => []),
    ]);
    if (requestVersion !== pageRequestVersion) return;
    page.value = loadedPage;
    pages.value = publishedPages.filter((item) => item.page_key !== 'home' && item.slug);
    const seo = page.value.seo;
    document.title = composeDocumentTitle(seo?.title || page.value.title);
    document.documentElement.lang = locale.value;
    const setMeta = (selector: string, attribute: 'name' | 'property', key: string, value?: string): void => {
      if (!value) return;
      let element = document.querySelector<HTMLMetaElement>(selector);
      if (!element) {
        element = document.createElement('meta');
        element.setAttribute(attribute, key);
        document.head.append(element);
      }
      element.content = value;
    };
    setMeta('meta[name="robots"]', 'name', 'robots', seo?.robots);
    setMeta('meta[name="description"]', 'name', 'description', seo?.description);
    setMeta('meta[property="og:title"]', 'property', 'og:title', document.title);
    setMeta('meta[property="og:site_name"]', 'property', 'og:site_name', 'ዓርና');
    setMeta('meta[property="og:description"]', 'property', 'og:description', seo?.description);
    if (seo?.canonical_url) {
      let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.rel = 'canonical';
        document.head.append(canonical);
      }
      canonical.href = seo.canonical_url;
    }
  } catch {
    if (requestVersion === pageRequestVersion) {
      page.value = null;
      failed.value = true;
    }
  } finally {
    if (requestVersion === pageRequestVersion) loading.value = false;
  }
}

watch(() => [route.params.locale, route.params.slug], () => void loadPage());
onMounted(() => void loadPage());
</script>

<template>
  <PublicSiteLayout :locale="locale" corporate locale-control @switch-locale="switchLocale">
    <template #navigation>
      <CorporateHomeNavigation :locale="locale" :sections="[]" :pages="pages" />
    </template>
    <div class="corporate-page-route">
      <div id="page-content" class="site-container" aria-live="polite" tabindex="-1">
        <CorporatePageState :locale="locale" :loading="loading" :failed="failed || !page" />
        <CorporatePageArticle v-if="!loading && !failed && page" :page="page" :locale="locale" />
      </div>
    </div>
  </PublicSiteLayout>
</template>

<style scoped>
.site-container{width:min(100% - 2rem,900px);margin-inline:auto}
</style>
