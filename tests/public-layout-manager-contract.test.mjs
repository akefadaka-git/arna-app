import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const editor = readFileSync(new URL('../src/router/pages/AdminPublicLayoutManagerRoute.vue', import.meta.url), 'utf8');
const publicShell = readFileSync(new URL('../src/layouts/PublicSiteLayout.vue', import.meta.url), 'utf8');
const publicHeader = readFileSync(new URL('../src/layouts/PublicSiteHeader.vue', import.meta.url), 'utf8');
const publicSidebar = readFileSync(new URL('../src/layouts/PublicSiteSidebar.vue', import.meta.url), 'utf8');
const publicFooter = readFileSync(new URL('../src/layouts/PublicSiteFooter.vue', import.meta.url), 'utf8');
const publicPageComponents = readFileSync(new URL('../src/layouts/PublicSitePageComponents.vue', import.meta.url), 'utf8');
const publicApi = readFileSync(new URL('../src/features/public-site/api.ts', import.meta.url), 'utf8');
const adminApi = readFileSync(new URL('../src/features/public-site/admin-api.ts', import.meta.url), 'utf8');
const routes = readFileSync(new URL('../src/router/routes-admin.ts', import.meta.url), 'utf8');
const labels = readFileSync(new URL('../src/router/admin-labels.ts', import.meta.url), 'utf8');

test('visual public layout manager is registered behind the existing public-content permission', () => {
  assert.match(routes, /path: 'admin\/public-site-layout'[\s\S]*?meta: \{ permission: 'public-content\.review' \}/);
  assert.match(labels, /to: '\/admin\/public-site-layout'[\s\S]*?permission: 'public-content\.review'/);
  assert.match(editor, /data-testid="admin-public-layout-manager"/);
});

test('public layout editor locks unsupported header search off', () => {
  assert.match(editor, /value\.header\.show_search = false/);
  assert.match(editor, /Public header search is not available/);
  assert.match(editor, /API rejects attempts to enable it/);
  assert.doesNotMatch(editor, /v-model="draft\.header\.show_search"/);
  assert.doesNotMatch(editor, /v-model="draft\.header\.show_search"[^>]*type="checkbox"/);
});

test('layout editor exposes visual regions, localized controls, responsive preview and governed lifecycle', () => {
  for (const contract of ['header', 'sidebar', 'footer', 'theme', 'components', 'Live preview', 'previewLocale', 'Add navigation item', 'Add sidebar group', 'Add footer column', 'Assign components to page', 'toggleTemplateComponent', 'moveItem', 'component.content.am.title', 'component.content.en.title', 'Save draft', 'Approve', 'Publish']) {
    assert.ok(editor.includes(contract), `missing layout manager capability: ${contract}`);
  }
  assert.match(editor, /label\.am/);
  assert.match(editor, /label\.en/);
  assert.match(editor, /@click="moveLink/);
  assert.doesNotMatch(editor, /v-html=/, 'layout preview must not render untrusted HTML');
});

test('public shell consumes only the published layout endpoint and keeps an accessible fallback', () => {
  assert.match(publicApi, /fetchPublishedPublicLayout/);
  assert.match(publicApi, /\/api\/public\/site\/layout/);
  assert.match(publicShell, /fetchPublishedPublicLayout\(locale\.value\)/);
  assert.match(publicShell, /accessible built-in shell/);
  assert.match(publicShell, /public-site-layout__skip-link/);
  assert.match(publicShell, /<PublicSiteSidebar/);
  assert.match(publicShell, /<PublicSiteFooter/);
  assert.match(publicShell, /<PublicSitePageComponents/);
  assert.match(publicSidebar, /public-site-layout__sidebar/);
  assert.match(publicFooter, /public-site-layout__footer-columns/);
  assert.match(publicShell, /pageComponents/);
  assert.match(publicPageComponents, /data-component-type/);
  assert.doesNotMatch(publicShell, /\/api\/admin\/corporate-site\/layout/);
});

test('layout manager assigns reusable components to every active bilingual CMS page', () => {
  assert.match(editor, /listAllCorporatePages\(\)/);
  assert.match(editor, /page\.slug_am/);
  assert.match(editor, /page\.slug_en/);
  assert.match(editor, /filter\(\(page\) => page\.page_key !== 'home'\)/);
  assert.match(editor, /templateRoutes\.value = \[\.\.\.builtInTemplateRoutes, \.\.\.corporatePageRoutes\]/);
  assert.match(editor, /fetchCorporatePage\(previewLocale\.value, slug\)/);
  assert.match(editor, /watch\(\[previewLocale, templateRoute\], \(\) => \{/);
  assert.match(editor, /selectedTemplate\.value = draft\.value\.page_template_assignments\[templateRoute\.value\] \?\? ''/);
  assert.match(adminApi, /export function listCorporatePages\(includeDeleted = false, page = 1\)/);
  assert.match(adminApi, /export async function listAllCorporatePages\(/);
  assert.match(adminApi, /listCorporatePages\(includeDeleted, page\)/);
  assert.match(adminApi, /listCorporatePages\(includeDeleted\)/);
  assert.match(publicApi, /export async function fetchCorporatePage\(/);
});

test('admin layout mutations use optimistic version checks and independent approval endpoints', () => {
  assert.match(adminApi, /expected_version: expectedVersion/);
  assert.match(adminApi, /\/layout\/approve/);
  assert.match(adminApi, /\/layout\/publish/);
  assert.match(adminApi, /\/layout\/preview/);
});


test('layout editor exposes immutable published revision history and draft restore', () => {
  assert.match(adminApi, /getPublicLayoutHistory/);
  assert.match(adminApi, /restorePublicLayoutRevision/);
  assert.match(adminApi, /\/layout\/history/);
  assert.match(adminApi, /\/layout\/restore/);
  assert.match(editor, /restoreRevision/);
  assert.match(editor, /moveItem\(draft\.sidebar\.groups/);
  assert.match(editor, /moveItem\(draft\.footer\.columns/);
  assert.match(editor, /Published versions/);
  assert.match(editor, /Restore as draft/);
});

test('public layout enforces the shared ARNA brand and approved media blocks', () => {
  assert.match(editor, /value\.header\.show_brand = true/);
  assert.match(editor, /Corporate brand is mandatory/);
  assert.doesNotMatch(editor, /v-model="draft\.header\.show_brand"/);
  assert.match(editor, /listAllCorporateMedia\(\)/);
  assert.match(editor, /applyApprovedComponentMedia/);
  assert.match(editor, /CorporateMediaAsset/);
  assert.match(editor, /media_mime/);
  assert.match(editor, /corporateMediaAssetUrl/);
  assert.match(publicHeader, /AranaBrand/);
  assert.match(publicPageComponents, /CorporateMediaAsset/);
});
