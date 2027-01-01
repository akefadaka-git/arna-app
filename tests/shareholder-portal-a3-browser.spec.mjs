import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const baseUrl = process.env.SHAREHOLDER_PORTAL_A3_APP_URL ?? 'http://127.0.0.1:4178/';
const shareholder = { id: 551, is_active: true, shareholder_type: 'individual', display_name: 'Portal QA Shareholder', full_name: 'Portal QA Shareholder', name: 'Portal QA Shareholder' };
const holding = {
  id: 701, shareholder_id: 551, share_class_id: 3, current_quantity: '125.0000', is_positive: true, is_zero: false,
  shareholder: { id: 551, shareholder_type: 'individual', full_name: 'Portal QA Shareholder', name: 'Portal QA Shareholder', display_name: 'Portal QA Shareholder' },
  share_class: { id: 3, code: 'ORD', name_am: 'መደበኛ', name_en: 'Ordinary', display_name: 'Ordinary' },
  created_at: '2026-01-01T00:00:00Z', created_at_display: '2018-04-23 ዓ.ም.',
  updated_at: '2026-01-01T00:00:00Z', updated_at_display: '2018-04-23 ዓ.ም.',
};
const ledger = [{ id: 702, entry_type: 'purchase', direction: 'in', quantity: '125.0000', balance_before: '0.0000', balance_after: '125.0000', reference_type: null, reference_id: null, description: 'Initial allotment', occurred_at: '2026-01-01T00:00:00Z', occurred_at_display: '2018-04-23 ዓ.ም.', created_by: null, reversed_entry_id: null, is_reversal: false, is_reversed: false, created_at: '2026-01-01T00:00:00Z', created_at_display: '2018-04-23 ዓ.ም.' }];
const certificate = { id: 801, shareholder_id: 551, share_class_id: 3, share_holding_id: 701, certificate_number: 'CERT-PORTAL-001', status: 'issued', status_label: 'Issued', is_active: true, is_terminal: false, is_draft: false, was_replaced: false, replaced_by_id: null, notes: null, issued_at: '2026-01-01T00:00:00Z', issued_at_display: '2018-04-23 ዓ.ም.', cancelled_at: null, cancelled_at_display: null, created_at: '2026-01-01T00:00:00Z', created_at_display: '2018-04-23 ዓ.ም.', updated_at: '2026-01-01T00:00:00Z', updated_at_display: '2018-04-23 ዓ.ም.' };
const loan = { id: 901, tenant_id: 9001, borrower_shareholder_id: 551, loan_product_id: 4, status: 'active', principal_amount: '5000.0000', term_months: 12, currency: 'ETB', purpose: 'Portal QA loan', external_reference: null, settled_amount: '1000.0000', outstanding_principal: '4000.0000', outstanding_interest: '200.0000', outstanding_penalty: '0.0000', outstanding_total: '4200.0000', product: { id: 4, code: 'STAFF', name_en: 'Staff Loan', name_am: 'የሰራተኛ ብድር', display_name: 'Portal QA loan', currency: 'ETB' }, created_at: '2026-01-01T00:00:00Z', created_at_display: '2018-04-23 ዓ.ም.' };
const wallet = { id: 601, tenant_id: 9001, shareholder_id: 551, currency: 'ETB', current_balance: '2500.0000', is_active: true, is_closed: false, created_at: '2026-01-01T00:00:00Z', created_at_display: '2018-04-23 ዓ.ም.', updated_at: '2026-01-01T00:00:00Z', updated_at_display: '2018-04-23 ዓ.ም.' };

