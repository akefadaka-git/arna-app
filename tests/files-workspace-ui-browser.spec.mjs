import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const appUrl = process.env.FILES_UI_BROWSER_APP_URL ?? 'http://127.0.0.1:4180/';
const seedFiles = [
  { id: 701, tenant_id: 9001, user_id: 9001, original_name: 'annual-report-am.pdf', name: 'annual-report-am', mime_type: 'application/pdf', extension: 'pdf', size: 2048, is_public: false, status: 'published', created_at: '2026-12-20T08:00:00Z', updated_at: '2026-12-20T08:00:00Z', metadata: {} },
  { id: 702, tenant_id: 9001, user_id: 9001, original_name: 'የስብሰባ-ቃለጉባኤ.pdf', name: 'meeting-minutes', mime_type: 'application/pdf', extension: 'pdf', size: 4096, is_public: false, status: 'published', created_at: '2026-12-21T08:00:00Z', updated_at: '2026-12-21T08:00:00Z', metadata: {} },
  ...Array.from({ length: 19 }, (_, index) => ({
    id: 703 + index, tenant_id: 9001, user_id: 9001,
    original_name: index === 18 ? 'page-two-file.pdf' : 'workspace-fixture-' + index + '.pdf',
    name: 'workspace-fixture-' + index, mime_type: 'application/pdf', extension: 'pdf',
    size: 1024 + index, is_public: false, status: 'published',
    created_at: '2026-12-19T08:00:00Z', updated_at: '2026-12-19T08:00:00Z', metadata: {}
  })),
];

async function instrumentMenuSelection(menu, actionKey) {
  await menu.evaluate((el, key) => {
    const componentChain = [];
    let instance = el.__vueParentComponent ?? null;
    while (instance && componentChain.length < 8) {
      const name = instance.type?.name ?? instance.type?.__name ?? 'anonymous';
      componentChain.push(name);
      if (name === 'DropdownMenu') break;
      instance = instance.parent;
    }
    if (!instance || (instance.type?.name ?? instance.type?.__name) !== 'DropdownMenu') {
      throw new Error(`DropdownMenu instance not found; component chain: ${componentChain.join(' > ')}`);
    }

    const vnode = instance.vnode;
    const rootRefValue = instance.setupState?.rootRef ?? null;
    const rootRefElement = rootRefValue && typeof rootRefValue === 'object' && 'value' in rootRefValue ? rootRefValue.value : rootRefValue;
    const props = vnode?.props;
    if (!props || typeof props.onSelect !== 'function') {
      throw new Error('DropdownMenu parent onSelect listener is not wired');
    }
    window.__filesMenuEvents = [];
    window.__filesMenuEmits = [];
    window.__filesDomClicks = [];
    window.__filesVueClickHandlerCalls = [];
    window.__filesPointerEvents = [];
    for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) {
      document.addEventListener(type, event => {
        window.__filesPointerEvents.push({
          type,
          targetTag: event.target?.tagName ?? null,
          targetKey: event.target?.closest?.('[data-key]')?.getAttribute('data-key') ?? null,
          rootContainsTarget: el.contains(event.target),
          rootRefContainsTarget: Boolean(rootRefElement?.contains?.(event.target)),
          rootRefIsMenuRoot: rootRefElement === el
        });
      }, true);
    }
    const originalSelect = props.onSelect;
    const wrappedSelect = (...args) => {
      window.__filesMenuEvents.push({ event: 'select', args });
      return originalSelect(...args);
    };
    vnode.props = { ...props, onSelect: wrappedSelect };
    if (vnode.props.onSelect !== wrappedSelect) {
      throw new Error('Could not install DropdownMenu parent-listener probe');
    }

    const item = el.querySelector(`[role="menuitem"][data-key="${key}"]`);
    if (!item) throw new Error(`Menu item not found for key ${key}`);
    item.addEventListener('click', event => {
      window.__filesDomClicks.push({
        type: event.type,
        targetTag: event.target?.tagName ?? null,
        currentTargetTag: event.currentTarget?.tagName ?? null,
        isTrusted: event.isTrusted,
        defaultPrevented: event.defaultPrevented
      });
    }, true);

    const veiSymbol = Object.getOwnPropertySymbols(item).find(symbol => symbol.description === '_vei');
    const invokers = (veiSymbol ? item[veiSymbol] : null) ?? item._vei ?? null;
    const clickInvoker = invokers?.onClick ?? null;
    let clickInvokerWrapped = false;
    if (clickInvoker && clickInvoker.value) {
      const originalValue = clickInvoker.value;
      const wrap = handler => (...args) => {
        window.__filesVueClickHandlerCalls.push('onClick');
        return handler(...args);
      };
      clickInvoker.value = Array.isArray(originalValue)
        ? originalValue.map(handler => wrap(handler))
        : wrap(originalValue);
      clickInvokerWrapped = true;
    }

    window.__filesMenuItemProbe = {
      key,
      disabled: item.disabled,
      tagName: item.tagName,
      clickInvokerFound: Boolean(clickInvoker),
      clickInvokerWrapped,
      invokerKeys: invokers ? Object.keys(invokers) : [],
      componentName: instance.type?.name ?? instance.type?.__name ?? 'anonymous',
      parentListenerType: typeof originalSelect,
      rootContainsItem: el.contains(item),
      rootRefIsMenuRoot: rootRefElement === el,
      rootRefTag: rootRefElement?.tagName ?? null,
      rootRefContainsItem: Boolean(rootRefElement?.contains?.(item)),
      rootRefOuterHTML: rootRefElement?.outerHTML?.slice(0, 240) ?? null,
      itemConnected: item.isConnected,
      itemRect: (() => { const r = item.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })(),
      pointerEvents: getComputedStyle(item).pointerEvents
    };
  }, actionKey);
}

