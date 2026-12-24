import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const [routes, shell, view, api] = await Promise.all([
  readFile(new URL('../src/router/routes-workspace.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/router/shell-labels.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/dashboard-catalogue/DashboardCatalogueRoute.vue', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/dashboard-catalogue/api.ts', import.meta.url), 'utf8'),
]);

test('dashboard catalogue is a separate permission-gated route, not the feature launcher', () => {
  assert.match(routes, /path:\s*'dashboards'[\s\S]*?name:\s*'dashboard-catalogue'/);
  assert.match(routes, /component:\s*\(\)\s*=>\s*import\('@\/features\/dashboard-catalogue\/DashboardCatalogueRoute\.vue'\)/);
  assert.match(routes, /permission:\s*'dashboard\.executive\.view'[\s\S]*?requiredRoles:\s*\['ceo', 'president', 'finance_manager'\]/);
  assert.match(shell, /id:\s*'dashboard-catalogue'[\s\S]*?to:\s*'\/dashboards'[\s\S]*?permission:\s*'dashboard\.executive\.view'[\s\S]*?requiredRoles:\s*\['ceo', 'president', 'finance_manager'\]/);
  assert.match(routes, /path:\s*'dashboard'[\s\S]*?name:\s*'dashboard'/);
  assert.match(routes, /component:\s*\(\)\s*=>\s*import\('@\/features\/dashboard\/DashboardView\.vue'\)/);
});

test('dashboard catalogue consumes the server registry and never declares local data tiles', () => {
  assert.match(api, /\/api\/dashboard\/v1\/registry/);
  assert.match(view, /getDashboardRegistry/);
  assert.match(view, /tenant\.effectiveTenantId/);
  assert.match(view, /clearSensitiveState/);
  assert.doesNotMatch(view, /const\s+TILES\s*=/);
});
