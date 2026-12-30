import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('shared navigation model defines typed route and URL destinations, groups and bilingual labels', async () => {
  const model = await read('../src/layouts/shared/navigation.ts');
  assert.match(model, /ShellNavigationDestination/);
  assert.match(model, /kind: 'route'/);
  assert.match(model, /kind: 'url'/);
  assert.match(model, /ShellNavigationGroup/);
  assert.match(model, /ShellNavigationLocale = 'am' \| 'en'/);
  assert.match(model, /resolveShellNavigationLabel/);
  assert.match(model, /Authorization remains in the authenticated route guard\/API/);
});

test('authenticated navigation extends shared metadata but keeps permission and role filtering local', async () => {
  const sidebar = await read('../src/layouts/AppShell/AppSidebar/AppSidebar.vue');
  assert.match(sidebar, /interface NavLeaf extends ShellNavigationMetadata/);
  assert.match(sidebar, /interface NavGroup extends ShellNavigationMetadata/);
  assert.match(sidebar, /passesPermissionCheck/);
  assert.match(sidebar, /passesRoleCheck/);
  assert.match(sidebar, /auth\.hasPermission/);
  assert.match(sidebar, /function isGroupActive/);
  assert.match(sidebar, /'is-active': isGroupActive\(item\)/);
});

test('desktop and authenticated mobile navigation render the same sidebar component', async () => {
  const [shell, drawer] = await Promise.all([
    read('../src/layouts/AppShell/AppShell.vue'),
    read('../src/layouts/AppShell/AppMobileDrawer/AppMobileDrawer.vue'),
  ]);
  assert.match(shell, /<AppSidebar[\s\S]*:items="navItems"/);
  assert.match(drawer, /import AppSidebar from ['"]@\/layouts\/AppShell\/AppSidebar['"]/);
  assert.match(drawer, /<AppSidebar[\s\S]*:items="items"/);
  assert.match(drawer, /showModal\(\)/);
  assert.match(drawer, /Escape|close/);
});

test('shared navigation link exposes exact active route semantics and keyboard focus styling', async () => {
  const link = await read('../src/layouts/shared/ShellNavigationLink.vue');
  assert.match(link, /ShellNavigationDestination/);
  assert.match(link, /destination\?\.kind === 'route'/);
  assert.match(link, /destination\?\.kind === 'url'/);
  assert.match(link, /isExactActive/);
  assert.match(link, /aria-current/);
  assert.match(link, /is-active/);
  assert.match(link, /focus-visible/);
  assert.match(link, /noopener noreferrer/);
});

test('public desktop navigation uses shared links and a native modal mobile drawer', async () => {
  const [header, sidebar, drawer] = await Promise.all([
    read('../src/layouts/PublicSiteHeader.vue'),
    read('../src/layouts/PublicSiteSidebar.vue'),
    read('../src/layouts/PublicSiteMobileDrawer.vue'),
  ]);
  assert.match(header, /ShellNavigationLink/);
  assert.match(header, /ShellNavigationDestination/);
  assert.match(header, /navigationDestination\(item\)/);
  assert.match(header, /PublicSiteMobileDrawer/);
  assert.match(header, /aria-controls="public-site-mobile-drawer"/);
  assert.match(drawer, /<dialog/);
  assert.match(drawer, /showModal\(\)/);
  assert.match(drawer, /@close="onNativeClose"/);
  assert.match(drawer, /@click="onDialogClick"/);
  assert.match(sidebar, /ShellNavigationLink/);
  assert.match(sidebar, /ShellNavigationDestination/);
  assert.match(sidebar, /navigationDestination\(item\)/);
  assert.match(sidebar, /resolveShellNavigationLabel/);
});

test('public navigation stays anonymous and blocks authenticated platform hosts', async () => {
  const [header, sidebar, drawer] = await Promise.all([
    read('../src/layouts/PublicSiteHeader.vue'),
    read('../src/layouts/PublicSiteSidebar.vue'),
    read('../src/layouts/PublicSiteMobileDrawer.vue'),
  ]);
  const publicSource = [header, sidebar, drawer].join('\n');
  assert.match(header, /AUTHENTICATED_PLATFORM_HOSTS/);
  assert.match(header, /!isAuthenticatedPlatformLink\(publicHref\(item\)\)/);
  assert.doesNotMatch(publicSource, /useAuthStore|useTenantStore|NotificationsCenter|TenantSwitcher|PlatformAccessLinks/);
});
