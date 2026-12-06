import { expect, test } from '@playwright/test';

const baseUrl = process.env.GOVERNANCE_ELECTION_WORKSPACE_APP_URL ?? 'http://127.0.0.1:4183/';
const liveApi = process.env.ARNA_E2E_LIVE_API === 'true';
const electionId = Number(process.env.ARNA_E2E_ELECTION_ID ?? 501);
const election = {
  id: electionId, code: 'SYN-ONLINE-01', title_am: 'ሰው ሠራሽ ምርጫ', title_en: 'Synthetic Online Election',
  election_scope: 'board', election_type: 'director_election', status: 'authorized',
  version: 1, timezone: 'Africa/Addis_Ababa',
  created_at: '2026-12-05T08:00:00Z', updated_at: '2026-12-05T08:00:00Z',
};

test('isolated online voting browser lifecycle: credential, cast, receipt, duplicate rejection', async ({ page }) => {
  const browserDiagnostics = [];
  page.on('console', (message) => {
    if (message.type() === 'error') browserDiagnostics.push(`console.error: ${message.text()}`);
  });
  page.on('pageerror', (error) => browserDiagnostics.push(`pageerror: ${error.message}`));
  page.on('requestfailed', (request) => {
    browserDiagnostics.push(`requestfailed: ${request.method()} ${request.url()} — ${request.failure()?.errorText ?? 'unknown'}`);
  });
  page.on('response', async (response) => {
    if (response.url().includes('/api/governance/elections') && response.request().method() === 'GET') {
      let body = '';
      try { body = JSON.stringify(await response.json()); } catch { body = '<non-JSON response>'; }
      browserDiagnostics.push(`election-list response: HTTP ${response.status()} ${body}`);
    }
  });
  if (liveApi) {
    const token = process.env.ARNA_E2E_TOKEN;
    const tenantId = process.env.ARNA_E2E_TENANT_ID;
    if (!token || !tenantId) throw new Error('Live API mode requires a synthetic Sanctum token and tenant id.');
    await page.addInitScript((config) => {
      window.__ARNA_E2E_AUTH__ = config;
    }, { token, tenantId });
  } else {
    let credentialIssued = false;
    let ballotCast = false;
    await page.route('**/api/governance/elections**', async (route) => {
      const path = new URL(route.request().url()).pathname;
      let data;
      let meta;
      if (path.endsWith('/api/governance/elections') && route.request().method() === 'GET') {
        data = { data: [election], current_page: 1, last_page: 1, per_page: 25, total: 1 };
      } else if (path.endsWith(`/api/governance/elections/${electionId}`) && route.request().method() === 'GET') {
        data = election; meta = { transitions: [] };
      } else if (path.endsWith('/authority-evidence') || path.endsWith('/committee/members')
        || path.endsWith('/shareholder-source-snapshots') || path.endsWith('/proxy-entitlements')) {
        data = [];
      } else if (path.endsWith('/manual-ballots')) {
        data = { ballots: [], online_voting: 'disabled' };
      } else {
        return route.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
      }
      return route.fulfill({ status: 200, contentType: 'application/json',
        body: JSON.stringify({ success: true, data, ...(meta ? { meta } : {}) }) });
    });

    await page.route(`**/api/governance/test/elections/${electionId}/online-voting/**`, async (route) => {
      const path = new URL(route.request().url()).pathname;
      const body = route.request().postDataJSON();
      if (path.endsWith('/credentials') && !credentialIssued) {
        credentialIssued = true;
        return route.fulfill({ status: 201, contentType: 'application/json',
          body: JSON.stringify({ success: true, data: { credential: 'synthetic-one-time-credential-123456789', expires: null, warning: 'Test-only credential; display once.' } }) });
      }
      if (path.endsWith('/cast') && credentialIssued && !ballotCast
        && body.credential === 'synthetic-one-time-credential-123456789'
        && body.idempotency_key) {
        ballotCast = true;
        return route.fulfill({ status: 201, contentType: 'application/json',
          body: JSON.stringify({ success: true, data: { ballot_id: 9001, receipt: 'synthetic-receipt-12345678901234567890', cast_at: '2026-12-05T08:05:00Z' } }) });
      }
      if (path.endsWith('/cast')) {
        return route.fulfill({ status: 409, contentType: 'application/json',
          body: JSON.stringify({ success: false, error: { code: 'CONFLICT', message: 'Credential already consumed.' } }) });
      }
      if (path.endsWith('/receipts/verify') && ballotCast && body.receipt === 'synthetic-receipt-12345678901234567890') {
        return route.fulfill({ status: 200, contentType: 'application/json',
          body: JSON.stringify({ success: true, data: { valid: true, cast_at: '2026-12-05T08:05:00Z' } }) });
      }
      return route.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
    });
  }

  await page.goto(new URL('/workspace-entry/governance-election-workspace-browser.html', baseUrl).toString());
  await expect(page.locator('.election-workspace h1')).toHaveText('Board Election Workspace');
  const electionButton = page.getByRole('button', { name: /Synthetic Online Election/ });
  await expect.poll(async () => electionButton.count(), { timeout: 5000 }).toBeGreaterThan(0).catch(async (error) => {
    console.error('Browser integration diagnostics:', JSON.stringify(browserDiagnostics));
    console.error('Workspace rendered text:', await page.locator('body').innerText());
    throw error;
  });
  await electionButton.click();
  await page.getByRole('button', { name: 'Manual ballots' }).click();

  const panel = page.getByRole('region', { name: 'Isolated online-voting test harness' });
  await expect(panel).toBeVisible();
  await panel.getByLabel('Synthetic shareholder ID').fill(process.env.ARNA_E2E_SHAREHOLDER_ID ?? '1');
  await panel.getByRole('button', { name: 'Issue test credential' }).click();
  await expect(panel.getByText(/Test-only credential/)).toBeVisible();
  const issuedCredential = await panel.getByLabel('One-time credential').inputValue();
  if (!liveApi) expect(issuedCredential).toContain('synthetic-one-time-credential');
  else expect(issuedCredential.length).toBeGreaterThanOrEqual(32);
  await panel.getByRole('button', { name: 'Cast synthetic ballot' }).click();
  await expect(panel.getByText(/Synthetic ballot submitted/)).toBeVisible();
  await panel.getByRole('button', { name: 'Verify receipt' }).click();
  await expect(panel.getByText('Receipt verified.')).toBeVisible();
  await expect(panel.getByLabel('One-time credential')).toHaveValue('');
  await panel.getByLabel('One-time credential').fill(issuedCredential);
  await panel.getByRole('button', { name: 'Cast synthetic ballot' }).click();
  await expect(panel.getByRole('alert')).toContainText('already been used');
});
