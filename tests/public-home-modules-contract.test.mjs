import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const home = read('../src/public-site/CorporateDynamicHome.vue');
const navigation = read('../src/public-site/components/CorporateHomeNavigation.vue');
const pageContent = read('../src/public-site/components/CorporateHomePageContent.vue');
const feeds = read('../src/public-site/components/CorporateHomeFeeds.vue');
const engagement = read('../src/public-site/components/CorporateHomeEngagement.vue');
const states = read('../src/public-site/components/CorporateHomeStatus.vue');
const pageRoute = read('../src/public-site/CorporatePageRoute.vue');
const pageArticle = read('../src/public-site/components/CorporatePageArticle.vue');
const pageNavigation = read('../src/public-site/components/CorporatePageNavigation.vue');
const pageState = read('../src/public-site/components/CorporatePageState.vue');
const vite = read('../vite.config.ts');
const prepare = read('../scripts/prepare-static-build.mjs');
const verify = read('../scripts/verify-static-build.mjs');

test('homepage is an orchestrator composed from independently testable public modules', () => {
  for (const component of [
    'CorporateHomeNavigation',
    'CorporateHomePageContent',
    'CorporateHomeFeeds',
    'CorporateHomeEngagement',
    'CorporateHomeStatus',
  ]) {
    assert.ok(home.includes(component), `homepage must compose ${component}`);
  }
  assert.match(home, /fetchCorporateHome\(locale\.value\)/);
  assert.match(home, /fetchCorporatePages\(locale\.value\)/);
  assert.match(home, /Promise\.allSettled/);
  assert.match(home, /watch\(\(\) => route\.query\.locale/);
  assert.doesNotMatch(home, /<CorporateContentRenderer/);
  assert.doesNotMatch(home, /<CorporateInquiryForm/);
  assert.doesNotMatch(home, /<CorporateOpportunityForm/);
  assert.doesNotMatch(home, /<article v-for="item in contributorContent"/);
});

test('homepage navigation uses concise page and editorial routes instead of section anchors', () => {
  assert.match(navigation, /RouterLink/);
  assert.match(navigation, /announcements/);
  assert.match(navigation, /blog/);
  assert.match(navigation, /media/);
  assert.doesNotMatch(navigation, /href="\`#/);
  assert.match(navigation, /locale === 'am'/);
  assert.match(pageContent, /CorporateContentRenderer/);
  assert.match(pageContent, /community-responsibility/);
  assert.match(pageContent, /corporate-home-fallback-hero/);
  assert.match(pageContent, /CorporateAbstractArtwork/);
  assert.match(pageContent, /CorporateActionButton/);
  assert.match(states, /Our corporate experience is being prepared/);
  assert.match(states, /Verified company information will appear here after it has been reviewed and officially published/);
  assert.match(states, /:role="error \? 'alert' : 'status'"/);
});

test('published feeds, community content, contact and opportunity forms remain independent modules', () => {
  assert.match(feeds, /CorporateEntryFeed/);
  assert.match(feeds, /contributorContentFailed/);
  assert.match(engagement, /CorporateOpportunityForm/);
  assert.match(engagement, /CorporateInquiryForm/);
  assert.match(engagement, /RouterLink to="\/verify"/);
  assert.match(pageRoute, /CorporatePageArticle/);
  assert.match(pageRoute, /CorporatePageNavigation/);
  assert.match(pageRoute, /CorporatePageState/);
  assert.match(pageArticle, /CorporateContentRenderer/);
  assert.match(pageNavigation, /v-for="item in pages"/);
  assert.match(pageState, /corporate-page-not-found/);
});

test('public-site refactor preserves the five independent build and deployment outputs', () => {
  for (const [mode, output] of [
    ['workspace', 'dist'],
    ['portal', 'dist-portal'],
    ['admin', 'dist-admin'],
    ['finance', 'dist-finance'],
    ['public', 'dist-public'],
  ]) {
    assert.match(vite, new RegExp(`${mode}:[\\s\\S]*?outDir: '${output}'`));
    assert.ok(prepare.includes(`'${output}'`), `static preparation must include ${output}`);
    assert.ok(verify.includes(`'${output}'`), `static verification must include ${output}`);
  }
});
