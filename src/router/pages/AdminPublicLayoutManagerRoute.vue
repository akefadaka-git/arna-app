<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import PageHeader from '@/components/patterns/PageHeader';
import Card from '@/components/patterns/Card';
import CorporateMediaAsset from '@/public-site/components/CorporateMediaAsset.vue';
import {
  approvePublicLayout,
  getPublicLayoutDraft,
  listAllCorporateMedia,
  type CorporateEntryRecord,
  getPublicLayoutHistory,
  listAllCorporatePages,
  publishPublicLayout,
  savePublicLayoutDraft,
  restorePublicLayoutRevision,
  type PublicLayoutAdminRecord,
  type PublicLayoutRevision,
  type CorporatePageRecord,
} from '@/features/public-site/admin-api';
import { corporateMediaAssetUrl, fetchCorporateHome, fetchCorporatePage, type CorporateSitePage, type PublicLayoutConfig } from '@/features/public-site/api';

type LocaleLabel = { am: string; en: string };
type LinkDraft = { id: string; label: LocaleLabel; href: string; visible: boolean };
type ComponentLocaleDraft = { title: string; body: string; image_url: string; image_alt: string; media_url: string; media_mime: string; media_caption: string; cta_label: string; cta_url: string };
type LayoutDraft = {
  schema_version: 1;
  header: { sticky: boolean; show_brand: boolean; show_locale_switcher: boolean; show_search: boolean; navigation: LinkDraft[] };
  sidebar: { enabled: boolean; position: 'start' | 'end'; width: 'narrow' | 'normal' | 'wide'; groups: { id: string; title: LocaleLabel; links: LinkDraft[] }[] };
  footer: { columns: { id: string; title: LocaleLabel; links: LinkDraft[] }[]; show_contact: boolean; show_social: boolean; social_links: LinkDraft[]; copyright: LocaleLabel };
  theme: { content_width: 'narrow' | 'wide' | 'full'; density: 'compact' | 'comfortable' | 'spacious'; radius: 'small' | 'medium' | 'large' };
  components: { id: string; type: string; visible: boolean; content: { am: ComponentLocaleDraft; en: ComponentLocaleDraft } }[];
  page_templates: Record<string, string[]>;
  template_library: Record<string, string[]>;
  page_template_assignments: Record<string, string>;
};
type Region = 'header' | 'sidebar' | 'footer' | 'theme' | 'components';

