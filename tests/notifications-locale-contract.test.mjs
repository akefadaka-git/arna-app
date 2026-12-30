import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const [center, notificationApi, localeApi, shell] = await Promise.all([
  readFile(new URL('../src/features/notifications/NotificationsCenter.vue', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/notifications/api.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/locale/api.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/layouts/AppShell/AppShell.vue', import.meta.url), 'utf8'),
]);

test('notification navigation is restricted to known internal routes and validated identifiers', () => {
  assert.match(center, /NOTIFICATION_DETAIL_ROUTES/);
  assert.match(center, /NOTIFICATION_LIST_ROUTES/);
  assert.match(center, /router\.hasRoute\(action\.route_name\)/);
  assert.match(center, /\^\[A-Za-z0-9_\-\]\{1,128\}\$/);
  assert.doesNotMatch(center, /window\.location\.(assign|href)\s*=\s*item\.action/);
});

test('notification loads are discarded when tenant context changes', () => {
  assert.match(center, /const tenantId = tenantStore\.effectiveTenantId/);
  assert.match(center, /tenantId !== tenantStore\.effectiveTenantId/);
});

test('notification API uses the selected supported locale explicitly', () => {
  assert.match(notificationApi, /locale: SupportedLocale/);
  assert.match(notificationApi, /present\(item, locale\)/);
});

test('account locale preference is persisted through authenticated API without user or tenant IDs', () => {
  assert.match(localeApi, /api\.post<LocalePreferenceResponse>\('\/api\/locale', \{ locale \}\)/);
  assert.doesNotMatch(localeApi, /user_id|tenant_id|tenantId/);
  assert.match(localeApi, /isSupportedLocale\(result\.locale\)/);
});

test('shell changes locale only after account preference persistence succeeds', () => {
  assert.match(shell, /await saveLocalePreference\(payload\.code\);\s*localeStore\.setLocale\(payload\.code\);/);
  assert.match(shell, /localeSaveFailed\.value = true/);
});


test('proxy notifications preserve backend event keys and use bilingual lifecycle labels', () => {
  assert.match(notificationApi, /readonly event_key\?: string/);
  assert.match(notificationApi, /event_key: item\.event_key/);
  const eventKeys = [
    'governance.proxy.created',
    'governance.proxy.submitted',
    'governance.proxy.identity.verification',
    'governance.proxy.document.verification',
    'governance.proxy.review.correction_requested',
    'governance.proxy.review.reviewed',
    'governance.proxy.approved',
    'governance.proxy.rejected',
    'governance.proxy.suspended',
    'governance.proxy.revoked',
    'governance.proxy.meeting_assigned',
  ];
  for (const key of eventKeys) assert.ok(center.includes(`'${key}'`), `missing proxy notification key: ${key}`);
  assert.doesNotMatch(center, /'governance\.proxy\.expired'/);
  assert.match(center, /Proxy authorization · \${eventLabel}/);
  assert.match(center, /የውክልና ማሳወቂያ/);
});

test('proxy notification deep-links require the allow-listed shareholder route and a typed authorization reference', () => {
  assert.match(center, /if \(isProxyNotification\(item\)\)/);
  assert.match(center, /item\.action\?\.route_name === 'portal-my-proxies'/);
  assert.match(center, /current API inbox serializer omits event_key/);
  assert.match(center, /action\.route_name !== 'portal-my-proxies'/);
  assert.match(center, /data\.type !== 'proxy_authorization'/);
  assert.match(center, /return \{ name: 'portal-my-proxies' \}/);
  assert.match(center, /resolveNotificationTarget\(item\)/);
  assert.match(center, /portal-my-proxies/);
  assert.match(center, /NOTIFICATION_LIST_ROUTES/);
});

test('proxy notification UI displays only API-provided localized title and body, never private record data', () => {
  assert.match(center, /{{ item\.title }}/);
  assert.match(center, /{{ item\.body }}/);
  assert.match(center, /notificationContext\(item\)/);
  assert.doesNotMatch(center, /identity_number|national_id|passport_number|document_blob|document_contents/);
});


test('proxy notifications remain safely classified when the inbox omits the optional event key', () => {
  assert.match(center, /\|\| item\.action\?\.route_name === 'portal-my-proxies'/);
  assert.match(center, /if \(!label\) \{/);
  assert.match(center, /return locale\.value === 'am' \? 'የውክልና ማሳወቂያ' : 'Proxy authorization'/);
});

test('notification read state and unread count change only after the API confirms mark-read', () => {
  assert.match(center, /const unread = await markNotificationRead\(id\);\s*if \(tenantId !== tenantStore\.effectiveTenantId\) return;\s*store\.applyReadState\(id\);\s*store\.setUnreadCount\(unread\);/);
  assert.match(center, /if \(!target\) \{\s*destinationUnavailable\.value = true;\s*return;\s*\}\s*await router\.push\(target\);/);
  assert.match(center, /if \(!action \|\| !router\.hasRoute\(action\.route_name\)\) return null;/);
});
