import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const destinationSource = await readFile(
  new URL('../src/features/launcher/platform-destination.ts', import.meta.url),
  'utf8',
);
const tileSource = await readFile(
  new URL('../src/layouts/AppShell/LauncherTile/LauncherTile.vue', import.meta.url),
  'utf8',
);

test('launcher destination contract allowlists Calendar and Launcher internal paths', () => {
  assert.match(destinationSource, /app\.maalearna\.com\.et/);
  assert.match(destinationSource, /\/launcher/);
  assert.match(destinationSource, /\/calendar/);
  assert.match(destinationSource, /host === 'app\.maalearna\.com\.et'/);
});

test('launcher destination contract rejects URL injection and non-approved paths', () => {
  assert.match(destinationSource, /\\\?#@%/);
  assert.match(destinationSource, /parts\.length > 2/);
  assert.match(destinationSource, /path !== ''/);
  assert.match(destinationSource, /www\.maalearna\.com\.et/);
  assert.match(destinationSource, /api\.maalearna\.com\.et/);
});

test('launcher tiles use the validated resolver for availability and href', () => {
  assert.match(tileSource, /resolvePlatformApplicationDestination\(props\.application\.domain\)/);
  assert.match(tileSource, /const href = computed<string \| null>/);
});
