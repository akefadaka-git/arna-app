import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { resolve } from 'node:path';

const apiClient = readFileSync(resolve('src/features/legal-compliance/api.ts'), 'utf8');
const apiRoot = process.env.API_CONTRACT_ROOT ?? 'api-contract';
const apiRoutes = readFileSync(resolve(apiRoot, 'routes/api.php'), 'utf8');
const permissionCatalogue = readFileSync(resolve(apiRoot, 'database/seeders/Data/PermissionCatalogue.php'), 'utf8');
const routeStart = apiRoutes.indexOf("->prefix('admin/legal-content')");
const routeEnd = apiRoutes.indexOf('Route::fallback', routeStart);
assert.notEqual(routeStart, -1, 'Pinned API must define the Legal Content route group');
assert.notEqual(routeEnd, -1, 'Pinned API route group must terminate before fallback');
const legalRoutes = apiRoutes.slice(routeStart, routeEnd);
const middlewareStart = apiRoutes.lastIndexOf('Route::middleware([', routeStart);
assert.notEqual(middlewareStart, -1, 'Legal Content route group must declare inherited middleware');
const legalGroupMiddleware = apiRoutes.slice(middlewareStart, routeStart);

const cases = [
  { name: 'list', method: 'get', path: '/', permission: 'legal.content.view' },
  { name: 'createDraft', method: 'post', path: '/', permission: 'legal.content.create' },
  { name: 'get', method: 'get', path: '/{document}', permission: 'legal.content.view' },
  { name: 'updateMetadata', method: 'patch', path: '/{document}/metadata', permission: 'legal.content.update' },
  { name: 'createVersion', method: 'post', path: '/{document}/versions', permission: 'legal.content.version' },
  { name: 'submit', method: 'post', path: '/{document}/submit', permission: 'legal.content.submit' },
  { name: 'recordReview', method: 'post', path: '/{document}/reviews', permission: 'legal.content.review' },
  { name: 'returnForRevision', method: 'post', path: '/{document}/return', permission: 'legal.content.review' },
  { name: 'reject', method: 'post', path: '/{document}/reject', permission: 'legal.content.review' },
  { name: 'linkEvidence', method: 'post', path: '/{document}/evidence-links', permission: 'legal.content.evidence.link' },
  { name: 'events', method: 'get', path: '/{document}/events', permission: 'legal.content.events.view' },
];

function frontendWrapper(name) {
  const start = apiClient.indexOf(`  ${name}:`);
  assert.notEqual(start, -1, `Missing frontend wrapper ${name}`);
  const remainder = apiClient.slice(start + 3);
  const next = remainder.search(/\n  [A-Za-z][A-Za-z0-9]*:/);
  return apiClient.slice(start, next === -1 ? undefined : start + 3 + next);
}

test('frontend Legal Content API wrappers match every pinned API method and path', () => {
  assert.match(apiClient, /const root = '\/api\/admin\/legal-content';/);
  for (const item of cases) {
    const wrapper = frontendWrapper(item.name);
    assert.ok(wrapper.includes(`api.${item.method}<`), `Wrong HTTP method for ${item.name}`);
    const expectedPath = item.path === '/'
      ? '(root'
      : '` ${root}/${documentId}' + item.path.slice('/{document}'.length) + '`';
    if (item.path === '/') {
      assert.ok(wrapper.includes('(root'), `Wrong root path for ${item.name}`);
    } else {
      const normalized = expectedPath.replace('` ', '`');
      assert.ok(wrapper.includes(normalized), `Wrong frontend path for ${item.name}; expected ${normalized}`);
    }
  }
});

test('pinned API routes, controller actions and permission catalogue match the frontend contract', () => {
  assert.match(legalGroupMiddleware, /auth:sanctum/);
  assert.match(legalGroupMiddleware, /tenant\.membership/);
  assert.match(legalGroupMiddleware, /auth\.permission:app\.admin\.access/);
  for (const item of cases) {
    const routeLine = legalRoutes.split('\n').find((line) =>
      line.includes(`Route::${item.method}('${item.path}'`),
    );
    assert.ok(routeLine, `Pinned API route missing: ${item.method.toUpperCase()} ${item.path}`);
    assert.ok(routeLine.includes(`auth.permission:${item.permission}`), `Route permission mismatch: ${item.method.toUpperCase()} ${item.path}`);
    assert.ok(permissionCatalogue.includes(`'slug' => '${item.permission}'`), `Permission catalogue missing ${item.permission}`);
  }
});

test('approval, signing, publication and public-read endpoints remain absent', () => {
  assert.doesNotMatch(legalRoutes, /Route::(?:post|put|patch|delete|get)\([^\n]*(?:approve|publish|sign|public)/i);
  assert.doesNotMatch(apiClient, /(?:approve|publish|sign)\s*:/i);
});
