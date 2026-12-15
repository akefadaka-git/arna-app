import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');

test('portal router installs the root path as its authentication fallback', () => {
  const router = read('src/router/index.ts');
  const guards = read('src/router/guards.ts');

  assert.ok(router.includes("installAuthGuards(router, scope === 'portal' ? '/' : '/launcher')"));
  assert.ok(guards.includes('fallbackPath: string = SAFE_REDIRECT_FALLBACK'));
  assert.ok(guards.includes('router.beforeEach((to) => authGuard(to, fallbackPath))'));
  assert.ok(guards.includes('path: resolveSafeRedirect(to.query.redirect, fallbackPath)'));
});

test('successful portal login resolves safe redirects against the portal root', () => {
  const login = read('src/features/auth/LoginForm/LoginForm.vue');

  assert.ok(login.includes("router.hasRoute('portal-home') ? '/' : '/launcher'"));
  assert.ok(login.includes('resolveSafeRedirect(route.query.redirect, fallbackTarget)'));
  assert.ok(login.includes("router.resolve(safeTarget).name === 'catch-all' ? fallbackTarget : safeTarget"));
});

test('workspace login retains the launcher fallback and unsafe redirects remain blocked', () => {
  const guards = read('src/router/guards.ts');
  const login = read('src/features/auth/LoginForm/LoginForm.vue');

  assert.ok(guards.includes("const SAFE_REDIRECT_FALLBACK = LAUNCHER_PATH"));
  assert.ok(login.includes("router.hasRoute('portal-home') ? '/' : '/launcher'"));
  assert.ok(guards.includes("!value.startsWith('/') || value.startsWith('//')"));
  assert.ok(guards.includes('BLOCKED_REDIRECT_TARGETS.has(path)'));
});
