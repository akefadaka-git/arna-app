import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { resolve } from 'node:path';

const apiClient = readFileSync(resolve('src/features/legal-compliance/api.ts'), 'utf8');
const apiRoutes = readFileSync(resolve(process.env.API_CONTRACT_ROOT ?? 'api-contract', 'routes/api.php'), 'utf8');
const permissionCatalogue = readFileSync(resolve(process.env.API_CONTRACT_ROOT ?? 'api-contract', 'database/seeders/Data/PermissionCatalogue.php'), 'utf8');
const routeStart = apiRoutes.indexOf("->prefix('admin/legal-content')");
const routeEnd = apiRoutes.indexOf('Route::fallback', routeStart);
assert.notEqual(routeStart, -1, 'Pinned API must define the Legal Content route group');
assert.notEqual(routeEnd, -1, 'Pinned API route group must terminate before fallback');
const legalRoutes = apiRoutes.slice(routeStart, routeEnd);

const cases = [
  { name: 'list', method: 'get', path: '/', controller: 'index', permission: 'legal.content.view' },
  { name: 'createDraft', method: 'post', path: '/', controller: 'store', permission: 'legal.content.create' },
  { name: 'get', method: 'get', path: '/{document}', controller: 'show', permission: 'legal.content.view' },
  { name: 'updateMetadata', method: 'patch', path: '/{document}/metadata', controller: 'metadata', permission: 'legal.content.update' },
  { name: 'createVersion', method: 'post', path: '/{document}/versions', controller: 'version', permission: 'legal.content.version' },
  { name: 'submit', method: 'post', path: '/{document}/submit', controller: 'submit', permission: 'legal.content.submit' },
  { name: 'recordReview', method: 'post', path: '/{document}/reviews', controller: 'review', permission: 'legal.content.review' },
  { name: 'returnForRevision', method: 'post', path: '/{document}/return', controller: 'returnForRevision', permission: 'legal.content.review' },
  { name: 'reject', method: 'post', path: '/{document}/reject', controller: 'reject', permission: 'legal.content.review' },
  { name: 'linkEvidence', method: 'post', path: '/{document}/evidence-links', controller: 'evidence', permission: 'legal.content.evidence.link' },
  { name: 'events', method: 'get', path: '/{document}/events', controller: 'events', permission: 'legal.content.events.view' },
];

test('frontend Legal Content API wrappers match every pinned API method and path', () => {
  assert.match(apiClient, /const root = '\/api\/admin\/legal-content';/);
  for (const item of cases) {
    const wrapper = apiClient.slice(apiClient.indexOf(`  ${item.name}:`));
    assert.notEqual(wrapper.indexOf(`  ${item.name}:`), -1, `Missing frontend wrapper ${item.name}`);
    const methodCall = new RegExp(`api\\.${item.method}\\s*<[^>]+>?(?:\\([^)]*\\))?\\s*\\(`);
    assert.match(wrapper.split(/\\n  [A-Za-z][A-Za-z0-9]*:/)[0], methodCall, `Wrong HTTP method for ${item.name}`);
    const endpoint = item.path === '/'
      ? 'root'
      : item.path.replace('{document}', '${documentId}');
    assert.ok(wrapper.split(/\\n  [A-Za-z][A-Za-z0-9]*:/)[0].includes(endpoint), `Wrong frontend path for ${item.name}`);
  }
});

test('pinned API exposes matching route methods, controller actions and permission middleware', () => {
  assert.match(legalRoutes, /auth:sanctum/);
  assert.match(legalRoutes, /tenant\.membership/);
  assert.match(legalRoutes, /auth\.permission:app\.admin\.access/);
  for (const item of cases) {
    const routeLine = legalRoutes.split('\n').find((line) =>
      line.includes(`Route::${item.method}('${item.path}', [$controller, '${item.controller}'])`),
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