async function readMenuDiagnostics(page) {
  return page.evaluate(() => {
    const root = document.querySelector('[data-testid="files-list-view-root"]');
    const chain = [];
    let instance = root?.__vueParentComponent ?? null;
    while (instance && chain.length < 8) {
      chain.push({
        name: instance.type?.name ?? instance.type?.__name ?? 'anonymous',
        deleteDialogOpen: instance.setupState?.deleteDialogOpen ?? null,
        pendingDelete: instance.setupState?.pendingDelete?.original_name ?? null
      });
      instance = instance.parent;
    }
    return {
      menuEvents: window.__filesMenuEvents ?? [],
      menuEmits: window.__filesMenuEmits ?? [],
      domClicks: window.__filesDomClicks ?? [],
      vueClickHandlerCalls: window.__filesVueClickHandlerCalls ?? [],
      menuItemProbe: window.__filesMenuItemProbe ?? null,
      pointerEvents: window.__filesPointerEvents ?? [],
      menuOpen: document.querySelector('[data-testid="dropdown-menu-root"]')?.getAttribute('data-open') ?? null,
      componentChain: chain
    };
  });
}

function visibleFileLink(page, name) {
  return page.locator('.files-list-view__name-link:visible').filter({ hasText: name }).first();
}

function visibleRowMenu(page, fileName) {
  const row = page.getByRole('row').filter({ hasText: fileName }).filter({ visible: true }).first();
  return row.getByTestId('dropdown-menu-root');
}

