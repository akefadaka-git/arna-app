import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (path) => readFileSync(path, 'utf8');

const visualSources = [
  'src/components/visual/AbstractBackdrop.vue',
  'src/components/visual/ChartPanel.vue',
  'src/components/visual/ImageFrame.vue',
  'src/components/visual/MetricWidget.vue',
  'src/components/visual/MotionReveal.vue',
  'src/components/visual/PromoBanner.vue',
  'src/components/visual/TextEffect.vue',
  'src/components/visual/VisualPanel.vue',
];

test('visual primitives reference only declared ARNA tokens or locally scoped custom properties', () => {
  const tokenSource = read('src/styles/tokens.css');
  const componentSources = visualSources.map(read);
  const allSources = componentSources.join('\n');

  const declared = new Set([
    ...[...tokenSource.matchAll(/(?:^|[;{])\s*(--arna-[\w-]+)\s*:/gm)].map((match) => match[1]),
    ...[...allSources.matchAll(/(?:^|[;{])\s*(--arna-[\w-]+)\s*:/gm)].map((match) => match[1]),
  ]);
  const referenced = new Set(
    ...[...allSources.matchAll(/(?:^|[;{])\s*(--arna-[\w-]+)\s*:/gm)].map((match) => match[1]),
  );
  const unresolved = [...referenced].filter((name) => !declared.has(name));

  assert.deepEqual(unresolved, [], 'visual primitives must not depend on undeclared token aliases');
});

test('shared visual motion and elevation use the canonical semantic scales', () => {
  const panel = read('src/components/visual/VisualPanel.vue');
  const reveal = read('src/components/visual/MotionReveal.vue');
  const tokens = read('src/styles/tokens.css');

  for (const token of [
    '--arna-duration-base',
    '--arna-easing-standard',
    '--arna-shadow-elevation-3',
    '--arna-shadow-elevation-4',
    '--arna-space-4',
  ]) {
    assert.match(tokens, new RegExp('^\\s*' + token + '\\s*:', 'm'), token);
  }
  assert.match(panel, /transition:[\s\S]*--arna-duration-base/);
  assert.match(panel, /--arna-easing-standard/);
  assert.match(reveal, /--arna-duration-base/);
  assert.match(reveal, /--arna-easing-standard/);
  assert.match(panel, /--arna-shadow-elevation-3/);
  assert.match(panel, /--arna-shadow-elevation-4/);
});

test('visual motion retains reduced-motion overrides', () => {
  for (const path of [
    'src/components/visual/MotionReveal.vue',
    'src/components/visual/VisualPanel.vue',
    'src/components/visual/TextEffect.vue',
  ]) {
    assert.match(read(path), /prefers-reduced-motion:\s*reduce/, path);
  }
});