const regions: { id: Region; label: string }[] = [
  { id: 'header', label: 'Header & navigation' },
  { id: 'sidebar', label: 'Sidebar' },
  { id: 'footer', label: 'Footer' },
  { id: 'theme', label: 'Theme & spacing' },
  { id: 'components', label: 'Reusable components' },
];
const componentTypes = ['hero', 'rich_text', 'image', 'call_to_action', 'quote', 'notice', 'divider', 'spacer'];
const defaultLink = (id: string, am: string, en: string, href: string): LinkDraft => ({ id, label: { am, en }, href, visible: true });
function baseline(): LayoutDraft {
  return {
    schema_version: 1,
    header: { sticky: false, show_brand: true, show_locale_switcher: true, show_search: false, navigation: [
      defaultLink('home', 'መነሻ', 'Home', '/'),
      defaultLink('legal', 'ሕጋዊ መረጃ', 'Legal', '/legal'),
      defaultLink('verify', 'ማረጋገጫ', 'Verification', '/verify'),
    ] },
    sidebar: { enabled: false, position: 'start', width: 'normal', groups: [] },
    footer: { columns: [], show_contact: false, show_social: false, social_links: [], copyright: { am: 'መብቱ በሕግ የተጠበቀ ነው', en: 'All rights reserved' } },
    theme: { content_width: 'wide', density: 'comfortable', radius: 'medium' },
    components: [],
    page_templates: {},
    template_library: {},
    page_template_assignments: {},
  };
}
const activeRegion = ref<Region>('header');
const draft = ref<LayoutDraft>(baseline());
const record = ref<PublicLayoutAdminRecord | null>(null);
const history = ref<PublicLayoutRevision[]>([]);
const loading = ref(true);
const saving = ref(false);
const error = ref('');
const notice = ref('');
const previewLocale = ref<'am' | 'en'>('am');
const previewPage = ref<CorporateSitePage | null>(null);
const templateRoute = ref('/');
const selectedTemplate = ref('');
const newTemplateName = ref('');
const builtInTemplateRoutes = [
  { path: '/', label: 'Homepage' },
  { path: '/legal', label: '/legal' },
  { path: '/verify', label: '/verify' },
  { path: '/contribute', label: '/contribute' },
];
const templateRoutes = ref([...builtInTemplateRoutes]);
const cmsPages = ref<CorporatePageRecord[]>([]);
const approvedMedia = ref<CorporateEntryRecord[]>([]);
const version = computed(() => record.value?.version ?? 0);
const status = computed(() => record.value?.status ?? 'draft');
const localeText = (label: LocaleLabel) => label[previewLocale.value] || label.en || label.am || '';
function cloneConfig(config: PublicLayoutConfig): LayoutDraft {
  const value = JSON.parse(JSON.stringify(config)) as LayoutDraft;
  value.template_library = { ...(value.template_library ?? {}) };
  value.page_template_assignments = { ...(value.page_template_assignments ?? {}) };
  value.page_templates = { ...(value.page_templates ?? {}) };
  for (const [path, ids] of Object.entries(value.page_templates)) {
    if (value.page_template_assignments[path] || !ids.length) continue;
    const suffix = path.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'home';
    let templateId = `legacy-${suffix}`;
    let index = 2;
    while (value.template_library[templateId]) templateId = `legacy-${suffix}-${index++}`;
    value.template_library[templateId] = [...ids];
    value.page_template_assignments[path] = templateId;
    delete value.page_templates[path];
  }
  value.header.show_brand = true;
  value.header.sticky = false;
  value.header.show_search = false;
  value.header.navigation = (value.header.navigation ?? []).map((link) => ({ ...link, visible: link.visible ?? true, label: { am: link.label?.am ?? '', en: link.label?.en ?? '' } }));
  value.sidebar.groups = (value.sidebar.groups ?? []).map((group) => ({ ...group, title: { am: group.title?.am ?? '', en: group.title?.en ?? '' }, links: (group.links ?? []).map((link) => ({ ...link, visible: link.visible ?? true, label: { am: link.label?.am ?? '', en: link.label?.en ?? '' } })) }));
  value.footer.columns = (value.footer.columns ?? []).map((column) => ({ ...column, title: { am: column.title?.am ?? '', en: column.title?.en ?? '' }, links: (column.links ?? []).map((link) => ({ ...link, visible: link.visible ?? true, label: { am: link.label?.am ?? '', en: link.label?.en ?? '' } })) }));
  value.footer.social_links = (value.footer.social_links ?? []).map((link) => ({ ...link, visible: link.visible ?? true, label: { am: link.label?.am ?? '', en: link.label?.en ?? '' } }));
  const emptyComponentLocale = (): ComponentLocaleDraft => ({ title: '', body: '', image_url: '', image_alt: '', media_url: '', media_mime: '', media_caption: '', cta_label: '', cta_url: '' });
  value.components = (value.components ?? []).map((item) => ({ ...item, visible: item.visible ?? true, content: { am: { ...emptyComponentLocale(), ...(item.content?.am ?? {}) }, en: { ...emptyComponentLocale(), ...(item.content?.en ?? {}) } } }));
  return value;
}
async function loadApprovedPreview(): Promise<void> {
  const selectedPage = cmsPages.value.find((page) =>
    templateRoute.value === `/am/${page.slug_am}` || templateRoute.value === `/en/${page.slug_en}`,
  );
  if (selectedPage) {
    const slug = previewLocale.value === 'am' ? selectedPage.slug_am : selectedPage.slug_en;
    if (!slug) { previewPage.value = null; return; }
    try { previewPage.value = await fetchCorporatePage(previewLocale.value, slug); } catch { previewPage.value = null; }
    return;
  }
  try { previewPage.value = await fetchCorporateHome(previewLocale.value); } catch { previewPage.value = null; }
}
async function refresh(): Promise<void> {
  loading.value = true; error.value = ''; notice.value = '';
  try {
    const [loadedRecord, revisions, pageResult, mediaResult] = await Promise.all([
      getPublicLayoutDraft(),
      getPublicLayoutHistory(),
      listAllCorporatePages(),
      listAllCorporateMedia(),
    ]);
    record.value = loadedRecord;
    history.value = revisions;
    draft.value = cloneConfig(record.value.draft_config);
    selectedTemplate.value = draft.value.page_template_assignments[templateRoute.value] ?? '';
    cmsPages.value = pageResult.filter((page) => !page.deleted_at && !page.archived_at);
    approvedMedia.value = mediaResult.filter((asset) =>
      asset.status === 'published' &&
      asset.is_enabled &&
      asset.payload?.scan_status === 'clean' &&
      !asset.deleted_at &&
      !asset.archived_at,
    );
    const corporatePageRoutes = cmsPages.value.filter((page) => page.page_key !== 'home').flatMap((page) => [
      ...(page.slug_am ? [{ path: `/am/${page.slug_am}`, label: `/am/${page.slug_am} — ${page.translations.am?.title || page.page_key}` }] : []),
      ...(page.slug_en ? [{ path: `/en/${page.slug_en}`, label: `/en/${page.slug_en} — ${page.translations.en?.title || page.page_key}` }] : []),
    ]);
    templateRoutes.value = [...builtInTemplateRoutes, ...corporatePageRoutes];
    if (!templateRoutes.value.some((route) => route.path === templateRoute.value)) templateRoute.value = '/';
    await loadApprovedPreview();
  } catch {
    error.value = 'Could not load the layout configuration. Confirm the API and public-content.review permission.';
  } finally { loading.value = false; }
}
function addNavigation(): void {
  const id = `nav-${Date.now()}`;
  draft.value.header.navigation.push(defaultLink(id, 'نوی አገናኝ', 'New link', '/'));
}
function addSidebarGroup(): void {
  const id = `group-${Date.now()}`;
  draft.value.sidebar.groups.push({ id, title: { am: 'የአሰሳ ቡድን', en: 'Navigation group' }, links: [defaultLink(`${id}-link`, 'አገናኝ', 'Link', '/')] });
  draft.value.sidebar.enabled = true;
}
function addSocialLink(): void {
  const id = `social-${Date.now()}`;
  draft.value.footer.social_links.push(defaultLink(id, 'Facebook', 'Facebook', 'https://'));
  draft.value.footer.show_social = true;
}
function addFooterColumn(): void {
  const id = `footer-${Date.now()}`;
  draft.value.footer.columns.push({ id, title: { am: 'የአገናኝ ቡድን', en: 'Link group' }, links: [defaultLink(`${id}-link`, 'አገናኝ', 'Link', '/')] });
}
function applyApprovedComponentMedia(component: LayoutDraft['components'][number], locale: 'am' | 'en', publicId: string): void {
  const asset = approvedMedia.value.find((item) => item.public_id === publicId);
  if (!asset) return;
  const content = component.content[locale];
  const assetUrl = corporateMediaAssetUrl(asset.public_id);
  const title = asset.translations[locale]?.title ?? asset.translations.am?.title ?? asset.translations.en?.title ?? '';
  const mime = String(asset.asset_mime ?? '').toLowerCase();
  if (mime.startsWith('image/')) {
    content.image_url = assetUrl;
    content.media_url = '';
    content.media_mime = '';
    if (!content.image_alt.trim()) content.image_alt = title;
  } else if (mime === 'application/pdf' || mime === 'video/mp4') {
    content.media_url = assetUrl;
    content.media_mime = mime;
    content.image_url = '';
    content.media_caption = title;
  }
}
function addComponent(type: string): void {
  const localeContent = () => ({ title: '', body: '', image_url: '', image_alt: '', media_url: '', media_mime: '', media_caption: '', cta_label: '', cta_url: '' });
  draft.value.components.push({ id: `component-${Date.now()}`, type, visible: true, content: { am: localeContent(), en: localeContent() } });
}
const assignedTemplate = computed(() => draft.value.page_template_assignments[templateRoute.value] ?? '');
const activeTemplateId = computed(() => selectedTemplate.value || assignedTemplate.value);
const activeTemplateComponentIds = computed(() => {
  const templateId = activeTemplateId.value;
  return templateId
    ? draft.value.template_library[templateId] ?? []
    : draft.value.page_templates[templateRoute.value] ?? [];
});
const reusableTemplateOptions = computed(() => Object.keys(draft.value.template_library).sort());

