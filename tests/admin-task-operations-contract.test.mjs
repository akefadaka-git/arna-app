import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
const [route, nav, view, api] = await Promise.all([
 readFile(new URL('../src/router/routes-admin.ts', import.meta.url), 'utf8'),
 readFile(new URL('../src/router/admin-labels.ts', import.meta.url), 'utf8'),
 readFile(new URL('../src/router/pages/AdminTaskOperationsRoute.vue', import.meta.url), 'utf8'),
 readFile(new URL('../src/features/tasks/api.ts', import.meta.url), 'utf8'),
]);
test('admin task operations route and navigation use confirmed task.view permission', () => {
 assert.match(route, /path: 'admin\/tasks'[\s\S]*?AdminTaskOperationsRoute\.vue'[\s\S]*?permission: 'task\.view'/);
 assert.match(nav, /id: 'task-operations'[\s\S]*?to: '\/admin\/tasks'[\s\S]*?permission: 'task.view'/);
});
test('dashboard consumes existing paginated D08 task endpoint and supported status vocabulary', () => {
 assert.match(api, /api\.getWithMeta<TaskPage>\('\/api\/tasks'/);
 for (const status of ['todo','in_progress','blocked','completed','cancelled']) assert.ok(view.includes(status));
 assert.match(view, /listTasks\(\{status,page:1\}\)/);
 assert.doesNotMatch(view, /\/api\/admin\/tasks|tenant_id\s*:/);
});
test('loading, empty, unavailable, forbidden and missing tenant states are explicit', () => {
 for (const state of ['loading','empty','unavailable','forbidden','noTenant']) assert.ok(view.includes(state));
 assert.match(view, /auth\.permissions\.includes\('task\.view'\)/);
});
test('tenant, permission and unmount changes invalidate stale responses and clear prior scope data', () => {
 assert.match(view, /requestVersion/);
 assert.match(view, /scope!==tenantId\.value/);
 assert.match(view, /watch\(tenantId/);
 assert.match(view, /watch\(\(\)=>auth\.permissions\.includes/);
 assert.match(view, /onUnmounted/);
 assert.match(view, /resetState\(\)/);
});
