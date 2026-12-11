<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import PageHeader from '@/components/patterns/PageHeader';
import CorporateContentRenderer from '@/public-site/components/CorporateContentRenderer.vue';
import { corporateMediaAssetUrl, resolveCorporateMediaUrl } from '@/features/public-site/api';
import Card from '@/components/patterns/Card';
import {
  createCorporatePage,
  updateCorporatePage,
  createCorporateEntry,
  updateCorporateEntry,
  listAllCorporatePages,
  listAllCorporateEntries,
  listAllCorporateInquiries,
  listAllCorporateMedia,
  reviewCorporatePage,
  reviewCorporateEntry,
  scanCorporateMedia,
  uploadCorporateMedia,
  updateCorporateInquiry,
  updateCorporatePageLifecycle,
  updateCorporateEntryLifecycle,
  getCorporatePageHistory,
  getCorporateEntryHistory,
  type CorporateContentHistoryRecord,
  type CorporateLifecycleAction,
  type CorporatePageRecord,
  type CorporateEntryRecord,
  type CorporateInquiryRecord,
} from '@/features/public-site/admin-api';

const tab = ref<'pages' | 'editorial' | 'inquiries'>('pages');
const pages = ref<CorporatePageRecord[]>([]);
const approvedMedia = ref<CorporateEntryRecord[]>([]);
const entries = ref<CorporateEntryRecord[]>([]);
const inquiries = ref<CorporateInquiryRecord[]>([]);
const history = ref<CorporateContentHistoryRecord[]>([]);
const historyTitle = ref('');
const showHistory = ref(false);
const historyLoading = ref(false);
const loading = ref(false);
const saving = ref(false);
const showDeleted = ref(false);
const error = ref('');
const notice = ref('');
const pageKey = ref('');
const slugAm = ref('');
const slugEn = ref('');
const titleAm = ref('');
const titleEn = ref('');
const summaryAm = ref('');
const summaryEn = ref('');
const bodyAm = ref('');
const bodyEn = ref('');
type EditableItem = { title: string; body: string; label?: string; value?: string; location?: string; latitude?: string | number; longitude?: string | number; url?: string; image_url?: string; image_alt?: string; date?: string; status?: string; partner?: string; budget?: string; outcome?: string; [key: string]: unknown };
type EditableLocaleContent = { title: string; body: string; items: EditableItem[]; cta_label: string; cta_url: string; image_url: string; image_alt: string; media_url: string; media_mime: string; media_caption: string; [key: string]: unknown };
type EditableSection = {
  id: string;
  type: string;
  content: { am: EditableLocaleContent; en: EditableLocaleContent; visible?: boolean; [key: string]: unknown };
};
const sectionsDraft = ref<EditableSection[]>([]);
const showPagePreview = ref(false);
const pagePreviewLocale = ref<'am' | 'en'>('am');
const pageSeoAmJson = ref('{}');
const pageSeoEnJson = ref('{}');
const selectedPage = ref<CorporatePageRecord | null>(null);
const scheduleAt = ref('');
const pageReviewNote = ref('');
const entryType = ref('news');
const entrySlugAm = ref('');
const entrySlugEn = ref('');
const entryTitleAm = ref('');
const entryTitleEn = ref('');
const entryBodyAm = ref('');
const entryBodyEn = ref('');
const entrySummaryAm = ref('');
const entrySummaryEn = ref('');
const entryCategory = ref('');
const entryLocation = ref('');
const entryStartDate = ref('');
const entryEndDate = ref('');
const entryExternalUrl = ref('');
const entryFeatured = ref(false);
const entrySeoAmJson = ref('{}');
const entrySeoEnJson = ref('{}');
const selectedEntry = ref<CorporateEntryRecord | null>(null);
const mediaTitle = ref('');
const mediaDescription = ref('');
const mediaFile = ref<File | null>(null);

function parseJsonObject(value: string, label: string): Record<string, unknown> {
  let parsed: unknown;
  try { parsed = JSON.parse(value); } catch { throw new Error(`${label} must contain valid JSON.`); }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error(`${label} must be a JSON object.`);
  return parsed as Record<string, unknown>;
}

function safePreviewUrl(value: string): string {
  return resolveCorporateMediaUrl(value);
}

const previewHeroImage = computed(() => {
  const hero = sectionsDraft.value.find((section) => section.type === 'hero');
  return hero ? safePreviewUrl(hero.content[pagePreviewLocale.value].image_url) : '';
});

function isCommunitySection(section: Pick<EditableSection, 'type'>): boolean {
  return ['community_responsibility', 'community-responsibility', 'responsibility'].includes(section.type.toLowerCase());
}

function normalizeSections(input: readonly Record<string, unknown>[] = []): EditableSection[] {
  return input.map((raw, index) => {
    const source = raw.content && typeof raw.content === 'object' && !Array.isArray(raw.content)
      ? raw.content as Record<string, unknown>
      : {};
    const locale = (key: 'am' | 'en'): EditableLocaleContent => {
      const value = source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])
        ? source[key] as Record<string, unknown>
        : {};
      const items = Array.isArray(value.items) ? value.items.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object' && !Array.isArray(item)) : [];
      return {
        ...value,
        title: String(value.title ?? ''),
        body: String(value.body ?? ''),
        cta_label: String(value.cta_label ?? ''),
        cta_url: String(value.cta_url ?? ''),
        image_url: String(value.image_url ?? ''),
        image_alt: String(value.image_alt ?? ''),
        media_url: String(value.media_url ?? ''),
        media_mime: String(value.media_mime ?? ''),
        media_caption: String(value.media_caption ?? ''),
        items: items.map((item) => ({ ...item, title: String(item.title ?? ''), body: String(item.body ?? item.description ?? '') })),
      };
    };
    return {
      ...raw,
      id: String(raw.id ?? `section-${index + 1}`),
      type: String(raw.type ?? 'text'),
      content: {
        ...source,
        am: locale('am'),
        en: locale('en'),
        visible: source.visible !== false,
      },
    } as EditableSection;
  });
}

function addSection(): void {
  sectionsDraft.value.push({
    id: `section-${Date.now()}-${sectionsDraft.value.length + 1}`,
    type: 'text',
    content: {
      visible: true,
      am: { title: '', body: '', items: [], cta_label: '', cta_url: '', image_url: '', image_alt: '', media_url: '', media_mime: '', media_caption: '' },
      en: { title: '', body: '', items: [], cta_label: '', cta_url: '', image_url: '', image_alt: '', media_url: '', media_mime: '', media_caption: '' },
    },
  });
}

