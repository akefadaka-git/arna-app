import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const provenanceWriter = readFileSync(new URL('../scripts/write-release-provenance.mjs', import.meta.url), 'utf8');
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const lock = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'));
const shareholderPair = JSON.parse(readFileSync(new URL('../docs/shareholder/ARNA_SHAREHOLDER_APP_API_SHA_PAIR.json', import.meta.url), 'utf8'));

test('Axios dependency and lockfile are pinned consistently to patched 1.23.0', () => {
  assert.equal(pkg.dependencies.axios, '1.23.0');
  assert.equal(lock.packages[''].dependencies.axios, '1.23.0');
  assert.equal(lock.packages['node_modules/axios'].version, '1.23.0');
  assert.equal(lock.packages['node_modules/axios'].integrity, 'sha512-S/cGPf+AbgUwF3JU0/oGMEcYCKIcO7srHhHN+Y72g1cP/3pk/S0a7jF8plEXjc+d4QxmTshmK3m7tvSYnEYuCQ==');
  assert.equal(lock.packages['node_modules/axios'].dependencies['proxy-from-env'], undefined);
  assert.equal(lock.packages['node_modules/proxy-from-env'], undefined);
});

test('release build generates and verifies provenance for all five outputs', () => {
  assert.ok(pkg.scripts['build:all'].includes('node scripts/write-release-provenance.mjs'));
  assert.ok(pkg.scripts['verify:build'].includes('node scripts/verify-release-provenance.mjs'));
});

test('provenance generation uses locale-independent codepoint ordering', () => {
  assert.ok(provenanceWriter.includes('const compareCodepoints = (left, right) => left < right ? -1 : left > right ? 1 : 0;'));
  assert.ok(!provenanceWriter.includes('localeCompare'));
});

test('shareholder pair root api_sha matches the nested exact-pair API SHA', () => {
  assert.equal(shareholderPair.api_sha, '81e31ad9c15c22a5b0bed3cbd5d4c5293e0bfbb5');
  assert.equal(shareholderPair.api_sha, shareholderPair.evidence.exact_pair_pre_merge.api_sha);
  assert.equal(shareholderPair.api_sha, shareholderPair.api_mainline_sha);
});