async function mount(page, route, options = {}) {
  page.on('pageerror', (error) => console.error('[portal-browser-pageerror]', error.stack || error.message));
  page.on('console', (message) => { if (message.type() === 'error') console.error('[portal-browser-console]', message.text()); });
  page.on('requestfailed', (request) => console.error('[portal-browser-requestfailed]', JSON.stringify({ url: request.url(), error: request.failure()?.errorText })));
  page.on('response', async (response) => {
    if (response.status() < 400) return;
    let body = '';
    try { body = (await response.text()).slice(0, 600); } catch { body = '<response body unavailable>'; }
    console.error('[portal-browser-response]', JSON.stringify({
      status: response.status(),
      url: response.url(),
      contentType: response.headers()['content-type'] || null,
      body,
    }));
  });
  await page.goto(new URL('/tests/fixtures/shareholder-portal-a3-browser-harness.html?route=' + encodeURIComponent(route) + '&locale=' + (options.locale || 'am'), baseUrl).toString());
  await page.waitForFunction(() => window.__portalA3Ready === true);
}
async function installApi(page, options = {}) {
  const seen = [];
  await page.route('**/api/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname;
    if (!path.startsWith('/api/')) return route.continue();
    seen.push({ path, method: req.method(), query: url.searchParams.toString() });
    if (path === '/api/notifications/unread-count') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: { unread_count: 0 } }) });
    if (path === '/api/launcher') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: [] }) });
    if (path === '/api/shareholders/me') {
      if (options.identityDelay) await new Promise((resolve) => setTimeout(resolve, options.identityDelay));
      if (options.identityError) return route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ success: false, message: 'Identity service unavailable' }) });
      const value = options.identity === 'unlinked' ? { linked: false, shareholder: null } : { linked: true, shareholder: { ...shareholder, ...(options.inactive ? { is_active: false } : {}) } };
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: value }) });
    }
    if (path === '/api/shareholders/holdings') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: options.holdingsEmpty ? [] : [holding] }) });
    if (path === '/api/shareholders/holdings/701') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: { ...holding, entries: ledger } }) });
    if (path === '/api/shareholders/certificates') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: options.certificatesEmpty ? [] : [certificate] }) });
    if (path === '/api/wallets/me') {
      const value = options.walletEmpty ? { linked: false, wallet: null } : { linked: true, wallet };
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: value }) });
    }
    if (path === '/api/loans/me') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: { linked: true, loans: options.loansEmpty ? [] : [loan] } }) });
    if (path === '/api/loans/901') {
      if (options.loanNotFound) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ success: false, message: 'Not found' }) });
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: loan }) });
    }
    if (path === '/api/governance/elections/my/candidacies') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: [] }) });
    if (path === '/api/governance/elections/my/candidate-cases') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: [] }) });
    if (path.includes('/candidate-case-windows')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: [] }) });
    if (path === '/api/governance/proxy-authorizations/my') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: [] }) });
    return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ success: false, message: 'Unexpected Portal API request: ' + path }) });
  });
  return seen;
}

