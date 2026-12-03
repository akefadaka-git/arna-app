<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { useRoute, RouterLink } from 'vue-router';
import { fetchCorporatePage, fetchCorporatePages, type CorporateLocale, type CorporateSitePage } from '@/features/public-site/api';
import { composeDocumentTitle } from '@/core/document-title';
import PublicSiteLayout from '@/layouts/PublicSiteLayout.vue';
import CorporateContentRenderer from '@/public-site/components/CorporateContentRenderer.vue';

const route = useRoute();
const page = ref<CorporateSitePage | null>(null);
const pages = ref<CorporateSitePage[]>([]);
const loading = ref(true);
const failed = ref(false);
const locale = ref<CorporateLocale>('am');

async function loadPage(): Promise<void> {
  const routeLocale = route.params.locale;
  const slug = route.params.slug;
  if ((routeLocale !== 'am' && routeLocale !== 'en') || typeof slug !== 'string') {
    failed.value = true;
    loading.value = false;
    return;
  }

  locale.value = routeLocale;
  loading.value = true;
  failed.value = false;
  pages.value = [];
  try {
    const [loadedPage, publishedPages] = await Promise.all([
      fetchCorporatePage(locale.value, slug),
      fetchCorporatePages(locale.value).catch(() => []),
    ]);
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
      if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.append(canonical); }
      canonical.href = seo.canonical_url;
    }
  } catch {
    page.value = null;
    failed.value = true;
  } finally {
    loading.value = false;
  }
}

watch(() => [route.params.locale, route.params.slug], () => void loadPage());
onMounted(() => void loadPage());
</script>

<template>
  <PublicSiteLayout :locale="locale" corporate>
    <template #navigation>
      <nav class="corporate-route-navigation" :aria-label="locale === 'am' ? 'ዋና አሰሳ' : 'Main navigation'">
        <RouterLink :to="{ path: '/', query: { locale } }">{{ locale === 'am' ? 'መነሻ' : 'Home' }}</RouterLink>
        <RouterLink v-for="item in pages" :key="item.public_id" :to="`/${locale}/${item.slug}`">{{ item.title }}</RouterLink>
        <RouterLink :to="`/${locale === 'am' ? 'en' : 'am'}/${page?.alternate_slug || String(route.params.slug)}`">{{ locale === 'am' ? 'English' : 'አማርኛ' }}</RouterLink>
      </nav>
    </template>
    <div class="corporate-page-route">
      <div id="page-content" class="site-container" aria-live="polite" tabindex="-1">
        <p v-if="loading">{{ locale === 'am' ? 'በመጫን ላይ…' : 'Loading…' }}</p>
        <section v-else-if="failed || !page" role="status">
          <h1>{{ locale === 'am' ? 'ይህ ገጽ አልተገኘም' : 'Page not found' }}</h1>
          <RouterLink :to="{ path: '/', query: { locale } }">{{ locale === 'am' ? 'ወደ መነሻ ይመለሱ' : 'Return home' }}</RouterLink>
        </section>
        <article v-else>
          <p class="eyebrow">{{ page.page_key }}</p>
          <h1>{{ page.title }}</h1>
          <p v-if="page.summary">{{ page.summary }}</p>
          <p v-if="page.body" class="corporate-page-route__body">{{ page.body }}</p>
          <CorporateContentRenderer :sections="page.sections" :locale="locale" :page-title="page.title" />
        </article>
      </div>
    </div>
  </PublicSiteLayout>
</template>

<style scoped>
.site-container { width: min(100% - 2rem, 900px); margin-inline: auto; }
.corporate-route-navigation { display:flex; align-items:center; flex-wrap:wrap; gap:1rem; }
.corporate-page-route__body { max-width: 76ch; line-height: 1.75; }
</style>
