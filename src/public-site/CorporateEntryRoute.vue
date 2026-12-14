<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { fetchCorporateEntry, type CorporateLocale, type CorporatePublicEntry } from '@/features/public-site/api';
import { formatCalendarDate } from '@/core/dates/calendar';
import { composeDocumentTitle } from '@/core/document-title';
import PublicSiteLayout from '@/layouts/PublicSiteLayout.vue';
import CorporateMediaAsset from '@/public-site/components/CorporateMediaAsset.vue';

const route = useRoute();
const router = useRouter();
const entry = ref<CorporatePublicEntry | null>(null);
const locale = ref<CorporateLocale>('am');
const loading = ref(true);
const failed = ref(false);
let entryRequestVersion = 0;

async function switchLocale(): Promise<void> {
  const nextLocale: CorporateLocale = locale.value === 'am' ? 'en' : 'am';
  const nextSlug = entry.value?.alternate_slug ?? String(route.params.slug);
  await router.push(`/${nextLocale}/content/${String(route.params.type)}/${nextSlug}`);
}

async function load(): Promise<void> {
  const requestVersion = ++entryRequestVersion;
  const lang = route.params.locale;
  const type = route.params.type;
  const slug = route.params.slug;
  if ((lang !== 'am' && lang !== 'en') || typeof type !== 'string' || typeof slug !== 'string') {
    failed.value = true; loading.value = false; return;
  }
  locale.value = lang;
  document.documentElement.lang = locale.value;
  entry.value = null;
  loading.value = true; failed.value = false;
  try {
    const loadedEntry = await fetchCorporateEntry(type, locale.value, slug);
    if (requestVersion !== entryRequestVersion) return;
    entry.value = loadedEntry;
    document.title = composeDocumentTitle(entry.value.seo?.title ?? entry.value.title);
    document.documentElement.lang = locale.value;
    const description = entry.value.summary || entry.value.body.slice(0, 160);
    let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!meta) { meta = document.createElement('meta'); meta.name = 'description'; document.head.append(meta); }
    meta.content = entry.value.seo?.description ?? description;
    let ogTitle = document.querySelector<HTMLMetaElement>('meta[property=\"og:title\"]');
    if (!ogTitle) { ogTitle = document.createElement('meta'); ogTitle.setAttribute('property', 'og:title'); document.head.append(ogTitle); }
    ogTitle.content = document.title;
    let siteName = document.querySelector<HTMLMetaElement>('meta[property="og:site_name"]');
    if (!siteName) { siteName = document.createElement('meta'); siteName.setAttribute('property', 'og:site_name'); document.head.append(siteName); }
    siteName.content = 'ዓርና';
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.append(canonical); }
    canonical.href = entry.value.seo?.canonical_url ?? window.location.href;
  } catch {
    if (requestVersion === entryRequestVersion) { entry.value = null; failed.value = true; }
  }
  finally { if (requestVersion === entryRequestVersion) loading.value = false; }
}
watch(() => [route.params.locale, route.params.type, route.params.slug], () => void load());
onMounted(() => void load());
</script>

<template>
  <PublicSiteLayout :locale="locale" corporate locale-control @switch-locale="switchLocale">
    <template #navigation>
      <nav class="corporate-route-navigation" :aria-label="locale === 'am' ? 'ዋና አሰሳ' : 'Main navigation'" data-testid="corporate-entry-navigation">
        <RouterLink :to="{ path: '/', query: { locale } }">{{ locale === 'am' ? 'መነሻ' : 'Home' }}</RouterLink>
      </nav>
    </template>
    <div class="corporate-entry-route">
    <div id="entry-content" class="site-container" aria-live="polite" tabindex="-1">
      <p v-if="loading">{{ locale === 'am' ? 'በመጫን ላይ…' : 'Loading…' }}</p>
      <section v-else-if="failed || !entry" role="status"><h1>{{ locale === 'am' ? 'ይዘቱ አልተገኘም' : 'Content not found' }}</h1><RouterLink :to="{ path: '/', query: { locale } }">{{ locale === 'am' ? 'ወደ መነሻ ይመለሱ' : 'Return home' }}</RouterLink></section>
      <article v-else class="corporate-entry">
        <p class="eyebrow">{{ entry.type }}</p><h1>{{ entry.title }}</h1><p v-if="entry.summary">{{ entry.summary }}</p>
        <img v-if="entry.asset_url && entry.asset_mime?.startsWith('image/')" :src="entry.asset_url" :alt="entry.title" loading="lazy" />
        <CorporateMediaAsset v-if="entry.asset_url && (entry.asset_mime === 'video/mp4' || entry.asset_mime === 'application/pdf')" :url="entry.asset_url" :mime="entry.asset_mime || ''" :alt="entry.title" :caption="entry.title" :locale="locale" />
        <div class="corporate-entry__body">{{ entry.body }}</div>
        <time v-if="entry.published_at" :datetime="entry.published_at">{{ formatCalendarDate(entry.published_at, { dateStyle: 'medium' }, locale) }}</time>
      </article>
    </div>
    </div>
  </PublicSiteLayout>
</template>

<style scoped>
.corporate-entry-route { min-height: 100vh; color: var(--arna-public-text-primary); background: var(--arna-public-page-surface); font-family: "Noto Sans Ethiopic", "Abyssinica SIL", Inter, system-ui, sans-serif; }
.site-container { width: min(100% - 2rem, 900px); margin-inline: auto; }
.site-header { border-bottom: 1px solid var(--arna-public-border-subtle); }
.site-header__inner { min-height: 76px; display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
.brand { display: inline-flex; align-items: center; gap: .7rem; text-decoration: none; }
.brand__wordmark { display: grid; gap: .2rem; }
.brand__wordmark small { color: var(--arna-public-text-secondary); }
.main-nav { display: flex; align-items: center; flex-wrap: wrap; gap: 1rem; }
.corporate-entry { max-width: 760px; margin: 3rem auto; line-height: 1.9; }
.corporate-entry h1 { font-size: clamp(2rem, 5vw, 3.5rem); line-height: 1.3; }
.corporate-entry img { max-width: 100%; height: auto; border-radius: .75rem; }
.corporate-entry__body { white-space: pre-wrap; }
.skip-link { position: absolute; transform: translateY(-200%); }
.skip-link:focus { transform: translateY(0); }

</style>
