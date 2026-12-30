import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const [routes, detail, list, api, service, publicRoutes, publicShare, apiClient, sharePanel] = await Promise.all([
  readFile(new URL('../src/router/routes-workspace.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/files/FileDetailView/FileDetailView.vue', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/files/FilesListView/FilesListView.vue', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/files/api.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/files/service.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/router/routes-base.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/files/PublicFileShareView.vue', import.meta.url), 'utf8'),
  readFile(new URL('../src/core/api/client.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/files/FilesListView/FileWorkspacePanel.vue', import.meta.url), 'utf8'),
]);

test('files listing route requires both list and view capabilities', () => {
  assert.match(
    routes,
    /path:\s*'files'[\s\S]*?meta:\s*\{\s*permission:\s*\['file\.list',\s*'file\.view'\],\s*permissionMode:\s*'all'\s*\}/,
  );
});

test('file metadata loading is independent of optional version history', () => {
  assert.match(detail, /const resource = await getFile\(resourceId\);[\s\S]*?file\.value = resource;[\s\S]*?void listVersions\(resourceId\)/);
  assert.match(detail, /isLoadingVersions\.value = true/);
  assert.match(detail, /\.finally\(\(\) => \{/);
  assert.match(detail, /\.catch\(\(\) => \{\s*\/\/ Version history is optional; metadata remains usable\./);
  assert.match(detail, /<PermissionGate permission="file\.view_versions">[\s\S]*?file-detail-view-versions/);
  assert.match(detail, /labels\.versionsLoadingMessage/);
});

test('download and preview affordances require file.download', () => {
  assert.match(detail, /<PermissionGate permission="file\.download">[\s\S]*?<DownloadButton/);
  assert.match(detail, /if \(resource === null \|\| !canDownload\.value\) return;/);
  assert.match(detail, /v-if="canDownload && previewBlobUrl !== null"/);
  assert.match(detail, /labels\.downloadPermissionDenied/);
});

test('delete actions are filtered by their distinct permissions', () => {
  assert.match(detail, /authStore\.permissions\.includes\('file\.delete'\)/);
  assert.match(detail, /authStore\.permissions\.includes\('file\.force_delete'\)/);
  assert.match(detail, /<PermissionGate permission="file\.delete">/);
  assert.match(detail, /<PermissionGate permission="file\.force_delete">/);
});

test('files-list row download and delete actions are permission-aware', () => {
  assert.match(list, /authStore\.permissions\.includes\('file\.download'\)/);
  assert.match(list, /authStore\.permissions\.includes\('file\.delete'\)/);
});


test('Files list uses server-side pagination, search and tenant recycle-bin APIs', () => {
  assert.match(list, /per_page:\s*20/);
  assert.match(list, /search:\s*search\.value/);
  assert.match(list, /statusFilter\.value === 'deleted'[\s\S]*?listTrashedFiles\(query\)/);
  assert.match(list, /authStore\.permissions\.includes\('file\.restore'\)/);
  assert.match(list, /authStore\.permissions\.includes\('file\.force_delete'\)/);
  assert.match(list, /await restoreFile\(file\.id\)/);
  assert.match(list, /await forceRemoveFile\(target\.id\)/);
  assert.match(api, /'\/api\/files\/trash'/);
  assert.match(service, /filesApi\.listTrashedFiles\(query\)/);
});


test('file rename uses the canonical metadata update endpoint and permission gate', () => {
  assert.match(detail, /<PermissionGate permission="file\.update">[\s\S]*?file-detail-view-rename/);
  assert.match(detail, /updateFile\(current\.id, \{ original_name: nextName \}\)/);
  assert.match(detail, /labels\.renameErrorMessage/);
  assert.match(service, /filesApi\.updateFile\(id, payload\)/);
  assert.match(api, /original_name\?: string/);
});


test('new file versions upload through the dedicated API and reload the selected version', () => {
  assert.match(detail, /uploadNewVersionViaApi\(current\.id\)/);
  assert.match(detail, /watch\(routeId, \(\) => \{/);
  assert.match(detail, /<PermissionGate permission="file\.update">[\s\S]*?file-detail-view-new-version/);
  assert.match(detail, /file-detail-view-version-uploader/);
  assert.match(api, /\/api\/files\/\$\{id\}\/versions/);
});


test('file workspace renders tenant-scoped storage usage analytics', () => {
  assert.match(api, /\/api\/files\/storage/);
  assert.match(service, /filesApi\.getStorageSummary\(\)/);
  assert.match(list, /storageSummary\.active_files/);
  assert.match(list, /storageSummary\.trashed_files/);
  assert.match(list, /loadStorageSummary\(\)/);
});


test('file list sorting and file-type filters are sent to the API', () => {
  assert.match(list, /order_by:\s*sortBy\.value/);
  assert.match(list, /order_direction:\s*sortDirection\.value/);
  assert.match(list, /extension:\s*extensionFilter\.value/);
  assert.match(list, /data-testid="files-list-view-type"/);
  assert.match(list, /data-testid="files-list-view-sort-direction"/);
});

test('force-delete documentation matches the backend permission contract', () => {
  assert.match(api, /backend authorizes this operation with file\.force_delete/i);
  assert.doesNotMatch(api, /FileService::forceDelete\(\)[\s\S]{0,180}checks the file\.delete permission/i);
});


test('folder, tag, favorite and secure-share APIs remain typed and tenant workspace scoped', () => {
  for (const endpoint of [
    '/api/files/folders', '/api/files/tags', '/api/files/favorites',
    '/api/files/\u0024{id}/favorite', '/api/files/\u0024{id}/shares',
    '/api/files/shares/\u0024{shareId}',
  ]) assert.ok(api.includes(endpoint), `Missing API endpoint: ${endpoint}`);
  for (const operation of [
    'listFolders', 'createFolder', 'moveFolder', 'deleteFolder',
    'moveFileToFolder', 'listTags', 'createTag', 'assignFileTags',
    'listFavorites', 'toggleFavorite', 'createFileShare', 'revokeFileShare',
  ]) {
    assert.ok(api.includes(`export function ${operation}(`), `Missing API function: ${operation}`);
    assert.ok(service.includes(`export const ${operation} =`), `Missing service adapter: ${operation}`);
  }
  assert.match(api, /token: string/);
  assert.match(api, /scope: 'view' \| 'download'/);
  assert.match(api, /expires_at: string/);
});


test('Files workspace UI gates folders, tags, favorites and sharing by permission', async () => {
  const panel = await readFile(new URL('../src/features/files/FilesListView/FileWorkspacePanel.vue', import.meta.url), 'utf8');
  assert.match(list, /<FileWorkspacePanel :files="files"\s*\/>/);
  assert.match(panel, /can\('file\.folder\.view'\)/);
  assert.match(panel, /can\('file\.folder\.manage'\)/);
  assert.match(panel, /can\('file\.tag\.manage'\)/);
  assert.match(panel, /can\('file\.tag\.assign'\)/);
  assert.match(panel, /can\('file\.favorite'\)/);
  assert.match(panel, /can\('file\.share'\)/);
  assert.match(panel, /revokeFileShare\(shareId\)/);
  assert.match(panel, /setFolderPermission\(/);
});


test('public share links use a public App route and submit passwords via POST for both scopes', () => {
  assert.match(publicRoutes, /path:\s*'\/file-share\/:token\/:scope'[\s\S]*?PublicFileShareView\.vue/);
  assert.match(sharePanel, /\/file-share\/\$\{encodeURIComponent\(share\.token\)\}\/\$\{shareScope\.value\}/);
  assert.match(publicShare, /downloadPublicShare\(token\.value, password\.value \|\| undefined\)/);
  assert.match(publicShare, /accessPublicShare\(token\.value, password\.value \|\| undefined\)/);
  assert.match(api, /api\.postDownload\([\s\S]*?\/download/);
  assert.match(api, /api\.post<PublicFileShareMetadata>\(/);
  assert.match(apiClient, /async function postDownload\([\s\S]*?instance\.post<Blob>/);
  assert.match(apiClient, /  postDownload,/);
  assert.doesNotMatch(sharePanel, /\/api\/public\/file-shares/);
});


test('folder move and delete actions are exposed with permission gates and safe feedback', () => {
  assert.match(sharePanel, /moveFolder, deleteFolder/);
  assert.match(sharePanel, /async function moveSelectedFolder\(/);
  assert.match(sharePanel, /await moveFolder\(folderActionId\.value, folderMoveParentId\.value\)/);
  assert.match(sharePanel, /async function removeSelectedFolder\(/);
  assert.match(sharePanel, /window\.confirm\(/);
  assert.match(sharePanel, /const deletedFolderId = folderActionId\.value;[\s\S]*?await deleteFolder\(deletedFolderId\)/);
  assert.match(sharePanel, /can\('file\.folder\.manage'\)[\s\S]*?folderActionId/);
  assert.match(sharePanel, /አቃፊ አንቀሳቅስ/);
  assert.match(sharePanel, /አቃፊ ሰርዝ/);
});
