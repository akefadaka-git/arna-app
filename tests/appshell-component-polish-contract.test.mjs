import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const sidebar = readFileSync('src/layouts/AppShell/AppSidebar/AppSidebar.vue', 'utf8');
const drawer = readFileSync('src/layouts/PublicSiteMobileDrawer.vue', 'utf8');

test('collapsed sidebar groups expose a permission-filtered popover with complete dismissal semantics', () => {
  assert.match(sidebar, /openCollapsedGroupId/);
  assert.match(sidebar, /v-if="collapsed && openCollapsedGroupId === item\.id"/);
  assert.match(sidebar, /data-testid="app-sidebar-group-popover"/);
  assert.match(sidebar, /:aria-expanded="groupToggleAriaExpanded\(item\.id\)"/);
  assert.match(sidebar, /:aria-controls="groupToggleAriaControls\(item\.id\)"/);
  assert.match(sidebar, /item\.visibleChildren/);
  assert.match(sidebar, /document\.addEventListener\('keydown', onDocumentKeyDown\)/);
  assert.match(sidebar, /event\.key !== 'Escape'/);
  assert.match(sidebar, /closeCollapsedPopover\(true\)/);
  assert.match(sidebar, /document\.addEventListener\('pointerdown', onDocumentPointerDown\)/);
  assert.match(sidebar, /onBeforeUnmount\(/);
  assert.match(sidebar, /\.app-sidebar__group-popover\s*\{[^}]*position:\s*fixed/s);
  assert.match(sidebar, /\.app-sidebar__group-popover \.app-sidebar__label\s*\{[^}]*display:\s*inline/s);
  assert.match(sidebar, /<Teleport to="body">[\s\S]*?data-testid="app-sidebar-group-popover"/);
  assert.match(sidebar, /document\.addEventListener\('scroll', updateCollapsedPopoverPosition, true\)/);
  assert.match(sidebar, /window\.addEventListener\('resize', updateCollapsedPopoverPosition\)/);
});

test('public drawer sizing accounts for narrow viewports, box sizing, scrolling and device safe areas', () => {
  assert.match(drawer, /box-sizing:\s*border-box/);
  assert.match(drawer, /width:\s*min\(28rem,\s*100vw\)/);
  assert.match(drawer, /max-width:\s*100vw/);
  assert.match(drawer, /height:\s*100vh;\s*height:\s*100dvh/);
  assert.match(drawer, /overscroll-behavior:\s*contain/);
  assert.match(drawer, /env\(safe-area-inset-top/);
  assert.match(drawer, /env\(safe-area-inset-bottom/);
  assert.match(drawer, /env\(safe-area-inset-left/);
  assert.match(drawer, /env\(safe-area-inset-right/);
  assert.match(drawer, /@media\s*\(max-width:\s*360px\)/);
  assert.match(drawer, /overflow-wrap:\s*anywhere/);
});
