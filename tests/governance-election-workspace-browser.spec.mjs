import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const baseUrl = process.env.GOVERNANCE_ELECTION_WORKSPACE_APP_URL ?? 'http://127.0.0.1:4183/';
const syntheticApiBaseUrl = process.env.SYNTHETIC_VOTING_API_URL ?? 'http://127.0.0.1:8000';

const election = {
  id: 501, code: 'AGM-2026', title_am: 'ዓመታዊ ጠቅላላ ጉባኤ', title_en: 'Annual General Assembly',
  election_scope: 'board', election_type: 'director_election', status: 'draft',
  version: 1, timezone: 'Africa/Addis_Ababa',
  created_at: '2026-12-01T08:00:00Z', updated_at: '2026-12-01T08:00:00Z',
};

async function installElectionApi(page) {
  await page.route('**/api/governance/elections**', async (route) => {
    const url = new URL(route.request().url());
    const rawPath = url.pathname;
    const marker = rawPath.lastIndexOf('/api/governance/elections');
    const path = marker >= 0 ? rawPath.slice(marker) : rawPath;
    if (route.request().method() !== 'GET') {
      return route.fulfill({ status: 405, contentType: 'application/json', body: '{}' });
    }
    let data;
    let meta;
    if (path === '/api/governance/elections') {
      data = { data: [election], current_page: 1, last_page: 1, per_page: 25, total: 1 };
    } else if (path === '/api/governance/elections/501') {
      data = election;
      meta = { transitions: [{ id: 1, from_status: null, to_status: 'draft', action: 'created', reason: 'Initial record', created_at: '2026-12-01T08:00:00Z' }] };
    } else if (path.endsWith('/authority-evidence')) {
      data = [{ id: 601, instrument_type: 'resolution', instrument_reference: 'GA-RES-2026-01', instrument_date: '2026-11-30', document_id: 701, content_sha256: 'a'.repeat(64), status: 'pending_review', recorded_by: 11, reviewed_by: null, reviewed_at: null, review_reason: null, verified_by: null, verified_at: null, verification_reason: null }];
    } else if (path.endsWith('/committee/members')) {
      data = [{ id: 801, person_id: 91, user_id: 92, member_role: 'secretary', ex_officio: false, status: 'active', appointed_at: '2026-12-02T09:00:00Z', appointment_reference: 'APPT-01', appointment_evidence_id: 601, appointed_by: 12, revoked_by: null, revoked_at: null, revocation_reason: null }];
    } else if (path.endsWith('/shareholder-source-snapshots')) {
      data = [{ id: 901, version: 1, record_date_time_utc: '2026-11-30T20:59:59Z', record_date_timezone: '+03:00', database_timezone: 'UTC', captured_at_utc: '2026-12-01T08:00:00Z', source_digest: 'b'.repeat(64), manifest_digest: 'c'.repeat(64), shareholder_count: 29, holding_count: 29, ledger_entry_count: 29, snapshot_state: 'captured', electorate_state: 'blocked_unverified', prepared_by: 13, prepared_at_utc: '2026-12-01T08:00:00Z', reconciliations: [] }];
    } else if (path.endsWith('/shareholder-source-snapshots/901')) {
      data = { snapshot: { id: 901, version: 1, electorate_state: 'blocked_unverified' }, holders: [{ id: 1 }], holdings: [{ id: 1 }], source_entries: [{ id: 1 }], reconciliations: [] };
    } else if (path.endsWith('/proxy-entitlements')) {
      data = [{ id: 1001, election_id: 501, shareholder_id: 301, channel: 'proxy', proxy_authorization_id: 401, source_snapshot_id: 901, status: 'reserved', reserved_by: 14, reserved_at: '2026-12-02T10:00:00Z', consumed_by: null, consumed_at: null, revoked_by: null, revoked_at: null, revocation_reason: null, events: [{ id: 1, event_type: 'reserved', reason: 'Approved proxy mandate', created_at: '2026-12-02T10:00:00Z', actor_id: 14 }] }];
    } else if (path.endsWith('/manual-ballots')) {
      data = { ballots: [], online_voting: 'disabled' };
    } else {
      return route.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
    }
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true, data, ...(meta ? { meta } : {}) }),
    });
  });

  // Forward the synthetic client contract to the real Laravel test-only API.
  // Other election reads above remain deterministic browser fixtures.
  // Playwright's route.fetch uses its own API request context. Keep the
  // Laravel test-session cookies explicitly so each synthetic HTTP request
  // reaches the same isolated session even when the browser proxy is used.
  const syntheticSessionCookies = new Map();
  await page.route('**/api/testing/governance/elections**', async (route) => {
    const requestUrl = new URL(route.request().url());
    const upstreamUrl = new URL(`${requestUrl.pathname}${requestUrl.search}`, syntheticApiBaseUrl).toString();
    const browserCookie = route.request().headers().cookie ?? '';
    for (const pair of browserCookie.split(';')) {
      const separator = pair.indexOf('=');
      if (separator > 0) syntheticSessionCookies.set(pair.slice(0, separator).trim(), pair.slice(separator + 1).trim());
    }

    const headers = { ...route.request().headers() };
    if (syntheticSessionCookies.size > 0) {
      headers.cookie = [...syntheticSessionCookies.entries()].map(([name, value]) => `${name}=${value}`).join('; ');
    }

    const method = route.request().method();
    const upstreamResponse = await fetch(upstreamUrl, {
      method,
      headers,
      body: method === 'GET' || method === 'HEAD' ? undefined : route.request().postData() ?? undefined,
      redirect: 'manual',
    });
    const setCookieHeaders = typeof upstreamResponse.headers.getSetCookie === 'function'
      ? upstreamResponse.headers.getSetCookie()
      : [upstreamResponse.headers.get('set-cookie') ?? ''];
    const setCookieNames = [];
    for (const value of setCookieHeaders) {
      if (!value) continue;
      const cookiePair = value.split(';', 1)[0];
      const separator = cookiePair.indexOf('=');
      if (separator > 0) {
        const cookieName = cookiePair.slice(0, separator);
        syntheticSessionCookies.set(cookieName, cookiePair.slice(separator + 1));
        setCookieNames.push(cookieName);
      }
    }
    console.log(
      'SYNTHETIC_VOTING_PROXY:',
      method,
      requestUrl.pathname,
      'status=',
      upstreamResponse.status,
      'cookieSent=',
      Boolean(headers.cookie),
      'forwardedCookies=',
      [...syntheticSessionCookies.keys()].join(',') || '(none)',
      'setCookies=',
      setCookieNames.join(',') || '(none)',
    );
    const responseHeaders = Object.fromEntries(upstreamResponse.headers.entries());
    delete responseHeaders['set-cookie'];
    delete responseHeaders['content-length'];
    delete responseHeaders['content-encoding'];
    delete responseHeaders['transfer-encoding'];
    await route.fulfill({
      status: upstreamResponse.status,
      headers: responseHeaders,
      body: await upstreamResponse.text(),
    });
  });
}

