import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');

describe('Welcome-first authentication journey', () => {
  it('configures the authenticated workspace fallback to Welcome and preserves safe guards', () => {
    const router = read('src/router/index.ts');
    const guards = read('src/router/guards.ts');
    assert.ok(router.includes("installAuthGuards(router, scope === 'workspace' ? '/welcome' : '/')"));
    assert.ok(guards.includes('fallbackPath: string = SAFE_REDIRECT_FALLBACK'));
    assert.ok(guards.includes('router.beforeEach((to) => authGuard(to, fallbackPath))'));
    assert.ok(guards.includes('resolveSafeRedirect(to.query.redirect, fallbackPath)'));
  });

  it('sends successful workspace login to Welcome and other hosts through first-party SSO', () => {
    const login = read('src/features/auth/LoginForm/LoginForm.vue');
    assert.ok(login.includes("router.hasRoute('welcome')"));
    assert.ok(login.includes("router.replace({ name: 'welcome' })"));
    assert.ok(login.includes("window.location.assign('https://app.maalearna.com.et/welcome')"));
    assert.ok(!login.includes('resolveSafeRedirect(route.query.redirect'));
    const workspace = read('src/router/routes-workspace.ts');
    assert.ok(workspace.includes("redirect: { name: 'welcome' }"));
    assert.ok(workspace.includes("name: 'welcome'"));
  });

  it('keeps the focused contract in the required frontend workflow', () => {
    const workflow = read('.github/workflows/frontend-ci.yml');
    const pkg = JSON.parse(read('package.json'));
    assert.ok(workflow.includes('npm run test:portal-login-redirect-contract'));
    assert.equal(pkg.scripts['test:portal-login-redirect-contract'], 'node --test tests/portal-login-redirect-contract.test.mjs');
  });
});
