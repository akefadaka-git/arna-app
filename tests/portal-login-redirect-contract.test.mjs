import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');

describe('portal-scoped authenticated redirects', () => {
  it('uses the portal root as the portal router guard fallback', () => {
    const router = read('src/router/index.ts');
    const guard = read('src/router/guards.ts');

    assert.match(router, /installAuthGuards\\(router, scope === 'portal' \\? '\\/' : '\\/launcher'\\)/);
    assert.match(guard, /export function installAuthGuards\\([\\s\\S]*?fallbackPath: string = SAFE_REDIRECT_FALLBACK/);
    assert.match(guard, /router\\.beforeEach\\(\\(to\\) => authGuard\\(to, fallbackPath\\)\\)/);
    assert.match(guard, /path: resolveSafeRedirect\\(to\\.query\\.redirect, fallbackPath\\)/);
    assert.match(guard, /if \\(BLOCKED_REDIRECT_TARGETS\\.has\\(path\\)\\) \\{\\s*return fallbackPath;/);
  });

  it('returns portal users to the portal root after login when no valid portal route was requested', () => {
    const login = read('src/features/auth/LoginForm/LoginForm.vue');

    assert.match(login, /router\\.hasRoute\\('portal-home'\\) \\? '\\/' : '\\/launcher'/);
    assert.match(login, /resolveSafeRedirect\\(route\\.query\\.redirect, fallbackTarget\\)/);
    assert.match(login, /router\\.resolve\\(safeTarget\\)\\.name === 'catch-all' \\? fallbackTarget : safeTarget/);
  });

  it('retains the workspace launcher as the workspace fallback', () => {
    const router = read('src/router/index.ts');
    const login = read('src/features/auth/LoginForm/LoginForm.vue');

    assert.match(router, /scope === 'portal' \\? '\\/' : '\\/launcher'/);
    assert.match(login, /router\\.hasRoute\\('portal-home'\\) \\? '\\/' : '\\/launcher'/);
  });
});