function createReusableTemplate(): void {
  const slug = newTemplateName.value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 64);
  if (!slug) { error.value = 'Enter a template name using letters or numbers.'; return; }
  if (draft.value.template_library[slug]) { error.value = 'A reusable template with this name already exists.'; return; }
  draft.value.template_library[slug] = [];
  selectedTemplate.value = slug;
  newTemplateName.value = '';
  error.value = '';
  notice.value = 'Reusable template created in this draft. Save, approve and publish the layout to make it public.';
}
function assignReusableTemplate(): void {
  if (!selectedTemplate.value || !draft.value.template_library[selectedTemplate.value]) return;
  draft.value.page_template_assignments[templateRoute.value] = selectedTemplate.value;
  delete draft.value.page_templates[templateRoute.value];
  notice.value = `Template ${selectedTemplate.value} is assigned to ${templateRoute.value} in this draft.`;
}
function removeReusableTemplateAssignment(): void {
  delete draft.value.page_template_assignments[templateRoute.value];
  selectedTemplate.value = '';
  notice.value = `The reusable template assignment was removed from ${templateRoute.value} in this draft.`;
}
function deleteReusableTemplate(): void {
  const templateId = selectedTemplate.value;
  if (!templateId) return;
  delete draft.value.template_library[templateId];
  for (const [path, assigned] of Object.entries(draft.value.page_template_assignments)) {
    if (assigned === templateId) delete draft.value.page_template_assignments[path];
  }
  selectedTemplate.value = '';
  notice.value = `Template ${templateId} was removed from this draft and all its route assignments.`;
}
function toggleTemplateComponent(id: string, enabled: boolean): void {
  const templateId = activeTemplateId.value;
  const current = templateId
    ? draft.value.template_library[templateId] ?? []
    : draft.value.page_templates[templateRoute.value] ?? [];
  const ids = [...current].filter((value) => value !== id);
  if (enabled) ids.push(id);
  if (templateId) draft.value.template_library[templateId] = ids;
  else draft.value.page_templates[templateRoute.value] = ids;
}
function removeComponentFromTemplates(id: string): void {
  draft.value.components = draft.value.components.filter((component) => component.id !== id);
  draft.value.page_templates = Object.fromEntries(Object.entries(draft.value.page_templates).map(([path, ids]) => [path, ids.filter((value) => value !== id)]));
  draft.value.template_library = Object.fromEntries(Object.entries(draft.value.template_library).map(([key, ids]) => [key, ids.filter((value) => value !== id)]));
}
function moveItem<T>(list: T[], index: number, direction: -1 | 1): void {
  const target = index + direction;
  if (target < 0 || target >= list.length) return;
  [list[index], list[target]] = [list[target], list[index]];
}
function moveLink(list: LinkDraft[], index: number, direction: -1 | 1): void {
  const target = index + direction;
  if (target < 0 || target >= list.length) return;
  [list[index], list[target]] = [list[target], list[index]];
}
async function save(): Promise<void> {
  if (!record.value) return;
  saving.value = true; error.value = ''; notice.value = '';
  try {
    record.value = await savePublicLayoutDraft(draft.value as PublicLayoutConfig, version.value);
    draft.value = cloneConfig(record.value.draft_config);
    selectedTemplate.value = draft.value.page_template_assignments[templateRoute.value] ?? '';
    notice.value = 'Draft saved. An independent reviewer must approve this exact version before publication.';
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Save failed. Reload to resolve a possible version conflict.';
  } finally { saving.value = false; }
}
async function approve(): Promise<void> {
  if (!record.value) return;
  saving.value = true; error.value = ''; notice.value = '';
  try {
    record.value = await approvePublicLayout(version.value);
    notice.value = 'Layout version approved. It is not public until separately published.';
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Approval failed. The author cannot approve their own version.';
  } finally { saving.value = false; }
}
async function publish(): Promise<void> {
  if (!record.value) return;
  saving.value = true; error.value = ''; notice.value = '';
  try {
    record.value = await publishPublicLayout(version.value);
    history.value = await getPublicLayoutHistory();
    notice.value = `Layout version ${record.value.published_version} is now published.`;
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Publication failed. Only the exact approved version can be published.';
  } finally { saving.value = false; }
}
const previewNavigation = computed(() => draft.value.header.navigation.filter((item) => item.visible));
const statusLabel = computed(() => status.value === 'published' ? 'Published' : status.value === 'approved' ? 'Approved — awaiting publication' : 'Draft');
async function restoreRevision(revision: PublicLayoutRevision): Promise<void> {
  if (!record.value || !window.confirm(`Restore published version ${revision.version} as a new draft? The current public version will remain live until the restored draft is independently approved and published.`)) return;
  saving.value = true; error.value = ''; notice.value = '';
  try {
    record.value = await restorePublicLayoutRevision(revision.id, version.value);
    draft.value = cloneConfig(record.value.draft_config);
    selectedTemplate.value = draft.value.page_template_assignments[templateRoute.value] ?? '';
    notice.value = `Version ${revision.version} restored as draft version ${record.value.version}. Review and publication are still required.`;
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Restore failed. Reload the layout and try again.';
  } finally { saving.value = false; }
}

