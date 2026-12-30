<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { formatCalendarDate } from '@/core/dates/calendar';
import { composeDocumentTitle } from '@/core/document-title';
import { fetchCorporateEntries, type CorporateLocale, type CorporatePublicEntry } from '@/features/public-site/api';
import PublicSiteLayout from '@/layouts/PublicSiteLayout.vue';

type Collection = 'news' | 'announcements' | 'blog' | 'media' | 'gallery' | 'slides' | 'videos';
const route = useRoute();
const router = useRouter();
const locale = ref<CorporateLocale>('am');
const entries = ref<CorporatePublicEntry[]>([]);
const loading = ref(true);
const failed = ref(false);
let directoryRequestVersion = 0;
const collection = computed(() => String(route.params.collection ?? 'media') as Collection);
const isMediaCollection = computed(() => ['media', 'gallery', 'slides', 'videos'].includes(collection.value));
const copy = computed(() => {
  const am = locale.value === 'am';
  const labels: Record<Collection, [string, string, string]> = {
    news: ['ዜና', 'የማኅበሩ ወቅታዊ ዜናዎች', 'የታተሙ ዜናዎች ገና የሉም።'],
    announcements: ['ማስታወቂያዎች', 'ይፋዊ ማስታወቂያዎችና ማሳወቂያዎች', 'የታተሙ ማስታወቂያዎች ገና የሉም።'],
    blog: ['ብሎግ', 'ጽሑፎች፣ ትንታኔዎችና የእውቀት ልውውጦች', 'የታተሙ ጽሑፎች ገና የሉም።'],
    media: ['ሚዲያ', 'ፎቶዎች፣ ቪዲዮዎችና ሰነዶች', 'የታተመ ሚዲያ ገና የለም።'],
    gallery: ['የፎቶ ጋለሪ', 'የማኅበሩን ሥራዎችና ታሪኮች በምስል ይመልከቱ', 'የታተሙ ፎቶዎች ገና የሉም።'],
    slides: ['ስላይዶችና ህትመቶች', 'የተፈቀዱ ማቅረቢያዎችና ሰነዶች', 'የታተሙ ሰነዶች ገና የሉም።'],
    videos: ['ቪዲዮዎች', 'የማኅበሩ ቪዲዮ ዘገባዎችና ማብራሪያዎች', 'የታተሙ ቪዲዮዎች ገና የሉም።'],
  };
  const labelsEn: Record<Collection, [string, string, string]> = {
    news: ['News', 'Company updates and current news', 'There are no published news items yet.'],
    announcements: ['Announcements', 'Official notices and company announcements', 'There are no published announcements yet.'],
    blog: ['Insights & Blog', 'Articles, perspectives and knowledge sharing', 'There are no published articles yet.'],
    media: ['Media', 'Photography, video and documents', 'There is no published media yet.'],
    gallery: ['Photo gallery', 'Explore the company’s work and stories in pictures', 'There are no published photos yet.'],
    slides: ['Presentations & publications', 'Approved presentations and downloadable documents', 'There are no published presentations yet.'],
    videos: ['Videos', 'Company stories, reports and explainers', 'There are no published videos yet.'],
  };
  const selected = (am ? labels : labelsEn)[collection.value] ?? labelsEn.media;
  return { title: selected[0], intro: selected[1], empty: selected[2], loading: am ? 'በመጫን ላይ…' : 'Loading…', failed: am ? 'ይዘቱን ማምጣት አልተቻለም። እባክዎ ቆይተው ይሞክሩ።' : 'Content could not be loaded. Please try again later.', read: am ? 'ሙሉ ይዘቱን ይመልከቱ' : 'Read more', home: am ? 'መነሻ' : 'Home', media: am ? 'ሚዲያ' : 'Media' };
});
const visibleEntries = computed(() => {
  if (!isMediaCollection.value) return entries.value;
  const mime = (entry: CorporatePublicEntry) => String(entry.asset_mime ?? '').toLowerCase();
  if (collection.value === 'gallery') return entries.value.filter((entry) => mime(entry).startsWith('image/'));
  if (collection.value === 'slides') return entries.value.filter((entry) => mime(entry) === 'application/pdf');
  if (collection.value === 'videos') return entries.value.filter((entry) => mime(entry) === 'video/mp4');
  return entries.value;
});
async function switchLocale(): Promise<void> {
  const nextLocale: CorporateLocale = locale.value === 'am' ? 'en' : 'am';
  await router.push({ path: route.path.replace(/^\/(am|en)/, `/${nextLocale}`) });
}
async function load(): Promise<void> {
  const requestVersion = ++directoryRequestVersion;
  const lang = route.params.locale;
  if (lang !== 'am' && lang !== 'en') { failed.value = true; loading.value = false; return; }
  locale.value = lang;
  document.documentElement.lang = locale.value;
  loading.value = true;
  failed.value = false;
  entries.value = [];
  try {
    const type = isMediaCollection.value ? 'media' : collection.value === 'announcements' ? 'announcement' : collection.value;
    const loadedEntries = await fetchCorporateEntries(type, locale.value, isMediaCollection.value ? 50 : 24);
    if (requestVersion !== directoryRequestVersion) return;
    entries.value = loadedEntries;
    document.title = composeDocumentTitle(copy.value.title);
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (meta) meta.content = copy.value.intro;
  } catch {
    if (requestVersion === directoryRequestVersion) failed.value = true;
  } finally {
    if (requestVersion === directoryRequestVersion) loading.value = false;
  }
}
watch(() => [route.params.locale, route.params.collection], () => void load());
onMounted(() => void load());
</script>

