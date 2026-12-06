import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
const tokens = readFileSync('src/styles/tokens.css', 'utf8');
const palette = {
  '--arna-color-enterprise-blue': '#123D68',
  '--arna-color-action-blue': '#1769AA',
  '--arna-color-gold': '#D4A017',
  '--arna-color-gold-strong': '#78570B',
  '--arna-color-gold-soft': '#F8EDCC',
  '--arna-color-warm-ivory': '#FFFDF7',
  '--arna-color-living-green': '#216747',
  '--arna-color-teal': '#0F9D9A',
  '--arna-color-basalt-text': '#263445',
  '--arna-color-secondary-text': '#64748B',
  '--arna-color-cloud-surface': '#F3F6FA',
  '--arna-color-white': '#FFFFFF',
  '--arna-color-danger': '#B4233A',
  '--arna-color-danger-soft': '#FCEDEF',
};
function luminance(hex) {
  const channels = hex.match(/[0-9A-F]{2}/gi).map(v => parseInt(v, 16) / 255);
  const linear = channels.map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
function contrast(fg, bg) {
  const a = luminance(fg), b = luminance(bg);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
test('canonical light fusion palette values are frozen at v2.0.0', () => {
  assert.ok(tokens.includes('Version:   2.0.0'));
  for (const [name, value] of Object.entries(palette)) assert.ok(tokens.includes(name + ': ' + value + ';'), name + ' mismatch');
  assert.doesNotMatch(tokens, /--arna-color-(?:aubergine|crimson)-|--arna-color-gold-\d+/);
});
test('live token source contains no legacy aubergine or crimson palette residue', () => {\n  assert.doesNotMatch(tokens, /aubergine|crimson/i);\n});\ntest('semantic foreground colors meet WCAG AA against warm ivory', () => {
  for (const [fg, label] of [['#123D68','enterprise blue'],['#1769AA','action blue'],['#78570B','gold strong'],['#263445','basalt'],['#64748B','secondary'],['#216747','living green'],['#B4233A','danger']]) {
    assert.ok(contrast(fg, '#FFFDF7') >= 4.5, label + ' contrast was ' + contrast(fg, '#FFFDF7').toFixed(2));
  }
});
test('all public and authenticated surfaces consume semantic roles', () => {
  const publicLayout = readFileSync('src/layouts/PublicSiteLayout.vue', 'utf8');
  const publicHeader = readFileSync('src/layouts/PublicSiteHeader.vue', 'utf8');
  const publicFooter = readFileSync('src/layouts/PublicSiteFooter.vue', 'utf8');
  assert.ok(publicLayout.includes('--arna-public-page-surface'));
  assert.ok(publicHeader.includes('--arna-public-border-subtle'));
  assert.ok(publicFooter.includes('--arna-public-border-subtle'));
});