function applyApprovedMedia(section: EditableSection, locale: 'am' | 'en', event: Event): void {
  const target = event.target;
  const publicId = target instanceof HTMLSelectElement ? target.value : '';
  if (!publicId) return;
  const asset = approvedMedia.value.find((entry) => entry.public_id === publicId);
  if (!asset) return;
  const assetUrl = corporateMediaAssetUrl(asset.public_id);
  const title = asset.translations[locale]?.title ?? asset.translations.am?.title ?? asset.translations.en?.title ?? '';
  const mime = String(asset.asset_mime ?? '').toLowerCase();
  if (mime.startsWith('image/')) {
    section.content[locale].image_url = assetUrl;
    section.content[locale].media_url = '';
    section.content[locale].media_mime = '';
    if (!section.content[locale].image_alt.trim()) section.content[locale].image_alt = title;
  } else if (mime === 'application/pdf' || mime === 'video/mp4') {
    section.content[locale].media_url = assetUrl;
    section.content[locale].media_mime = mime;
    section.content[locale].image_url = '';
    section.content[locale].media_caption = title;
  }
}

function addSectionItem(section: EditableSection, locale: 'am' | 'en'): void {
  section.content[locale].items.push({ title: '', body: '' });
}

function removeSectionItem(section: EditableSection, locale: 'am' | 'en', index: number): void {
  section.content[locale].items.splice(index, 1);
}

function moveSection(index: number, direction: -1 | 1): void {
  const target = index + direction;
  if (target < 0 || target >= sectionsDraft.value.length) return;
  const next = [...sectionsDraft.value];
  [next[index], next[target]] = [next[target], next[index]];
  sectionsDraft.value = next;
}

function removeSection(index: number): void {
  if (isCommunitySection(sectionsDraft.value[index])) return;
  sectionsDraft.value.splice(index, 1);
}

function serializedSections(): readonly Record<string, unknown>[] {
  return sectionsDraft.value.map((section, index) => ({
    ...section,
    id: section.id || `section-${index + 1}`,
  }));
}

async function refresh(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    if (tab.value === 'pages') {
      const [loadedPages, media] = await Promise.all([
        listAllCorporatePages(showDeleted.value),
        listAllCorporateMedia(),
      ]);
      pages.value = loadedPages;
      approvedMedia.value = media.filter((entry) => entry.status === 'published' && entry.is_enabled && entry.payload?.scan_status === 'clean' && !entry.deleted_at && !entry.archived_at);
    } else if (tab.value === 'editorial') {
      entries.value = await listAllCorporateEntries(showDeleted.value);
    } else {
      inquiries.value = await listAllCorporateInquiries();
    }
  } catch {
    error.value = 'Unable to load this queue. Confirm your permission and API availability.';
  } finally {
    loading.value = false;
  }
}

async function createPage(): Promise<void> {
  saving.value = true;
  error.value = '';
  notice.value = '';
  try {
    const sections = serializedSections();
    if (pageKey.value.trim() === 'home' && !sections.some((section) =>
      ['community_responsibility', 'community-responsibility', 'responsibility'].includes(String(section.type ?? '').toLowerCase()) &&
      section.content && typeof section.content === 'object' &&
      !Array.isArray(section.content) &&
      (section.content as Record<string, unknown>).am && (section.content as Record<string, unknown>).en
    )) {
      throw new Error('The permanent Community Responsibility section must be present in both languages on the homepage.');
    }
    const draft = {
      page_key: pageKey.value.trim(),
      slug_am: slugAm.value.trim(),
      slug_en: slugEn.value.trim(),
      translations: {
        am: { title: titleAm.value.trim(), summary: summaryAm.value.trim(), body: bodyAm.value.trim() },
        en: { title: titleEn.value.trim(), summary: summaryEn.value.trim(), body: bodyEn.value.trim() },
      },
      sections,
      seo: {
        am: parseJsonObject(pageSeoAmJson.value, 'Amharic page SEO') as Record<string, string>,
        en: parseJsonObject(pageSeoEnJson.value, 'English page SEO') as Record<string, string>,
      },
    };
    if (selectedPage.value) await updateCorporatePage(selectedPage.value, draft);
    else await createCorporatePage(draft);
    notice.value = 'Draft saved. A separate reviewer must approve it before publication.';
    selectedPage.value = null;
    pageKey.value = ''; slugAm.value = ''; slugEn.value = '';
    titleAm.value = ''; titleEn.value = ''; summaryAm.value = ''; summaryEn.value = '';
    bodyAm.value = ''; bodyEn.value = ''; sectionsDraft.value = []; pageSeoAmJson.value = '{}'; pageSeoEnJson.value = '{}';
    await refresh();
  } catch {
    error.value = 'Draft could not be saved. Check unique slugs, required fields and your permission.';
  } finally {
    saving.value = false;
  }
}


function editPage(page: CorporatePageRecord): void {
  selectedPage.value = page;
  pageKey.value = page.page_key;
  slugAm.value = page.slug_am ?? '';
  slugEn.value = page.slug_en ?? '';
  titleAm.value = page.translations.am?.title ?? '';
  titleEn.value = page.translations.en?.title ?? '';
  summaryAm.value = page.translations.am?.summary ?? '';
  summaryEn.value = page.translations.en?.summary ?? '';
  bodyAm.value = page.translations.am?.body ?? '';
  bodyEn.value = page.translations.en?.body ?? '';
  sectionsDraft.value = normalizeSections(page.sections ?? []);
  pageSeoAmJson.value = JSON.stringify(page.seo?.am ?? {}, null, 2);
  pageSeoEnJson.value = JSON.stringify(page.seo?.en ?? {}, null, 2);
}

function clearPageEditor(): void {
  selectedPage.value = null;
  pageKey.value = ''; slugAm.value = ''; slugEn.value = '';
  titleAm.value = ''; titleEn.value = ''; summaryAm.value = ''; summaryEn.value = '';
  bodyAm.value = ''; bodyEn.value = '';
  sectionsDraft.value = []; pageSeoAmJson.value = '{}'; pageSeoEnJson.value = '{}';
}