<template>
  <PublicSiteLayout :locale="locale" corporate locale-control @switch-locale="switchLocale">
    <template #navigation>
      <nav class="corporate-directory-nav" :aria-label="locale === 'am' ? 'ዋና አሰሳ' : 'Main navigation'">
        <RouterLink :to="{ path: '/', query: locale === 'en' ? { locale: 'en' } : {} }">{{ copy.home }}</RouterLink>
        <RouterLink :to="`/${locale}/news`">{{ locale === 'am' ? 'ዜና' : 'News' }}</RouterLink>
        <RouterLink :to="`/${locale}/announcements`">{{ locale === 'am' ? 'ማስታወቂያ' : 'Announcements' }}</RouterLink>
        <RouterLink :to="`/${locale}/blog`">{{ locale === 'am' ? 'ብሎግ' : 'Blog' }}</RouterLink>
        <RouterLink :to="`/${locale}/media`">{{ copy.media }}</RouterLink>
      </nav>
    </template>
    <main class="corporate-directory" data-testid="corporate-content-directory">
      <header class="corporate-directory__intro">
        <p class="corporate-directory__eyebrow">{{ locale === 'am' ? 'ዓርና · ይዘት' : 'ARNA · EDITORIAL' }}</p>
        <h1>{{ copy.title }}</h1>
        <p>{{ copy.intro }}</p>
        <nav v-if="collection === 'media'" class="corporate-directory__filters" :aria-label="copy.media">
          <RouterLink :to="`/${locale}/media/gallery`">{{ locale === 'am' ? 'ፎቶ ጋለሪ' : 'Photo gallery' }}</RouterLink>
          <RouterLink :to="`/${locale}/media/slides`">{{ locale === 'am' ? 'ስላይዶች' : 'Presentations' }}</RouterLink>
          <RouterLink :to="`/${locale}/media/videos`">{{ locale === 'am' ? 'ቪዲዮዎች' : 'Videos' }}</RouterLink>
        </nav>
      </header>
      <p v-if="loading" role="status">{{ copy.loading }}</p>
      <p v-else-if="failed" role="alert">{{ copy.failed }}</p>
      <p v-else-if="!visibleEntries.length" class="corporate-directory__empty">{{ copy.empty }}</p>
      <div v-else class="corporate-directory__grid">
        <article v-for="entry in visibleEntries" :key="entry.public_id" class="corporate-directory__card">
          <RouterLink v-if="entry.slug" class="corporate-directory__card-link" :to="`/${locale}/content/${entry.type}/${entry.slug}`">
            <img v-if="entry.asset_url && String(entry.asset_mime).startsWith('image/')" :src="entry.asset_url" :alt="entry.title" loading="lazy" decoding="async">
            <div v-else-if="entry.asset_mime === 'video/mp4'" class="corporate-directory__media-placeholder" aria-hidden="true">▶</div>
            <div v-else-if="entry.asset_mime === 'application/pdf'" class="corporate-directory__media-placeholder" aria-hidden="true">PDF</div>
            <span class="corporate-directory__card-type">{{ entry.type === 'announcement' ? (locale === 'am' ? 'ማስታወቂያ' : 'Announcement') : entry.type === 'blog' ? (locale === 'am' ? 'ጽሑፍ' : 'Article') : entry.type === 'news' ? (locale === 'am' ? 'ዜና' : 'News') : entry.type === 'media' ? (locale === 'am' ? 'ሚዲያ' : 'Media') : (locale === 'am' ? 'ይዘት' : entry.type.toUpperCase()) }}</span>
            <h2>{{ entry.title }}</h2>
            <p>{{ entry.summary || entry.body }}</p>
            <span class="corporate-directory__read">{{ copy.read }} <span aria-hidden="true">↗</span></span>
          </RouterLink>
          <div v-else-if="entry.asset_url" class="corporate-directory__card-link">
            <video v-if="entry.asset_mime === 'video/mp4'" controls playsinline preload="metadata" :aria-label="entry.title">
              <source :src="entry.asset_url" type="video/mp4">
            </video>
            <a v-else :href="entry.asset_url" target="_blank" rel="noopener noreferrer">
              <img v-if="String(entry.asset_mime).startsWith('image/')" :src="entry.asset_url" :alt="entry.title" loading="lazy" decoding="async">
              <div v-else-if="entry.asset_mime === 'application/pdf'" class="corporate-directory__media-placeholder" aria-hidden="true">PDF</div>
              <span class="corporate-directory__read">{{ entry.asset_mime === 'application/pdf' ? (locale === 'am' ? 'PDF ይክፈቱ' : 'Open PDF') : (locale === 'am' ? 'ሚዲያ ይመልከቱ' : 'Open media') }} ↗</span>
            </a>
            <h2>{{ entry.title }}</h2><p>{{ entry.summary || entry.body }}</p>
          </div>
          <div v-else class="corporate-directory__card-link"><h2>{{ entry.title }}</h2><p>{{ entry.summary || entry.body }}</p></div>
          <time v-if="entry.published_at" :datetime="entry.published_at">{{ formatCalendarDate(entry.published_at, { dateStyle: 'medium' }, locale) }}</time>
        </article>
      </div>
    </main>
  </PublicSiteLayout>
