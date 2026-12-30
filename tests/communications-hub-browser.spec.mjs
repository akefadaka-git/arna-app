import { expect, test } from '@playwright/test';

const baseUrl = process.env.COMMUNICATIONS_WORKSPACE_APP_URL ?? 'http://127.0.0.1:4184/';

const initialNotifications = [
  { id: 'notification-1', event_key: 'people.created', title: { am: 'አዲስ መዝገብ', en: 'New person record' }, body: { am: 'የሰው መዝገብ ተፈጥሯል።', en: 'A person record was created.' }, category: 'people', priority: 'normal', is_read: false, created_at: '2026-12-30T06:00:00Z', action: null },
  { id: 'notification-2', event_key: 'announcement.published', title: { am: 'አዲስ ማስታወቂያ', en: 'New announcement' }, body: { am: 'ማስታወቂያ ታትሟል።', en: 'An announcement was published.' }, category: 'announcements', priority: 'high', is_read: false, created_at: '2026-12-30T05:00:00Z', action: null },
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
  await page.goto(new URL('/tests/fixtures/communications-workspace-browser.html', baseUrl).toString());
  await expect(page.locator('.hub')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Notification inbox' })).toBeVisible();
}

test.describe('ARNA Communications browser acceptance', () => {
  test('loads tenant notifications, marks one read, then marks all read with server-confirmed counts', async ({ page }) => {
    const captured = await installNotificationsApi(page);
    await mountCommunications(page);
    await expect(page.getByText('New person record')).toBeVisible();
    await expect(page.locator('.count strong')).toHaveText('1');
    await page.getByRole('button', { name: 'Mark read' }).click();
    await expect(page.locator('.count strong')).toHaveText('1');
    await expect(page.getByRole('button', { name: 'Mark all read' })).toBeEnabled();
    await page.getByRole('button', { name: 'Mark all read' }).click();
    await expect(page.locator('.count strong')).toHaveText('0');
    expect(captured.read).toEqual(['notification-1']);
    expect(captured.readAll).toBe(1);
    await page.getByRole('button', { name: 'Refresh' }).click();
    await expect.poll(() => captured.list).toBe(2);
  });

  test('opens the official announcements workflow from Communications', async ({ page }) => {
    await installNotificationsApi(page);
    await page.route('**/api/announcements**', async (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: { items: [], pagination: { page: 1, per_page: 20, total: 0 } } }) }));
    await mountCommunications(page);
    await page.getByRole('button', { name: 'Official announcements' }).click();
    await expect(page.locator('.communication-page')).toBeVisible();
    await expect(page.getByRole('heading', { name: /Announcements/ })).toBeVisible();
    await expect(page.getByText(/No announcements yet/)).toBeVisible();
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