async function mountFiles(page, query = '') {
  const requests = [];
  const state = {
    files: [...seedFiles], trash: [], uploads: [], downloads: [], networkDownloads: [],
    listQueries: [], trashQueries: [], restores: 0, deletes: 0,
  };
  page.on('request', request => {
    if (new URL(request.url()).pathname.endsWith('/download')) state.networkDownloads.push(request.url());
  });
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
      const uploaded = { ...seedFiles[0], id: 900, original_name: 'ui-upload.txt', name: 'ui-upload', extension: 'txt', mime_type: 'text/plain', size: 19, status: 'published' };
      state.uploads.push({ method: request.method(), contentType: request.headers()['content-type'] });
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
      const pageNumber = Number(queryValues.page ?? 1);
      return json(filtered.slice((pageNumber - 1) * 20, pageNumber * 20), 200, {
        current_page: pageNumber, per_page: 20,
        total: filtered.length, last_page: Math.max(1, Math.ceil(filtered.length / 20))
      });
    }
    if (/^\/api\/files\/\d+$/.test(path) && request.method() === 'PUT') {
      const id = Number(path.split('/').at(-1));
      const payload = request.postDataJSON();
      const updated = { ...state.files.find(file => file.id === id), ...payload, updated_at: '2026-12-30T08:00:00Z' };
      state.files = state.files.map(file => file.id === id ? updated : file);
      return json(updated);
    }
    if (/^\/api\/files\/\d+$/.test(path) && request.method() === 'DELETE') {
      const id = Number(path.split('/').at(-1));
      const found = state.files.find(file => file.id === id);
      if (found) state.trash.push(found);
      state.files = state.files.filter(file => file.id !== id);
      state.deletes += 1;
      return json({ deleted: true });
    }
    if (/^\/api\/files\/\d+\/restore$/.test(path) && request.method() === 'POST') {
      const id = Number(path.split('/')[3]);
      const found = state.trash.find(file => file.id === id);
      if (found) state.files.push(found);
      state.trash = state.trash.filter(file => file.id !== id);
      state.restores += 1;
      return json({ restored: true });
    }
    return json([]);
  });
  await page.goto(new URL('/tests/fixtures/files-workspace-ui-browser.html' + query, appUrl).toString());
  await expect(page.getByTestId('files-list-view-root')).toBeVisible();
  await expect(visibleFileLink(page, 'annual-report-am.pdf')).toBeVisible();
  return { state, requests };
}