async function pageAction(page: CorporatePageRecord, decision: 'approve' | 'publish' | 'schedule' | 'unpublish' | 'reject' | 'request_changes'): Promise<void> {
  saving.value = true;
  error.value = '';
  try {
    await reviewCorporatePage(page, decision, decision === 'schedule' ? scheduleAt.value : undefined, ['reject', 'request_changes'].includes(decision) ? pageReviewNote.value.trim() : undefined);
    if (['reject', 'request_changes'].includes(decision)) pageReviewNote.value = '';
    notice.value = `Page ${decision} action completed.`;
    await refresh();
  } catch {
    error.value = 'Action rejected. The page may have changed, be incomplete, or require an independent reviewer.';
  } finally {
    saving.value = false;
  }
}


async function pageLifecycle(page: CorporatePageRecord, action: CorporateLifecycleAction): Promise<void> {
  if (action === 'delete' && !window.confirm('Delete this archived page? It will be soft-deleted and can be restored.')) return;
  saving.value = true;
  error.value = '';
  try {
    await updateCorporatePageLifecycle(page, action);
    notice.value = `Page ${action} completed. Version advanced.`;
    await refresh();
  } catch {
    error.value = 'Lifecycle action rejected. Refresh the register; the item may have changed or require archiving first.';
  } finally { saving.value = false; }
}

async function entryLifecycle(entry: CorporateEntryRecord, action: CorporateLifecycleAction): Promise<void> {
  if (action === 'delete' && !window.confirm('Delete this archived entry? It will be soft-deleted and can be restored.')) return;
  saving.value = true;
  error.value = '';
  try {
    await updateCorporateEntryLifecycle(entry, action);
    notice.value = `Content ${action} completed. Version advanced.`;
    await refresh();
  } catch {
    error.value = 'Lifecycle action rejected. Refresh the register; the item may have changed or require archiving first.';
  } finally { saving.value = false; }
}

async function createEntry(): Promise<void> {
  saving.value = true; error.value = ''; notice.value = '';
  try {
    const draft = {
      entry_type: entryType.value,
      slug_am: entrySlugAm.value.trim(),
      slug_en: entrySlugEn.value.trim(),
      translations: {
        am: { title: entryTitleAm.value.trim(), summary: entrySummaryAm.value.trim(), body: entryBodyAm.value.trim() },
        en: { title: entryTitleEn.value.trim(), summary: entrySummaryEn.value.trim(), body: entryBodyEn.value.trim() },
      },
      payload: {
        category: entryCategory.value.trim(),
        location: entryLocation.value.trim(),
        start_date: entryStartDate.value || null,
        end_date: entryEndDate.value || null,
        url: entryExternalUrl.value.trim(),
        featured: entryFeatured.value,
      },
      seo: {
        am: parseJsonObject(entrySeoAmJson.value, 'Amharic entry SEO') as Record<string, string>,
        en: parseJsonObject(entrySeoEnJson.value, 'English entry SEO') as Record<string, string>,
      },
    };
    if (selectedEntry.value) await updateCorporateEntry(selectedEntry.value, { slug_am: draft.slug_am, slug_en: draft.slug_en, translations: draft.translations, payload: draft.payload, seo: draft.seo });
    else await createCorporateEntry(draft);
    selectedEntry.value = null;
    notice.value = 'Bilingual editorial draft saved. It requires independent approval.';
    entrySlugAm.value = ''; entrySlugEn.value = ''; entryTitleAm.value = ''; entryTitleEn.value = '';
    entryBodyAm.value = ''; entryBodyEn.value = ''; entrySummaryAm.value = ''; entrySummaryEn.value = ''; entryCategory.value = ''; entryLocation.value = ''; entryStartDate.value = ''; entryEndDate.value = ''; entryExternalUrl.value = ''; entryFeatured.value = false; entrySeoAmJson.value = '{}'; entrySeoEnJson.value = '{}';
    await refresh();
  } catch { error.value = 'Could not create this draft. Check slugs, bilingual titles and your permissions.'; }
  finally { saving.value = false; }
}



function selectMediaFile(event: Event): void {
  const target = event.target;
  mediaFile.value = target instanceof HTMLInputElement ? target.files?.[0] ?? null : null;
}


function editEntry(entry: CorporateEntryRecord): void {
  selectedEntry.value = entry;
  entryType.value = entry.entry_type;
  entrySlugAm.value = entry.slug_am ?? '';
  entrySlugEn.value = entry.slug_en ?? '';
  entryTitleAm.value = entry.translations.am?.title ?? '';
  entryTitleEn.value = entry.translations.en?.title ?? '';
  entryBodyAm.value = entry.translations.am?.body ?? '';
  entryBodyEn.value = entry.translations.en?.body ?? '';
  entrySummaryAm.value = entry.translations.am?.summary ?? '';
  entrySummaryEn.value = entry.translations.en?.summary ?? '';
  entryCategory.value = String(entry.payload?.category ?? '');
  entryLocation.value = String(entry.payload?.location ?? '');
  entryStartDate.value = String(entry.payload?.start_date ?? '');
  entryEndDate.value = String(entry.payload?.end_date ?? '');
  entryExternalUrl.value = String(entry.payload?.url ?? '');
  entryFeatured.value = entry.payload?.featured === true;
  entrySeoAmJson.value = JSON.stringify(entry.seo?.am ?? {}, null, 2);
  entrySeoEnJson.value = JSON.stringify(entry.seo?.en ?? {}, null, 2);
}

async function uploadMedia(): Promise<void> {
  if (!mediaFile.value) return;
  saving.value = true; error.value = ''; notice.value = '';
  try {
    const result = await uploadCorporateMedia(mediaTitle.value.trim(), mediaDescription.value.trim(), mediaFile.value, 'am');
    notice.value = `Media received: ${result.reference}. It is quarantined pending scan and approval.`;
    mediaTitle.value = ''; mediaDescription.value = ''; mediaFile.value = null;
    await refresh();
  } catch { error.value = 'Media upload failed. Allowed formats: JPG, PNG, WebP, PDF or MP4; maximum 10 MB.'; }
  finally { saving.value = false; }
}