async function mountWorkspace(page) {
  page.on('pageerror', (error) => console.log('ELECTION_BROWSER_PAGE_ERROR:', error.stack || error.message));
  page.on('console', (message) => { if (message.type() === 'error') console.log('ELECTION_BROWSER_CONSOLE_ERROR:', message.text()); });
  page.on('requestfailed', (request) => console.log('ELECTION_BROWSER_REQUEST_FAILED:', request.url(), request.failure()?.errorText));
  page.on('request', (request) => { if (request.url().includes('/governance/elections')) console.log('ELECTION_BROWSER_REQUEST:', request.method(), request.url()); });
  await installElectionApi(page);
  await page.goto(new URL('/workspace-entry/governance-election-workspace-browser.html', baseUrl).toString());
  console.log('ELECTION_BROWSER_BODY:', (await page.locator('body').innerText()).slice(0, 700));
  console.log('ELECTION_BROWSER_ROOT:', (await page.locator('#election-workspace-test-root').innerHTML()).slice(0, 700));
  await expect(page.locator('.election-workspace h1')).toHaveText('Board Election Workspace');
  await page.getByRole('button', { name: /Annual General Assembly/ }).click();
  await expect(page.getByRole('heading', { name: 'Annual General Assembly' })).toBeVisible();
}