onMounted(refresh);
watch([previewLocale, templateRoute], () => {
  selectedTemplate.value = draft.value.page_template_assignments[templateRoute.value] ?? '';
  void loadApprovedPreview();
});
</script>

<template>
  <div class="layout-manager" data-testid="admin-public-layout-manager">
    <PageHeader title="Public Website Layout Manager" subtitle="Configure the public corporate website shell and reusable layout components." />
    <Card>
      <div class="layout-manager__toolbar">
        <div><strong>Layout version {{ version }}</strong><span class="layout-manager__status">{{ statusLabel }}</span></div>
        <div class="layout-manager__actions">
          <button type="button" :disabled="loading || saving" @click="refresh">Reload</button>
          <button type="button" :disabled="loading || saving" @click="save">Save draft</button>
          <button type="button" :disabled="loading || saving || status !== 'draft' || version === 0" @click="approve">Approve</button>
          <button type="button" :disabled="loading || saving || status !== 'approved' || record?.approved_version !== version" @click="publish">Publish</button>
        </div>
      </div>
      <p v-if="error" class="layout-manager__error" role="alert">{{ error }}</p>
      <p v-if="notice" class="layout-manager__notice" role="status">{{ notice }}</p>
      <p v-if="loading" role="status">Loading layout configuration…</p>
      <div v-else class="layout-manager__workspace">
        <aside class="layout-manager__library" aria-label="Layout regions">
          <h2>Layout regions</h2>
          <button v-for="region in regions" :key="region.id" type="button" :aria-pressed="activeRegion === region.id" @click="activeRegion = region.id">{{ region.label }}</button>
          <div class="layout-manager__library-note"><strong>Component library</strong><p>Choose a region, then add or reorder supported elements. All labels support Amharic and English.</p></div>
        </aside>
        <section class="layout-manager__editor" aria-label="Layout properties">
          <template v-if="activeRegion === 'header'">
            <h2>Header and navigation</h2>
            <p class="layout-manager__locked" role="note">The public corporate header is intentionally non-sticky to preserve page context and avoid covering content while scrolling.</p>
            <p class="layout-manager__locked" role="note">Corporate brand is mandatory and uses the shared ARNA brand component on every public page.</p>
            <label><input v-model="draft.header.show_locale_switcher" type="checkbox"> Show language switcher</label>
            <p class="layout-manager__locked" role="note">Public header search is not available. It is locked off in the editor and the API rejects attempts to enable it until a public search service is implemented.</p>
            <div v-for="(item, index) in draft.header.navigation" :key="item.id" class="layout-manager__item">
              <div class="layout-manager__item-head"><strong>Navigation item {{ index + 1 }}</strong><div><button type="button" :disabled="index === 0" @click="moveLink(draft.header.navigation, index, -1)">↑</button><button type="button" :disabled="index === draft.header.navigation.length - 1" @click="moveLink(draft.header.navigation, index, 1)">↓</button><button type="button" @click="draft.header.navigation.splice(index, 1)">Remove</button></div></div>
              <div class="layout-manager__fields"><label>Amharic label<input v-model="item.label.am"></label><label>English label<input v-model="item.label.en"></label><label class="layout-manager__wide">Destination<input v-model="item.href" placeholder="/about"></label><label><input v-model="item.visible" type="checkbox"> Visible</label></div>
            </div>
            <button type="button" @click="addNavigation">Add navigation item</button>
          </template>
          <template v-else-if="activeRegion === 'sidebar'">
            <h2>Sidebar navigation</h2>
            <label><input v-model="draft.sidebar.enabled" type="checkbox"> Enable public sidebar</label>
            <div class="layout-manager__fields"><label>Position<select v-model="draft.sidebar.position"><option value="start">Start</option><option value="end">End</option></select></label><label>Width<select v-model="draft.sidebar.width"><option value="narrow">Narrow</option><option value="normal">Normal</option><option value="wide">Wide</option></select></label></div>
            <div v-for="(group, index) in draft.sidebar.groups" :key="group.id" class="layout-manager__item">
              <div class="layout-manager__item-head"><strong>Group {{ index + 1 }}</strong><div><button type="button" :disabled="index === 0" :aria-label="`Move sidebar group ${index + 1} up`" @click="moveItem(draft.sidebar.groups, index, -1)">↑</button><button type="button" :disabled="index === draft.sidebar.groups.length - 1" :aria-label="`Move sidebar group ${index + 1} down`" @click="moveItem(draft.sidebar.groups, index, 1)">↓</button><button type="button" @click="draft.sidebar.groups.splice(index, 1)">Remove group</button></div></div>
              <div class="layout-manager__fields"><label>Amharic title<input v-model="group.title.am"></label><label>English title<input v-model="group.title.en"></label></div>
              <div v-for="(item, linkIndex) in group.links" :key="item.id" class="layout-manager__fields"><label>Amharic<input v-model="item.label.am"></label><label>English<input v-model="item.label.en"></label><label class="layout-manager__wide">URL<input v-model="item.href"></label><div><button type="button" :disabled="linkIndex === 0" :aria-label="`Move sidebar link ${linkIndex + 1} up`" @click="moveItem(group.links, linkIndex, -1)">↑</button><button type="button" :disabled="linkIndex === group.links.length - 1" :aria-label="`Move sidebar link ${linkIndex + 1} down`" @click="moveItem(group.links, linkIndex, 1)">↓</button><button type="button" @click="group.links.splice(linkIndex, 1)">Remove link</button></div></div>
              <button type="button" @click="group.links.push(defaultLink(`side-${Date.now()}`, 'አገናኝ', 'Link', '/'))">Add link</button>
            </div>
            <button type="button" @click="addSidebarGroup">Add sidebar group</button>
          </template>
          <template v-else-if="activeRegion === 'footer'">
            <h2>Footer configuration</h2>
            <p>Configure the official public contact destinations and verified social channels. Only HTTPS social URLs are displayed on the public site.</p>
            <label class="layout-manager__toggle"><input v-model="draft.footer.show_social" type="checkbox"> Show social media links in the public footer</label>
            <div v-for="(item, index) in draft.footer.social_links" :key="item.id" class="layout-manager__item">
              <div class="layout-manager__item-head"><strong>Social channel {{ index + 1 }}</strong><button type="button" @click="draft.footer.social_links.splice(index, 1)">Remove channel</button></div>
              <div class="layout-manager__fields"><label>Channel / Amharic label<input v-model="item.label.am" placeholder="Facebook"></label><label>Channel / English label<input v-model="item.label.en" placeholder="Facebook"></label><label class="layout-manager__wide">Official HTTPS URL<input v-model="item.href" type="url" placeholder="https://www.facebook.com/official-page"></label></div>
            </div>
            <button type="button" @click="addSocialLink">Add social channel</button>
            <p class="layout-manager__hint">Use only verified official organization accounts. Unverified or non-HTTPS destinations are not displayed.</p>
            <div class="layout-manager__fields"><label>Amharic copyright<input v-model="draft.footer.copyright.am"></label><label>English copyright<input v-model="draft.footer.copyright.en"></label></div>
            <div v-for="(column, index) in draft.footer.columns" :key="column.id" class="layout-manager__item">
              <div class="layout-manager__item-head"><strong>Footer column {{ index + 1 }}</strong><div><button type="button" :disabled="index === 0" :aria-label="`Move footer column ${index + 1} up`" @click="moveItem(draft.footer.columns, index, -1)">↑</button><button type="button" :disabled="index === draft.footer.columns.length - 1" :aria-label="`Move footer column ${index + 1} down`" @click="moveItem(draft.footer.columns, index, 1)">↓</button><button type="button" @click="draft.footer.columns.splice(index, 1)">Remove column</button></div></div>
              <div class="layout-manager__fields"><label>Amharic title<input v-model="column.title.am"></label><label>English title<input v-model="column.title.en"></label></div>
              <div v-for="(item, linkIndex) in column.links" :key="item.id" class="layout-manager__fields"><label>Amharic<input v-model="item.label.am"></label><label>English<input v-model="item.label.en"></label><label class="layout-manager__wide">URL<input v-model="item.href"></label><div><button type="button" :disabled="linkIndex === 0" :aria-label="`Move footer link ${linkIndex + 1} up`" @click="moveItem(column.links, linkIndex, -1)">↑</button><button type="button" :disabled="linkIndex === column.links.length - 1" :aria-label="`Move footer link ${linkIndex + 1} down`" @click="moveItem(column.links, linkIndex, 1)">↓</button><button type="button" @click="column.links.splice(linkIndex, 1)">Remove link</button></div></div>
              <button type="button" @click="column.links.push(defaultLink(`foot-${Date.now()}`, 'አገናኝ', 'Link', '/'))">Add link</button>
            </div>
            <button type="button" @click="addFooterColumn">Add footer column</button>
          </template>
          <template v-else-if="activeRegion === 'theme'">
            <h2>Theme and spacing</h2>
            <div class="layout-manager__fields">
              <label>Content width<select v-model="draft.theme.content_width"><option value="narrow">Narrow</option><option value="wide">Wide</option><option value="full">Full width</option></select></label>
              <label>Density<select v-model="draft.theme.density"><option value="compact">Compact</option><option value="comfortable">Comfortable</option><option value="spacious">Spacious</option></select></label>
              <label>Corner radius<select v-model="draft.theme.radius"><option value="small">Small</option><option value="medium">Medium</option><option value="large">Large</option></select></label>
            </div>
          </template>
          <template v-else>
            <h2>Reusable components</h2>
            <p>Only reviewed, allow-listed components can be published. Arbitrary HTML, CSS and scripts are not supported.</p>
            <label>Add component<select @change="addComponent(($event.target as HTMLSelectElement).value); ($event.target as HTMLSelectElement).value = ''"><option value="">Choose component type</option><option v-for="type in componentTypes" :key="type" :value="type">{{ type === 'image' ? 'image / media' : type.replaceAll('_', ' ') }}</option></select></label>
            <label>Assign components to page<select v-model="templateRoute"><option v-for="route in templateRoutes" :key="route.path" :value="route.path">{{ route.label }}</option></select></label>
            <section class="layout-manager__template-library" aria-label="Reusable page templates">
              <h3>Reusable page templates</h3>
              <p>One named template can be assigned to multiple Amharic and English page routes. Changes remain a draft until the existing independent approval and publication process completes.</p>
              <label>Choose reusable template<select v-model="selectedTemplate"><option value="">Page-specific legacy components</option><option v-for="templateId in reusableTemplateOptions" :key="templateId" :value="templateId">{{ templateId }}</option></select></label>
              <label>New template name<input v-model="newTemplateName" placeholder="corporate-standard"></label>
              <div class="layout-manager__template-actions">
                <button type="button" @click="createReusableTemplate">Create template</button>
                <button type="button" :disabled="!selectedTemplate" @click="assignReusableTemplate">Assign to this page</button>
                <button type="button" :disabled="!assignedTemplate" @click="removeReusableTemplateAssignment">Remove page assignment</button>
                <button type="button" :disabled="!selectedTemplate" @click="deleteReusableTemplate">Delete template</button>
              </div>
              <p v-if="assignedTemplate">Assigned to this page: <strong>{{ assignedTemplate }}</strong></p>
            </section>
            <div v-for="(component, index) in draft.components" :key="component.id" class="layout-manager__item">
              <div class="layout-manager__item-head"><strong>{{ component.type.replaceAll('_', ' ') }}</strong><div><button type="button" :disabled="index === 0" @click="[draft.components[index - 1], draft.components[index]] = [component, draft.components[index - 1]]">↑</button><button type="button" :disabled="index === draft.components.length - 1" @click="[draft.components[index + 1], draft.components[index]] = [component, draft.components[index + 1]]">↓</button><button type="button" @click="draft.components.splice(index, 1); removeComponentFromTemplates(component.id)">Remove</button></div></div>
              <label><input v-model="component.visible" type="checkbox"> Available for page templates</label>
              <label><input type="checkbox" :checked="activeTemplateComponentIds.includes(component.id)" @change="toggleTemplateComponent(component.id, ($event.target as HTMLInputElement).checked)"> Include on {{ templateRoute }}</label>
              <div class="layout-manager__fields">
                <fieldset><legend>Amharic content</legend><label>Title<input v-model="component.content.am.title"></label><label>Body<textarea v-model="component.content.am.body" rows="3"></textarea></label><label>Image URL<input v-model="component.content.am.image_url"></label><label>Image description<input v-model="component.content.am.image_alt"></label><label>Approved media<select @change="applyApprovedComponentMedia(component, 'am', ($event.target as HTMLSelectElement).value); ($event.target as HTMLSelectElement).value = ''"><option value="">Choose approved media</option><option v-for="asset in approvedMedia" :key="asset.public_id" :value="asset.public_id">{{ asset.translations.am?.title || asset.translations.en?.title || asset.public_id }} · {{ asset.asset_mime || 'media' }}</option></select></label><label>Media caption<input v-model="component.content.am.media_caption"></label><label>CTA label<input v-model="component.content.am.cta_label"></label><label>CTA URL<input v-model="component.content.am.cta_url"></label></fieldset>
                <fieldset><legend>English content</legend><label>Title<input v-model="component.content.en.title"></label><label>Body<textarea v-model="component.content.en.body" rows="3"></textarea></label><label>Image URL<input v-model="component.content.en.image_url"></label><label>Image description<input v-model="component.content.en.image_alt"></label><label>Approved media<select @change="applyApprovedComponentMedia(component, 'en', ($event.target as HTMLSelectElement).value); ($event.target as HTMLSelectElement).value = ''"><option value="">Choose approved media</option><option v-for="asset in approvedMedia" :key="asset.public_id" :value="asset.public_id">{{ asset.translations.en?.title || asset.translations.am?.title || asset.public_id }} · {{ asset.asset_mime || 'media' }}</option></select></label><label>Media caption<input v-model="component.content.en.media_caption"></label><label>CTA label<input v-model="component.content.en.cta_label"></label><label>CTA URL<input v-model="component.content.en.cta_url"></label></fieldset>
              </div>
            </div>
          </template>
        </section>
        <section class="layout-manager__preview" aria-label="Live layout preview">
          <div class="layout-manager__preview-head"><strong>Live preview</strong><select v-model="previewLocale" aria-label="Preview language"><option value="am">አማርኛ</option><option value="en">English</option></select></div>
          <div class="layout-manager__canvas" :class="['width-' + draft.theme.content_width, 'density-' + draft.theme.density, 'radius-' + draft.theme.radius]">
            <header class="layout-manager__canvas-header"><strong>ዓርና | ARNA</strong><nav><span v-for="item in previewNavigation" :key="item.id">{{ localeText(item.label) }}</span></nav></header>
            <div class="layout-manager__canvas-body">
              <aside v-if="draft.sidebar.enabled" class="layout-manager__canvas-sidebar"><div v-for="group in draft.sidebar.groups" :key="group.id"><strong>{{ localeText(group.title) }}</strong><span v-for="item in group.links" :key="item.id">{{ localeText(item.label) }}</span></div></aside>
              <div class="layout-manager__canvas-main"><div class="layout-manager__canvas-hero"><small>PUBLIC WEBSITE</small><h3>{{ previewPage?.title || (previewLocale === 'am' ? 'የታተመ ዋና ገጽ የለም' : 'No published homepage is available') }}</h3><p>{{ previewPage?.summary || '' }}</p></div><div class="layout-manager__canvas-cards"><article v-for="component in draft.components.filter((item) => item.visible && activeTemplateComponentIds.includes(item.id))" :key="component.id" class="layout-manager__canvas-card"><strong>{{ component.content[previewLocale].title || component.type.replaceAll('_', ' ') }}</strong><small>{{ component.content[previewLocale].body }}</small><img v-if="component.content[previewLocale].image_url" :src="component.content[previewLocale].image_url" :alt="component.content[previewLocale].image_alt" loading="lazy"><CorporateMediaAsset v-if="component.content[previewLocale].media_url" :url="component.content[previewLocale].media_url" :mime="component.content[previewLocale].media_mime" :caption="component.content[previewLocale].media_caption" :locale="previewLocale" /></article></div></div>
            </div>
            <footer class="layout-manager__canvas-footer"><div v-for="column in draft.footer.columns" :key="column.id"><strong>{{ localeText(column.title) }}</strong><span v-for="item in column.links" :key="item.id">{{ localeText(item.label) }}</span></div><small>{{ localeText(draft.footer.copyright) }} · ARNA</small></footer>
          </div>
          <p class="layout-manager__preview-note">Preview uses the current draft in this editor. It is not publicly visible until independently approved and published.</p>
        </section>
      </div>
      <section class="layout-manager__history" aria-label="Published layout history">
        <h2>Published versions</h2>
        <p v-if="history.length === 0">No published layout revisions are recorded yet.</p>
        <ul v-else>
          <li v-for="revision in history" :key="revision.id">
            <span><strong>Version {{ revision.version }}</strong><small>{{ new Date(revision.published_at).toLocaleString() }}</small></span>
            <button type="button" :disabled="saving || revision.version === record?.published_version" @click="restoreRevision(revision)">Restore as draft</button>
          </li>
        </ul>
      </section>
    </Card>
  </div>
