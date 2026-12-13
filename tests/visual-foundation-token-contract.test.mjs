import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (path) => readFileSync(path, 'utf8');
const declarationPattern = /(?:^|[;{])\\s*(--arna-[\\w-]+)\\s*:/gm;
const referencePattern = /var\\(\\s*(--arna-[\\w-]+)/g;

function collectNames(source, pattern) {
  return new Set([...source.matchAll(pattern)].map((match) => match[1]));
}

function findUnresolvedReferences(tokenSource, componentSources) {
  const globalDeclarations = collectNames(tokenSource, declarationPattern);
  const unresolved = [];

  for (const [path, source] of componentSources) {
    const localDeclarations = collectNames(source, declarationPattern);
    const referenced = collectNames(source, referencePattern);
    for (const name of referenced) {
      if (!globalDeclarations.has(name) && !localDeclarations.has(name)) {
        unresolved.push({ path, name });
      }
    }
  }

  return unresolved;
}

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

test('visual primitives resolve ARNA references only from global tokens or their own local declarations', () => {
  const tokenSource = read('src/styles/tokens.css');
  const componentSources = visualSources.map((path) => [path, read(path)]);
  const unresolved = findUnresolvedReferences(tokenSource, componentSources);

  assert.deepEqual(unresolved, [], 'each visual primitive must resolve its own ARNA custom-property references');
});

test('component-local declarations cannot satisfy references in a different component', () => {
  const unresolved = findUnresolvedReferences(
    ':root { --arna-global-token: 1rem; }',
    [
      ['ComponentA.vue', '.a { --arna-private-token: 2rem; padding: var(--arna-private-token); }'],
      ['ComponentB.vue', '.b { margin: var(--arna-private-token); color: var(--arna-global-token); }'],
    ],
  );

  assert.deepEqual(unresolved, [
    { path: 'ComponentB.vue', name: '--arna-private-token' },
  ]);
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
    assert.match(tokens, new RegExp('^\\\\s*' + token + '\\\\s*:', 'm'), token);
  }
  assert.match(panel, /transition:[\\s\\S]*--arna-duration-base/);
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
    assert.match(read(path), /prefers-reduced-motion:\\s*reduce/, path);
  }
});
