import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const [routes, api, hub, shell, nav, keys, messages, people, profile, announcements, notifications] = await Promise.all([
  readFile(new URL('../src/router/routes-workspace.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/communications/api.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/communications/CommunicationHubView.vue', import.meta.url), 'utf8'),
  readFile(new URL('../src/layouts/AppShell/AppShell.vue', import.meta.url), 'utf8'),
  readFile(new URL('../src/router/shell-labels.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/core/localization/navigation.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/core/localization/messages.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/people/PeopleDirectoryView.vue', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/people/PeopleProfileView.vue', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/communications/AnnouncementsView.vue', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/notifications/api.ts', import.meta.url), 'utf8'),
]);

test('Communications and announcement routes require canonical read permissions', () => {
  assert.match(routes, /name: 'communications',[\s\S]*?meta: \{ permission: 'notifications\.view' \}/);
  assert.match(routes, /name: 'announcements',[\s\S]*?meta: \{ permission: 'announcement\.view' \}/);
  assert.match(shell, /authStore\.hasPermission\('notifications\.view'\)/);
});

test('Communications inbox uses only the supported notification API; chat remains out of scope', () => {
  assert.match(hub, /fetchNotifications\(1, 20, locale\.locale\)/);
  assert.match(notifications, /'\/api\/notifications'/);
  assert.match(notifications, /'\/api\/notifications\/read-all'/);
  assert.doesNotMatch(api, /conversation|\/api\/conversations/i);
  assert.doesNotMatch(hub, /conversation|participantIds|sendMessage/i);
});

test('announcement mutations are independently gated by their backend permission contracts', () => {
  assert.match(api, /'\/api\/announcements'/);
  assert.match(announcements, /auth\.hasPermission\('announcement\.manage'\)/);
  assert.match(announcements, /auth\.hasPermission\('announcement\.approve'\)/);
  assert.match(announcements, /auth\.hasPermission\('announcement\.publish'\)/);
});

test('People directory and profile expose reads while gating identity mutations', () => {
  assert.match(routes, /path: 'people'/);
  assert.match(nav, /id: 'people',[\s\S]*?to: '\/people'/);
  assert.match(people, /auth\.hasPermission\('people\.manage'\)/);
  assert.match(profile, /auth\.hasPermission\('people\.manage'\)/);
  assert.match(profile, /auth\.hasPermission\('file\.view'\)/);
});

test('People, Communications and Announcements navigation is bilingual', () => {
  for (const [id, key, english, amharic] of [
    ['people', 'nav.people', "'nav.people': 'People'", "'nav.people': 'ሰዎች'"],
    ['communications', 'nav.communications', "'nav.communications': 'Communications'", "'nav.communications': 'ግንኙነት'"],
    ['announcements', 'nav.announcements', "'nav.announcements': 'Announcements'", "'nav.announcements': 'ማስታወቂያዎች'"],
  ]) {
    assert.ok(keys.includes("'" + id + "': '" + key + "'"));
    assert.ok(messages.includes(english));
    assert.ok(messages.includes(amharic));
  }
});
