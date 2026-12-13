import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('account menu exposes locale-specific profile, preferences, security and sign-out actions', () => {
  const labels = read('src/router/shell-labels.ts');
  assert.match(labels, /getArnaUserMenuItems\(locale: 'am' \| 'en'\)/);
  for (const id of ['profile', 'preferences', 'security', 'social', 'logout']) {
    assert.match(labels, new RegExp("id: '" + id + "'"));
  }
  assert.match(labels, /locale === 'am'/);
  assert.match(labels, /getArnaShellLabels\(locale: 'am' \| 'en'\)/);
});

test('all four authenticated shells route account menu actions to the shared account center', () => {
  const layouts = [
    'src/layouts/AuthenticatedLayout/AuthenticatedLayout.vue',
    'src/features/portal/PortalLayout.vue',
    'src/layouts/AdminLayout/AdminLayout.vue',
    'src/layouts/FinanceLayout.vue',
  ];
  for (const path of layouts) {
    const source = read(path);
    assert.match(source, /getArnaUserMenuItems\(localeStore\.locale\)/, path);
    assert.match(source, /getArnaShellLabels\(localeStore\.locale\)/, path);
    assert.match(source, /path: '\/account', query: \{ tab: payload\.id \}/, path);
    assert.match(source, /payload\.id === 'social'/, path);
    assert.match(source, /payload\.id === 'logout'/, path);
  }
});

test('every authenticated application registers the shared account center route', () => {
  const routes = [
    'src/router/routes-workspace.ts',
    'src/router/routes-portal.ts',
    'src/router/routes-admin.ts',
    'src/router/routes-finance.ts',
  ];
  for (const path of routes) {
    const source = read(path);
    assert.match(source, /path: 'account'/, path);
    assert.match(source, /@\/features\/account\/AccountCenterView\.vue/, path);
  }
});

test('account client uses the authenticated profile, preference, password and session APIs', () => {
  const api = read('src/features/account/api.ts');
  for (const endpoint of [
    '/api/profile',
    '/api/account/summary',
    '/api/preferences',
    '/api/auth/password/update',
    '/api/auth/sessions',
    '/api/mfa/totp/status',
    '/api/mfa/totp/enroll',
    '/api/mfa/totp/confirm',
    '/api/mfa/totp/disable',
    '/api/mfa/totp/recovery-codes/rotate',
    '/api/account/avatar',
    '/api/auth/email/verification/resend',
    '/api/auth/identity-change/challenge',
    '/api/auth/identity-change/verify',
    '/api/auth/identity',
  ]) assert.ok(api.includes(endpoint), endpoint);
  assert.match(api, /encodeURIComponent\(sessionId\)/);
});

test('shared account dropdown renders the minimal identity summary, avatar and active tenant consistently', () => {
  const menu = read('src/layouts/AppShell/UserMenu/UserMenu.vue');
  const api = read('src/features/account/api.ts');
  const labels = read('src/router/shell-labels.ts');
  assert.match(api, /fetchAccountSummary/);
  assert.match(api, /\/api\/account\/summary/);
  assert.match(menu, /fetchAccountSummary/);
  assert.match(menu, /:src="avatarUrl"/);
  assert.match(menu, /activeTenantLabel/);
  assert.match(menu, /separatorAbove: item\.separatorAbove/);
  assert.match(labels, /id: 'social'/);
  assert.match(labels, /separatorAbove: true/);
});

test('account security exposes MFA enrollment, recovery rotation, replay-safe disable and scoped sessions', () => {
  const api = read('src/features/account/api.ts');
  const view = read('src/features/account/AccountCenterView.vue');
  for (const handler of ['fetchAccountMfaStatus', 'beginAccountTotpEnrollment', 'confirmAccountTotpEnrollment', 'disableAccountTotp', 'rotateAccountRecoveryCodes']) {
    assert.ok(api.includes(handler), handler);
  }
  for (const handler of ['startMfaEnrollment', 'confirmMfaEnrollment', 'disableMfa', 'regenerateRecoveryCodes']) {
    assert.ok(view.includes(handler), handler);
  }
  assert.match(view, /recoveryCodes\.value = result\.recovery_codes/);
  assert.match(view, /sessionsScope/);
  assert.match(view, /session\.expires_at/);
});

test('the public corporate site remains isolated from the authenticated account menu', () => {
  const entry = read('public-entry/main.ts');
  const layout = read('src/layouts/PublicSiteLayout.vue');
  assert.doesNotMatch(entry, /UserMenu|user-menu-root|AuthenticatedLayout/);
  assert.doesNotMatch(layout, /UserMenu|user-menu-root|AppShell/);
});

test('account center has real save, password-change and session-revocation handlers', () => {
  const view = read('src/features/account/AccountCenterView.vue');
  for (const handler of ['saveProfile', 'savePreferences', 'changePassword', 'revokeSession']) {
    assert.ok(view.includes(handler), handler);
  }
  assert.match(view, /minlength="6"/);
  assert.match(view, /locale\.locale === 'am'/);
});

test('account identity UI supports private avatar lifecycle and verified-contact status', () => {
  const api = read('src/features/account/api.ts');
  const view = read('src/features/account/AccountCenterView.vue');
  for (const field of ['avatar_url', 'email_verified_at', 'phone_verified_at', 'phone_is_verified']) {
    assert.ok(api.includes(field), field);
  }
  for (const handler of ['uploadAvatar', 'removeAvatar', 'resendEmailVerification', 'requestIdentityChangeCode', 'confirmIdentityChange']) {
    assert.ok(view.includes(handler), handler);
  }
  assert.match(view, /accept="image\/jpeg,image\/png,image\/webp"/);
  assert.match(view, /phoneUnavailable/);
  assert.match(view, /profile\.phone_is_verified/);
  assert.match(view, /auth\.clearSession\(\)/);
  assert.match(view, /challenge_token/);
});

test('saved unread-only inbox preference is persisted and applied to notification queries', () => {
  const accountApi = read('src/features/account/api.ts');
  const accountView = read('src/features/account/AccountCenterView.vue');
  const notificationsApi = read('src/features/notifications/api.ts');
  const center = read('src/features/notifications/NotificationsCenter.vue');
  assert.match(accountApi, /in_app_unread_only: boolean/);
  assert.match(accountView, /preferences\.notifications\.in_app_unread_only/);
  assert.match(accountView, /updateAccountPreferences/);
  assert.match(notificationsApi, /\.\.\.\(unreadOnly \? \{ unread_only: 1 \} : \{\}\)/);
  assert.match(center, /fetchAccountPreferences/);
  assert.match(center, /preferences\.notifications\.in_app_unread_only/);
  assert.match(center, /fetchNotifications\(targetPage, PER_PAGE, localeStore\.locale, unreadOnly\.value\)/);
  assert.match(center, /lastLoadedUnreadOnly !== unreadOnly\.value/);
  assert.match(center, /if \(unreadOnly\.value\) void load\(1\)/);
  assert.match(center, /labels\.unreadOnlyActive/);
});

test('notification delivery preferences do not imply unavailable email or push providers', () => {
  const view = read('src/features/account/AccountCenterView.vue');
  assert.match(view, /channelAvailability/);
  assert.match(view, /delivery is available only when the corresponding provider is configured/);
});
