import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const [routes, api, hub, shell] = await Promise.all([
  readFile(new URL('../src/router/routes-workspace.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/communications/api.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/communications/CommunicationHubView.vue', import.meta.url), 'utf8'),
  readFile(new URL('../src/layouts/AppShell/AppShell.vue', import.meta.url), 'utf8'),
]);

test('Communications Hub and announcement routes require their canonical read permissions', () => {
  assert.match(routes, /name: 'communications',[\s\S]*?meta: \{ permission: 'notifications\.view' \}/);
  assert.match(routes, /name: 'announcements',[\s\S]*?meta: \{ permission: 'announcement\.view' \}/);
  assert.match(shell, /authStore\.hasPermission\('notifications\.view'\)/);
});

test('conversation client exposes tenant-scoped list, detail, create, send, membership and read APIs', () => {
  assert.match(api, /api\.get<ConversationInbox>\('\/api\/conversations'\)/);
  assert.match(api, /api\.get<ConversationDetail>\(\`\/api\/conversations\/\$\{encodeURIComponent\(id\)\}\`\)/);
  assert.match(api, /sendConversationMessage/);
  assert.match(api, /addConversationParticipants/);
  assert.match(api, /markConversationRead/);
  assert.match(api, /leaveConversation/);
  assert.match(api, /participant_ids: number\[\]/);
  assert.match(api, /can_create_conversation: boolean/);
  assert.match(api, /can_send_messages: boolean/);
  assert.match(api, /can_manage_participants: boolean/);
});

test('Hub supports direct and group conversations, message send, participant management and unread state', () => {
  assert.match(hub, /value="group">Group/);
  assert.match(hub, /value="direct">Direct/);
  assert.match(hub, /createConversation/);
  assert.match(hub, /sendConversationMessage/);
  assert.match(hub, /addConversationParticipants/);
  assert.match(hub, /markConversationRead/);
  assert.match(hub, /unread_count/);
  assert.match(hub, /maxlength="10000"/);
  assert.match(hub, /v-if="canCreateConversation"/);
  assert.match(hub, /v-if="active.can_send_messages"/);
  assert.match(hub, /v-if="active.can_manage_participants"/);
});

test('client validates participant IDs and presents failures without leaking tenant records', () => {
  assert.match(hub, /Number\.isSafeInteger/);
  assert.match(hub, /new Set\(ids\)\.size !== ids\.length/);
  assert.match(hub, /active user IDs from this tenant/);
  assert.match(hub, /role=\"alert\"/);
});