test.describe('ARNA Files real UI browser acceptance', () => {
  test('renders Amharic UI, searches, filters, sorts and paginates tenant file rows', async ({ page }) => {
    const { state, requests } = await mountFiles(page);
    await expect(page.getByRole('heading', { name: 'ሰነዶች' })).toBeVisible();
    await expect(visibleFileLink(page, 'የስብሰባ-ቃለጉባኤ.pdf')).toBeVisible();

    await page.getByTestId('files-list-view-pagination').getByRole('button').last().click();
    await expect.poll(() => state.listQueries.at(-1)?.page).toBe('2');
    await expect(visibleFileLink(page, 'page-two-file.pdf')).toBeVisible();

    await page.getByRole('searchbox').fill('annual-report');
    await expect.poll(() => state.listQueries.at(-1)?.search).toBe('annual-report');
    await expect(visibleFileLink(page, 'annual-report-am.pdf')).toBeVisible();
    await expect(visibleFileLink(page, 'የስብሰባ-ቃለጉባኤ.pdf')).toHaveCount(0);

    await page.getByRole('combobox', { name: 'የፋይል ዓይነት' }).selectOption('pdf');
    await expect.poll(() => state.listQueries.at(-1)?.extension).toBe('pdf');
    await page.getByRole('combobox', { name: 'ደርድር በ' }).selectOption('original_name');
    await expect.poll(() => state.listQueries.at(-1)?.order_by).toBe('original_name');
    await page.getByRole('combobox', { name: 'የሁኔታ ማጣሪያ' }).selectOption('deleted');
    await expect.poll(() => state.trashQueries.length).toBeGreaterThan(0);
    expect(requests.some(item => item.path === '/api/files/storage')).toBe(true);
  });

  test('uploads through the real uploader, follows the detail route and downloads from the row menu', async ({ page }) => {
    const { state, requests } = await mountFiles(page, '?locale=en');
    await expect(page.getByRole('heading', { name: 'Files' })).toBeVisible();

    await page.getByTestId('files-list-view-upload').click();
    await expect(page.getByText('Upload file')).toBeVisible();
    await page.getByTestId('files-list-view-upload-uploader').locator('input[type="file"]').setInputFiles({
      name: 'ui-upload.txt', mimeType: 'text/plain', buffer: Buffer.from('ARNA UI upload fixture')
    });
    await expect.poll(() => state.uploads.length).toBe(1);
    await expect(visibleFileLink(page, 'ui-upload.txt')).toBeVisible();

    await visibleFileLink(page, 'annual-report-am.pdf').click();
    await expect(page.getByTestId('files-detail-route-stub')).toBeVisible();
    await page.evaluate(() => window.__filesBrowserHarness.router.push('/files'));
    await expect(page.getByTestId('files-list-view-root')).toBeVisible();

    const annualMenu = visibleRowMenu(page, 'annual-report-am.pdf');
    await annualMenu.getByRole('button', { name: 'Row actions' }).click();
    await expect(annualMenu).toHaveAttribute('data-open', 'true');
    const downloadAction = annualMenu.getByRole('menuitem', { name: 'Download' });
    await expect(downloadAction).toBeVisible();
    await instrumentMenuSelection(annualMenu, 'download');
    const downloadEvent = page.waitForEvent('download');
    await downloadAction.click();
    const menuDiagnostics = await readMenuDiagnostics(page);
    console.log('[Files UI diagnostic] download menu events:', JSON.stringify(menuDiagnostics));
    expect(menuDiagnostics.menuEmits).toContainEqual({ event: 'select', args: ['download'] });
    expect(menuDiagnostics.menuEvents).toContainEqual({ event: 'select', args: ['download'] });
    const downloaded = await downloadEvent;
    expect(downloaded.suggestedFilename()).toBe('annual-report-am.pdf');
    await expect.poll(() => state.downloads.length).toBe(1);
    expect(state.downloads[0]).toContain('/api/files/701/download');
  });

  test('moves a file to recycle bin and restores it through permission-gated row actions', async ({ page }) => {
    const { state } = await mountFiles(page, '?locale=en');
    const annualMenu = visibleRowMenu(page, 'annual-report-am.pdf');
    await annualMenu.getByRole('button', { name: 'Row actions' }).click();
    await expect(annualMenu).toHaveAttribute('data-open', 'true');
    const deleteAction = annualMenu.getByRole('menuitem', { name: 'Delete' });
    await expect(deleteAction).toBeVisible();
    await instrumentMenuSelection(annualMenu, 'delete');
    await deleteAction.click();
    const menuDiagnostics = await readMenuDiagnostics(page);
    const actionState = await page.getByTestId('files-list-view-root').evaluate(el => el.__vueParentComponent?.setupState?.deleteDialogOpen ?? null);
    console.log('[Files UI diagnostic] delete menu events/state:', JSON.stringify({ menuDiagnostics, actionState }));
    expect(menuDiagnostics.menuEmits).toContainEqual({ event: 'select', args: ['delete'] });
    expect(menuDiagnostics.menuEvents).toContainEqual({ event: 'select', args: ['delete'] });
    expect(actionState).toBe(true);
    const dialog = page.getByTestId('files-list-view-delete-dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByTestId('confirm-delete-dialog-input').locator('input').fill('annual-report-am.pdf');
    await dialog.getByTestId('confirm-delete-dialog-confirm').click();
    await expect.poll(() => state.deletes).toBe(1);

    await page.getByRole('combobox', { name: 'Status filter' }).selectOption('deleted');
    await expect.poll(() => state.trashQueries.length).toBeGreaterThan(0);
    await expect(page.getByText('annual-report-am.pdf').filter({ visible: true }).first()).toBeVisible();
    const restoreMenu = visibleRowMenu(page, 'annual-report-am.pdf');
    await restoreMenu.getByRole('button', { name: 'Row actions' }).click();
    await expect(restoreMenu).toHaveAttribute('data-open', 'true');
    await expect(restoreMenu.locator('[data-key="restore"]')).toBeVisible();
    await restoreMenu.locator('[data-key="restore"]').click();
    await expect.poll(() => state.restores).toBe(1);
    expect(state.files.some(file => file.id === 701)).toBe(true);
    expect(state.trash.some(file => file.id === 701)).toBe(false);
  });

  test('hides upload and privileged row actions for a read-only principal', async ({ page }) => {
    await mountFiles(page, '?locale=en&read-only');
    await expect(page.getByTestId('files-list-view-upload')).toHaveCount(0);
    const menu = visibleRowMenu(page, 'annual-report-am.pdf');
    await menu.getByRole('button', { name: 'Row actions' }).click();
    await expect(menu).toHaveAttribute('data-open', 'true');
    await expect(menu.getByRole('menuitem', { name: 'Download' })).toHaveCount(0);
    await expect(menu.getByRole('menuitem', { name: 'Delete' })).toHaveCount(0);
    await expect(menu.getByRole('menuitem', { name: 'View' })).toBeVisible();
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
