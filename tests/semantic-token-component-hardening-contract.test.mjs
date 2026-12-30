import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (path) => readFileSync(path, 'utf8');
const tokens = read('src/styles/tokens.css');

test('semantic token references all resolve to declared custom properties', () => {
  const declarations = new Set(
    [...tokens.matchAll(/^\s*(--[\w-]+)\s*:/gm)].map((match) => match[1]),
  );
  const references = new Set(
    [...tokens.matchAll(/var\(\s*(--[\w-]+)/g)].map((match) => match[1]),
  );
  const missing = [...references].filter((name) => !declarations.has(name));
  assert.deepEqual(missing, [], 'every token var() reference must resolve');
  assert.ok(declarations.size >= 200, 'the frozen token substrate must not be accidentally truncated');
});

test('canonical semantic role families remain available to shared components', () => {
  const required = [
    '--arna-color-surface-page',
    '--arna-color-surface-raised',
    '--arna-color-surface-subtle',
    '--arna-color-text-primary',
    '--arna-color-text-secondary',
    '--arna-color-border-default',
    '--arna-color-border-focus',
    '--arna-color-action-primary',
    '--arna-color-action-primary-hover',
    '--arna-color-action-primary-disabled',
    '--arna-color-icon-primary',
    '--arna-color-state-selected',
    '--arna-color-state-focus-ring',
    '--arna-space-4',
    '--arna-radius-md',
    '--arna-shadow-elevation-1',
    '--arna-duration-fast',
    '--arna-easing-standard',
    '--arna-z-modal',
    '--arna-font-family-am',
    '--arna-font-family-en',
    '--arna-font-family-mono',
  ];
  for (const name of required) assert.match(tokens, new RegExp('^\\s*' + name + '\\s*:', 'm'), name);
});

test('all five applications continue to consume the one canonical theme layer', () => {
  for (const entry of [
    'workspace-entry/main.ts',
    'portal-entry/main.ts',
    'admin-entry/main.ts',
    'finance-entry/main.ts',
    'public-entry/main.ts',
  ]) {
    assert.match(read(entry), /import\s+['"]@\/styles\/themes\.css['"]/);
  }
  const theme = read('src/styles/themes.css');
  assert.match(theme, /@import\s+['"]\.\/tokens\.css['"]/);
  assert.match(theme, /@import\s+['"]\.\/fonts\.css['"]/);
});

test('BaseButton retains native disabled/loading semantics and icon-only name guard', () => {
  const source = read('src/components/primitives/BaseButton/BaseButton.vue');
  assert.match(source, /iconOnly\?: boolean/);
  assert.match(source, /ariaLabel\?: string/);
  assert.match(source, /ariaLabelledBy\?: string/);
  assert.match(source, /props\.iconOnly && !props\.ariaLabel && !props\.ariaLabelledBy/);
  assert.match(source, /:disabled="isDisabled"/);
  assert.match(source, /:aria-busy="loading \? 'true' : undefined"/);
  assert.match(source, /:aria-label="resolvedAriaLabel"/);
  assert.match(source, /:aria-labelledby="ariaLabelledBy"/);
});

test('FormField exposes deterministic help/error associations to the slotted control', () => {
  const source = read('src/components/composites/FormField/FormField.vue');
  assert.match(source, /aria-describedby/);
  assert.match(source, /errorId/);
  assert.match(source, /helpId/);
  assert.match(source, /aria-live="polite"/);
  assert.match(source, /invalid/);
  assert.match(source, /defineSlots|<slot/);
});

test('DataTable preserves native table semantics, stable row identity and localized labels', () => {
  const source = read('src/components/patterns/DataTable/DataTable.vue');
  assert.match(source, /rowKey:\s*\(row: unknown\) => string \| number/);
  assert.match(source, /:key="renderRowKey\(rowIndex\)"/);
  assert.match(source, /rowIdentitySnapshot = computed<RowIdentitySnapshot>/);
  assert.match(source, /JSON\.stringify\(\[typeof key, key\]\)/);
  assert.match(source, /duplicateIndices/);
  assert.match(source, /unstableIndices/);
  assert.match(source, /<table/);
  assert.match(source, /scope="col"/);
  assert.match(source, /aria-sort/);
  assert.match(source, /selectionLabels/);
  assert.match(source, /paginationLabels/);
  assert.match(source, /mobileLayout/);
});

test('interactive Card retains explicit keyboard activation and native-equivalent role', () => {
  const source = read('src/components/patterns/Card/Card.vue');
  assert.match(source, /role="button"/);
  assert.match(source, /tabindex/);
  assert.match(source, /Enter/);
  assert.match(source, /Space/);
  assert.match(source, /clickable/);
});
