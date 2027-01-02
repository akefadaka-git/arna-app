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
  assert.ok(catalogue.includes('import.meta.glob'));
  assert.ok(catalogue.includes('componentCatalogue.length'));
  assert.match(catalogue, /loadCatalogueComponent/);
  assert.match(catalogue, /target: 1000/);
  assert.ok(catalogue.includes('relativePath.replaceAll'));
  assert.ok(catalogue.includes('targetReached: componentCatalogue.length >= 1000'));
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
  assert.match(chart, /'bar'\s*\|\s*'line'\s*\|\s*'donut'/);
  assert.match(chart, /class="chart-panel__legend"/);
  assert.ok(image.includes('alt: string'));
  assert.match(image, /loading="lazy"/);
  assert.ok(motion.includes('prefers-reduced-motion: reduce'));
});

test('shared resource explorer exposes bilingual searchable resources and component counts', () => {
  const explorer = source('src/components/visual/DesignResourceExplorer.vue');
  assert.ok(explorer.includes('componentCatalogueCounts.available'));
  assert.match(explorer, /designResources/);
  assert.match(explorer, /type="search"/);
  assert.match(explorer, /aria-pressed/);
  assert.match(explorer, /Shared design resource library/);
  assert.match(explorer, /የጋራ የዲዛይን ሀብት ቤተ-መጽሐፍት/);
});

test('component source parser pattern accepts flat visual files and nested component files', () => {
  const sourcePattern = /^\.\.\/components\/(primitives|composites|patterns|visual)\/(.+)\.vue$/;
  assert.deepEqual('../components/visual/AbstractBackdrop.vue'.match(sourcePattern)?.slice(1), ['visual', 'AbstractBackdrop']);
  assert.deepEqual('../components/primitives/BaseButton/BaseButton.vue'.match(sourcePattern)?.slice(1), ['primitives', 'BaseButton/BaseButton']);
  assert.deepEqual('../components/composites/Accordion/Accordion.vue'.match(sourcePattern)?.slice(1), ['composites', 'Accordion/Accordion']);
});

test('OpenMoji multicolour family carries attribution and share-alike licensing', () => {
  const icons = source('src/icons/icon-catalogue.ts');
  const explorer = source('src/components/composites/IconExplorer/IconExplorer.vue');
  assert.ok(icons.includes('@iconify-json/openmoji/icons.json'));
  assert.ok(icons.includes('CC-BY-SA-4.0'));
  assert.ok(icons.includes('creativecommons.org/licenses/by-sa/4.0'));
  assert.match(explorer, /value="openmoji"/);
});

test('map and chart extensions validate values and expose accessible SVG labels', () => {
  const map = source('src/components/visual/MapPanel.vue');
  const spark = source('src/components/visual/SparklineChart.vue');
  const compare = source('src/components/visual/StatComparisonChart.vue');
  assert.match(map, /latitude >= -90/);
  assert.match(map, /longitude <= 180/);
  assert.match(map, /role="img"/);
  assert.match(map, /routePoints/);
  assert.match(spark, /role="img"/);
  assert.ok(compare.includes('Number.isFinite'));
});

test('incremental component batch adds real form, navigation, data and feedback components', () => {
  const componentPaths = [
    'src/components/composites/CheckboxField/CheckboxField.vue',
    'src/components/composites/RadioGroupField/RadioGroupField.vue',
    'src/components/composites/TextareaField/TextareaField.vue',
    'src/components/composites/Stepper/Stepper.vue',
    'src/components/composites/SideNavigation/SideNavigation.vue',
    'src/components/composites/MetricCard/MetricCard.vue',
    'src/components/composites/DataTable/DataTable.vue',
    'src/components/composites/ToastNotice/ToastNotice.vue',
    'src/components/composites/InlineValidationMessage/InlineValidationMessage.vue',
  ];
  for (const path of componentPaths) {
    assert.ok(source(path).length > 500, 'missing substantive component ' + path);
  }
  assert.match(source(componentPaths[0]), /update:modelValue/);
  assert.match(source(componentPaths[1]), /fieldset/);
  assert.match(source(componentPaths[2]), /aria-invalid/);
  assert.match(source(componentPaths[3]), /aria-current/);
  assert.match(source(componentPaths[4]), /aria-current/);
  assert.match(source(componentPaths[5]), /data-trend/);
  assert.match(source(componentPaths[6]), /scope="col"/);
  const toast = source(componentPaths[7]);
  assert.match(toast, /:role=/);
  assert.match(toast, /'status'/);
  assert.match(toast, /'alert'/);
  const validation = source(componentPaths[8]);
  assert.ok(validation.includes(':role='));
  assert.ok(validation.includes("'alert'"));
  assert.ok(validation.includes("'status'"));
});
