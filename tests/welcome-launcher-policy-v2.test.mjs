import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('Welcome is the first authenticated workspace destination', () => {
  const routes = read('../src/router/routes-workspace.ts');
  const router = read('../src/router/index.ts');
  const login = read('../src/features/auth/LoginForm/LoginForm.vue');
  const guards = read('../src/router/guards.ts');
  assert.match(routes, /redirect: \{ name: 'welcome' \}/);
  assert.match(routes, /path: 'welcome',[\s\S]{0,220}name: 'welcome'[\s\S]{0,220}WelcomeView/);
  assert.match(router, /scope === 'workspace' \? '\/welcome' : '\//);
  assert.match(login, /router\.hasRoute\('welcome'\)/);
  assert.match(login, /https:\/\/app\.maalearna\.com\.et\/welcome/);
  assert.match(guards, /const SAFE_REDIRECT_FALLBACK = WELCOME_PATH/);
});

test('Welcome offline snapshots are encrypted and scoped to the active user and tenant', () => {
  const cache = read('../src/features/welcome/cache.ts');
  const page = read('../src/features/welcome/WelcomeView.vue');
  for (const token of ['AES-GCM', 'generateKey', 'indexedDB', 'crypto.subtle.encrypt', 'crypto.subtle.decrypt']) {
    assert.ok(cache.includes(token), 'Missing encrypted cache contract: ' + token);
  }
  assert.ok(cache.includes('user:' + '${userId}:tenant:' + '${tenantId}'));
  assert.match(cache, /snapshot\.user\.id !== userId/);
  assert.match(cache, /snapshot\.tenant\.id !== tenantId/);
  assert.match(page, /loadWelcomeSnapshotCache/);
  assert.match(page, /saveWelcomeSnapshotCache/);
  assert.match(page, /clearWelcomeSnapshotCache/);
});

test('Welcome notifications expose only the fixed announcements destination', () => {
  const page = read('../src/features/welcome/WelcomeView.vue');
  assert.match(page, /item\.action\.route_name === 'announcements'/);
  assert.match(page, /openUpdate\(item\.action\.route_name\)/);
});

test('Launcher tiles separate readiness from destination authorization', () => {
  const tile = read('../src/layouts/AppShell/LauncherTile/LauncherTile.vue');
  const destination = read('../src/features/launcher/platform-destination.ts');
  assert.match(tile, /props\.application\.is_frontend_ready/);
  assert.match(tile, /resolvePlatformApplicationDestination/);
  assert.match(tile, /:aria-disabled="isAvailable \? undefined : 'true'"/);
  assert.match(tile, /frontend-pending/);
  assert.match(destination, /APPROVED_PLATFORM_HOSTS/);
  assert.doesNotMatch(destination, /www\.maalearna\.com\.et|api\.maalearna\.com\.et/);
  assert.match(destination, /portal\.maalearna\.com\.et/);
});

test('Launcher catalogue requests are deduplicated and preferences are per user and tenant', () => {
  const service = read('../src/features/launcher/service.ts');
  const grid = read('../src/layouts/AppShell/LauncherGrid/LauncherGrid.vue');
  const preferences = read('../src/features/launcher/preferences.ts');
  assert.match(service, /const launcherRequests = new Map<string, Promise<void>>\(\)/);
  assert.match(service, /launcherRequests\.get\(requestKey\)/);
  assert.match(grid, /loadLauncherPreferences/);
  assert.match(grid, /saveLauncherPreferences/);
  assert.match(grid, /launcher-pinned-group/);
  assert.match(preferences, /arna\.launcher\.preferences\.v1/);
  assert.match(preferences, /function storageKey\(/);
  assert.match(preferences, /tenantId/);
});
