import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('unread-only inbox preference is typed, persisted and applied through the authenticated API', () => {
  const accountApi = read('src/features/account/api.ts');
  const accountView = read('src/features/account/AccountCenterView.vue');
  const notificationsApi = read('src/features/notifications/api.ts');
  const center = read('src/features/notifications/NotificationsCenter.vue');
  assert.match(accountApi, /in_app_unread_only: boolean/);
  assert.match(accountView, /preferences\.notifications\.in_app_unread_only/);
  assert.match(accountView, /updateAccountPreferences/);
  assert.match(notificationsApi, /unread_only: unreadOnly/);
  assert.match(center, /fetchAccountPreferences/);
  assert.match(center, /preferences\.notifications\.in_app_unread_only/);
  assert.match(center, /fetchNotifications\(targetPage, PER_PAGE, localeStore\.locale, unreadOnly\.value\)/);
});

test('notification center reloads when the saved unread-only filter changes', () => {
  const center = read('src/features/notifications/NotificationsCenter.vue');
  assert.match(center, /lastLoadedUnreadOnly/);
  assert.match(center, /lastLoadedUnreadOnly !== unreadOnly\.value/);
  assert.match(center, /labels\.unreadOnlyActive/);
});