</template>

<style scoped>
.corporate-directory-nav{display:flex;align-items:center;gap:clamp(.65rem,1.4vw,1.25rem);flex-wrap:wrap}
.corporate-directory-nav a{font-size:.92rem;text-decoration:none}
.corporate-directory{width:min(100% - 2rem,1200px);margin-inline:auto;padding-block:clamp(3rem,7vw,6rem)}
.corporate-directory__intro{max-width:780px;margin-bottom:2.5rem}
.corporate-directory__eyebrow,.corporate-directory__card-type{font-size:.72rem;font-weight:800;letter-spacing:.13em;text-transform:uppercase;color:var(--arna-public-action)}
.corporate-directory__intro h1{font-size:clamp(2.4rem,6vw,5rem);line-height:1.02;letter-spacing:-.045em;margin:.6rem 0 1rem}
.corporate-directory__intro>p:last-of-type{font-size:clamp(1rem,2vw,1.25rem);line-height:1.7;color:var(--arna-public-text-secondary)}
.corporate-directory__filters{display:flex;flex-wrap:wrap;gap:.65rem;margin-top:1.5rem}
.corporate-directory__filters a{padding:.65rem .95rem;border:1px solid var(--arna-public-border-subtle);border-radius:999px;text-decoration:none;background:var(--arna-public-surface)}
.corporate-directory__grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:1.25rem}
.corporate-directory__card{min-width:0;overflow:hidden;border:1px solid var(--arna-public-border-subtle);border-radius:1.1rem;background:var(--arna-public-surface);display:flex;flex-direction:column}
.corporate-directory__card-link{display:flex;flex:1;flex-direction:column;gap:.75rem;padding:1rem;color:inherit;text-decoration:none}
.corporate-directory__card img,.corporate-directory__card video{width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:.75rem;background:var(--arna-public-page-surface)}
.corporate-directory__card h2{font-size:1.2rem;line-height:1.35;margin:0}
.corporate-directory__card p{margin:0;line-height:1.65;color:var(--arna-public-text-secondary)}
.corporate-directory__read{margin-top:auto;padding-top:.5rem;font-weight:750}
.corporate-directory__card time{padding:0 1rem 1rem;color:var(--arna-public-text-secondary);font-size:.8rem}
.corporate-directory__media-placeholder{aspect-ratio:16/10;display:grid;place-items:center;border-radius:.75rem;background:linear-gradient(135deg,var(--arna-public-page-surface),var(--arna-public-surface));font-size:1.6rem;font-weight:800;color:var(--arna-public-action)}
.corporate-directory__empty{padding:2rem;border:1px dashed var(--arna-public-border-strong);border-radius:1rem;color:var(--arna-public-text-secondary)}
@media(prefers-reduced-motion:no-preference){.corporate-directory__card{transition:transform .2s ease,box-shadow .2s ease}.corporate-directory__card:hover{transform:translateY(-3px);box-shadow:0 18px 42px rgb(18 39 54 / 9%)}}
</style>