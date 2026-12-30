import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');

describe('portal-scoped login redirects', () => {
  it('configures portal and workspace guard fallbacks independently', () => {
    const router = read('src/router/index.ts');
    const guards = read('src/router/guards.ts');
    assert.ok(router.includes("installAuthGuards(router, scope === 'portal' ? '/' : '/launcher')"));
    assert.ok(guards.includes('fallbackPath: string = SAFE_REDIRECT_FALLBACK'));
    assert.ok(guards.includes('router.beforeEach((to) => authGuard(to, fallbackPath))'));
    assert.ok(guards.includes('resolveSafeRedirect(to.query.redirect, fallbackPath)'));
  });

  it('uses the matching scope fallback after login and rejects unknown portal routes', () => {
    const login = read('src/features/auth/LoginForm/LoginForm.vue');
    assert.ok(login.includes("router.hasRoute('portal-home') ? '/' : '/launcher'"));
    assert.ok(login.includes('resolveSafeRedirect(route.query.redirect, fallbackTarget)'));
    assert.ok(login.includes("router.resolve(safeTarget).name === 'catch-all' ? fallbackTarget : safeTarget"));
  });

  it('keeps the focused contract in the required frontend workflow', () => {
    const workflow = read('.github/workflows/frontend-ci.yml');
    const pkg = JSON.parse(read('package.json'));
    assert.ok(workflow.includes('npm run test:portal-login-redirect-contract'));
    assert.equal(pkg.scripts['test:portal-login-redirect-contract'], 'node --test tests/portal-login-redirect-contract.test.mjs');
  });
});
