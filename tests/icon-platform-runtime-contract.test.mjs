import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL('../' + path, import.meta.url), 'utf8');

test('ArnaIcon loads only the requested icon family and resolves aliases', async () => {
  const source = await read('src/icons/icon-catalogue.ts');
  const component = await read('src/components/primitives/ArnaIcon/ArnaIcon.vue');
  assert.match(source, /import\('@iconify-json\/fluent\/icons\.json'\)/);
  assert.match(source, /import\('@iconify-json\/tabler\/icons\.json'\)/);
  assert.ok(source.includes("import('@iconify-json/openmoji/icons.json')"));
  assert.match(source, /familyCache/);
  assert.match(source, /licenseUrl/);
  assert.match(source, /resolveIcon/);
  assert.match(component, /loadIconFamily\(prefix\)/);
  assert.match(component, /currentRequest !== requestId/);
  assert.match(component, /aria-hidden/);
});

test('IconExplorer bounds initial DOM rendering and supports family/search filters', async () => {
  const source = await read('src/components/composites/IconExplorer/IconExplorer.vue');
  assert.match(source, /visibleLimit = ref\(96\)/);
  assert.match(source, /const totalIcons = computed\(\(\) => entries\.value\.length\)/);
  assert.match(source, /icon-explorer__licensing/);
  assert.match(source, /slice\(0, visibleLimit\.value\)/);
  assert.match(source, /selectedFamily/);
  assert.match(source, /toLocaleLowerCase\(\)\.includes\(needle\)/);
  assert.match(source, /aria-live="polite"/);
});

test('frozen BaseIcon and IconButton source contracts remain untouched', async () => {
  const base = await read('src/components/primitives/BaseIcon/BaseIcon.vue');
  const baseExport = await read('src/components/primitives/BaseIcon/index.ts');
  const button = await read('src/components/primitives/IconButton/IconButton.vue');
  assert.match(base, /Status:\s+FROZEN/);
  assert.match(baseExport, /Status:\s+FROZEN/);
  assert.match(baseExport, /export type IconSize/);
  assert.match(button, /Status:\s+FROZEN/);
  assert.match(button, /ariaLabel:\s*string/);
});

test('shared AppSidebar routes namespaced IDs through ArnaIcon and keeps legacy BaseIcon fallback', async () => {
  const renderer = await read('src/components/primitives/PlatformIcon/PlatformIcon.vue');
  const sidebar = await read('src/layouts/AppShell/AppSidebar/AppSidebar.vue');

  assert.match(renderer, /isIconFamily/);
  assert.match(renderer, /<ArnaIcon\s+v-if="usesCatalogue"/);
  assert.match(renderer, /<BaseIcon\s+v-else/);
  assert.match(renderer, /--arna-icon-/);
  assert.match(renderer, /SIZE_FALLBACKS/);
  assert.match(sidebar, /import PlatformIcon from '@\/components\/primitives\/PlatformIcon'/);
  assert.equal((sidebar.match(/<PlatformIcon/g) ?? []).length, 3);
  assert.match(sidebar, /<BaseIcon\s+v-if="!collapsed"/);
});