async function scanEntry(entry: CorporateEntryRecord): Promise<void> {
  saving.value = true; error.value = '';
  try {
    const result = await scanCorporateMedia(entry);
    notice.value = `Media scan verdict: ${result.scan_status}.`;
    await refresh();
  } catch {
    error.value = 'Scanner unavailable or asset invalid. The media remains quarantined and cannot be published.';
  } finally { saving.value = false; }
}

async function entryAction(entry: CorporateEntryRecord, decision: 'approve' | 'publish' | 'reject' | 'unpublish'): Promise<void> {
  saving.value = true;
  error.value = '';
  try {
    await reviewCorporateEntry(entry, decision);
    notice.value = `Submission ${decision} action completed.`;
    await refresh();
  } catch {
    error.value = 'Submission action rejected. Check its state and version; quarantined media cannot be published before scanning.';
  } finally {
    saving.value = false;
  }
}

async function inquiryStatus(inquiry: CorporateInquiryRecord, status: string): Promise<void> {
  try {
    await updateCorporateInquiry(inquiry, status);
    notice.value = 'Inquiry status updated.';
    await refresh();
  } catch {
    error.value = 'Inquiry status could not be updated.';
  }
}

async function openPageHistory(page: CorporatePageRecord): Promise<void> {
  showHistory.value = true;
  historyTitle.value = page.translations.am?.title ?? page.page_key;
  historyLoading.value = true;
  history.value = [];
  try { history.value = (await getCorporatePageHistory(page)).data; }
  catch { error.value = 'Unable to load this page history. Confirm your permission and API availability.'; }
  finally { historyLoading.value = false; }
}

async function openEntryHistory(entry: CorporateEntryRecord): Promise<void> {
  showHistory.value = true;
  historyTitle.value = entry.translations.am?.title ?? entry.entry_type;
  historyLoading.value = true;
  history.value = [];
  try { history.value = (await getCorporateEntryHistory(entry)).data; }
  catch { error.value = 'Unable to load this editorial history. Confirm your permission and API availability.'; }
  finally { historyLoading.value = false; }
}

function closeHistory(): void {
  showHistory.value = false;
  history.value = [];
  historyTitle.value = '';
}

function setTab(next: 'pages' | 'editorial' | 'inquiries'): void {
  tab.value = next;
  void refresh();
}

onMounted(() => void refresh());
</script>

