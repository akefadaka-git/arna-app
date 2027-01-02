import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

const source = (path) => readFileSync(path, 'utf8');
const walkVue = (directory) => readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
  const path = join(directory, entry.name);
  return entry.isDirectory() ? walkVue(path) : entry.isFile() && path.endsWith('.vue') ? [path] : [];
});

test('runtime component catalogue discovers actual checked-in reusable Vue components', () => {
  const catalogue = source('src/design-resources/component-catalogue.ts');
  const actual = ['primitives', 'composites', 'patterns', 'visual']
    .flatMap((category) => walkVue(join('src/components', category)));
  assert.ok(actual.length >= 70, 'expected the existing component library to remain discoverable');
  assert.match(catalogue, /import\.meta\.glob/);
  assert.match(catalogue, /componentCatalogue\.length/);
  assert.match(catalogue, /loadCatalogueComponent/);
  assert.match(catalogue, /target: 1000/);
  assert.match(catalogue, /relativePath\.replaceAll/);
  assert.match(catalogue, /targetReached: componentCatalogue\.length >= 1000/);
});

test('resource catalogue distinguishes shipped resources from planned capabilities', () => {
  const catalogue = source('src/design-resources/resource-catalogue.ts');
  for (const category of ['typography', 'icons', 'components', 'charts', 'maps', 'images', 'backgrounds', 'slides', 'animation', 'video', 'graphics']) {
    assert.ok(catalogue.includes("category: '" + category + "'"), 'missing resource category ' + category);
  }
  assert.match(catalogue, /27,463 base icons plus 684 aliases/);
  assert.match(catalogue, /title: 'Local geographic map panel'.*status: 'available'/s);
  assert.match(catalogue, /target is not represented as already met/);
  assert.match(catalogue, /localFirst: true/);
});

test('visual catalogue preserves the existing chart, image and reduced-motion contracts', () => {
  const chart = source('src/components/visual/ChartPanel.vue');
  const image = source('src/components/visual/ImageFrame.vue');
  const motion = source('src/components/visual/MotionReveal.vue');
  assert.match(chart, /'bar' \| 'line' \| 'donut'/);
  assert.match(chart, /class="chart-panel__legend"/);
  assert.match(image, /alt:\s*string/);
  assert.match(image, /loading="lazy"/);
  assert.match(motion, /prefers-reduced-motion:\s*reduce/);
});

test('shared resource explorer exposes bilingual searchable resources and component counts', () => {
  const explorer = source('src/components/visual/DesignResourceExplorer.vue');
  assert.match(explorer, /componentCatalogueCounts\.available/);
  assert.match(explorer, /designResources/);
  assert.match(explorer, /type="search"/);
  assert.match(explorer, /aria-pressed/);
  assert.match(explorer, /Shared design resource library/);
  assert.match(explorer, /የጋራ የዲዛይን ሀብት ቤተ-መጽሐፍት/);
});

test('component source parser pattern accepts flat visual files and nested component files', () => {
  const sourcePattern = /^\.\.\/components\/(primitives|composites|patterns|visual)\/([^/]+?)(?:\/[^/]+)?\.vue$/;
  assert.deepEqual('../components/visual/AbstractBackdrop.vue'.match(sourcePattern)?.slice(1), ['visual', 'AbstractBackdrop']);
  assert.deepEqual('../components/primitives/BaseButton/BaseButton.vue'.match(sourcePattern)?.slice(1), ['primitives', 'BaseButton']);
  assert.deepEqual('../components/composites/Accordion/Accordion.vue'.match(sourcePattern)?.slice(1), ['composites', 'Accordion']);
});

test('OpenMoji multicolour family carries attribution and share-alike licensing', () => {
 const icons=source('src/icons/icon-catalogue.ts');
 const explorer=source('src/components/composites/IconExplorer/IconExplorer.vue');
 assert.match(icons, /@iconify-json\\/openmoji\\/icons\\.json/);
 assert.match(icons, /CC-BY-SA-4\\.0/);
 assert.match(icons, /creativecommons.org\\/licenses\\/by-sa\\/4\\.0/);
 assert.match(explorer, /value="openmoji"/);
});
test('map and chart extensions validate values and expose accessible SVG labels', () => {
 const map=source('src/components/visual/MapPanel.vue');
 const spark=source('src/components/visual/SparklineChart.vue');
 const compare=source('src/components/visual/StatComparisonChart.vue');
 assert.match(map, /latitude >= -90/); assert.match(map, /longitude <= 180/);
 assert.match(map, /role="img"/); assert.match(map, /routePoints/);
 assert.match(spark, /role="img"/); assert.match(compare, /Number\.isFinite/);
});
