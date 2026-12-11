import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('public entry registers the complete public route set', async () => {
  const source = await read('../public-entry/main.ts');

  for (const route of [
    "path: '/'",
    "name: 'public-home'",
    "path: '/verify'",
    "path: '/legal'",
    "path: '/legal/:slug'",
    "path: '/:locale(am|en)/media/:collection(gallery|slides|videos)'",
    "path: '/:locale(am|en)/media'",
    "path: '/:locale(am|en)/:collection(news|announcements|blog)'",
    "path: '/:pathMatch(.*)*'",
    "redirect: '/'",
  ]) {
    assert.ok(source.includes(route), `Missing public route declaration token: ${route}`);
  }
});

test('public entry does not import authenticated application bootstrapping', async () => {
  const source = await read('../public-entry/main.ts');

  for (const forbidden of [
    '@/router/index',
    '@/router/guards',
    '@/stores/auth',
    'createAppRouter',
    'installAuthGuards',
  ]) {
    assert.ok(!source.includes(forbidden), `Public entry must not import/use ${forbidden}`);
  }

  assert.match(source, /createWebHistory\(\s*import\.meta\.env\.BASE_URL\s*\)/);
  assert.ok(source.includes('.use(router)'), 'Public entry must install the independent router');
  assert.ok(source.includes(".mount('#app')"), 'Public entry must mount into the public root');
});

test('public editorial and media collections have dedicated directory routes', async () => {
  const entry = await read('../public-entry/main.ts');
  const directory = await read('../src/public-site/CorporateContentDirectoryRoute.vue');
  for (const collection of ['news', 'announcements', 'blog', 'gallery', 'slides', 'videos']) {
    assert.ok(entry.includes(collection), `Missing public collection route: ${collection}`);
  }
  assert.match(directory, /fetchCorporateEntries/);
  assert.match(directory, /asset_mime/);
  assert.match(directory, /gallery/);
  assert.match(directory, /application\/pdf/);
  assert.match(directory, /video\/mp4/);
});

test('official social links are configured in administration and rendered only from approved HTTPS layout data', async () => {
  const footer = await read('../src/layouts/PublicSiteFooter.vue');
  const layout = await read('../src/layouts/PublicSiteLayout.vue');
  const manager = await read('../src/router/pages/AdminPublicLayoutManagerRoute.vue');
  assert.match(footer, /visibleSocialLinks/);
  assert.match(footer, /noopener noreferrer/);
  assert.match(layout, /social-links/);
  assert.match(manager, /social_links/);
  assert.ok(manager.includes('https://'), 'social destinations must use HTTPS');
});

test('public corporate header reuses the canonical ARNA brand component', async () => {
  const source = await read('../src/layouts/PublicSiteLayout.vue');
  assert.ok(source.includes("import AranaBrand from '@/layouts/AppShell/AranaBrand/AranaBrand.vue'"), 'Public website must import the shared brand lockup');
  assert.match(source, /<AranaBrand\s*\/>/);
  assert.ok(!source.includes('public-site-layout__emblem'), 'Public website must not duplicate the emblem markup');
});

test('public and authenticated footers reuse the shared ARNA copyright component', async () => {
  const publicLayout = await read('../src/layouts/PublicSiteLayout.vue');
  const appFooter = await read('../src/layouts/AppShell/AranaFooterContent/AranaFooterContent.vue');
  assert.ok(publicLayout.includes("import AranaCopyright from '@/layouts/shared/AranaCopyright.vue'"));
  assert.match(publicLayout, /<AranaCopyright[^>]*:locale="locale"/);
  assert.ok(appFooter.includes("import AranaCopyright from '@/layouts/shared/AranaCopyright.vue'"));
  assert.match(appFooter, /<AranaCopyright/);
});

test('public media renderer safely supports approved PDF and MP4 assets', async () => {
  const media = await read('../src/public-site/components/CorporateMediaAsset.vue');
  const renderer = await read('../src/public-site/components/CorporateContentRenderer.vue');
  const admin = await read('../src/router/pages/AdminCorporateSiteRoute.vue');
  const publicApi = await read('../src/features/public-site/api.ts');
  assert.match(media, /application\/pdf/);
  assert.match(media, /video\/mp4/);
  assert.match(media, /controls/);
  assert.doesNotMatch(media, /autoplay/);
  assert.match(media, /target="_blank"/);
  assert.match(media, /noopener noreferrer/);
  assert.match(media, /assetUrl\.origin !== apiUrl\.origin/);
  assert.match(media, /pathname\.startsWith\('\/api\/public\/site\/media\/'\)/);
  assert.match(media, /assetUrl\.origin !== apiUrl\.origin/);
  assert.match(media, /pathname\.startsWith\('\/api\/public\/site\/media\/'\)/);
  assert.match(renderer, /CorporateMediaAsset/);
  assert.match(admin, /asset\.asset_mime/);
  assert.match(admin, /media_url/);
  assert.match(publicApi, /corporateMediaAssetUrl/);
  assert.match(publicApi, /resolveCorporateMediaUrl/);
  assert.match(publicApi, /VITE_API_BASE_URL/);
  assert.match(admin, /<option value="media">Media<\/option>/);
});

test('public homepage exposes verification and legal navigation', async () => {
  const source = await read('../src/public-site/PublicHome.vue');

  assert.ok(source.includes('to="/verify"'), 'Homepage must link to /verify');
  assert.ok(source.includes('to="/legal"'), 'Homepage must link to /legal');
  assert.ok(source.includes('RouterLink'), 'Navigation should use Vue Router links');
});

test('standalone legal center opts into public-home recovery without changing app default', async () => {
  const entry = await read('../public-entry/main.ts');
  const legalPage = await read('../src/router/pages/LegalCenterRoute.vue');
  const labels = await read('../src/router/legal-labels.ts');

  assert.match(entry, /name: 'public-legal-center',[\s\S]*?props: \{ publicMode: true \}/);
  assert.ok(legalPage.includes(":to=\"props.publicMode ? '/' : '/login'\""));
  assert.ok(legalPage.includes('legalCenterPageLabels.backToLoginLabel'));
  assert.ok(legalPage.includes('legalCenterPageLabels.backToPublicHomeLabel'));
  assert.ok(labels.includes("backToLoginLabel: 'ወደ መግቢያ ይመለሱ'"));
  assert.ok(labels.includes("backToPublicHomeLabel: 'ወደ መነሻ ገጽ ይመለሱ'"));
});

test('legal center recovery remains inside the public route set', async () => {
  const source = await read('../src/router/pages/LegalCenterRoute.vue');

  assert.ok(source.includes(":to=\"props.publicMode ? '/' : '/login'\""), 'Legal center recovery must be context-specific');
  assert.ok(source.includes('legalCenterPageLabels.backToPublicHomeLabel'), 'Public mode must use the homepage label');
  assert.ok(source.includes('legalCenterPageLabels.backToLoginLabel'), 'Application mode must retain the login label');
});
