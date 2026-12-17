import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('Welcome is the first authenticated workspace destination', () => {
  const routes = read('../src/router/routes-workspace.ts');
  const router = read('../src/router/index.ts');
  const login = read('../src/features/auth/LoginForm/LoginForm.vue');
  assert.match(routes, /redirect: \{ name: 'welcome' \}/);
  assert.match(routes, /path: 'welcome',[\s\S]{0,220}name: 'welcome'[\s\S]{0,220}WelcomeView/);
  assert.match(router, /scope === 'workspace' \? '\/welcome' : '\//);
  assert.match(login, /router\.hasRoute\('welcome'\)/);
  assert.match(login, /https:\/\/app\.maalearna\.com\.et\/welcome/);
});

test('Welcome feed is recipient-scoped and only retains a page-session fallback', () => {
  const api = read('../src/features/welcome/api.ts');
  const page = read('../src/features/welcome/WelcomeView.vue');
  assert.match(api, /api\.get<WelcomeSnapshot>\('\/api\/welcome'\)/);
  assert.match(page, /snapshot = ref<WelcomeSnapshot \| null>\(null\)/);
  assert.match(page, /stale\.value = snapshot\.value !== null/);
  assert.match(page, /openUpdate\('announcements'\)/);
  assert.doesNotMatch(page, /localStorage|sessionStorage|indexedDB/);
});

test('Launcher returns readiness separately and keeps unavailable apps non-actionable', () => {
  const tile = read('../src/layouts/AppShell/LauncherTile/LauncherTile.vue');
  const destination = read('../src/features/launcher/platform-destination.ts');
  const api = read('../../arna-api/app/Http/Controllers/ApplicationController.php');
  assert.match(tile, /props\.application\.is_frontend_ready/);
  assert.match(tile, /resolvePlatformApplicationDestination/);
  assert.match(tile, /:aria-disabled="isAvailable \? undefined : 'true'"/);
  assert.match(destination, /APPROVED_PLATFORM_HOSTS/);
  assert.match(destination, /www\.maalearna\.com\.et/);
  assert.match(destination, /api\.maalearna\.com\.et/);
  assert.match(api, /getAccessibleApplications\(\$user\)/);
  assert.match(api, /'is_frontend_ready'\s*=>\s*\$application->is_frontend_ready/);
  assert.doesNotMatch(api, /filter\(static fn \(PlatformApplication \$application\).*is_frontend_ready/);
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
  assert.match(preferences, /userId.*tenantId/);
});
