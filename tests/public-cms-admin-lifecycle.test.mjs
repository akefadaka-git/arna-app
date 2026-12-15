import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const admin = readFileSync(new URL('../src/router/pages/AdminCorporateSiteRoute.vue', import.meta.url), 'utf8');
const dashboard = readFileSync(new URL('../src/router/pages/AdminDashboardRoute.vue', import.meta.url), 'utf8');
const adminRoutes = readFileSync(new URL('../src/router/routes-admin.ts', import.meta.url), 'utf8');
const adminLabels = readFileSync(new URL('../src/router/admin-labels.ts', import.meta.url), 'utf8');
const authStore = readFileSync(new URL('../src/stores/auth.ts', import.meta.url), 'utf8');
const api = readFileSync(new URL('../src/features/public-site/admin-api.ts', import.meta.url), 'utf8');
const publicApi = readFileSync(new URL('../src/features/public-site/api.ts', import.meta.url), 'utf8');
const pageRoute = readFileSync(new URL('../src/public-site/CorporatePageRoute.vue', import.meta.url), 'utf8');
const pageArticle = readFileSync(new URL('../src/public-site/components/CorporatePageArticle.vue', import.meta.url), 'utf8');
const pageNavigation = readFileSync(new URL('../src/public-site/components/CorporatePageNavigation.vue', import.meta.url), 'utf8');
const renderer = readFileSync(new URL('../src/public-site/components/CorporateContentRenderer.vue', import.meta.url), 'utf8');
const home = readFileSync(new URL('../src/public-site/CorporateDynamicHome.vue', import.meta.url), 'utf8');
const homePageContent = readFileSync(new URL('../src/public-site/components/CorporateHomePageContent.vue', import.meta.url), 'utf8');
const homeFeeds = readFileSync(new URL('../src/public-site/components/CorporateHomeFeeds.vue', import.meta.url), 'utf8');
const homeEngagement = readFileSync(new URL('../src/public-site/components/CorporateHomeEngagement.vue', import.meta.url), 'utf8');
const layout = readFileSync(new URL('../src/layouts/PublicSiteLayout.vue', import.meta.url), 'utf8');
const header = readFileSync(new URL('../src/layouts/PublicSiteHeader.vue', import.meta.url), 'utf8');
const sidebar = readFileSync(new URL('../src/layouts/PublicSiteSidebar.vue', import.meta.url), 'utf8');
const footer = readFileSync(new URL('../src/layouts/PublicSiteFooter.vue', import.meta.url), 'utf8');
const pageComponents = readFileSync(new URL('../src/layouts/PublicSitePageComponents.vue', import.meta.url), 'utf8');
const layoutAdmin = readFileSync(new URL('../src/router/pages/AdminPublicLayoutManagerRoute.vue', import.meta.url), 'utf8');
const layoutApi = readFileSync(new URL('../src/features/public-site/api.ts', import.meta.url), 'utf8');
const publicEntry = readFileSync(new URL('../public-entry/index.html', import.meta.url), 'utf8');
const feed = readFileSync(new URL('../src/public-site/components/CorporateEntryFeed.vue', import.meta.url), 'utf8');
const inquiryForm = readFileSync(new URL('../src/public-site/components/CorporateInquiryForm.vue', import.meta.url), 'utf8');
const opportunityForm = readFileSync(new URL('../src/public-site/components/CorporateOpportunityForm.vue', import.meta.url), 'utf8');
const abstractArtwork = readFileSync(new URL('../src/public-site/components/CorporateAbstractArtwork.vue', import.meta.url), 'utf8');
const sectionHeading = readFileSync(new URL('../src/public-site/components/CorporateSectionHeading.vue', import.meta.url), 'utf8');
const actionButton = readFileSync(new URL('../src/public-site/components/CorporateActionButton.vue', import.meta.url), 'utf8');
const featureCard = readFileSync(new URL('../src/public-site/components/CorporateFeatureCard.vue', import.meta.url), 'utf8');
const metricGrid = readFileSync(new URL('../src/public-site/components/CorporateMetricGrid.vue', import.meta.url), 'utf8');
const mapWidget = readFileSync(new URL('../src/public-site/components/CorporateMapWidget.vue', import.meta.url), 'utf8');
const homeStatus = readFileSync(new URL('../src/public-site/components/CorporateHomeStatus.vue', import.meta.url), 'utf8');
const publicHtaccess = readFileSync(new URL('../public/.htaccess', import.meta.url), 'utf8');
const publicWorkflow = readFileSync(new URL('../.github/workflows/public-site-a4.yml', import.meta.url), 'utf8');
const publicLinks = readFileSync(new URL('../src/features/public-site/public-links.ts', import.meta.url), 'utf8');

