import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('account dropdown renders a dedicated identity card and resolved active tenant', () => {
  const userMenu = read('src/layouts/AppShell/UserMenu/UserMenu.vue');
  const dropdown = read('src/components/composites/DropdownMenu/DropdownMenu.vue');
  assert.match(userMenu, /useTenantStore/);
  assert.match(userMenu, /tenantStore\.effectiveTenantId/);
  assert.match(userMenu, /tenantStore\.availableTenants\.find/);
  assert.match(userMenu, /data-testid="user-menu-identity"/);
  assert.match(userMenu, /data-testid="user-menu-tenant"/);
  assert.match(userMenu, /displayName/);
  assert.match(userMenu, /displayEmail/);
  assert.match(userMenu, /tenant\.name/);
  assert.match(userMenu, /useLocaleStore/);
  assert.match(userMenu, /localeStore\.locale/);
  assert.match(dropdown, /header\?\(\): unknown/);
  assert.match(dropdown, /<slot name="header"\s*\/>/);
  assert.doesNotMatch(userMenu, /\[item\.group, displayName\.value, displayEmail\.value\]/);
});

test('account actions retain translated grouping and destructive sign-out separation', () => {
  const labels = read('src/router/shell-labels.ts');
  const userMenu = read('src/layouts/AppShell/UserMenu/UserMenu.vue');
  for (const id of ['profile', 'preferences', 'security', 'support', 'logout']) {
    assert.match(labels, new RegExp("id: '" + id + "'"));
  }
  assert.match(labels, /account: 'መለያ'/);
  assert.match(labels, /help: 'እገዛ እና ድጋፍ'/);
  assert.match(labels, /session: 'ክፍለ ጊዜ'/);
  assert.match(userMenu, /group: item\.group/);
  assert.match(userMenu, /align="end"/);
});
