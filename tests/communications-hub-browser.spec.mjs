import { expect, test } from '@playwright/test';

const baseUrl = process.env.COMMUNICATIONS_WORKSPACE_APP_URL ?? 'http://127.0.0.1:4184/';

const initialNotifications = [
  { id: '00000000-0000-4000-8000-000000000101', event_key: 'people.created', title: { am: 'አዲስ መዝገብ', en: 'New person record' }, body: { am: 'የሰው መዝገብ ተፈጥሯል።', en: 'A person record was created.' }, category: 'people', priority: 'normal', is_read: false, created_at: '2026-12-30T06:00:00Z', action: null },
  { id: '00000000-0000-4000-8000-000000000102', event_key: 'announcement.published', title: { am: 'አዲስ ማስታወቂያ', en: 'New announcement' }, body: { am: 'ማስታወቂያ ታትሟል።', en: 'An announcement was published.' }, category: 'announcements', priority: 'high', is_read: false, created_at: '2026-12-30T05:00:00Z', action: null },
];

async function installNotificationsApi(page) {
  const captured = { list: 0, read: [], readAll: 0 };
  let records = initialNotifications.map(item => ({ ...item }));
  await page.route('**/api/notifications**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    const respond = (status, data) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify({ success: true, data }) });
    if (request.method() === 'GET' && path.endsWith('/api/notifications/unread-count')) {
      return respond(200, { unread_count: records.filter(item => !item.is_read).length });
    }
    if (request.method() === 'GET' && path.endsWith('/api/notifications')) {
      captured.list += 1;
      return respond(200, { items: records, pagination: { page: 1, per_page: 20, total: records.length }, unread_count: records.filter(item => !item.is_read).length });
    }
    if (request.method() === 'POST' && path.endsWith('/api/notifications/read-all')) {
      captured.readAll += 1;
      records = records.map(item => ({ ...item, is_read: true }));
      return respond(200, { updated: records.length, unread_count: 0 });
    }
    const readMatch = path.match(/\/api\/notifications\/([^/]+)\/read$/);
    if (request.method() === 'POST' && readMatch) {
      captured.read.push(readMatch[1]);
      records = records.map(item => item.id === readMatch[1] ? { ...item, is_read: true } : item);
      return respond(200, { id: readMatch[1], is_read: true, unread_count: records.filter(item => !item.is_read).length });
    }
    return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ success: false }) });
  });
  return captured;
}