test.describe('ARNA Governance Election read-only browser integration', () => {
  test('loads election detail and all five supporting API workflows', async ({ page }) => {
    await mountWorkspace(page);
    await expect(page.getByText('created', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Authority evidence' }).click();
    await expect(page.getByText('GA-RES-2026-01')).toBeVisible();
    await expect(page.getByText('pending_review')).toBeVisible();

    await page.getByRole('button', { name: 'Committee' }).click();
    await expect(page.getByText('APPT-01')).toBeVisible();

    await page.getByRole('button', { name: 'Shareholder snapshots' }).click();
    await expect(page.getByText('blocked_unverified', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Inspect snapshot contents' }).click();
    await expect(page.getByText(/1 holders · 1 holdings · 1 source entries/)).toBeVisible();

    await page.getByRole('button', { name: 'Proxy entitlements' }).click();
    await page.locator('.support-section details.claim-events summary').click();
    await expect(page.locator('.support-section details.claim-events[open] li').getByText('Approved proxy mandate')).toBeVisible();
    await expect(page.getByText('Channel:', { exact: false })).toBeVisible();

    await page.getByRole('button', { name: 'Manual ballots' }).click();
    await expect(page.getByText('No manual ballot serials have been allocated.')).toBeVisible();
    await expect(page.getByText(/online voting remains disabled/i)).toBeVisible();
  });

  test('keeps all governance and voting actions unavailable and preserves the two-channel rule', async ({ page }) => {
    await mountWorkspace(page);
    await page.getByRole('button', { name: 'Proxy entitlements' }).click();
    await expect(page.getByText(/only non-proxy channels are personal and physical/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /activate|appoint|verify|reconcile|reserve|consume|revoke|cast vote|submit ballot/i })).toHaveCount(0);
    await expect(page.getByText(/This workspace provides read-only election and supporting-record views/i)).toBeVisible();
    await page.getByRole('button', { name: 'Manual ballots' }).click();
    await expect(page.getByText(/online voting remains disabled/i)).toBeVisible();
  });



  test('completes a synthetic API-to-App voting journey without exposing production voting controls', async ({ page }) => {
    await mountWorkspace(page);

    await page.getByRole('button', { name: 'Create synthetic election' }).click();
    await expect(page.getByText(/Simulation status: open/i)).toBeVisible();

    await page.getByRole('button', { name: 'Issue synthetic credential' }).click();
    await expect(page.getByText(/Synthetic credential issued and held in memory/i)).toBeVisible();
    await page.getByRole('button', { name: 'Cast synthetic ballot' }).click();
    const receipts = page.getByRole('list', { name: 'Synthetic ballot receipts' });
    await expect(receipts.locator('li')).toHaveCount(1);
    await expect(receipts.locator('li').first()).toHaveText(/^[a-f0-9]{32}$/);

    await page.getByLabel('Synthetic voter reference').selectOption('SYNTH-VOTER-102');
    await page.getByLabel('Candidate ID').selectOption('12');
    await page.getByRole('button', { name: 'Issue synthetic credential' }).click();
    await page.getByRole('button', { name: 'Cast synthetic ballot' }).click();
    await expect(receipts.locator('li')).toHaveCount(2);
    await expect(receipts.locator('li').nth(1)).toHaveText(/^[a-f0-9]{32}$/);

    await page.getByRole('button', { name: 'Close synthetic election' }).click();
    await expect(page.getByText(/Simulation status: closed/i)).toBeVisible();
    await page.getByRole('button', { name: 'View synthetic tally' }).click();

    const tally = page.getByRole('region', { name: 'Synthetic tally' });
    await expect(tally).toContainText('Total ballots: 2');
    await expect(tally).toContainText('Candidate 11: 1');
    await expect(tally).toContainText('Candidate 12: 1');
    const syntheticAccessibility = await new AxeBuilder({ page }).include('.synthetic-voting-panel').analyze();
    expect(syntheticAccessibility.violations).toEqual([]);

    // The real election workspace remains read-only and explicitly disabled.
    await page.getByRole('button', { name: 'Manual ballots' }).click();
    await expect(page.getByText(/online voting remains disabled/i)).toBeVisible();
  });

  test('workspace has no automated WCAG violations', async ({ page }) => {
    await mountWorkspace(page);
    const results = await new AxeBuilder({ page }).include('.election-workspace').analyze();
    expect(results.violations).toEqual([]);
    await page.getByRole('button', { name: 'Manual ballots' }).click();
    const manualBallotResults = await new AxeBuilder({ page }).include('.election-workspace').analyze();
    expect(manualBallotResults.violations).toEqual([]);
  });
});
