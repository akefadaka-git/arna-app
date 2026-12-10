import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const content = read('../src/router/legal-content.ts');
const labels = read('../src/router/legal-labels.ts');
const hub = read('../src/router/pages/LegalCenterRoute.vue');
const viewer = read('../src/router/pages/LegalDocumentRoute.vue');

function fnv1a32(value) {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

test('all eight Legal Center documents carry approved status', () => {
  const slugs = [...content.matchAll(/slug: '([^']+)'/g)].map((match) => match[1]);
  assert.deepEqual(slugs, [
    'terms',
    'privacy',
    'cookies',
    'security',
    'electronic-records',
    'intellectual-property',
    'arna-ai',
    'legal-notice',
  ]);
  assert.equal((content.match(/status: 'approved',/g) ?? []).length, 8);
  assert.equal((content.match(/approvedBy: 'Shareholders and legal review',/g) ?? []).length, 8);
  assert.equal((content.match(/status: 'draft',/g) ?? []).length, 0);
});

test('approved legal clauses retain the canonical product identity and reviewed text baseline', () => {
  const sections = [...content.matchAll(/sections:\s*\[([\s\S]*?)\n\s*relatedSlugs:/g)]
    .map((match) => match[1]);
  assert.equal(sections.length, 8);
  assert.match(sections.join('\n--DOC--\n'), /Maale Arna Smart System/);
  assert.equal(fnv1a32(sections.join('\n--DOC--\n')), 'ea5d920d');
});

test('Legal Center presents a clean professional document index without draft labels', () => {
  assert.match(labels, /essential: 'ዋና የሕግና የአገልግሎት ሰነዶች'/);
  assert.match(labels, /additional: 'ተጨማሪ የሕግና የድርጅት ሰነዶች'/);
  const hubTemplate = hub.slice(hub.lastIndexOf('<template>'), hub.indexOf('<style scoped>'));
  assert.doesNotMatch(hubTemplate, /legal-center-card-chip|draftChipLabel|ረቂቅ/);
  assert.doesNotMatch(hub, /legal-center__card-chip|legal-center-card-chip/);
  assert.doesNotMatch(labels, /draftChipLabel|approvedChipLabel|draftNotice/);
});

test('document viewer presents approved status without changing legal body content', () => {
  assert.match(labels, /approvedNotice:/);
  const viewerTemplate = viewer.slice(viewer.lastIndexOf('<template>'), viewer.indexOf('<style scoped>'));
  assert.doesNotMatch(viewerTemplate, /isDraft|legal-document-draft-notice|draftNotice|ረቂቅ/);
  assert.doesNotMatch(viewer, /legal-document__draft-notice|legal-document-draft-notice|draft notice/i);
  assert.match(viewer, /const isApproved = computed<boolean>/);
  assert.match(viewer, /v-if="isApproved"/);
  assert.match(viewer, /data-testid="legal-document-approved-notice"/);
  assert.match(viewer, /legalDocumentPageLabels\.approvedNotice/);
});
