import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('dashboard runtime API client uses the shared authenticated transport and read-only endpoints', async () => {
  const source = await read('../src/features/dashboard-runtime/dashboard-api.ts');
  assert.match(source, /api\.get/);
  assert.match(source, /\/api\/dashboard\/v1\/families/);
  assert.match(source, /\/composition/);
  assert.match(source, /validateDashboardFamilyCompositionResponse/);
  assert.doesNotMatch(source, /fetch\(|axios\.create|Authorization|X-Tenant-ID|localStorage|sessionStorage/);
});

test('dashboard route consumes discovery and composition without client-selected scope', async () => {
  const source = await read('../src/features/dashboard-runtime/DashboardFamilyRoute.vue');
  assert.match(source, /fetchDashboardFamilies/);
  assert.match(source, /fetchDashboardFamilyComposition/);
  assert.match(source, /tenant\.effectiveTenantId/);
  assert.match(source, /activeController\?\.abort/);
  assert.match(source, /isDashboardRequestCurrent/);
  assert.ok(source.indexOf('const result = await fetchDashboardFamilyComposition') < source.indexOf('isDashboardRequestCurrent(sequence, requestSequence, controller.signal)'));
  assert.ok(source.indexOf('isDashboardRequestCurrent(sequence, requestSequence, controller.signal)') < source.indexOf('composition.value = result'));
  assert.ok(source.indexOf('const result = await fetchDashboardFamilies') < source.indexOf('discovery.value = result'));
  const discoveryStart = source.indexOf('const result = await fetchDashboardFamilies');
  const discoveryGuard = source.indexOf('if (!isDashboardRequestCurrent', discoveryStart);
  const discoveryPublish = source.indexOf('discovery.value = result', discoveryStart);
  assert.ok(discoveryStart < discoveryGuard && discoveryGuard < discoveryPublish);
  assert.match(source, /state === 'empty'/);
  assert.match(source, /isPartial/);
  assert.match(source, /isUnavailable/);
  assert.match(source, /hasStaleWidgets/);
  assert.match(source, /state === 'error'/);
  assert.match(source, /state === 'forbidden'/);
  assert.doesNotMatch(source, /tenantId:\s*route\.|entityId:\s*route\.|currency:\s*route\./);
});

test('workspace router exposes private dashboard discovery and family composition routes', async () => {
  const source = await read('../src/router/routes-workspace.ts');
  assert.ok(source.includes("path: 'dashboards'"));
  assert.ok(source.includes("path: 'dashboards/:familyId'"));
  assert.match(source, /name: 'dashboard-family-discovery'/);
  assert.match(source, /name: 'dashboard-family-composition'/);
  assert.match(source, /DashboardFamilyRoute\.vue/);
});
