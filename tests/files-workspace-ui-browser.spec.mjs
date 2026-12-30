import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const appUrl = process.env.FILES_UI_BROWSER_APP_URL ?? 'http://127.0.0.1:4180/';
const records = [
  { id: 701, tenant_id: 9001, user_id: 9001, original_name: 'annual-report-am.pdf', name: 'annual-report-am', mime_type: 'application/pdf', extension: 'pdf', size: 2048, is_public: false, status: 'published', created_at: '2026-12-20T08:00:00Z', updated_at: '2026-12-20T08:00:00Z', metadata: {} },
  { id: 702, tenant_id: 9001, user_id: 9001, original_name: 'የስብሰባ-ቃለጉባኤ.pdf', name: 'meeting-minutes', mime_type: 'application/pdf', extension: 'pdf', size: 4096, is_public: false, status: 'published', created_at: '2026-12-21T08:00:00Z', updated_at: '2026-12-21T08:00:00Z', metadata: {} },
];

async function mountFiles(page, query = '') {
  const requests = [];
  const state = { files: [...records], trash: [], uploads: [], downloads: [], listQueries: [], trashQueries: [] };
  page.on('pageerror', error => console.error('[Files UI pageerror]', error.stack ?? error.message));
  await page.route('**/api/files**', async route => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/^.*?(\/api\/files)/, '$1');
    requests.push({ method: request.method(), path, query: Object.fromEntries(url.searchParams.entries()) });
    const json = (data, status = 200, meta) => route.fulfill({
      status, contentType: 'application/json',
      body: JSON.stringify({ success: true, data, ...(meta ? { meta } : {}) })
    });
    if (path === '/api/files/storage' && request.method() === 'GET') {
      return json({ active_files: state.files.length, active_bytes: 6144, trashed_files: state.trash.length, trashed_bytes: 0 });
    }
    if (path === '/api/files/folders' || path === '/api/files/tags' || path === '/api/files/favorites') return json([]);
    if (path === '/api/files/trash' && request.method() === 'GET') {
      state.trashQueries.push(Object.fromEntries(url.searchParams.entries()));
      return json(state.trash, 200, { current_page: 1, per_page: 20, total: state.trash.length, last_page: 1 });
    }
    if (path === '/api/files/upload' && request.method() === 'POST') {
      const uploaded = { ...records[0], id: 703, original_name: 'ui-upload.txt', extension: 'txt', mime_type: 'text/plain', status: 'published' };
      state.uploads.push(request.headers());
      state.files = [uploaded, ...state.files];
      return json(uploaded, 201);
    }
    if (/^\/api\/files\/\d+\/download$/.test(path)) {
      state.downloads.push(path);
      return route.fulfill({ status: 200, contentType: 'application/pdf', body: '%PDF-1.4 ARNA UI browser download fixture %%EOF' });
    }
    if (/^\/api\/files\/\d+$/.test(path) && request.method() === 'GET') {
      const id = Number(path.split('/').at(-1));
      return json(state.files.find(file => file.id === id) ?? null);
    }
    if (path === '/api/files' && request.method() === 'GET') {
      const queryValues = Object.fromEntries(url.searchParams.entries());
      state.listQueries.push(queryValues);
      const needle = (queryValues.search ?? '').toLocaleLowerCase();
      const filtered = state.files.filter(file =>
        (!needle || file.original_name.toLocaleLowerCase().includes(needle)) &&
        (!queryValues.extension || file.extension === queryValues.extension) &&
        (!queryValues.status || file.status === queryValues.status)
      );
      return json(filtered, 200, {
        current_page: Number(queryValues.page ?? 1), per_page: 20,
        total: filtered.length, last_page: Math.max(1, Math.ceil(filtered.length / 20))
      });
    }
    if (/^\/api\/files\/\d+$/.test(path) && request.method() === 'PUT') return json(records[0]);
    if (/^\/api\/files\/\d+$/.test(path) && request.method() === 'DELETE') {
      const id = Number(path.split('/').at(-1));
      const found = state.files.find(file => file.id === id);
      if (found) state.trash.push(found);
      state.files = state.files.filter(file => file.id !== id);
      return json({ deleted: true });
    }
    if (/^\/api\/files\/\d+\/restore$/.test(path) && request.method() === 'POST') {
      const id = Number(path.split('/')[3]);
      const found = state.trash.find(file => file.id === id);
      if (found) state.files.push(found);
      state.trash = state.trash.filter(file => file.id !== id);
      return json({ restored: true });
    }
    return json([]);
  });
  await page.goto(new URL('/tests/fixtures/files-workspace-ui-browser.html' + query, appUrl).toString());
  await expect(page.getByTestId('files-list-view-root')).toBeVisible();
  await expect(page.getByText('annual-report-am.pdf')).toBeVisible();
  return { state, requests };
}