test('corporate CMS provides a structured bilingual section composer', () => {
  for (const contract of [
    'sectionsDraft',
    'normalizeSections',
    'addSection',
    'moveSection',
    'removeSection',
    'section.content.am.title',
    'section.content.en.title',
    'section.content.am.items',
    'section.content.en.items',
    'section.content.visible',
    'cta_url',
    'image_alt',
  ]) {
    assert.ok(admin.includes(contract), `missing structured CMS contract: ${contract}`);
  }
  assert.doesNotMatch(admin, /v-model="sectionsJson"|All page sections — JSON/,
    'page composition must not require editing a JSON textarea');
});

test('Admin Console loads every page, editorial entry and inquiry across paginated API queues', () => {
  for (const helper of ['listAllCorporatePages', 'listAllCorporateEntries', 'listAllCorporateInquiries']) {
    assert.ok(api.includes(`export async function ${helper}`), `missing complete queue helper: ${helper}`);
    assert.ok(admin.includes(`${helper}(`), `Admin Console does not consume ${helper}`);
  }
  assert.match(api, /for \(let page = 2; page <= firstPage\.last_page; page \+= 1\)/);
  assert.match(api, /listCorporateEntries\(includeDeleted, page\)/);
  assert.match(api, /listCorporateInquiries\(page\)/);
});

test('page composer selects only clean, published media from the protected media library', () => {
  assert.match(api, /export async function listAllCorporateMedia\(\)/);
  assert.match(api, /listCorporateEntries\(false, page, 'media'\)/);
  assert.match(admin, /listAllCorporateMedia\(\)/);
  assert.match(admin, /entry\.status === 'published' && entry\.is_enabled && entry\.payload\?\.scan_status === 'clean'/);
  assert.match(admin, /applyApprovedMedia\(section, 'am', \$event\)/);
  assert.match(admin, /applyApprovedMedia\(section, 'en', \$event\)/);
  assert.match(admin, /corporateMediaAssetUrl\(asset\.public_id\)/);
  assert.match(admin, /asset\.asset_mime/);
  assert.match(admin, /media_url/);
  assert.ok(publicApi.includes('/api/public/site/media/${encodeURIComponent(publicId)}/asset'));
});

test('corporate page authoring provides a safe bilingual preview of unsaved drafts', () => {
  for (const contract of ['showPagePreview', 'pagePreviewLocale', 'Preview draft', 'safePreviewUrl', 'corporate-admin__draft-preview', 'aria-expanded']) {
    assert.ok(admin.includes(contract), `missing draft preview contract: ${contract}`);
  }
  assert.doesNotMatch(admin, /v-html=/, 'draft preview must render untrusted content as text');
  assert.match(admin, /<CorporateContentRenderer/);
  assert.match(admin, /:sections="sectionsDraft"/);
  assert.match(admin, /:locale="pagePreviewLocale"/);
});

test('corporate page review offers reasoned rejection and request-changes decisions', () => {
  assert.ok(admin.includes('pageReviewNote'));
  assert.ok(admin.includes("'request_changes'"));
  assert.ok(admin.includes("'reject'"));
  assert.match(api, /moderation_note: moderationNote/);
});

test('Admin Console exposes page and editorial version history with actor and review metadata', () => {
  for (const helper of ['getCorporatePageHistory', 'getCorporateEntryHistory']) {
    assert.ok(api.includes(`export function ${helper}(`), `missing history API client: ${helper}`);
  }
  for (const contract of ['openPageHistory', 'openEntryHistory', 'Version history', 'actor_email', 'changed_fields', 'moderation_note']) {
    assert.ok(admin.includes(contract), `missing CMS history display contract: ${contract}`);
  }
});