async function mountCommunications(page) {
  page.on('pageerror', error => console.error('[Communications browser pageerror]', error.stack ?? error.message));
  page.on('console', message => { if (message.type() === 'error') console.error('[Communications browser console]', message.text()); });
  await page.goto(new URL('/tests/fixtures/communications-workspace-browser.html', baseUrl).toString());
  await expect(page.locator('.hub')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Notification inbox' })).toBeVisible();
}

test.describe('ARNA Communications browser acceptance', () => {
  test('loads tenant notifications, marks one read, then marks all read with server-confirmed counts', async ({ page }) => {
    const captured = await installNotificationsApi(page);
    await mountCommunications(page);
    await expect(page.getByText('New person record')).toBeVisible();
    await expect(page.locator('.count strong')).toHaveText('2');
    await page.getByRole('button', { name: 'Mark read' }).click();
    await expect(page.locator('.count strong')).toHaveText('1');
    await expect(page.getByRole('button', { name: 'Mark all read' })).toBeEnabled();
    await page.getByRole('button', { name: 'Mark all read' }).click();
    await expect(page.locator('.count strong')).toHaveText('0');
    expect(captured.read).toEqual(['00000000-0000-4000-8000-000000000101']);
    expect(captured.readAll).toBe(1);
    await page.getByRole('button', { name: 'Refresh' }).click();
    await expect.poll(() => captured.list).toBe(2);
  });

  test('opens the official announcements workflow from Communications', async ({ page }) => {
    await installNotificationsApi(page);
    await page.route('**/api/announcements**', async (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: { items: [], pagination: { page: 1, per_page: 20, total: 0 } } }) }));
    await mountCommunications(page);
    await page.getByRole('button', { name: /Official announcements/ }).click();
    await expect(page.locator('.communication-page')).toBeVisible();
    await expect(page.getByRole('heading', { name: /Announcements/ })).toBeVisible();
    await expect(page.getByText(/No announcements yet/)).toBeVisible();
  });

  test('gates announcement creation for read-only users and exercises create/submit/approve/publish lifecycle', async ({ page }) => {
    await installNotificationsApi(page);
    const captured = [];
    let items = [];
    await page.route('**/api/announcements**', async (route) => {
      const request = route.request();
      const path = new URL(request.url()).pathname;
      const respond = (status, data) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify({ success: true, data }) });
      if (request.method() === 'GET' && path.endsWith('/api/announcements')) {
        return respond(200, { items, pagination: { page: 1, per_page: 20, total: items.length } });
      }
      if (request.method() === 'POST' && path.endsWith('/api/announcements')) {
        captured.push({ action: 'create', payload: request.postDataJSON() });
        items = [{ id: '00000000-0000-4000-8000-000000000201', reference: 'ANN-001', title: { am: 'የሙከራ ማስታወቂያ', en: 'Browser announcement' }, content: 'Controlled browser fixture content', priority: 'normal', status: 'draft', requires_acknowledgement: false, created_at: '2026-12-30T06:00:00Z' }];
        return respond(201, { id: items[0].id, status: 'draft' });
      }
      const transition = path.match(/\/api\/announcements\/([^/]+)\/(submit|approve|publish)$/);
      if (request.method() === 'POST' && transition) {
        captured.push({ action: transition[2], id: transition[1] });
        const next = { submit: 'pending_approval', approve: 'approved', publish: 'published' }[transition[2]];
        items = items.map(item => ({ ...item, status: next }));
        return respond(200, { id: transition[1], status: next });
      }
      return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ success: false }) });
    });

    await page.goto(new URL('/tests/fixtures/communications-workspace-browser.html?read-only', baseUrl).toString());
    await expect(page.locator('.hub')).toBeVisible();
    await page.getByRole('button', { name: /Official announcements/ }).click();
    await expect(page.locator('.communication-page')).toBeVisible();
    await expect(page.getByRole('button', { name: /አዲስ ማስታወቂያ/ })).toHaveCount(0);

    await page.goto(new URL('/tests/fixtures/communications-workspace-browser.html', baseUrl).toString());
    await expect(page.locator('.hub')).toBeVisible();
    await page.getByRole('button', { name: /Official announcements/ }).click();
    await expect(page.locator('.communication-page')).toBeVisible();
    await page.getByRole('button', { name: /አዲስ ማስታወቂያ/ }).click();
    await page.getByLabel('Title · English').fill('Browser announcement');
    await page.getByLabel(/Announcement body/).fill('Controlled browser fixture content');
    await page.getByLabel(/comma-separated user IDs/).fill('12, 18');
    await page.getByRole('button', { name: 'Save draft' }).click();
    await expect(page.getByRole('heading', { name: 'Browser announcement' })).toBeVisible();
    await page.getByRole('button', { name: 'Submit for approval' }).click();
    await page.getByRole('button', { name: 'Approve' }).click();
    await page.getByRole('button', { name: 'Publish internally' }).click();
    await expect(page.getByText(/Published/)).toBeVisible();
    expect(captured.map(item => item.action)).toEqual(['create', 'submit', 'approve', 'publish']);
    expect(captured[0].payload.recipient_ids).toEqual([12, 18]);
  });

  test('shows the empty state when the tenant notification inbox is empty', async ({ page }) => {
    await page.route('**/api/notifications**', async (route) => {
      if (route.request().method() === 'GET' && new URL(route.request().url()).pathname.endsWith('/api/notifications')) {
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: { items: [], pagination: { page: 1, per_page: 20, total: 0 }, unread_count: 0 } }) });
      }
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: { unread_count: 0 } }) });
    });
    await mountCommunications(page);
    await expect(page.getByText('Your inbox is clear.')).toBeVisible();
  });
});
