import { expect, test } from '@playwright/test';

const baseUrl = process.env.PEOPLE_WORKSPACE_APP_URL ?? 'http://127.0.0.1:4184/';

const people = [
  { public_id: '00000000-0000-4000-8000-000000000011', first_name_am: 'አዳ', father_name_am: 'አበበ', grandfather_name_am: null, first_name_en: 'Ada', father_name_en: 'Abebe', grandfather_name_en: null, status: 'active', created_at: '2026-12-01T08:00:00Z', updated_at: '2026-12-01T08:00:00Z' },
  { public_id: '00000000-0000-4000-8000-000000000012', first_name_am: 'በቀለ', father_name_am: 'ገብረ', grandfather_name_am: null, first_name_en: 'Bekele', father_name_en: 'Ghebre', grandfather_name_en: null, status: 'active', created_at: '2026-12-02T08:00:00Z', updated_at: '2026-12-02T08:00:00Z' },
];

async function installPeopleApi(page) {
  const captured = { list: [], create: null, paths: [] };
  let records = [...people];
  await page.route('**/api/people**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname.endsWith('/people')) captured.paths.push({ method: request.method(), pathname: url.pathname });
    if (url.pathname.endsWith('/people') && request.method() === 'GET') {
      captured.list.push(Object.fromEntries(url.searchParams.entries()));
      return route.fulfill({
        status: 200, contentType: 'application/json',
        body: JSON.stringify({ success: true, data: records, meta: { current_page: 1, per_page: 25, total: records.length, last_page: 1 } }),
      });
    }
    if (url.pathname.endsWith('/people') && request.method() === 'POST') {
      captured.create = request.postDataJSON();
      const created = { public_id: '00000000-0000-4000-8000-000000000013', ...captured.create, status: 'active', created_at: '2026-12-30T06:00:00Z', updated_at: '2026-12-30T06:00:00Z' };
      records = [...records, created];
      return route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ success: true, data: created }) });
    }
    return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ success: false }) });
  });
  return captured;
}

async function mountPeople(page, query = '') {
  page.on('pageerror', error => console.error('[People browser pageerror]', error.stack ?? error.message));
  page.on('console', message => { if (message.type() === 'error') console.error('[People browser console]', message.text()); });
  await page.goto(new URL('/tests/fixtures/people-workspace-browser.html' + query, baseUrl).toString());
  await expect(page.locator('.people-page')).toBeVisible();
  await expect(page.locator('.people-page__person').first()).toBeVisible();
}

test.describe('ARNA People directory browser acceptance', () => {
  test('renders bilingual person identity, filters only the loaded page and follows the profile route', async ({ page }) => {
    const captured = await installPeopleApi(page);
    await mountPeople(page);
    await expect(page.getByRole('heading', { name: 'People directory' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Ada Abebe' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Bekele Ghebre' })).toBeVisible();
    await page.getByRole('searchbox').fill('Bekele');
    await expect(page.getByRole('heading', { name: 'Bekele Ghebre' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Ada Abebe' })).toHaveCount(0);
    await page.getByRole('button', { name: 'View details' }).click();
    await expect.poll(() => page.evaluate(() => window.__peopleBrowserHarness.router.currentRoute.value.name)).toBe('people-profile');
    await expect(page.getByTestId('people-profile-stub')).toBeVisible();
    expect(captured.list[0]).toEqual({ page: '1', per_page: '25' });
    expect(captured.paths.some(item => item.pathname === '/api/people')).toBe(true);
  });

  test('hides person creation without people.manage', async ({ page }) => {
    await installPeopleApi(page);
    await mountPeople(page, '?read-only');
    await expect(page.getByRole('button', { name: 'Register person' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Save' })).toHaveCount(0);
  });

  test('creates a person through the tenant API and navigates to the returned public identity', async ({ page }) => {
    const captured = await installPeopleApi(page);
    await mountPeople(page);
    await page.getByRole('button', { name: 'Register person' }).click();
    await page.locator('input[name="first_name_en"]').fill('Marta');
    await page.locator('input[name="father_name_en"]').fill('Desta');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByTestId('people-profile-stub')).toBeVisible();
    expect(captured.create).toMatchObject({ first_name_en: 'Marta', father_name_en: 'Desta' });
  });
});
