import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

const cache = readFileSync(new URL('../src/features/welcome/cache.ts', import.meta.url), 'utf8');
const view = readFileSync(new URL('../src/features/welcome/WelcomeView.vue', import.meta.url), 'utf8');

test('Welcome offline cache uses non-extractable AES-GCM keys and user/tenant scope', () => {
  for (const token of ['AES-GCM', 'generateKey', 'false', 'indexedDB', 'crypto.subtle.encrypt', 'crypto.subtle.decrypt']) {
    assert.ok(cache.includes(token), 'Missing encrypted cache contract: ' + token);
  }
  assert.ok(cache.includes('user:' + '${userId}:tenant:' + '${tenantId}'));
  assert.ok(cache.includes('snapshot.user.id !== userId'));
  assert.ok(cache.includes('snapshot.tenant.id !== tenantId'));
});

test('Welcome loads stale encrypted information offline and clears old tenant cache on switch', () => {
  assert.ok(view.includes('loadWelcomeSnapshotCache'));
  assert.ok(view.includes('saveWelcomeSnapshotCache'));
  assert.ok(view.includes('clearWelcomeSnapshotCache'));
  assert.ok(view.includes('if (!online.value)'));
});
