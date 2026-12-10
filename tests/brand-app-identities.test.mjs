import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const registrySource = await readFile(new URL('../src/brand/application-identities.ts', import.meta.url), 'utf8');
const identities = [
  ['workspace', 'app', 'authenticated', 'ወርክስፔስ', 'Workspace'],
  ['portal', 'portal', 'authenticated', 'ባለአክሲዮን ፖርታል', 'Shareholder Portal'],
  ['admin', 'admin', 'authenticated', 'አድሚንስትሬሽን', 'Administration'],
  ['finance', 'finance', 'authenticated', 'ፋይናንስ', 'Finance'],
  ['public', 'public', 'public', 'የድርጅት ድረ-ገጽ', 'Public Website'],
];

test('five application identities have unique SVG assets and bilingual names', async () => {
  const assets = new Set();
  for (const [file, slug, access, nameAm, nameEn] of identities) {
    const assetPath = `../public/brand/apps/${file}.svg`;
    const svg = await readFile(new URL(assetPath, import.meta.url), 'utf8');
    assert.match(svg, /<svg[^>]+viewBox="0 0 128 128"/, file);
    assert.match(svg, /<title id="title">/, file);
    assert.match(svg, /<desc id="desc">/, file);
    assert.match(svg, /<rect x="3" y="3" width="122" height="122" rx="25"/, file);
    assert.ok(!assets.has(svg), `${file} must not reuse another app's artwork`);
    assets.add(svg);
    assert.ok(registrySource.includes(`${slug}:`), `missing registry key ${slug}`);
    assert.ok(registrySource.includes(`name: { am: '${nameAm}', en: '${nameEn}' }`), `missing bilingual identity for ${slug}`);
    assert.ok(registrySource.includes(`access: '${access}'`), `wrong access classification for ${slug}`);
    assert.ok(registrySource.includes(`/brand/apps/${file}.svg`), `missing asset mapping ${file}`);
  }
  assert.equal(assets.size, 5);
});

test('application SVGs are static, self-contained and safe to load as images', async () => {
  for (const [file] of identities) {
    const svg = await readFile(new URL(`../public/brand/apps/${file}.svg`, import.meta.url), 'utf8');
    assert.doesNotMatch(svg, /<script\b|\son[a-z]+\s*=|javascript:|<foreignObject\b/i, file);
    assert.doesNotMatch(svg, /(?:href|xlink:href)\s*=\s*["']https?:/i, file);
    assert.doesNotMatch(svg, /url\(\s*["']?https?:/i, file);
  }
});

test('authenticated application slugs map to the API contract and public stays public-only', () => {
  for (const slug of ['app', 'portal', 'admin', 'finance']) {
    assert.match(registrySource, new RegExp(`^ {2}${slug}: \\{`, 'm'));
  }
  assert.match(registrySource, /public:\s*\{[\s\S]*?slug: 'public',[\s\S]*?access: 'public'/);
  assert.match(registrySource, /export function isAuthenticatedApplicationIdentity/);
  assert.match(registrySource, /identity\?\.access === 'authenticated'/);
  assert.doesNotMatch(registrySource, /slug: 'public',[\s\S]{0,120}access: 'authenticated'/);
});

test('application marks use the frozen Light Fusion palette only', async () => {
  for (const [file] of identities) {
    const svg = await readFile(new URL(`../public/brand/apps/${file}.svg`, import.meta.url), 'utf8');
    for (const color of ['#FFFDF7', '#123D68', '#1769AA', '#D4A017', '#78570B', '#216747']) {
      if (svg.includes(color)) assert.match(svg, new RegExp(color.slice(1), 'i'));
    }
    assert.doesNotMatch(svg, /aubergine|crimson|#[0-9a-f]{3}(?![0-9a-f])/i);
  }
});