<template>
  <div class="corporate-admin">
    <PageHeader title="Corporate publishing" subtitle="Manage public pages, editorial submissions and incoming inquiries." />
    <Card>
      <nav class="corporate-admin__tabs" aria-label="Corporate publishing sections">
        <button type="button" :aria-pressed="tab === 'pages'" @click="setTab('pages')">Pages and homepage</button>
        <button type="button" :aria-pressed="tab === 'editorial'" @click="setTab('editorial')">News, media and listings</button>
        <button type="button" :aria-pressed="tab === 'inquiries'" @click="setTab('inquiries')">Contact inquiries</button>
      </nav>
      <p v-if="error" class="corporate-admin__error" role="alert">{{ error }}</p>
      <p v-if="notice" class="corporate-admin__notice" role="status">{{ notice }}</p>
      <p v-if="loading" role="status">Loading…</p>
      <section v-if="showHistory" class="corporate-admin__history" aria-labelledby="history-heading">
        <div class="corporate-admin__builder-heading">
          <div><h2 id="history-heading">Version history · {{ historyTitle }}</h2><p class="corporate-admin__help">Recorded editor, action, version and approval events for this content item.</p></div>
          <button type="button" @click="closeHistory">Close history</button>
        </div>
        <p v-if="historyLoading" role="status">Loading history…</p>
        <ol v-else-if="history.length">
          <li v-for="event in history" :key="event.id">
            <strong>{{ event.action }}</strong>
            <span>v{{ event.new_values.version ?? event.old_values.version ?? '—' }} · {{ event.new_values.status ?? event.old_values.status ?? '—' }}</span>
            <small>{{ event.actor_email || (event.actor_id ? `User #${event.actor_id}` : 'Unknown actor') }} · {{ new Date(event.created_at).toLocaleString() }}</small>
            <p v-if="event.new_values.changed_fields?.length">Changed: {{ event.new_values.changed_fields.join(', ') }}</p>
            <p v-if="event.new_values.moderation_note">Reviewer note: {{ event.new_values.moderation_note }}</p>
          </li>
        </ol>
        <p v-else-if="!historyLoading">No history events recorded.</p>
      </section>

      <section v-if="tab === 'pages'" aria-labelledby="pages-heading">
        <h2 id="pages-heading">Create a bilingual page draft</h2>
        <form class="corporate-admin__form" @submit.prevent="createPage">
          <label>Page key <input v-model="pageKey" required maxlength="100" pattern="[A-Za-z0-9_-]+" placeholder="about-arna" /></label>
          <label>Amharic slug <input v-model="slugAm" required maxlength="180" /></label>
          <label>English slug <input v-model="slugEn" required maxlength="180" /></label>
          <label>Amharic title <input v-model="titleAm" required maxlength="180" /></label>
          <label>English title <input v-model="titleEn" required maxlength="180" /></label>
          <label>Amharic summary <textarea v-model="summaryAm" rows="2" maxlength="500" /></label>
          <label>English summary <textarea v-model="summaryEn" rows="2" maxlength="500" /></label>
          <label>Amharic body <textarea v-model="bodyAm" rows="4" maxlength="12000" /></label>
          <label>English body <textarea v-model="bodyEn" rows="4" maxlength="12000" /></label>
          <div class="corporate-admin__section-builder">
            <div class="corporate-admin__builder-heading">
              <div><h3>Page section composition</h3><p class="corporate-admin__help">Add bilingual sections, edit each language independently, reorder sections and control visibility. The permanent Community Responsibility section cannot be removed from the homepage.</p></div>
              <button type="button" :disabled="saving" @click="addSection">Add section</button>
            </div>
            <fieldset v-for="(section, index) in sectionsDraft" :key="section.id" class="corporate-admin__section-card">
              <legend>Section {{ index + 1 }} · {{ section.type }}</legend>
              <div class="corporate-admin__section-toolbar">
                <label>Section type
                  <select v-model="section.type" :disabled="isCommunitySection(section)">
                    <option value="hero">Hero / visual banner</option><option value="text">Editorial text</option><option value="feature_grid">Feature cards</option><option value="business_areas">Business areas</option><option value="metric_grid">Metric widgets</option><option value="location_map">Interactive location map</option><option value="timeline">Timeline</option><option value="gallery">Gallery</option><option value="quote">Quote / statement</option><option value="call_to_action">Call to action</option><option value="media">Media</option><option value="news">News</option><option value="community_responsibility">Community Responsibility</option><option value="contact">Contact</option>
                  </select>
                </label>
                <label class="corporate-admin__visibility"><input v-model="section.content.visible" type="checkbox" :disabled="isCommunitySection(section)" /> Visible on public site</label>
                <div class="corporate-admin__actions">
                  <button type="button" :disabled="saving || index === 0" @click="moveSection(index, -1)">Move up</button>
                  <button type="button" :disabled="saving || index === sectionsDraft.length - 1" @click="moveSection(index, 1)">Move down</button>
                  <button type="button" :disabled="saving || isCommunitySection(section)" @click="removeSection(index)">Remove</button>
                </div>
              </div>
              <div class="corporate-admin__section-languages">
                <fieldset><legend>አማርኛ</legend>
                  <label>ርዕስ <input v-model="section.content.am.title" maxlength="180" /></label>
                  <label>ይዘት <textarea v-model="section.content.am.body" rows="3" maxlength="12000" /></label>
                  <label>የአዝራር ጽሑፍ <input v-model="section.content.am.cta_label" maxlength="100" /></label>
                  <label>የአዝራር አገናኝ <input v-model="section.content.am.cta_url" maxlength="1000" /></label>
                  <label>የምስል አገናኝ <input v-model="section.content.am.image_url" maxlength="1000" /></label>
                  <label>የሚዲያ ቤተ-መጽሐፍት <select @change="applyApprovedMedia(section, 'am', $event)"><option value="">የተፈቀደ ሚዲያ ይምረጡ</option><option v-for="asset in approvedMedia" :key="asset.public_id" :value="asset.public_id">{{ asset.translations.am?.title || asset.translations.en?.title || asset.public_id }} · {{ asset.asset_mime || 'media' }}</option></select></label>
                  <label>የምስል መግለጫ <input v-model="section.content.am.image_alt" maxlength="300" /></label>
                  <label>የሚዲያ መግለጫ <input v-model="section.content.am.media_caption" maxlength="300" /></label>
                  <div class="corporate-admin__items"><h4>የይዘት ንጥሎች</h4>
                    <div v-for="(item, itemIndex) in section.content.am.items" :key="itemIndex" class="corporate-admin__item-editor">
                      <label>ርዕስ <input v-model="item.title" maxlength="180" /></label>
                      <label>መግለጫ <textarea v-model="item.body" rows="2" maxlength="2000" /></label>
                      <details class="corporate-admin__widget-fields"><summary>የካርድ፣ መለኪያና ካርታ ተጨማሪ መረጃ</summary>
                        <label>መለያ / ርዕስ <input v-model="item.label" maxlength="120" /></label>
                        <label>የመለኪያ ዋጋ <input v-model="item.value" maxlength="80" /></label>
                        <label>ቦታ <input v-model="item.location" maxlength="180" /></label>
                        <label>Latitude <input v-model="item.latitude" type="number" step="any" min="-90" max="90" /></label>
                        <label>Longitude <input v-model="item.longitude" type="number" step="any" min="-180" max="180" /></label>
                        <label>አገናኝ URL <input v-model="item.url" maxlength="1000" /></label>
                        <label>የምስል URL <input v-model="item.image_url" maxlength="1000" /></label>
                        <label>የምስል መግለጫ <input v-model="item.image_alt" maxlength="300" /></label>
                        <label>ቀን / ወቅት <input v-model="item.date" maxlength="100" /></label>
                        <label>ሁኔታ <input v-model="item.status" maxlength="100" /></label>
                      </details>
                      <button type="button" :disabled="saving" @click="removeSectionItem(section, 'am', itemIndex)">አስወግድ</button>
                    </div>
                    <button type="button" :disabled="saving" @click="addSectionItem(section, 'am')">ንጥል ጨምር</button>
                  </div>
                </fieldset>
                <fieldset><legend>English</legend>
                  <label>Title <input v-model="section.content.en.title" maxlength="180" /></label>
                  <label>Body <textarea v-model="section.content.en.body" rows="3" maxlength="12000" /></label>
                  <label>Call-to-action label <input v-model="section.content.en.cta_label" maxlength="100" /></label>
                  <label>Call-to-action URL <input v-model="section.content.en.cta_url" maxlength="1000" /></label>
                  <label>Image URL <input v-model="section.content.en.image_url" maxlength="1000" /></label>
                  <label>Approved media library <select @change="applyApprovedMedia(section, 'en', $event)"><option value="">Select approved media</option><option v-for="asset in approvedMedia" :key="asset.public_id" :value="asset.public_id">{{ asset.translations.en?.title || asset.translations.am?.title || asset.public_id }} · {{ asset.asset_mime || 'media' }}</option></select></label>
                  <label>Image alternative text <input v-model="section.content.en.image_alt" maxlength="300" /></label>
                  <label>Media caption <input v-model="section.content.en.media_caption" maxlength="300" /></label>
                  <div class="corporate-admin__items"><h4>Content items</h4>
                    <div v-for="(item, itemIndex) in section.content.en.items" :key="itemIndex" class="corporate-admin__item-editor">
                      <label>Title <input v-model="item.title" maxlength="180" /></label>
                      <label>Description <textarea v-model="item.body" rows="2" maxlength="2000" /></label>
                      <details class="corporate-admin__widget-fields"><summary>Card, metric and map data</summary>
                        <label>Eyebrow / metric label <input v-model="item.label" maxlength="120" /></label>
                        <label>Metric value <input v-model="item.value" maxlength="80" /></label>
                        <label>Location <input v-model="item.location" maxlength="180" /></label>
                        <label>Latitude <input v-model="item.latitude" type="number" step="any" min="-90" max="90" /></label>
                        <label>Longitude <input v-model="item.longitude" type="number" step="any" min="-180" max="180" /></label>
                        <label>Link URL <input v-model="item.url" maxlength="1000" /></label>
                        <label>Image URL <input v-model="item.image_url" maxlength="1000" /></label>
                        <label>Image alternative text <input v-model="item.image_alt" maxlength="300" /></label>
                        <label>Date / period <input v-model="item.date" maxlength="100" /></label>
                        <label>Status <input v-model="item.status" maxlength="100" /></label>
                      </details>
                      <button type="button" :disabled="saving" @click="removeSectionItem(section, 'en', itemIndex)">Remove</button>
                    </div>
                    <button type="button" :disabled="saving" @click="addSectionItem(section, 'en')">Add item</button>
                  </div>
                </fieldset>
              </div>
            </fieldset>
          </div>
          <section class="corporate-admin__draft-preview" aria-label="Unsaved public page preview">
            <div class="corporate-admin__builder-heading">
              <div><h3>Draft preview</h3><p class="corporate-admin__help">Preview the current unsaved page content. It remains private until independently approved and published.</p></div>
              <button type="button" :aria-expanded="showPagePreview" @click="showPagePreview = !showPagePreview">{{ showPagePreview ? 'Hide preview' : 'Preview draft' }}</button>
            </div>
            <div v-if="showPagePreview" class="corporate-admin__preview-surface" :lang="pagePreviewLocale">
              <div class="corporate-admin__actions" role="group" aria-label="Preview language">
                <button type="button" :aria-pressed="pagePreviewLocale === 'am'" @click="pagePreviewLocale = 'am'">አማርኛ</button>
                <button type="button" :aria-pressed="pagePreviewLocale === 'en'" @click="pagePreviewLocale = 'en'">English</button>
              </div>
              <p class="eyebrow">{{ pageKey || 'corporate-page' }}</p>
              <img v-if="previewHeroImage" class="corporate-admin__preview-image" :src="previewHeroImage" :alt="pagePreviewLocale === 'am' ? titleAm : titleEn" />
              <CorporateContentRenderer
                :sections="sectionsDraft"
                :locale="pagePreviewLocale"
                :page-title="pagePreviewLocale === 'am' ? titleAm : titleEn"
              />
              <p v-if="pagePreviewLocale === 'am' ? bodyAm : bodyEn" class="corporate-admin__preview-body">{{ pagePreviewLocale === 'am' ? bodyAm : bodyEn }}</p>
            </div>
          </section>
          <label>Amharic SEO metadata — JSON <textarea v-model="pageSeoAmJson" rows="5" spellcheck="false" /></label>
          <label>English SEO metadata — JSON <textarea v-model="pageSeoEnJson" rows="5" spellcheck="false" /></label>
          <button type="submit" :disabled="saving">{{ selectedPage ? "Update draft" : "Save draft" }}</button>
          <button v-if="selectedPage" type="button" :disabled="saving" @click="clearPageEditor">Cancel edit</button>
        </form>
        <h2>Page register</h2>
        <aside v-if="!loading && pages.length === 0" class="corporate-admin__empty-state" role="status" data-testid="corporate-cms-empty-state">
          <h3>No corporate pages have been loaded</h3>
          <p>The bilingual baseline page set is included in the API repository, but it is not inserted automatically. Load it as private drafts through Plesk Scheduled Tasks using the site's PHP 8.3 CLI after confirming that the corporate page lifecycle migration is applied. Do not expose a public web route or temporary PHP script for this operation.</p>
          <p><strong>Initial page set:</strong> Home, About, Vision/Mission/Values, Business Areas, Governance and Leadership, Community Responsibility, Public Disclosures, and Contact.</p>
          <p><strong>Targeted command:</strong> <code>php artisan db:seed --class=CorporateSiteBaselineSeeder --force</code></p>
          <p>This idempotent seeder inserts only missing pages. Every page remains a draft; it does not approve or publish anything. Each page requires independent review before publication.</p>
        </aside>
        <label>Reviewer note (required for rejection or requested changes) <input v-model="pageReviewNote" maxlength="1000" /></label>
        <label class="corporate-admin__visibility"><input v-model="showDeleted" type="checkbox" @change="refresh" /> Show archived and deleted records</label>
        <ul class="corporate-admin__list">
          <li v-for="page in pages" :key="page.id">
            <div><strong>{{ page.translations?.am?.title ?? page.page_key }}</strong><small>{{ page.slug_en }} · v{{ page.version }} · {{ page.status }}</small></div>
            <div class="corporate-admin__actions">
              <button type="button" :disabled="saving" @click="editPage(page)">Edit</button>
              <button type="button" :disabled="saving" @click="openPageHistory(page)">History</button>
              <button v-if="page.status === 'draft' && page.translations.am?.title && page.translations.en?.title && page.slug_am && page.slug_en" type="button" :disabled="saving" @click="pageAction(page, 'approve')">Approve</button>
              <button v-if="page.status === 'approved'" type="button" :disabled="saving" @click="pageAction(page, 'publish')">Publish</button>
              <button v-if="['draft', 'approved'].includes(page.status)" type="button" :disabled="saving || !pageReviewNote.trim()" @click="pageAction(page, 'request_changes')">Request changes</button>
              <button v-if="['draft', 'approved'].includes(page.status)" type="button" :disabled="saving || !pageReviewNote.trim()" @click="pageAction(page, 'reject')">Reject</button>
              <input v-if="page.status === 'approved'" v-model="scheduleAt" aria-label="Schedule date and time" type="datetime-local" />
              <button v-if="page.status === 'approved'" type="button" :disabled="saving || !scheduleAt" @click="pageAction(page, 'schedule')">Schedule</button>
              <button v-if="page.status === 'published' || page.status === 'scheduled'" type="button" :disabled="saving" @click="pageAction(page, 'unpublish')">Unpublish</button>
              <button v-if="page.status !== 'archived' && page.is_enabled" type="button" :disabled="saving" @click="pageLifecycle(page, 'disable')">Disable</button>
              <button v-if="page.status !== 'archived' && !page.is_enabled" type="button" :disabled="saving" @click="pageLifecycle(page, 'enable')">Enable</button>
              <button v-if="page.status !== 'archived'" type="button" :disabled="saving" @click="pageLifecycle(page, 'archive')">Archive</button>
              <button v-if="page.status === 'archived'" type="button" :disabled="saving" @click="pageLifecycle(page, 'restore')">Restore</button>
              <button v-if="page.status === 'archived' && !page.deleted_at" type="button" :disabled="saving" @click="pageLifecycle(page, 'delete')">Delete</button>
            </div>
          </li>
        </ul>
      </section>

      <section v-else-if="tab === 'editorial'" aria-labelledby="editorial-heading">
        <h2 id="editorial-heading">Editorial and listing moderation</h2>
        <form class="corporate-admin__form" @submit.prevent="uploadMedia">
          <h3>Upload media to private quarantine</h3>
          <label>Media title <input v-model="mediaTitle" required maxlength="180" /></label>
          <label>Description <textarea v-model="mediaDescription" rows="2" maxlength="2000" /></label>
          <label>Asset file <input required type="file" accept=".jpg,.jpeg,.png,.webp,.pdf,.mp4" @change="selectMediaFile" /></label>
          <button type="submit" :disabled="saving || !mediaFile">Upload for review</button>
        </form>
        <form class="corporate-admin__form" @submit.prevent="createEntry">
          <label>Content type <select v-model="entryType"><option value="news">News</option><option value="announcement">Announcement</option><option value="blog">Blog / insights</option><option value="publication">Publication</option><option value="media">Media metadata</option><option value="career">Career</option><option value="opportunity">Opportunity</option><option value="business">Business / subsidiary</option><option value="service">Service</option><option value="advertisement">Advertisement</option><option value="marketplace">Marketplace</option></select></label>
          <label>Amharic slug <input v-model="entrySlugAm" required /></label><label>English slug <input v-model="entrySlugEn" required /></label>
          <label>Amharic title <input v-model="entryTitleAm" required /></label><label>English title <input v-model="entryTitleEn" required /></label>
          <label>Amharic summary <textarea v-model="entrySummaryAm" rows="2" maxlength="500" /></label><label>English summary <textarea v-model="entrySummaryEn" rows="2" maxlength="500" /></label>
          <label>Amharic body <textarea v-model="entryBodyAm" rows="4" maxlength="12000" /></label><label>English body <textarea v-model="entryBodyEn" rows="4" maxlength="12000" /></label>
          <h3>Structured content details</h3>
          <p class="corporate-admin__help">Add common metadata for the public card or detail page. Amharic and English titles, summaries and body copy are edited independently above.</p>
          <label>Category / tag <input v-model="entryCategory" maxlength="100" /></label>
          <label>Location <input v-model="entryLocation" maxlength="180" /></label>
          <label>Start date <input v-model="entryStartDate" type="date" /></label>
          <label>End date <input v-model="entryEndDate" type="date" /></label>
          <label class="corporate-admin__wide">Public URL <input v-model="entryExternalUrl" type="url" maxlength="1000" placeholder="https://" /></label>
          <label class="corporate-admin__visibility"><input v-model="entryFeatured" type="checkbox" /> Feature this item</label>
          <label>Amharic SEO metadata — JSON <textarea v-model="entrySeoAmJson" rows="5" spellcheck="false" /></label>
          <label>English SEO metadata — JSON <textarea v-model="entrySeoEnJson" rows="5" spellcheck="false" /></label>
          <button type="submit" :disabled="saving">{{ selectedEntry ? "Update draft" : "Create draft" }}</button>
          <button v-if="selectedEntry" type="button" :disabled="saving" @click="selectedEntry = null">Cancel edit</button>
        </form>
        <p>News, announcements, publications, media, careers, opportunities, business/service profiles, advertising and marketplace submissions share the moderation queue.</p>
        <label class="corporate-admin__visibility"><input v-model="showDeleted" type="checkbox" @change="refresh" /> Show archived and deleted records</label>
        <ul class="corporate-admin__list">
          <li v-for="entry in entries" :key="entry.id">
            <div><strong>{{ entry.translations?.am?.title ?? entry.entry_type }}</strong><small>{{ entry.entry_type }} · {{ entry.status }} · v{{ entry.version }}</small></div>
            <div class="corporate-admin__actions">
              <button type="button" :disabled="saving" @click="editEntry(entry)">Edit</button>
              <button type="button" :disabled="saving" @click="openEntryHistory(entry)">History</button>
              <button v-if="entry.entry_type === 'media' && entry.status === 'draft'" type="button" :disabled="saving" @click="scanEntry(entry)">Run media scan</button>
              <button v-if="entry.status === 'draft' && entry.translations.am?.title && entry.translations.en?.title && entry.slug_am && entry.slug_en" type="button" :disabled="saving" @click="entryAction(entry, 'approve')">Approve</button>
              <button v-if="entry.status === 'approved'" type="button" :disabled="saving" @click="entryAction(entry, 'publish')">Publish</button>
              <button v-if="['draft', 'approved'].includes(entry.status)" type="button" :disabled="saving" @click="entryAction(entry, 'reject')">Reject</button>
              <button v-if="entry.status === 'published'" type="button" :disabled="saving" @click="entryAction(entry, 'unpublish')">Unpublish</button>
              <button v-if="entry.status !== 'archived' && entry.is_enabled" type="button" :disabled="saving" @click="entryLifecycle(entry, 'disable')">Disable</button>
              <button v-if="entry.status !== 'archived' && !entry.is_enabled" type="button" :disabled="saving" @click="entryLifecycle(entry, 'enable')">Enable</button>
              <button v-if="entry.status !== 'archived'" type="button" :disabled="saving" @click="entryLifecycle(entry, 'archive')">Archive</button>
              <button v-if="entry.status === 'archived'" type="button" :disabled="saving" @click="entryLifecycle(entry, 'restore')">Restore</button>
              <button v-if="entry.status === 'archived' && !entry.deleted_at" type="button" :disabled="saving" @click="entryLifecycle(entry, 'delete')">Delete</button>
            </div>
          </li>
        </ul>
      </section>

      <section v-else aria-labelledby="inquiries-heading">
        <h2 id="inquiries-heading">Contact and partnership inquiries</h2>
        <ul class="corporate-admin__list">
          <li v-for="inquiry in inquiries" :key="inquiry.id" class="corporate-admin__inquiry">
            <div><strong>{{ inquiry.subject }}</strong><small>{{ inquiry.name }} · {{ inquiry.email }} · {{ inquiry.inquiry_type }}</small><p>{{ inquiry.message }}</p></div>
            <label>Status
              <select :value="inquiry.status" @change="inquiryStatus(inquiry, ($event.target as HTMLSelectElement).value)">
                <option value="new">New</option><option value="assigned">Assigned</option><option value="in_progress">In progress</option><option value="resolved">Resolved</option><option value="closed">Closed</option><option value="spam">Spam</option>
              </select>
            </label>
          </li>
        </ul>
      </section>
    </Card>
  </div>
