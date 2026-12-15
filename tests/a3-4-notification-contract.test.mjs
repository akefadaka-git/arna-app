import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const [bell, store, center, adapter, workflow, pairManifestRaw] = await Promise.all([
  readFile(new URL('../src/layouts/AppShell/NotificationsBell/NotificationsBell.vue', import.meta.url), 'utf8'),
  readFile(new URL('../src/stores/notifications.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/notifications/NotificationsCenter.vue', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/notifications/api.ts', import.meta.url), 'utf8'),
  readFile(new URL('../.github/workflows/a3-4-app-api-integration.yml', import.meta.url), 'utf8'),
  readFile(new URL('../docs/account/ARNA_NEXUS_ACCOUNT_SHA_PAIR.json', import.meta.url), 'utf8'),
]);
const pairManifest = JSON.parse(pairManifestRaw);

test('authenticated shell polls unread count at a 60-second cadence and cleans up', () => {
  assert.match(bell, /const POLL_INTERVAL_MS = 60 \* 1000/);
  assert.match(bell, /setInterval\([\s\S]*POLL_INTERVAL_MS/);
  assert.match(bell, /document\.hidden/);
  assert.match(bell, /visibilitychange/);
  assert.match(bell, /onUnmounted\([\s\S]*clearInterval/);
  assert.match(bell, /requestInFlight/);
});

test('unread-count responses issued for a previous tenant cannot update the badge', () => {
  assert.match(bell, /const tenantId = tenantStore\.effectiveTenantId/);
  assert.match(bell, /tenantId !== tenantStore\.effectiveTenantId/);
  assert.match(bell, /request !== requestSequence/);
  assert.match(bell, /watch\(\(\) => tenantStore\.effectiveTenantId/);
});

test('authorization and tenant-context failures clear sensitive notification cache', () => {
  assert.match(store, /status === 401/);
  assert.match(store, /status === 403/);
  assert.match(store, /code === 'TENANT_REQUIRED'/);
  assert.match(store, /code === 'TENANT_ACCESS_DENIED'/);
  assert.match(store, /_notifications\.value = \[\]/);
  assert.match(store, /_unreadCount\.value = 0/);
  assert.match(store, /_lastFetchedAt\.value = null/);
  assert.match(store, /_error\.value = err/);
});

test('notification center rejects stale tenant responses and delegates cache policy to store', () => {
  assert.match(center, /const tenantId = tenantStore\.effectiveTenantId/);
  assert.match(center, /tenantId !== tenantStore\.effectiveTenantId/);
  assert.match(center, /store\.failFetch\(error\)/);
});

test('API event_key is optional but preserved by the App adapter', () => {
  assert.match(adapter, /readonly event_key\?: string/);
  assert.match(adapter, /event_key: item\.event_key/);
});

test('paired verification checks out the immutable API SHA from the canonical pair manifest', () => {
  assert.match(workflow, /API_CONTRACT_SHA/);
  assert.ok(pairManifest.api_sha, 'The canonical pair manifest must pin an API commit SHA.');
  assert.ok(workflow.includes(pairManifest.api_sha), 'The A3.4 workflow must pin the API SHA from the canonical pair manifest.');
  assert.match(workflow, /git -C api-contract rev-parse HEAD/);
  assert.match(workflow, /CentralNotificationsTest/);
});
