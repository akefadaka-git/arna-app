import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('all corporate feed categories with entries or failures are rendered', () => {
  const source = read('../src/public-site/components/CorporateEntryFeed.vue');
  assert.match(source, /props\.groups\.filter\(\(group\) => group\.entries\.length > 0 \|\| group\.failed\)/);
  assert.doesNotMatch(source, /\['news', 'announcement', 'blog'\]/);
});

test('configured navigation and route-specific navigation are both rendered', () => {
  const source = read('../src/layouts/PublicSiteHeader.vue');
  assert.match(source, /v-if="visibleLinks\.length"/);
  assert.match(source, /v-if="slots\.navigation"/);
  assert.match(source, /<slot name="navigation" \/>/);
});

test('sticky header and footer contact settings reach their rendered components', () => {
  const layout = read('../src/layouts/PublicSiteLayout.vue');
  const footer = read('../src/layouts/PublicSiteFooter.vue');
  assert.match(layout, /computed\(\(\) => layoutConfig\.value\?\.header\.sticky === true\)/);
  assert.match(layout, /:sticky="headerSticky"/);
  assert.match(layout, /:show-contact="showFooterContact"/);
  assert.match(footer, /v-if="showContact"/);
  assert.match(footer, /\/am\/ያግኙን/);
  assert.match(footer, /\/en\/contact/);
});

test('ARNA Commerce is a first-class link from homepage and corporate page navigation', () => {
  const home = read('../src/public-site/components/CorporateHomeNavigation.vue');
  const page = read('../src/public-site/components/CorporatePageNavigation.vue');
  assert.match(home, /ARNA Commerce/);
  assert.match(home, /marketplace/);
  assert.match(page, /ARNA Commerce/);
  assert.match(page, /marketplace/);
});
