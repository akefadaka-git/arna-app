import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const contractSource = read('../src/features/legal-compliance/public-read-contract.ts');
const compiled = ts.transpileModule(contractSource, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const contractModule = { exports: {} };
vm.runInNewContext(compiled, { exports: contractModule.exports });
const contract = contractModule.exports;
const expectedSlugs = ['terms', 'privacy', 'cookies', 'security', 'electronic-records', 'intellectual-property', 'arna-ai', 'legal-notice'];
const parityDocument = (slug, locale, manifest = 'c'.repeat(64), sectionIds = ['intro', 'scope']) => ({
  slug, locale, title: locale === 'am' ? 'ርዕስ' : 'Title', summary: locale === 'am' ? 'ማጠቃለያ' : 'Summary',
  version: '1.0', contentSha256: (locale === 'am' ? 'a' : 'b').repeat(64), manifestSha256: manifest,
  publishedAt: '2026-12-20T10:00:00Z', effectiveAt: '2026-12-20T10:00:00Z',
  sections: sectionIds.map((id) => ({ id, heading: id, paragraphs: ['text'] })), relatedSlugs: [],
});

const routes = read('../src/router/routes-base.ts');
const legalContent = read('../src/router/legal-content.ts');

test('existing public /legal routes remain mounted on the static Legal Center pages', () => {
  assert.ok(routes.includes("path: '/legal'"));
  assert.ok(routes.includes("path: '/legal/:slug'"));
  assert.ok(routes.includes("component: () => import('./pages/LegalCenterRoute.vue')"));
  assert.ok(routes.includes("component: () => import('./pages/LegalDocumentRoute.vue')"));
});

test('the protected static baseline still contains the original eight stable slugs', () => {
  for (const slug of ['terms', 'privacy', 'cookies', 'security', 'electronic-records',
    'intellectual-property', 'arna-ai', 'legal-notice']) {
    assert.ok(legalContent.includes("slug: '" + slug + "'"), 'missing static document: ' + slug);
  }
  assert.equal((legalContent.match(/slug: '/g) ?? []).length, 8,
    'the static compatibility baseline must remain exactly eight documents');
});

test('public payload parser returns only the approved public allow-list', () => {
  const hash = 'a'.repeat(64);
  const parsed = contract.parsePublicLegalDocument({
    slug: 'terms', locale: 'am', title: 'ውሎች', summary: 'ማጠቃለያ', version: '1.0',
    content_sha256: hash, manifest_sha256: hash,
    published_at: '2026-12-20T10:00:00Z', effective_at: '2026-12-20T10:00:00Z',
    sections: [{ id: 'intro', heading: 'መግቢያ', paragraphs: ['ይዘት'] }],
    related_slugs: ['privacy'],
    tenant_id: 44, internal_id: 9, reviewer_comments: 'private', evidence_storage_path: '/private',
  });
  assert.ok(parsed);
  assert.equal(parsed.slug, 'terms');
  assert.equal(parsed.locale, 'am');
  assert.equal(parsed.contentSha256, hash);
  assert.equal(parsed.sections[0].paragraphs[0], 'ይዘት');
  for (const privateField of ['tenant_id', 'internal_id', 'reviewer_comments', 'evidence_storage_path']) {
    assert.equal(Object.hasOwn(parsed, privateField), false, 'private field leaked: ' + privateField);
  }
});

test('invalid, incomplete, or non-publication payloads fail closed', () => {
  const hash = 'b'.repeat(64);
  const valid = {
    slug: 'terms', locale: 'en', title: 'Terms', summary: 'Summary', version: '1.0',
    content_sha256: hash, manifest_sha256: hash,
    published_at: '2026-12-20T10:00:00Z', effective_at: '2026-12-20T10:00:00Z',
    sections: [{ id: 'intro', heading: 'Introduction', paragraphs: ['Text'] }],
    related_slugs: [],
  };
  assert.equal(contract.parsePublicLegalDocument({ ...valid, locale: 'fr' }), null);
  assert.equal(contract.parsePublicLegalDocument({ ...valid, content_sha256: 'not-a-hash' }), null);
  assert.equal(contract.parsePublicLegalDocument({ ...valid, effective_at: null }), null);
  assert.equal(contract.parsePublicLegalDocument({ ...valid, sections: [] }), null);
  assert.equal(contract.parsePublicLegalDocument({ ...valid, slug: '../terms' }), null);
});

test('API source cannot replace static routes without parity, security and explicit Owner gates', () => {
  assert.equal(contract.resolveLegalCenterSource({
    apiParityAccepted: false, securityAccepted: true, explicitOwnerCutoverAuthorized: true,
  }), 'static');
  assert.equal(contract.resolveLegalCenterSource({
    apiParityAccepted: true, securityAccepted: false, explicitOwnerCutoverAuthorized: true,
  }), 'static');
  assert.equal(contract.resolveLegalCenterSource({
    apiParityAccepted: true, securityAccepted: true, explicitOwnerCutoverAuthorized: false,
  }), 'static');
  assert.equal(contract.resolveLegalCenterSource({
    apiParityAccepted: true, securityAccepted: true, explicitOwnerCutoverAuthorized: true,
  }), 'api');
});


test('all eight documents require a matching bilingual structural and version set', () => {
  const am = expectedSlugs.map((slug) => parityDocument(slug, 'am'));
  const en = expectedSlugs.map((slug) => parityDocument(slug, 'en'));
  assert.equal(JSON.stringify(contract.validateBilingualLegalSet(am, en, expectedSlugs)), JSON.stringify({ valid: true, errors: [] }));
});

test('bilingual parity fails closed for missing translations, manifest drift and section drift', () => {
  const am = expectedSlugs.map((slug) => parityDocument(slug, 'am'));
  const en = expectedSlugs.map((slug) => parityDocument(slug, 'en'));
  en.pop();
  en[0] = parityDocument('terms', 'en', 'd'.repeat(64), ['scope', 'intro']);
  const result = contract.validateBilingualLegalSet(am, en, expectedSlugs);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((error) => error.includes('Missing English document: legal-notice')));
  assert.ok(result.errors.some((error) => error.includes('Manifest mismatch: terms')));
  assert.ok(result.errors.some((error) => error.includes('Section structure mismatch: terms')));
});

test('bilingual parity rejects duplicate or unexpected document slugs', () => {
  const am = expectedSlugs.map((slug) => parityDocument(slug, 'am'));
  const en = expectedSlugs.map((slug) => parityDocument(slug, 'en'));
  en.push(parityDocument('terms', 'en'));
  en.push(parityDocument('extra-policy', 'en'));
  const result = contract.validateBilingualLegalSet(am, en, expectedSlugs);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((error) => error.includes('Duplicate en document: terms')));
  assert.ok(result.errors.some((error) => error.includes('Unexpected English document: extra-policy')));
});