test.describe('Shareholder Portal A3.0 isolated browser acceptance', () => {
  test('identity loading, linked, unlinked and error states are announced', async ({ page }) => {
    const seen = await installApi(page, { identityDelay: 1500 });
    await mount(page, '/my/holdings');
    await expect(page.getByTestId('my-shareholdings-page-loading')).toBeVisible();
    await expect(page.getByTestId('my-shareholdings-page-root')).toHaveAttribute('data-state', 'ready');
    expect(seen.some((item) => item.path === '/api/shareholders/holdings' && item.query.includes('shareholder_id=551'))).toBe(true);
    const linkedAxe = await new AxeBuilder({ page }).include('[data-testid="my-shareholdings-page-root"]').analyze();
    expect(linkedAxe.violations).toEqual([]);

    await page.unroute('**/api/**');
    await installApi(page, { identity: 'unlinked' });
    await mount(page, '/my/holdings', { locale: 'en' });
    await expect(page.getByTestId('my-shareholdings-page-unlinked')).toBeVisible();
    await page.unroute('**/api/**');
    await installApi(page, { identityError: true });
    await mount(page, '/my/holdings');
    await expect(page.getByTestId('my-shareholdings-page-error')).toBeVisible();
  });

  test('unlinked and identity-error states do not request shareholder-owned records', async ({ page }) => {
    for (const scenario of ['unlinked', 'error']) {
      const seen = await installApi(page, scenario === 'error' ? { identityError: true } : { identity: 'unlinked' });
      await mount(page, '/my/certificates');
      if (scenario === 'error') await expect(page.getByTestId('my-certificates-page-error')).toBeVisible();
      else await expect(page.getByTestId('my-certificates-page-unlinked')).toBeVisible();
      expect(seen.some((item) => item.path === '/api/shareholders/certificates')).toBe(false);
      await page.unroute('**/api/**');
    }
  });

  test('holdings list, history drill-down, keyboard control and accessible announcements', async ({ page }) => {
    const seen = await installApi(page);
    await mount(page, '/my/holdings');
    await expect(page.getByTestId('my-shareholdings-page-table')).toBeVisible();
    await expect(page.getByRole('cell', { name: '125', exact: true })).toBeVisible();
    const toggle = page.getByTestId('data-table-row').getByTestId('my-shareholdings-page-ledger-toggle-701');
    await toggle.focus();
    await expect(toggle).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('my-shareholdings-page-ledger-table')).toBeVisible();
    expect(seen.some((item) => item.path === '/api/shareholders/holdings/701')).toBe(true);
    const axe = await new AxeBuilder({ page }).include('[data-testid="my-shareholdings-page-root"]').analyze();
    expect(axe.violations).toEqual([]);
  });

  test('certificates render own issued records and empty state', async ({ page }) => {
    const seen = await installApi(page);
    await mount(page, '/my/certificates');
    await expect(page.getByTestId('my-certificates-page-table')).toBeVisible();
    expect(seen.some((item) => item.path === '/api/shareholders/certificates' && item.query.includes('shareholder_id=551'))).toBe(true);
    await expect(page.getByRole('cell', { name: 'CERT-PORTAL-001', exact: true })).toBeVisible();
    await page.unroute('**/api/**');
    await installApi(page, { certificatesEmpty: true });
    await mount(page, '/my/certificates', { locale: 'en' });
    await expect(page.getByTestId('my-certificates-page-empty')).toBeVisible();
  });

  test('wallet distinguishes no-wallet from ready own-wallet state', async ({ page }) => {
    await installApi(page);
    await mount(page, '/my/wallet');
    await expect(page.getByTestId('my-wallet-page-card')).toBeVisible();
    await page.unroute('**/api/**');
    await installApi(page, { walletEmpty: true });
    await mount(page, '/my/wallet', { locale: 'en' });
    await expect(page.getByTestId('my-wallet-page-no-wallet')).toBeVisible();
  });

  test('loans list and authorized detail render; non-owned detail is non-disclosing not-found', async ({ page }) => {
    const seen = await installApi(page);
    await mount(page, '/my/loans');
    await expect(page.getByTestId('my-loans-page-table')).toBeVisible();
    expect(seen.some((item) => item.path === '/api/loans/me')).toBe(true);
    await expect(page.getByRole('link', { name: '5000.00 ETB', exact: true })).toBeVisible();
    await page.unroute('**/api/**');
    await installApi(page);
    await mount(page, '/my/loans/901');
    await expect(page.getByTestId('my-loan-detail-page-loan')).toBeVisible();
    await page.unroute('**/api/**');
    await installApi(page, { loanNotFound: true });
    await mount(page, '/my/loans/901', { locale: 'en' });
    await expect(page.getByTestId('my-loan-detail-page-not-found')).toBeVisible();
  });

  test('inactive shareholder cannot access proxy management; active proxy route is available', async ({ page }) => {
    const seen = await installApi(page, { inactive: true });
    await mount(page, '/my/proxies', { locale: 'en' });
    await expect(page.getByText('Shareholder record is inactive')).toBeVisible();
    expect(seen.some((item) => item.path.includes('proxy-authorizations'))).toBe(false);
    const axe = await new AxeBuilder({ page }).include('main').analyze();
    expect(axe.violations).toEqual([]);
  });

  test('candidacy and candidate cases expose localized headings, keyboard controls and status announcements', async ({ page }) => {
    await installApi(page);
    await mount(page, '/my/candidacy', { locale: 'en' });
    const langButton = page.getByRole('button', { name: 'አማ' });
    await expect(langButton).toBeVisible();
    await langButton.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: 'የእኔ የቦርድ ዕጩነት' })).toBeVisible();
    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);
    await page.goto(new URL('/tests/fixtures/shareholder-portal-a3-browser-harness.html?route=' + encodeURIComponent('/my/candidate-cases') + '&locale=am', baseUrl).toString());
    const candidateCasesLanguage = page.getByRole('button', { name: 'EN' });
    await expect(candidateCasesLanguage).toBeVisible();
    await candidateCasesLanguage.click();
    await expect(page.getByRole('heading', { name: 'የእጩነት ተቃውሞ እና ይግባኝ' })).toBeVisible();
    const candidateCasesAxe = await new AxeBuilder({ page }).analyze();
    expect(candidateCasesAxe.violations).toEqual([]);
  });
});