test('corporate CMS exposes versioned enable, disable, archive, restore and safe delete controls', () => {
  for (const action of ['enable', 'disable', 'archive', 'restore', 'delete']) {
    assert.ok(api.includes(`' ${action}'`.trim()) || api.includes(`'${action}'`),
      `API client must expose lifecycle action ${action}`);
    assert.ok(admin.includes(`'${action}'`), `Admin Console must expose lifecycle action ${action}`);
  }
  assert.match(admin, /window\.confirm\('Delete this archived/);
  assert.match(admin, /Show archived and deleted records/);
  assert.match(api, /expected_version: page\.version/);
  assert.match(api, /expected_version: entry\.version/);
});

test('editorial authoring uses independent bilingual summary and structured metadata fields', () => {
  for (const field of ['entrySummaryAm', 'entrySummaryEn', 'entryCategory', 'entryLocation', 'entryStartDate', 'entryEndDate', 'entryExternalUrl', 'entryFeatured']) {
    assert.ok(admin.includes(field), `missing editorial field: ${field}`);
  }
  assert.doesNotMatch(admin, /entryPayloadJson|Structured entry payload — JSON/,
    'routine editorial authoring must not require JSON payload editing');
});

test('public corporate pages use the shared safe renderer and honor CMS visibility', () => {
  assert.match(pageRoute, /<CorporatePageArticle/);
  assert.match(pageArticle, /<CorporateContentRenderer/);
  for (const contract of ['items(section)', 'image_url', 'image_alt', 'cta_url', 'cta_label', 'corporate-content-block__grid', 'safeHref', 'visible !== false']) {
    assert.ok(renderer.includes(contract), `shared public renderer is missing ${contract}`);
  }
  assert.doesNotMatch(renderer, /v-html=/, 'public content must never render untrusted HTML');
});

test('homepage and CMS pages share the reusable renderer and approved-only project cards', () => {
  assert.match(homePageContent, /<CorporateContentRenderer/);
  assert.match(home, /<CorporateHomePageContent/);
  assert.match(pageRoute, /<CorporatePageArticle/);
  assert.match(pageArticle, /<CorporateContentRenderer/);
  assert.match(renderer, /public_approved === true/);
  assert.match(renderer, /function isVisibleSection\(/);
  assert.match(renderer, /v-for="\(section, index\) in sections\.filter\(isVisibleSection\)"/);
  assert.match(layout, /<slot name="navigation" \/>/);
  for (const type of ['quote', 'notice', 'spacer']) {
    assert.ok(pageComponents.includes(`component.type === '${type}'`), `missing public layout renderer for ${type}`);
    assert.ok(layoutAdmin.includes(`'${type}'`), `Admin layout manager does not expose ${type}`);
  }
});

test('homepage content feeds are reusable and render only API-supplied published entries', () => {
  assert.match(homeFeeds, /<CorporateEntryFeed/);
  assert.match(home, /<CorporateHomeFeeds/);
  assert.doesNotMatch(home, /section v-for="group in feedGroups"/);
  for (const contract of ['CorporatePublicEntry', 'RouterLink', 'entry.public_id', 'entry.published_at', 'group.failed']) {
    assert.ok(feed.includes(contract), `published content feed is missing ${contract}`);
  }
});

test('shared renderer preserves the mandatory community responsibility section', () => {
  assert.match(renderer, /requiredCommunitySection/);
  assert.match(renderer, /community_responsibility/);
  assert.match(renderer, /return requiredCommunitySection \|\| section\.content\.visible !== false/);
});

test('every corporate page loads published CMS navigation instead of a home-only menu', () => {
  assert.match(pageRoute, /fetchCorporatePages\(locale\.value\)/);
  assert.match(pageRoute, /<CorporateHomeNavigation/);
  assert.match(pageNavigation, /v-for="item in pages"/);
  assert.match(pageNavigation, /item\.slug/);
});

test('named reusable templates are editable in Admin and resolved by the public shell', () => {
  for (const contract of ['template_library', 'page_template_assignments', 'createReusableTemplate', 'assignReusableTemplate', 'deleteReusableTemplate']) {
    assert.ok(layoutAdmin.includes(contract), `Admin template manager is missing ${contract}`);
  }
  assert.match(layout, /config\.page_template_assignments\?\.\[route\.path\]/);
  assert.match(layout, /config\.template_library\?\.\[assignedTemplate\]/);
  assert.match(layoutApi, /template_library\?: Readonly<Record<string, readonly string\[\]>>/);
  assert.match(layoutApi, /page_template_assignments\?: Readonly<Record<string, string>>/);
});

test('public website fallback uses the approved Maale Arna Share Company terminology', () => {
  assert.match(publicEntry, /የማኅበሩ መተዳደሪያ ደንብ/);
  assert.doesNotMatch(publicEntry, /ኩባንያ/);
});

test('homepage composes reusable bilingual public submission forms', () => {
  assert.match(homeEngagement, /<CorporateInquiryForm :locale="locale"/);
  assert.match(homeEngagement, /<CorporateOpportunityForm :locale="locale"/);
  assert.match(home, /<CorporateHomeEngagement/);
  assert.doesNotMatch(home, /<form class="public-form"/);
  assert.match(inquiryForm, /submitCorporateInquiry\(draft\.value\)/);
  assert.match(inquiryForm, /props\.locale === 'am'/);
  assert.match(inquiryForm, /draft\.consent/);
  assert.match(inquiryForm, /draft\.website/);
  assert.match(opportunityForm, /submitCorporateOpportunity\(type, \{ \.\.\.payload, locale: props\.locale \}\)/);
  assert.match(opportunityForm, /aria-live="polite"/);
});


test('public website shell composes independently reusable header, sidebar, footer and CMS page-component partials', () => {
  for (const component of ['PublicSiteHeader', 'PublicSiteSidebar', 'PublicSiteFooter', 'PublicSitePageComponents']) {
    assert.ok(layout.includes(`import ${component} from`), `layout does not import ${component}`);
    assert.ok(layout.includes(`<${component}`), `layout does not render ${component}`);
  }
  assert.doesNotMatch(header, /CorporateApplicationLinks|ThemePreferenceControl/);
  assert.match(header, /resolvePublicNavigationHref/);
  assert.match(publicLinks, /AUTHENTICATED_PLATFORM_HOSTS/);
  assert.match(publicLinks, /resolveCorporateMediaUrl/);
  assert.match(publicLinks, /api\.maalearna\.com\.et/);
  assert.ok(publicLinks.includes('A-Za-z0-9_:.-'));
  assert.ok(header.includes("href.startsWith('#')"));
  assert.match(header, /navigation\?: readonly PublicLayoutLink\[\]/);
  assert.match(header, /showBrand\?: boolean/);
  assert.match(sidebar, /groups\?: readonly SidebarGroup\[\]/);
  assert.match(sidebar, /enabled && groups\.length/);
  assert.match(footer, /columns\?: readonly FooterColumn\[\]/);
  assert.match(footer, /AranaCopyright/);
  assert.match(pageComponents, /component\.content\?\.\[props\.locale\]/);
  assert.doesNotMatch(pageComponents, /v-html=/, 'CMS layout components must remain text-rendered, not injected HTML');
});

test('public layout consumes the published CMS layout config for header brand, sidebar, footer, templates and theme', () => {
  for (const contract of [
    'fetchPublishedPublicLayout(locale.value)',
    'layoutConfig?.header.navigation',
    'layoutConfig.value?.header.show_brand',
    'layoutConfig.value?.sidebar.enabled',
    'layoutConfig.value?.sidebar.groups',
    'layoutConfig?.footer.columns',
    'layoutConfig?.footer.copyright',
    'config.page_template_assignments?.[route.path]',
    'config.template_library?.[assignedTemplate]',
  ]) assert.ok(layout.includes(contract), `public layout does not consume ${contract}`);
});


test('public corporate experience composes reusable branded visual primitives and data-driven widgets', () => {
  assert.match(renderer, /<CorporateAbstractArtwork/);
  assert.match(renderer, /<CorporateSectionHeading/);
  assert.match(renderer, /<CorporateFeatureCard/);
  assert.match(renderer, /<CorporateMetricGrid/);
  assert.match(renderer, /<CorporateMapWidget/);
  assert.match(renderer, /'latitude', 'longitude', 'lat', 'lng', 'lon'/);
  assert.match(renderer, /<CorporateActionButton/);
  assert.match(abstractArtwork, /prefers-reduced-motion/);
  assert.match(sectionHeading, /corporate-section-heading/);
  assert.match(actionButton, /resolveCorporateMediaUrl/);
  assert.match(actionButton, /noopener noreferrer/);
  assert.match(featureCard, /loading="lazy"/);
  assert.match(metricGrid, /value\(item, 'value'\)/);
  assert.match(metricGrid, /visibleItems = computed/);
  assert.ok(home.indexOf('if (!home)') < home.indexOf('feedTypes.map'), 'homepage feeds must not load before a published homepage exists');
  assert.match(mapWidget, /openstreetmap\.org\/export\/embed\.html/);
  assert.match(mapWidget, /latitude < -90 \|\| latitude > 90/);
  assert.match(mapWidget, /longitude < -180 \|\| longitude > 180/);
  assert.match(mapWidget, /loading="lazy"/);
  assert.match(homePageContent, /!hasHero/);
  assert.match(homePageContent, /corporate-home-fallback-hero/);
  assert.match(homeStatus, /corporate-home-unpublished/);
  assert.match(feed, /group\.entries\.length > 0 \|\| group\.failed/);
});

test('Admin CMS edits structured widget data and previews the exact shared public renderer', () => {
  for (const type of ['metric_grid', 'location_map', 'timeline', 'gallery', 'call_to_action']) {
    assert.ok(admin.includes(`value="${type}"`), `Admin CMS is missing the ${type} section type`);
  }
  for (const field of ['item.value', 'item.label', 'item.latitude', 'item.longitude', 'item.location', 'item.image_url', 'item.url']) {
    assert.ok(admin.includes(field), `Admin CMS is missing structured widget field ${field}`);
  }
  assert.match(admin, /<CorporateContentRenderer/);
  assert.match(admin, /:sections="sectionsDraft"/);
  assert.match(admin, /:locale="pagePreviewLocale"/);
});

test('public corporate navigation and footer never fall back to mixed-language labels', () => {
  assert.match(header, /resolveShellNavigationLabel\(value, props\.locale\)/);
  assert.match(header, /import \{ resolveShellNavigationLabel/);
  assert.match(header, /menuOpen/);
  assert.match(header, /aria-expanded="menuOpen"/);
  assert.match(footer, /return value\?\.\[props\.locale\] \|\| ''/);
  assert.match(footer, /Boolean\(label\(entry\.label\)\)/);
  assert.match(sidebar, /resolveShellNavigationLabel\(value \?\? '', props\.locale\)/);
  assert.match(sidebar, /import \{ resolveShellNavigationLabel/);
  assert.match(sidebar, /Boolean\(label\(entry\.label\)\)/);
  assert.match(footer, /resolvePublicNavigationHref/);
  assert.match(sidebar, /resolvePublicNavigationHref/);
});


test('public CSP allows only the approved API media origin and OpenStreetMap map frame', () => {
  assert.match(publicHtaccess, /img-src 'self' data: blob: https:\/\/api\.maalearna\.com\.et/);
  assert.match(publicHtaccess, /media-src 'self' blob: https:\/\/api\.maalearna\.com\.et/);
  assert.match(publicHtaccess, /frame-src 'self' https:\/\/api\.maalearna\.com\.et https:\/\/www\.openstreetmap\.org/);
  assert.match(publicHtaccess, /frame-ancestors 'none'/);
  assert.doesNotMatch(publicHtaccess, /https:\/\/\*/);
});


test('public A4 builds and uploads an immutable package from the exact PR head SHA', () => {
  assert.match(publicWorkflow, /github\.event\.pull_request\.head\.sha/);
  assert.match(publicWorkflow, /ref: \$\{\{ steps\.source\.outputs\.sha \}\}/);
  assert.match(publicWorkflow, /test "\$actual" = "\$EXPECTED_SHA"/);
  assert.match(publicWorkflow, /dist-public\/RELEASE_SOURCE\.txt|dist-public\/SHA256SUMS/);
  assert.match(publicWorkflow, /arna-public-site-plesk-\$\{\{ steps\.source\.outputs\.sha \}\}/);
  assert.match(publicWorkflow, /actions\/upload-artifact/);
  assert.match(publicWorkflow, /SHA256SUMS\.website/);
  assert.match(publicWorkflow, /SHA256SUMS\.api-public/);
});


test('empty corporate page register explains the safe baseline draft bootstrap', () => {
  for (const requirement of [
    'corporate-cms-empty-state',
    'No corporate pages have been loaded',
    'php artisan db:seed --class=CorporateSiteBaselineSeeder --force',
    'inserts only missing pages',
    'does not approve or publish anything',
    'independent review before publication',
  ]) assert.ok(admin.includes(requirement), 'CMS empty state is missing ' + requirement);
});


test('corporate admin UI excludes legacy MASES identity', () => {
  assert.doesNotMatch(dashboard, /MASES|ማሴስ/i);
  assert.doesNotMatch(adminLabels, /MASES|ማሴስ/i);
});

test('Admin Console dashboard exposes bilingual, permission-gated corporate CMS launchers', () => {
  assert.match(dashboard, /useAuthStore/);
  assert.match(dashboard, /useLocaleStore/);
  assert.match(dashboard, /auth\.hasPermission\('public-content\.review'\)/);
  assert.match(dashboard, /auth\.hasAnyPermission\(\['audit\.view', 'security-event\.view'\]\)/);
  for (const route of ['/admin/corporate-site', '/admin/public-content', '/admin/public-site-layout', '/admin/audit-security']) {
    assert.ok(dashboard.includes(route), 'dashboard launcher is missing ' + route);
    assert.ok(adminRoutes.includes(route.replace('/admin/', 'admin/')), 'admin route is not registered: ' + route);
  }
  assert.match(dashboard, /locale\.value === 'am'/);
  assert.match(dashboard, /No administrative permissions are assigned/);
  assert.match(dashboard, /public-content\.review/);
  assert.match(dashboard, /CorporateSiteAdminRolePermissionSeeder/);
  assert.match(adminLabels, /public-content\.review/);
  assert.match(authStore, /function hasPermission\(/);
});
