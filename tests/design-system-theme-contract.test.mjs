import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
const read = (p) => readFileSync(p, 'utf8');
const tokens = read('src/styles/tokens.css');
const theme = read('src/styles/themes.css');

test('all five application entry points import the shared theme layer', () => {
  for (const entry of ['workspace-entry/main.ts','portal-entry/main.ts','admin-entry/main.ts','finance-entry/main.ts','public-entry/main.ts']) {
    assert.match(read(entry), /import\s+['"]@\/styles\/themes\.css['"]/);
  }
});
test('light fusion is the only runtime theme and old brand palette families are absent', () => {
  assert.match(theme, /color-scheme:\s*light/);
  assert.doesNotMatch(theme, /color-scheme:\s*dark|prefers-color-scheme:\s*dark|data-theme=["']dark/);
  assert.doesNotMatch(tokens, /--arna-color-(?:aubergine|crimson)-/);
  assert.doesNotMatch(tokens, /--arna-color-gold-\d+/);
  for (const token of ['--arna-color-enterprise-blue','--arna-color-action-blue','--arna-color-gold','--arna-color-warm-ivory','--arna-color-living-green','--arna-color-teal','--arna-color-basalt-text','--arna-color-danger']) assert.ok(tokens.includes(token));
});
test('theme initialization is fixed to light and no selector remains', () => {
  const preference = read('src/core/theme-preference.ts');
  assert.match(preference, /type ThemePreference = 'light'/);
  assert.match(preference, /setAttribute\('data-theme', 'light'\)/);
  assert.doesNotMatch(preference, /localStorage|prefers-color-scheme|system|dark/);
  for (const path of ['src/layouts/AppShell/AppShell.vue','src/features/auth/AuthLayout/AuthLayout.vue','src/layouts/PublicSiteHeader.vue','src/public-site/ApplicationDirectory.vue','src/public-site/PublicContributionRoute.vue']) assert.doesNotMatch(read(path), /ThemePreferenceControl/);
});
test('all five static entry documents force light browser controls and Amharic-first language', () => {
  for (const entry of ['workspace-entry/index.html','portal-entry/index.html','admin-entry/index.html','finance-entry/index.html','public-entry/index.html']) {
    const html = read(entry);
    assert.match(html, /<html\s+lang="am"/);
    assert.match(html, /name="color-scheme" content="light"/);
    assert.doesNotMatch(html, /prefers-color-scheme:\s*dark|content="light dark"|#0b0b0d/);
  }
});
test('English and Amharic typography use approved font stacks and shared scales', () => {
  assert.ok(tokens.includes('--arna-font-family-am:     "Noto Sans Ethiopic"'));
  assert.ok(tokens.includes('--arna-font-family-en:     "Inter"'));
  assert.ok(theme.includes('html[lang="am"] body'));
  assert.ok(theme.includes('html[lang="en"] body'));
  assert.ok(theme.includes('--arna-font-size-body'));
  assert.ok(theme.includes('--arna-line-height-body'));
});
test('shared controls preserve keyboard, screen-reader, reduced-motion and forced-color semantics', () => {
  const button = read('src/components/primitives/BaseButton/BaseButton.vue');
  const field = read('src/components/composites/FormField/FormField.vue');
  const card = read('src/components/patterns/Card/Card.vue');
  const table = read('src/components/patterns/DataTable/DataTable.vue');
  const modal = read('src/components/composites/Modal/Modal.vue');
  assert.ok(button.includes(':disabled="isDisabled"'));
  assert.ok(button.includes('aria-busy'));
  assert.ok(button.includes('iconOnly=true requires ariaLabel or ariaLabelledBy'));
  assert.ok(field.includes('aria-describedby'));
  assert.ok(field.includes('aria-live="polite"'));
  assert.ok(card.includes('role="button"') && card.includes('tabindex'));
  assert.ok(card.includes('Enter') && card.includes('Space'));
  assert.ok(table.includes('<table') && table.includes('scope="col"') && table.includes('aria-sort'));
  assert.ok(modal.includes('<dialog') && modal.includes('aria-modal="true"') && modal.includes('showModal'));
  assert.ok(theme.includes(':focus-visible'));
  assert.ok(theme.includes('prefers-reduced-motion'));
  assert.ok(theme.includes('forced-colors: active'));
});
test('Finance first paint uses the canonical PNG icon and light theme', () => {
  const html = read('finance-entry/index.html');
  assert.ok(html.includes('name="color-scheme" content="light"'));
  assert.ok(html.includes('rel="icon" type="image/png" href="/favicon.png"'));
  assert.ok(html.includes('rel="apple-touch-icon" href="/favicon.png"'));
  assert.ok(!html.includes('favicon.svg'));
  assert.ok(!html.includes('prefers-color-scheme: dark'));
});
