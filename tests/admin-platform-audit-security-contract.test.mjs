import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const routes = await readFile(new URL('../src/router/routes-admin.ts', import.meta.url), 'utf8');
const nav = await readFile(new URL('../src/router/admin-labels.ts', import.meta.url), 'utf8');
const platformPage = await readFile(new URL('../src/router/pages/AdminPlatformAuditSecurityRoute.vue', import.meta.url), 'utf8');
const tenantPage = await readFile(new URL('../src/router/pages/AdminAuditSecurityRoute.vue', import.meta.url), 'utf8');

test('Platform Audit and Security uses separate global read permissions and platform-only API routes', () => {
  assert.ok(routes.includes("path: 'admin/platform/audit-security'"));
  assert.ok(routes.includes("name: 'admin-platform-audit-security'"));
  assert.ok(nav.includes("to: '/admin/platform/audit-security'"));
  assert.ok(nav.includes('platform.audit.read') && nav.includes('platform.security.read'));
  assert.match(platformPage, /\/api\/admin\/platform\/audit-logs/);
  assert.match(platformPage, /\/api\/admin\/platform\/security-events/);
});

test('Platform Audit and Security page is read-only and communicates tenant isolation', () => {
  assert.match(platformPage, /tenant ያልተመደበላቸውን/);
  assert.match(platformPage, /የኦዲት መዝገቦች ለማስረጃነት ብቻ/);
  assert.doesNotMatch(platformPage, /api\.post/);
  assert.doesNotMatch(platformPage, /security-events\/.*\/resolve/);
  assert.match(platformPage, /role="alert"/);
  assert.match(platformPage, /role="status"/);
});

test('Existing tenant Audit and Security route remains tenant-scoped and keeps resolution workflow', () => {
  assert.ok(routes.includes("path: 'admin/audit-security'"));
  assert.ok(routes.includes("name: 'admin-audit-security'"));
  assert.ok(routes.includes("permission: ['audit.view', 'security-event.view'], permissionMode: 'any'"));
  assert.match(tenantPage, /\/api\/admin\/audit-logs/);
  assert.match(tenantPage, /\/api\/admin\/security-events/);
  assert.match(tenantPage, /security-events\/\$\{selectedSecurity\.value\.id\}\/resolve/);
});
