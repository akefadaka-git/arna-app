import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const [grid, labels, tile, identities, platformLinks] = await Promise.all([
  readFile(new URL('../src/layouts/AppShell/LauncherGrid/LauncherGrid.vue', import.meta.url), 'utf8'),
  readFile(new URL('../src/router/launcher-labels.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/layouts/AppShell/LauncherTile/LauncherTile.vue', import.meta.url), 'utf8'),
  readFile(new URL('../src/brand/application-identities.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/layouts/AppShell/PlatformAccessLinks.vue', import.meta.url), 'utf8'),
]);

test('launcher search filters only the server-authorized application list', () => {
  assert.match(grid, /const filteredApplications = computed/);
  assert.match(grid, /application\.name_am/);
  assert.match(grid, /application\.name_en/);
  assert.match(grid, /application\.domain/);
  assert.match(grid, /v-for="app in group\.applications"/);
});

test('launcher categories are derived from authorized applications and grouped in API order', () => {
  assert.match(grid, /const categories = computed/);
  assert.match(grid, /application\.category/);
  assert.match(grid, /const groupedApplications = computed/);
  assert.match(grid, /groups\.set\(key, group\)/);
  assert.match(grid, /data-testid="launcher-grid-group"/);
  assert.match(grid, /aria-labelledby=/);
  assert.match(grid, /labels\.categoryLabels\[category\]/);
});

test('launcher distinguishes no matches from no authorized applications', () => {
  assert.match(grid, /state === 'empty'/);
  assert.match(grid, /state === 'no-results'/);
  assert.match(grid, /labels\.noResultsTitle/);
  assert.match(grid, /labels\.noResultsDescription/);
});

test('launcher search and category controls have Amharic labels', () => {
  assert.match(labels, /searchLabel: 'አፕሊኬሽን ፈልግ'/);
  assert.match(labels, /categoryAllLabel: 'ሁሉም'/);
  assert.match(labels, /noResultsTitle:/);
});

test('known authenticated applications use their identity artwork without changing API launch authority', () => {
  assert.match(tile, /getApplicationIdentity\(props\.application\.slug\)/);
  assert.match(tile, /isAuthenticatedApplicationIdentity\(candidate\)/);
  assert.match(tile, /:src="identity\.icon"/);
  assert.match(tile, /props\.application\.is_active && props\.application\.is_frontend_ready && props\.application\.can_access !== false/);
  assert.match(tile, /https:\/\//);
  assert.match(identities, /public:[\s\S]*?access: 'public'/);
  assert.match(identities, /export function isAuthenticatedApplicationIdentity/);
});

test('unknown API applications retain the existing icon-key fallback', () => {
  assert.match(tile, /application\.icon_key/);
  assert.match(tile, /v-else[\s\S]*?BaseIcon/);
  assert.match(tile, /:data-identity="identity\?\.surface \?\? 'unbranded'"/);
});

test('launcher controls retain accessible touch targets and reduced-motion behavior', () => {
  assert.match(grid, /min-height: 44px/);
  assert.match(grid, /:aria-pressed=/);
  assert.match(tile, /prefers-reduced-motion: reduce/);
  assert.match(tile, /forced-colors: active/);
});


test('catalogue-only launcher entries are disabled and never become shell destinations', () => {
  assert.match(tile, /props\.application\.can_access === false/);
  assert.match(tile, /'not-authorized'/);
  assert.match(platformLinks, /application\.can_access !== false/);
});
