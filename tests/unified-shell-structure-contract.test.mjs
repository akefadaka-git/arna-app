import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('authenticated and public layouts share the canonical ARNA shell frame', async () => {
  const [authenticated, publicLayout] = await Promise.all([
    read('../src/layouts/AppShell/AppShell.vue'),
    read('../src/layouts/PublicSiteLayout.vue'),
  ]);

  assert.match(authenticated, /import ShellFrame from ['"]@\/layouts\/shared\/ShellFrame\.vue['"]/);
  assert.match(publicLayout, /import ShellFrame from ['"]@\/layouts\/shared\/ShellFrame\.vue['"]/);
  assert.match(authenticated, /<ShellFrame[\s\S]*class="app-shell"/);
  assert.match(publicLayout, /<ShellFrame[^>]*class="public-site-layout"/);
  assert.match(authenticated, /<\/ShellFrame>\s*<\/template>/);
  assert.match(publicLayout, /<\/ShellFrame>\s*<\/template>/);
});

test('shared shell structural primitives expose consistent semantic regions', async () => {
  const [header, body, aside, main, footer] = await Promise.all([
    read('../src/layouts/shared/ShellHeaderFrame.vue'),
    read('../src/layouts/shared/ShellBodyFrame.vue'),
    read('../src/layouts/shared/ShellAsideFrame.vue'),
    read('../src/layouts/shared/ShellMainFrame.vue'),
    read('../src/layouts/shared/ShellFooterFrame.vue'),
  ]);

  assert.match(header, /<header[\s\S]*<slot name="brand"/);
  assert.match(header, /<slot name="navigation"/);
  assert.match(body, /<slot name="sidebar"/);
  assert.match(aside, /<aside[\s\S]*<slot \/>/);
  assert.match(main, /<main[\s\S]*:tabindex="tabindex"/);
  assert.match(footer, /<footer[\s\S]*<slot \/>/);
});

test('the common frame is presentation-only and contains no auth or tenant dependencies', async () => {
  const frame = await read('../src/layouts/shared/ShellFrame.vue');
  assert.match(frame, /data-arna-shell-frame/);
  assert.doesNotMatch(frame, /useAuthStore|useTenantStore|authStore|tenantStore|permission/i);
});

test('public shell composes the shared header, body, aside, main and footer primitives', async () => {
  const [layout, header, sidebar, footer] = await Promise.all([
    read('../src/layouts/PublicSiteLayout.vue'),
    read('../src/layouts/PublicSiteHeader.vue'),
    read('../src/layouts/PublicSiteSidebar.vue'),
    read('../src/layouts/PublicSiteFooter.vue'),
  ]);

  assert.match(layout, /import ShellBodyFrame from ['"]@\/layouts\/shared\/ShellBodyFrame\.vue['"]/);
  assert.match(layout, /import ShellMainFrame from ['"]@\/layouts\/shared\/ShellMainFrame\.vue['"]/);
  assert.match(layout, /<ShellBodyFrame[\s\S]*#sidebar[\s\S]*<ShellMainFrame[\s\S]*<\/ShellBodyFrame>/);
  assert.match(header, /import ShellHeaderFrame from ['"]@\/layouts\/shared\/ShellHeaderFrame\.vue['"]/);
  assert.match(header, /<ShellHeaderFrame[\s\S]*<\/ShellHeaderFrame>/);
  assert.match(sidebar, /import ShellAsideFrame from ['"]@\/layouts\/shared\/ShellAsideFrame\.vue['"]/);
  assert.match(sidebar, /<ShellAsideFrame[\s\S]*<\/ShellAsideFrame>/);
  assert.match(footer, /import ShellFooterFrame from ['"]@\/layouts\/shared\/ShellFooterFrame\.vue['"]/);
  assert.match(footer, /<ShellFooterFrame[\s\S]*<\/ShellFooterFrame>/);
});

test('authenticated shell composes shared body, sidebar and main primitives', async () => {
  const shell = await read('../src/layouts/AppShell/AppShell.vue');
  assert.match(shell, /import ShellBodyFrame from ['"]@\/layouts\/shared\/ShellBodyFrame\.vue['"]/);
  assert.match(shell, /import ShellAsideFrame from ['"]@\/layouts\/shared\/ShellAsideFrame\.vue['"]/);
  assert.match(shell, /import ShellMainFrame from ['"]@\/layouts\/shared\/ShellMainFrame\.vue['"]/);
  assert.match(shell, /<ShellBodyFrame[\s\S]*#sidebar[\s\S]*<ShellAsideFrame[\s\S]*<ShellMainFrame[\s\S]*<\/ShellBodyFrame>/);
});

test('authenticated and public headers and footers use the same semantic primitives', async () => {
  const [appHeader, appFooter, publicHeader, publicFooter] = await Promise.all([
    read('../src/layouts/AppShell/AppHeader/AppHeader.vue'),
    read('../src/layouts/AppShell/AppFooter/AppFooter.vue'),
    read('../src/layouts/PublicSiteHeader.vue'),
    read('../src/layouts/PublicSiteFooter.vue'),
  ]);
  assert.match(appHeader, /import ShellHeaderFrame from ['"]@\/layouts\/shared\/ShellHeaderFrame\.vue['"]/);
  assert.match(appHeader, /<ShellHeaderFrame[\s\S]*<\/ShellHeaderFrame>/);
  assert.match(publicHeader, /<ShellHeaderFrame[\s\S]*<\/ShellHeaderFrame>/);
  assert.match(appFooter, /import ShellFooterFrame from ['"]@\/layouts\/shared\/ShellFooterFrame\.vue['"]/);
  assert.match(appFooter, /<ShellFooterFrame[\s\S]*<\/ShellFooterFrame>/);
  assert.match(publicFooter, /<ShellFooterFrame[\s\S]*<\/ShellFooterFrame>/);
});

test('public shell stays anonymous and excludes authenticated shell dependencies', async () => {
  const sources = await Promise.all([
    read('../src/layouts/PublicSiteLayout.vue'),
    read('../src/layouts/PublicSiteHeader.vue'),
    read('../src/layouts/PublicSiteSidebar.vue'),
    read('../src/layouts/PublicSiteFooter.vue'),
    read('../src/layouts/shared/ShellFrame.vue'),
    read('../src/layouts/shared/ShellHeaderFrame.vue'),
    read('../src/layouts/shared/ShellBodyFrame.vue'),
    read('../src/layouts/shared/ShellAsideFrame.vue'),
    read('../src/layouts/shared/ShellMainFrame.vue'),
    read('../src/layouts/shared/ShellFooterFrame.vue'),
  ]);
  const publicSource = sources.join('\n');
  assert.doesNotMatch(publicSource, /from ['"][^'"]*(?:stores\/auth|stores\/tenant|AppMobileDrawer|NotificationsCenter|UserMenu|TenantSwitcher|NotificationsBell)/);
  assert.match(sources[1], /AUTHENTICATED_PLATFORM_HOSTS/);
  assert.match(sources[1], /!isAuthenticatedPlatformLink\(publicHref\(item\)\)/);
});
