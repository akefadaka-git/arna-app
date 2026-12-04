import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const [api, service, routes, view, client, listView] = await Promise.all([
  readFile(new URL('../src/features/shareholders/api.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/shareholders/service.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/router/routes-workspace.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/shareholders/SubscriptionWorkspaceView.vue', import.meta.url), 'utf8'),
  readFile(new URL('../src/core/api/client.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/shareholders/ShareholderListView/ShareholderListView.vue', import.meta.url), 'utf8'),
]);

test('Subscription workspace is reachable from the shareholder workspace and routes precede dynamic shareholder IDs', () => {
  assert.match(routes, /path: 'shareholders\/subscriptions'[\s\S]*?permission: 'shareholder\.view'/);
  assert.match(routes, /path: 'shareholders\/subscriptions\/new'[\s\S]*?shareholder\.create/);
  assert.ok(routes.indexOf("path: 'shareholders/subscriptions'") < routes.indexOf("path: 'shareholders/:id'"));
  assert.match(listView, /to="\/shareholders\/subscriptions"/);
});

test('Subscription API is bound to the D10 lifecycle endpoints and carries idempotency key', () => {
  assert.match(api, /\/api\/shareholders\/subscriptions/);
  assert.match(api, /Idempotency-Key/);
  assert.match(api, /requested_quantity/);
  assert.match(api, /pricing_policy_version/);
  assert.match(service, /createShareSubscription/);
  assert.match(service, /submitShareSubscription/);
  assert.match(service, /withdrawShareSubscription/);
  assert.match(client, /readonly headers\?: Record<string, string>/);
});

test('Workspace renders server pricing and lifecycle timestamps without creating payment or ownership records', () => {
  assert.match(view, /selected\.capital_amount/);
  assert.match(view, /selected\.service_fee_amount/);
  assert.match(view, /selected\.registration_fee_amount/);
  assert.match(view, /selected\.total_amount/);
  assert.match(view, /selected\.submitted_at/);
  assert.match(view, /selected\.reviewed_at/);
  assert.match(view, /selected\.withdrawn_at/);
  assert.match(view, /createShareSubscription/);
  assert.match(view, /submitShareSubscription/);
  assert.match(view, /withdrawShareSubscription/);
  assert.doesNotMatch(view, /\/payments|wallets\/|storeShareHoldingEntry|issueCertificate/);
});

test('Workspace is Amharic-first, English-capable, and maps normalized authorization/validation failures', () => {
  assert.match(view, /የአክሲዮን ግዢ ጥያቄዎች/);
  assert.match(view, /Share subscription requests/);
  assert.match(view, /NormalizedApiError/);
  assert.match(view, /fieldErrors/);
  assert.match(view, /value\.category === 'forbidden'/);
  assert.match(view, /value\.category === 'conflict'/);
});
