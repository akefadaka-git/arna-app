import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const [grid, labels] = await Promise.all([
  readFile(new URL('../src/layouts/AppShell/LauncherGrid/LauncherGrid.vue', import.meta.url), 'utf8'),
  readFile(new URL('../src/router/launcher-labels.ts', import.meta.url), 'utf8'),
]);

test('launcher search filters only the server-authorized application list', () => {
  assert.match(grid, /const filteredApplications = computed/);
  assert.match(grid, /application\.name_am/);
  assert.match(grid, /application\.name_en/);
  assert.match(grid, /application\.domain/);
  assert.match(grid, /v-for="app in filteredApplications"/);
});

test('launcher categories are derived from authorized applications and are accessible', () => {
  assert.match(grid, /const categories = computed/);
  assert.match(grid, /application\.category/);
  assert.match(grid, /role="group"/);
  assert.match(grid, /aria-pressed=/);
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
