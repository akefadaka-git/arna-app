import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('dashboard runtime API client targets only the read-only W1.2 endpoints', async () => {
  const source = await read('../src/features/dashboard-runtime/dashboard-api.ts');
  assert.match(source, /\/api\/dashboard\/v1\/families/);
  assert.match(source, /\/composition/);
  assert.match(source, /method: 'GET'/);
  assert.match(source, /credentials: 'include'/);
  assert.match(source, /X-Tenant-ID/);
  assert.match(source, /AbortSignal/);
  assert.doesNotMatch(source, /POST|PUT|PATCH|DELETE/);
});

test('dashboard route consumes discovery and composition without client-selected scope', async () => {
  const source = await read('../src/features/dashboard-runtime/DashboardFamilyRoute.vue');
  assert.match(source, /fetchDashboardFamilies/);
  assert.match(source, /fetchDashboardFamilyComposition/);
  assert.match(source, /tenant\.effectiveTenantId/);
  assert.match(source, /activeController\?\.abort/);
  assert.match(source, /state === 'empty'/);
  assert.match(source, /isPartial/);
  assert.match(source, /isUnavailable/);
  assert.match(source, /hasStaleWidgets/);
  assert.match(source, /state === 'error'/);
  assert.match(source, /state === 'forbidden'/);
  assert.doesNotMatch(source, /tenantId:\s*route\.|entityId:\s*route\.|currency:\s*route\./);
});

test('workspace router exposes authenticated dashboard discovery and family composition routes', async () => {
  const source = await read('../src/router/routes-workspace.ts');
  assert.ok(source.includes("path: 'dashboards'"));
  assert.ok(source.includes("path: 'dashboards/:familyId'"));
  assert.match(source, /name: 'dashboard-family-discovery'/);
  assert.match(source, /path: 'dashboard\/families\/:familyId'/);
  assert.match(source, /name: 'dashboard-family-composition'/);
  assert.match(source, /DashboardFamilyRoute\.vue/);
});