</template>

<style scoped>
.corporate-admin { display: grid; gap: 1rem; min-width: 0; }
.corporate-admin__tabs, .corporate-admin__actions { display: flex; flex-wrap: wrap; gap: .5rem; }
.corporate-admin__tabs { border-bottom: 1px solid var(--border-subtle); padding-bottom: .75rem; }
.corporate-admin button { min-height: 2.5rem; padding: .45rem .8rem; border: 1px solid var(--border-default); border-radius: .5rem; background: var(--surface-raised); color: var(--text-primary); }
.corporate-admin button[aria-pressed="true"] { border-color: var(--border-strong); font-weight: 700; }
.corporate-admin button:focus-visible, .corporate-admin input:focus-visible, .corporate-admin textarea:focus-visible, .corporate-admin select:focus-visible { outline: 3px solid var(--focus-ring); outline-offset: 2px; }
.corporate-admin button:disabled { opacity: .55; cursor: not-allowed; }
.corporate-admin__form { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .8rem; }
.corporate-admin__form label, .corporate-admin__inquiry label { display: grid; gap: .3rem; font-weight: 600; }
.corporate-admin__form h3, .corporate-admin__help, .corporate-admin__wide, .corporate-admin__section-builder { grid-column: 1 / -1; }
.corporate-admin__builder-heading, .corporate-admin__section-toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .75rem; }
.corporate-admin__section-card { display: grid; gap: .75rem; min-width: 0; margin: .75rem 0; border: 1px solid var(--border-subtle); border-radius: .6rem; padding: .9rem; }
.corporate-admin__section-card legend { padding: 0 .35rem; font-weight: 700; }
.corporate-admin__section-languages { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .75rem; }
.corporate-admin__section-languages fieldset { display: grid; gap: .6rem; min-width: 0; border: 1px solid var(--border-subtle); border-radius: .5rem; padding: .7rem; }
.corporate-admin__section-languages label { display: grid; gap: .3rem; }
.corporate-admin__items { display: grid; gap: .5rem; padding-top: .5rem; border-top: 1px solid var(--border-subtle); }
.corporate-admin__item-editor { display: grid; gap: .5rem; padding: .6rem; border: 1px dashed var(--border-subtle); border-radius: .4rem; }
.corporate-admin__visibility { display: inline-flex !important; align-items: center; gap: .45rem !important; }
.corporate-admin__visibility input { width: auto; }
.corporate-admin__help { margin: -.35rem 0 0; color: var(--text-muted); font-size: .85rem; line-height: 1.6; }
.corporate-admin textarea[spellcheck="false"] { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: .82rem; line-height: 1.55; }
.corporate-admin input, .corporate-admin textarea, .corporate-admin select { width: 100%; min-width: 0; border: 1px solid var(--border-default); border-radius: .4rem; padding: .55rem; background: var(--surface-base); color: var(--text-primary); }
.corporate-admin__list { list-style: none; padding: 0; display: grid; gap: .6rem; }
.corporate-admin__list li { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .8rem; border: 1px solid var(--border-subtle); border-radius: .5rem; padding: .8rem; }
.corporate-admin__list small { display: block; color: var(--text-muted); margin-top: .2rem; }
.corporate-admin__inquiry p { max-width: 70ch; white-space: pre-wrap; }
.corporate-admin__preview-image { display: block; width: 100%; max-height: 20rem; object-fit: cover; border-radius: .6rem; }
.corporate-admin__empty-state {
  display: grid;
  gap: var(--arna-space-2);
  margin-block: var(--arna-space-4);
  padding: var(--arna-space-4);
  border: 1px solid var(--arna-color-border-default);
  border-inline-start: 4px solid var(--arna-color-action-blue);
  border-radius: var(--arna-radius-md);
  background: var(--arna-color-surface-subtle);
}

