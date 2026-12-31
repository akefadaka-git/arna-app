import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const baseUrl = process.env.PROXY_AUTHORIZATION_PORTAL_APP_URL ?? 'http://127.0.0.1:4187/';
const shareholder = {
  id: 42, tenant_id: 9001, shareholder_type: 'individual',
  full_name: 'Portal Principal Shareholder', name: 'Portal Principal Shareholder',
  display_name: 'Portal Principal Shareholder', shareholder_number: 'SH-0042',
  is_active: true, user_id: 9001, representative_user_id: null,
};
const meeting = {
  id: 301, tenant_id: 9001, governance_body_id: 1, meeting_code: 'GA-301',
  title_am: 'ዓመታዊ ጠቅላላ ጉባኤ', title_en: 'Annual General Assembly',
  meeting_kind: 'general_assembly', starts_at: '2026-12-30T06:00:00Z',
  ends_at: '2026-12-30T08:00:00Z', status: 'scheduled', version: 1,
  actual_started_at: null, actual_ended_at: null, adjourned_at: null,
  cancelled_at: null, cancelled_by: null, cancellation_reason: null,
};

function authorization(overrides = {}) {
  return {
    id: 700, tenant_id: 9001, shareholder_id: 42,
    representative_user_id: null, representative_shareholder_id: null,
    representative_name_am: 'የሙከራ ተወካይ', representative_name_en: 'Test Representative',
    representative_contact: null, reference_code: 'PX-OWN-700',
    authority_scope: 'general', appointment_scope_type: 'meeting',
    appointment_scope_id: 301, permitted_activities: ['attend_meeting'],
    restrictions: null, effective_from: '2026-12-31', effective_until: null,
    submitted_at: null, status: 'draft',
    identity_verification_status: 'pending', document_verification_status: 'pending',
    decision_reason: null, documents: [], events: [], entitlement_claims: [],
    ...overrides,
  };
}

async function installPortalApi(page, options = {}) {
  const browserErrors = [];
  page.on('pageerror', (error) => browserErrors.push(error?.stack || String(error)));
  page.on('console', (message) => {
    if (message.type() === 'error') browserErrors.push(message.text());
  });
  page.on('response', (response) => {
    if (response.status() >= 400) browserErrors.push(`HTTP ${response.status()} ${response.url()}`);
  });
  page.on('requestfailed', (request) => {
    browserErrors.push(`Request failed ${request.url()}: ${request.failure()?.errorText ?? 'unknown'}`);
  });
  const calls = { mine: 0, adminList: 0, create: [], detail: [] };
  let rows = options.rows ?? [];
  let created = null;

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const method = request.method();
    const path = new URL(request.url()).pathname;

    // The broad Playwright glob also matches Vite modules such as
    // /src/core/api/client.ts. Only mock actual API endpoint paths.
    if (!path.startsWith('/api/')) return route.continue();

    if (path === '/api/notifications/unread-count' && method === 'GET') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ unread_count: 0 }) });
    }

    if (path === '/api/shareholders/me' && method === 'GET') {
      return route.fulfill({ status: 200, contentType: 'application/json',
        body: JSON.stringify({ success: true, data: { linked: true, shareholder } }) });
    }
    if (path === '/api/shareholders/42' && method === 'GET') {
      return route.fulfill({ status: 200, contentType: 'application/json',
        body: JSON.stringify({ success: true, data: shareholder }) });
    }
    if (path === '/api/governance/meetings' && method === 'GET') {
      return route.fulfill({ status: 200, contentType: 'application/json',
        body: JSON.stringify({ success: true, data: [meeting] }) });
    }
    if (path === '/api/governance/proxy-authorizations/mine' && method === 'GET') {
      calls.mine += 1;
      if (options.denyMine) {
        return route.fulfill({ status: 403, contentType: 'application/json',
          body: JSON.stringify({ success: false, error: { code: 'FORBIDDEN', message: 'Forbidden', request_id: 'qa-denied', timestamp: '2026-12-31T00:00:00Z' } }) });
      }
      return route.fulfill({ status: 200, contentType: 'application/json',
        body: JSON.stringify({ success: true, data: rows }) });
    }
    if (path === '/api/governance/proxy-authorizations' && method === 'GET') {
      calls.adminList += 1;
      return route.fulfill({ status: 403, contentType: 'application/json',
        body: JSON.stringify({ success: false, error: { code: 'FORBIDDEN', message: 'Administrative register is not available to this principal.', request_id: 'qa-admin-denied', timestamp: '2026-12-31T00:00:00Z' } }) });
    }
    if (path === '/api/governance/proxy-authorizations' && method === 'POST') {
      const payload = request.postDataJSON();
      calls.create.push(payload);
      if (options.denyCreate) {
        return route.fulfill({ status: 403, contentType: 'application/json',
          body: JSON.stringify({ success: false, error: { code: 'FORBIDDEN', message: 'Proxy creation is not permitted.', request_id: 'qa-write-denied', timestamp: '2026-12-31T00:00:00Z' } }) });
      }
      created = authorization({ ...payload, id: 701, reference_code: 'PX-OWN-701' });
      rows = [created];
      return route.fulfill({ status: 201, contentType: 'application/json',
        body: JSON.stringify({ success: true, data: created }) });
    }
    if (path === '/api/governance/proxy-authorizations/701' && method === 'GET') {
      calls.detail.push(701);
      if (!created) return route.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
      return route.fulfill({ status: 200, contentType: 'application/json',
        body: JSON.stringify({ success: true, data: created }) });
    }
    if (/^\/api\/governance\/proxy-authorizations\/\d+$/.test(path) && method === 'GET') {
      const id = Number(path.split('/').at(-1));
      calls.detail.push(id);
      const row = rows.find((item) => item.id === id);
      if (!row) return route.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
      return route.fulfill({ status: 200, contentType: 'application/json',
        body: JSON.stringify({ success: true, data: row }) });
    }
    return route.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
  });

  await page.goto(new URL('/tests/fixtures/proxy-authorizations-portal-browser.html', baseUrl).toString());
  const diagnostics = await page.evaluate((browserErrors) => ({
    errors: window.__proxyAuthorizationsPortalErrors ?? [],
    browserErrors,
    route: window.__proxyAuthorizationsPortalHarness?.router.currentRoute.value.fullPath ?? null,
    matched: window.__proxyAuthorizationsPortalHarness?.router.currentRoute.value.matched.map((record) => record.path) ?? [],
    routes: window.__proxyAuthorizationsPortalHarness?.router.getRoutes().map((record) => record.path) ?? [],
    historyLocation: window.__proxyAuthorizationsPortalHarness?.history.location ?? null,
    navigation: window.__proxyAuthorizationsPortalHarness?.navigation ?? [],
    root: document.querySelector('#proxy-authorizations-portal-test-root')?.innerHTML.slice(0, 1800) ?? null,
  }), browserErrors);
  await expect(
    page.locator('.portal-proxies'),
    `Portal render diagnostics: ${JSON.stringify(diagnostics)}`,
  ).toBeVisible();
  return calls;
}

