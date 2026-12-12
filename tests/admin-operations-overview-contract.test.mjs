import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const [dashboard, component] = await Promise.all([
  readFile(new URL('../src/router/pages/AdminDashboardRoute.vue', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/admin-dashboard/AdminOperationsOverview.vue', import.meta.url), 'utf8'),
]);

test('admin landing dashboard mounts the live operations overview', () => {
  assert.match(dashboard, /import AdminOperationsOverview from '@\/features\/admin-dashboard\/AdminOperationsOverview\.vue'/);
  assert.match(dashboard, /<AdminOperationsOverview\s*\/>/);
});

test('operations overview calls only existing tenant-scoped audit and security endpoints', () => {
  assert.match(component, /auth\.hasPermission\('audit\.view'\)/);
  assert.match(component, /auth\.hasPermission\('security-event\.view'\)/);
  assert.match(component, /\/api\/admin\/audit-logs/);
  assert.match(component, /\/api\/admin\/security-events/);
  assert.match(component, /status:\s*'open'/);
  assert.doesNotMatch(component, /dashboard\/v1\/overview/);
});

test('operations overview distinguishes restricted and unavailable metrics from real zero counts', () => {
  assert.match(component, /'unavailable'/);
  assert.match(component, /'restricted'/);
  assert.match(component, /value === null/);
  assert.match(component, /Intl\.NumberFormat/);
});

test('operations overview clears prior scope metrics and ignores stale requests', () => {
  assert.match(component, /refreshSequence/);
  assert.match(component, /tenant\.effectiveTenantId/);
  assert.match(component, /clearMetrics\(\)/);
});
