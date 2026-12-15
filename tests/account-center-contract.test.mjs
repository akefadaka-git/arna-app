import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('account menu exposes locale-specific profile, preferences, security and sign-out actions', () => {
  const labels = read('src/router/shell-labels.ts');
  const messages = read('src/core/localization/messages.ts');
  assert.match(labels, /getArnaUserMenuItems\(locale: 'am' \| 'en'\)/);
  for (const id of ['profile', 'preferences', 'security', 'logout']) {
    assert.match(labels, new RegExp("id: '" + id + "'"));
  }
  assert.match(labels, /coreMessages\[locale\]/);
  for (const key of ['user.profile', 'user.preferences', 'user.security', 'user.logout']) {
    assert.ok(messages.includes(`'${key}'`), `missing shared account menu message: ${key}`);
  }
  assert.match(labels, /getArnaShellLabels\(locale: 'am' \| 'en'\)/);
});

test('all four authenticated shells route account menu actions to the shared account center', () => {
  const layouts = [
    'src/layouts/AuthenticatedLayout/AuthenticatedLayout.vue',
    'src/features/portal/PortalLayout.vue',
    'src/layouts/AdminLayout/AdminLayout.vue',
    'src/layouts/FinanceLayout.vue',
  ];
  for (const path of layouts) {
    const source = read(path);
    assert.match(source, /getArnaUserMenuItems\(localeStore\.locale\)/, path);
    assert.match(source, /getArnaShellLabels\(localeStore\.locale\)/, path);
    assert.match(source, /path: '\/account', query: \{ tab: payload\.id \}/, path);
    assert.match(source, /payload\.id === 'logout'/, path);
  }
});

test('every authenticated application registers the shared account center route', () => {
  const routes = [
    'src/router/routes-workspace.ts',
    'src/router/routes-portal.ts',
    'src/router/routes-admin.ts',
    'src/router/routes-finance.ts',
  ];
  for (const path of routes) {
    const source = read(path);
    assert.match(source, /path: 'account'/, path);
    assert.match(source, /@\/features\/account\/AccountCenterView\.vue/, path);
  }
});

test('account client uses the authenticated profile, preference, password and session APIs', () => {
  const api = read('src/features/account/api.ts');
  for (const endpoint of [
    '/api/profile',
    '/api/preferences',
    '/api/auth/password/update',
    '/api/auth/sessions',
  ]) assert.ok(api.includes(endpoint), endpoint);
  assert.match(api, /encodeURIComponent\(sessionId\)/);
});

test('account center has real save, password-change and session-revocation handlers', () => {
  const view = read('src/features/account/AccountCenterView.vue');
  for (const handler of ['saveProfile', 'savePreferences', 'changePassword', 'revokeSession']) {
    assert.ok(view.includes(handler), handler);
  }
  assert.match(view, /minlength="6"/);
  assert.match(view, /locale\.locale === 'am'/);
});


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

test('account dropdown keeps account, support and session actions in separate translated groups', () => {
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