test.describe('ARNA shareholder-owned proxy authorization portal', () => {
  test('reads only the authenticated shareholder collection and does not call the administrative register', async ({ page }) => {
    const own = authorization();
    const calls = await installPortalApi(page, { rows: [own] });

    await expect(page.getByRole('heading', { name: /My proxy dashboard/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /PX-OWN-700/ })).toBeVisible();
    await page.getByRole('button', { name: /PX-OWN-700/ }).click();
    await expect(page.getByRole('heading', { name: 'PX-OWN-700' })).toBeVisible();
    await expect.poll(() => calls.detail).toEqual([700]);
    expect(calls.mine).toBeGreaterThan(0);
    expect(calls.adminList).toBe(0);
    expect(calls.detail).toEqual([700]);

    const axe = await new AxeBuilder({ page }).include('.portal-proxies').analyze();
    expect(axe.violations).toEqual([]);
  });

  test('creates a draft only for the server-resolved shareholder identity', async ({ page }) => {
    const calls = await installPortalApi(page);
    await page.getByLabel('የተወካዩ ዓይነት').selectOption('non_shareholder');
    await page.getByLabel('የተወካዩ ሙሉ ስም (አማርኛ)').fill('አዲስ ተወካይ');
    await page.locator('form.form-grid select:has(option[value="301"])').selectOption('301');
    await page.getByLabel('ውክልናው የሚጀምርበት ቀን').fill('2026-12-31');
    await page.getByRole('button', { name: /ረቂቅ ፍጠር/ }).click();

    await expect(page.getByText(/Draft PX-OWN-701 created/)).toBeVisible();
    expect(calls.create).toHaveLength(1);
    expect(calls.create[0].shareholder_id).toBe(42);
    expect(calls.create[0].effective_from).toBe('2026-12-31');
    expect(calls.create[0].appointment_scope_id).toBe(301);
    expect(calls.create[0].permitted_activities).toEqual(['attend_meeting']);
    expect(calls.adminList).toBe(0);
    await expect(page.getByRole('heading', { name: 'PX-OWN-701' })).toBeVisible();
  });

  test('renders a denied own-only read as an error and never falls back to the administrative list', async ({ page }) => {
    const calls = await installPortalApi(page, { denyMine: true });
    await expect(page.getByRole('alert')).toContainText(/Could not load proxy authorizations|Forbidden/);
    expect(calls.mine).toBe(1);
    expect(calls.adminList).toBe(0);
  });

  test('keeps a denied own-only write denied without retrying through an administrative endpoint', async ({ page }) => {
    const calls = await installPortalApi(page, { denyCreate: true });
    await page.getByLabel('የተወካዩ ዓይነት').selectOption('non_shareholder');
    await page.getByLabel('የተወካዩ ሙሉ ስም (አማርኛ)').fill('የተከለከለ ተወካይ');
    await page.locator('form.form-grid select:has(option[value="301"])').selectOption('301');
    await page.getByLabel('ውክልናው የሚጀምርበት ቀን').fill('2026-12-31');
    await page.getByRole('button', { name: /ረቂቅ ፍጠር/ }).click();

    await expect(page.getByRole('alert')).toContainText(/Proxy creation is not permitted|Forbidden/);
    expect(calls.create).toHaveLength(1);
    expect(calls.create[0].shareholder_id).toBe(42);
    expect(calls.adminList).toBe(0);
  });
});