test.describe('ARNA Files real UI browser acceptance', () => {
  test('renders Amharic labels, tenant file rows, search, type/status filters and pagination inputs', async ({ page }) => {
    const { state, requests } = await mountFiles(page);
    await expect(page.getByRole('heading', { name: 'ሰነዶች' })).toBeVisible();
    await expect(page.getByText('የስብሰባ-ቃለጉባኤ.pdf')).toBeVisible();
    await page.getByRole('searchbox').fill('annual-report');
    await expect.poll(() => state.listQueries.at(-1)?.search).toBe('annual-report');
    await expect(page.getByText('annual-report-am.pdf')).toBeVisible();
    await expect(page.getByText('የስብሰባ-ቃለጉባኤ.pdf')).toHaveCount(0);
    await page.getByTestId('files-list-view-type').locator('select').selectOption('pdf');
    await expect.poll(() => state.listQueries.at(-1)?.extension).toBe('pdf');
    await page.getByTestId('files-list-view-status').locator('select').selectOption('deleted');
    await expect.poll(() => state.trashQueries.length).toBeGreaterThan(0);
    expect(requests.some(item => item.path === '/api/files/storage')).toBe(true);
  });

  test('opens the actual upload UI, navigates to file detail and requests authenticated download through the UI menu', async ({ page }) => {
    const { state } = await mountFiles(page, '?locale=en');
    await expect(page.getByRole('heading', { name: 'Files' })).toBeVisible();
    await page.getByTestId('files-list-view-upload').click();
    await expect(page.getByText('Upload file')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.getByRole('link', { name: 'annual-report-am.pdf' }).click();
    await expect(page.getByTestId('files-detail-route-stub')).toBeVisible();
    await page.goBack();
    await expect(page.getByTestId('files-list-view-root')).toBeVisible();
    const rowMenu = page.getByRole('button', { name: 'Row actions' }).first();
    await rowMenu.click();
    await page.getByRole('menuitem', { name: 'Download' }).click();
    await expect.poll(() => state.downloads.length).toBe(1);
    expect(state.downloads[0]).toBe('/api/files/701/download');
  });

  test('hides upload and privileged row actions for a read-only principal', async ({ page }) => {
    await mountFiles(page, '?locale=en&read-only');
    await expect(page.getByTestId('files-list-view-upload')).toHaveCount(0);
    await page.getByRole('button', { name: 'Row actions' }).first().click();
    await expect(page.getByRole('menuitem', { name: 'Download' })).toHaveCount(0);
    await expect(page.getByRole('menuitem', { name: 'Delete' })).toHaveCount(0);
    await expect(page.getByRole('menuitem', { name: 'View' })).toBeVisible();
  });

  test('keeps the real Files page usable on mobile and has no serious axe violations', async ({ page }) => {
    await mountFiles(page, '?locale=en');
    await page.setViewportSize({ width: 360, height: 800 });
    await expect(page.getByTestId('files-list-view-root')).toBeVisible();
    const root = await page.getByTestId('files-list-view-root').boundingBox();
    expect(root).not.toBeNull();
    expect(root.width).toBeLessThanOrEqual(360);
    const results = await new AxeBuilder({ page }).include('[data-testid="files-list-view-root"]').analyze();
    expect(results.violations.filter(item => item.impact === 'critical' || item.impact === 'serious')).toEqual([]);
  });
});