</template>

<style scoped>
.layout-manager{display:grid;gap:1rem;min-width:0}.layout-manager__toolbar,.layout-manager__actions,.layout-manager__item-head,.layout-manager__preview-head{display:flex;align-items:center;justify-content:space-between;gap:.65rem;flex-wrap:wrap}.layout-manager__status{display:inline-block;margin-inline-start:.65rem;padding:.25rem .55rem;border-radius:999px;background:var(--arna-color-surface-subtle);font-size:.85rem}.layout-manager__actions button,.layout-manager button{min-height:2.35rem;padding:.4rem .7rem;border:1px solid var(--arna-color-border-default);border-radius:.45rem;background:var(--arna-color-surface-raised);color:var(--arna-color-text-primary)}.layout-manager button:disabled{opacity:.5;cursor:not-allowed}.layout-manager button:focus-visible,.layout-manager input:focus-visible,.layout-manager select:focus-visible{outline:3px solid var(--arna-color-state-focus-ring);outline-offset:2px}.layout-manager__workspace{display:grid;grid-template-columns:minmax(150px,.7fr) minmax(280px,1.5fr) minmax(280px,1.4fr);gap:1rem;margin-top:1.2rem}.layout-manager__library,.layout-manager__editor,.layout-manager__preview{min-width:0;padding:1rem;border:1px solid var(--arna-color-border-subtle);border-radius:.7rem}.layout-manager__library{display:grid;align-content:start;gap:.55rem}.layout-manager__library button{text-align:start}.layout-manager__library button[aria-pressed=true]{border-color:var(--arna-color-border-strong);font-weight:700}.layout-manager__library-note,.layout-manager__preview-note{color:var(--arna-color-text-secondary);font-size:.85rem;line-height:1.5}.layout-manager__editor{display:grid;align-content:start;gap:.8rem}.layout-manager__editor h2,.layout-manager__library h2{font-size:1.05rem;margin:0}.layout-manager__editor label{display:grid;gap:.35rem;font-weight:600}.layout-manager__editor label:has(input[type=checkbox]){display:flex;align-items:center}.layout-manager input:not([type=checkbox]),.layout-manager select{width:100%;min-width:0;min-height:2.4rem;padding:.5rem;border:1px solid var(--arna-color-border-default);border-radius:.4rem;background:var(--arna-color-surface-page);color:var(--arna-color-text-primary)}.layout-manager input[type=checkbox]{width:1rem;height:1rem}.layout-manager__fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.65rem}.layout-manager__wide{grid-column:1/-1} .layout-manager__template-library{display:grid;gap:.55rem;padding:.8rem;border:1px solid var(--arna-color-border-subtle);border-radius:.55rem}.layout-manager__template-library h3{margin:0;font-size:1rem}.layout-manager__template-library p{margin:0;color:var(--arna-color-text-secondary);font-size:.85rem;line-height:1.5}.layout-manager__template-actions{display:flex;flex-wrap:wrap;gap:.5rem}.layout-manager__item{display:grid;gap:.6rem;border:1px solid var(--arna-color-border-subtle);border-radius:.55rem;padding:.7rem}.layout-manager__item-head strong{text-transform:capitalize}.layout-manager__preview{display:grid;align-content:start;gap:.7rem}.layout-manager__canvas{border:1px solid var(--arna-color-border-default);border-radius:var(--preview-radius, .8rem);overflow:hidden;background:var(--arna-color-surface-page);color:var(--arna-color-text-primary);font-size:.85rem}.layout-manager__canvas.width-narrow{max-width:420px;margin-inline:auto}.layout-manager__canvas.width-wide{max-width:100%}.layout-manager__canvas.width-full{width:100%}.layout-manager__canvas.density-compact{--preview-space:.45rem}.layout-manager__canvas.density-comfortable{--preview-space:.8rem}.layout-manager__canvas.density-spacious{--preview-space:1.2rem}.layout-manager__canvas.radius-small{--preview-radius:.25rem}.layout-manager__canvas.radius-medium{--preview-radius:.7rem}.layout-manager__canvas.radius-large{--preview-radius:1.2rem}.layout-manager__canvas-header,.layout-manager__canvas-footer{padding:var(--preview-space);border-bottom:1px solid var(--arna-color-border-subtle);display:flex;justify-content:space-between;gap:.5rem;flex-wrap:wrap}.layout-manager__canvas-header nav{display:flex;gap:.5rem;flex-wrap:wrap}.layout-manager__canvas-body{display:flex;gap:var(--preview-space);padding:var(--preview-space)}.layout-manager__canvas-sidebar{width:30%;display:grid;align-content:start;gap:.7rem;padding:var(--preview-space);border:1px solid var(--arna-color-border-subtle);border-radius:var(--preview-radius)}.layout-manager__canvas-sidebar div,.layout-manager__canvas-footer div{display:grid;gap:.35rem}.layout-manager__canvas-main{flex:1;min-width:0}.layout-manager__canvas-hero{padding:1.2rem;background:var(--arna-color-surface-subtle);border-radius:var(--preview-radius)}.layout-manager__canvas-hero h3{font-size:1.2rem;margin:.5rem 0}.layout-manager__canvas-cards{display:flex;flex-wrap:wrap;gap:.5rem;margin-top:.7rem}.layout-manager__canvas-card{display:grid;gap:.5rem;min-width:0;padding:.7rem;border:1px solid var(--arna-color-border-subtle);border-radius:var(--preview-radius)}.layout-manager__canvas-card img{display:block;max-width:100%;height:auto;border-radius:var(--preview-radius)}.layout-manager__canvas-footer{border-top:1px solid var(--arna-color-border-subtle);border-bottom:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(90px,1fr))}.layout-manager__history{display:grid;gap:.65rem;margin-top:1.25rem;padding-top:1rem;border-top:1px solid var(--arna-color-border-subtle)}.layout-manager__history h2{font-size:1rem;margin:0}.layout-manager__history ul{display:grid;gap:.5rem;list-style:none;padding:0}.layout-manager__history li{display:flex;align-items:center;justify-content:space-between;gap:.75rem;padding:.65rem;border:1px solid var(--arna-color-border-subtle);border-radius:.5rem}.layout-manager__history li span{display:grid;gap:.2rem}.layout-manager__history small{color:var(--arna-color-text-secondary)}.layout-manager__error{color:var(--arna-color-text-danger)}.layout-manager__notice{color:var(--arna-color-text-success)}@media(max-width:1050px){.layout-manager__workspace{grid-template-columns:170px minmax(0,1fr)}.layout-manager__preview{grid-column:1/-1}}@media(max-width:650px){.layout-manager__workspace{grid-template-columns:1fr}.layout-manager__fields{grid-template-columns:1fr}.layout-manager__wide{grid-column:auto}.layout-manager__toolbar{align-items:flex-start}.layout-manager__actions{justify-content:flex-start}.layout-manager__canvas-body{flex-direction:column}.layout-manager__canvas-sidebar{width:100%}}
</style>
