import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('authenticated users with incomplete profiles are redirected to the shared onboarding route', () => {
  const guard = read('../src/router/guards.ts');
  const routes = read('../src/router/routes-base.ts');
  assert.match(guard, /onboarding_required === true && to\.path !== '\/complete-profile'/);
  assert.match(routes, /path: '\/complete-profile'/);
  assert.match(routes, /FirstLoginProfileCompletion\.vue/);
});

test('first-login profile submission preserves populated values and delegates enforcement to the API', () => {
  const api = read('../src/features/auth/api.ts');
  const page = read('../src/features/auth/FirstLoginProfileCompletion.vue');
  assert.match(api, /\/api\/onboarding\/profile/);
  assert.match(page, /:readonly="Boolean\(profile\[field\.key\]\?\.trim\(\)\)"/);
  assert.match(page, /completeOnboardingProfile\(payload\)/);
});

test('administrator recovery requires target-set preview and two-factor approval', () => {
  const api = read('../src/features/auth/api.ts');
  const page = read('../src/router/pages/AdminBulkRecoveryRoute.vue');
  const routes = read('../src/router/routes-admin.ts');
  assert.match(api, /password-recovery-batch\/preview/);
  assert.match(api, /all_active: true/);
  assert.match(api, /password-recovery-batch'/);
  assert.match(page, /requestRecoveryStepUpChallenge\(ids, channel\.value\)/);
  assert.match(page, /verifyRecoveryStepUpChallenge\(/);
  assert.match(api, /critical_admin_action/);
  assert.match(api, /knowledge_factor_type: 'password'/);
  assert.match(page, /previewRecoveryBatch\(userIds\.value\)/);
  assert.match(page, /previewAllActiveRecoveryBatch\(\)/);
  assert.match(page, /Preview all active accounts/);
  assert.match(routes, /requiredRoles: \['super_admin'\]/);
});

test('recovery tokens are shown only in the administrator screen and are not persisted by the UI', () => {
  const page = read('../src/router/pages/AdminBulkRecoveryRoute.vue');
  assert.match(page, /onBeforeUnmount/);
  assert.doesNotMatch(page, /localStorage|sessionStorage/);
  assert.match(page, /recovery_token/);
  assert.match(page, /Copy email and token list/);
});

test('account holders redeem one-time recovery tokens and choose their own password', () => {
  const api = read('../src/features/auth/api.ts');
  const page = read('../src/features/auth/AdministratorRecoveryView.vue');
  const routes = read('../src/router/routes-base.ts');
  assert.match(api, /\/api\/password\/admin-recovery/);
  assert.match(page, /minlength="12"/);
  assert.match(page, /password_confirmation/);
  assert.match(routes, /path: '\/admin-recovery'/);
  const service = read('../src/features/auth/service.ts');
  assert.match(service, /completeAdministratorRecovery[\\s\\S]*?clearAllStores\(\)/);
});

test('all five ARNA build targets remain present', () => {
  const pkg = JSON.parse(read('../package.json'));
  assert.match(pkg.scripts['build:all'], /workspace.*portal.*admin.*finance.*public/);
});