.corporate-admin__empty-state h3,
.corporate-admin__empty-state p {
  margin: 0;
  overflow-wrap: anywhere;
}

.corporate-admin__empty-state p {
  color: var(--arna-color-text-secondary);
  line-height: var(--arna-line-height-body);
}

.corporate-admin__empty-state code {
  overflow-wrap: anywhere;
  color: var(--arna-color-text-primary);
}


.corporate-admin__widget-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.65rem;margin-block:.75rem;padding:.85rem;border:1px solid var(--arna-color-border-default);border-radius:var(--arna-radius-md);background:var(--arna-color-surface-subtle)}
.corporate-admin__widget-fields summary{grid-column:1/-1;cursor:pointer;font-weight:700}
.corporate-admin__widget-fields label{min-width:0}
.corporate-admin__preview-body{max-width:70ch;margin:1.5rem auto;line-height:1.7}
@media(max-width:760px){.corporate-admin__widget-fields{grid-template-columns:1fr}}

.corporate-admin__error { color: var(--status-danger-text); }
.corporate-admin__notice { color: var(--status-success-text); }
@media (max-width: 680px) { .corporate-admin__form, .corporate-admin__section-languages { grid-template-columns: 1fr; } .corporate-admin__list li { align-items: stretch; } }
 .corporate-admin__history { margin-block: 1.5rem; padding: 1rem; border: 1px solid var(--border-subtle); border-radius: .75rem; }
.corporate-admin__history ol { display: grid; gap: .75rem; padding-left: 1.5rem; }
.corporate-admin__history li { padding: .75rem; border: 1px solid var(--border-subtle); border-radius: .5rem; }
.corporate-admin__history small { display: block; color: var(--text-muted); margin-top: .25rem; }
.corporate-admin__preview-surface { margin-top: 1rem; padding: 1.5rem; border: 1px solid var(--arna-border-subtle, #cbd5e1); border-radius: 1rem; background: var(--arna-surface, #fff); }
.corporate-admin__preview-section { margin-top: 1.5rem; padding-top: 1rem; border-top: 1px solid var(--arna-border-subtle, #cbd5e1); }
.corporate-admin__preview-surface img { display: block; max-width: 100%; max-height: 24rem; object-fit: contain; border-radius: .75rem; }
.corporate-admin__preview-surface li { margin-block: .5rem; }
</style>
