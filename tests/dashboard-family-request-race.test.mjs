import test from 'node:test';
import assert from 'node:assert/strict';
import { isDashboardRequestCurrent } from '../src/features/dashboard-runtime/dashboard-request-guard.mjs';

function deferred() {
  let resolve;
  const promise = new Promise((done) => { resolve = done; });
  return { promise, resolve };
}

test('late discovery response cannot publish after a newer tenant-context request', async () => {
  let currentSequence = 0;
  let discovery = null;
  const firstController = new AbortController();
  const firstSequence = ++currentSequence;
  const first = deferred();

  const firstPublication = first.promise.then((value) => {
    if (isDashboardRequestCurrent(firstSequence, currentSequence, firstController.signal)) discovery = value;
  });

  firstController.abort();
  const secondSequence = ++currentSequence;
  const second = deferred();
  const secondController = new AbortController();
  const secondPublication = second.promise.then((value) => {
    if (isDashboardRequestCurrent(secondSequence, currentSequence, secondController.signal)) discovery = value;
  });

  second.resolve({ families: [{ family_id: 'db02.executive' }] });
  await secondPublication;
  first.resolve({ families: [{ family_id: 'db01.private-old-tenant' }] });
  await firstPublication;

  assert.deepEqual(discovery, { families: [{ family_id: 'db02.executive' }] });
});

test('late composition response cannot publish after family change or unmount', async () => {
  let currentSequence = 0;
  let composition = null;
  const controller = new AbortController();
  const sequence = ++currentSequence;
  const pending = deferred();
  const publication = pending.promise.then((value) => {
    if (isDashboardRequestCurrent(sequence, currentSequence, controller.signal)) composition = value;
  });

  currentSequence += 1;
  controller.abort();
  pending.resolve({ family_id: 'db02.executive', widgets: [{ id: 'stale' }] });
  await publication;

  assert.equal(composition, null);
});

test('current non-aborted response remains publishable', () => {
  const controller = new AbortController();
  assert.equal(isDashboardRequestCurrent(4, 4, controller.signal), true);
  assert.equal(isDashboardRequestCurrent(3, 4, controller.signal), false);
  controller.abort();
  assert.equal(isDashboardRequestCurrent(4, 4, controller.signal), false);
});
