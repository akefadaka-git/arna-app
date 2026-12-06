import fs from 'node:fs';
import { expect, test } from '@playwright/test';

test.use({ ignoreHTTPSErrors: true });

const appBaseUrl = 'https://app.maalearna.com.et:8443';
const apiBaseUrl = process.env.ARNA_API_BASE_URL ?? 'https://app.maalearna.com.et:8443/__api';

function loadFixture() {
  const fixturePath = process.env.ARNA_ELECTION_FIXTURE_FILE;
  if (!fixturePath || !fs.existsSync(fixturePath)) {
    throw new Error('ARNA_ELECTION_FIXTURE_FILE must point to the isolated runner-local fixture.');
  }
  const fixture = {};
  for (const line of fs.readFileSync(fixturePath, 'utf8').split(/\r?\n/).filter(Boolean)) {
    const separator = line.indexOf('=');
    if (separator < 1) throw new Error('Malformed isolated election fixture.');
    fixture[line.slice(0, separator)] = Buffer.from(line.slice(separator + 1), 'base64').toString('utf8');
  }
  return fixture;
}

async function loginActor(browser, fixture, role, loadWorkspace = false) {
  const context = await browser.newContext({ ignoreHTTPSErrors: true });
  const page = await context.newPage();
  await page.goto(appBaseUrl+'/tests/fixtures/auth-login.html');
  await page.locator('#login-identifier').fill(fixture['actors.'+role+'.email']);
  await page.locator('#login-password').fill(fixture['actors.'+role+'.password']);
  const loginPromise = page.waitForResponse((response) =>
    response.url().endsWith('/api/login') && response.request().method() === 'POST',
  );
  await page.getByTestId('login-form-submit').click();
  const login = await loginPromise;
  expect(login.status(), role+' must authenticate against the isolated MySQL API').toBe(200);
  await expect(page.getByTestId('auth-test-launcher')).toBeVisible();
  const apiSession = await page.evaluate(async (baseUrl) => {
    const root = new URL(baseUrl);
    const prefix = root.pathname.replace(/\\/$/, '');
    const response = await fetch(root.origin+prefix+'/api/user', {
      credentials: 'include',
      headers: { Accept: 'application/json' },
    });
    let body = null;
    try { body = await response.json(); } catch { /* Status is asserted below. */ }
    return { status: response.status, body };
  }, apiBaseUrl);
  expect(apiSession.status, role+' authenticated session: '+JSON.stringify(apiSession.body)).toBe(200);
  expect(apiSession.body?.data?.email).toBe(fixture['actors.'+role+'.email']);
  if (loadWorkspace) {
    await page.goto(appBaseUrl+'/workspace-entry/');
    await page.evaluate(() => {
      window.history.pushState({}, '', '/governance/elections');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await expect(page).toHaveURL(/\/governance\/elections$/);
    await expect(page.getByTestId('governance-electorate-journey')).toBeVisible();
    await expect(page.getByText('SYNTHETIC ELECTION — NOT FOR PRODUCTION')).toBeVisible();
  }
  return { context, page };
}

async function api(page, tenantId, method, path, payload, expectedStatus = 200) {
  const result = await page.evaluate(async ({ apiBaseUrl, tenantId, method, path, payload }) => {
    const apiRoot = new URL(apiBaseUrl);
    const prefix = apiRoot.pathname.replace(/\/$/, '');
    let xsrfPair = null;
    if (method !== 'GET') {
      const csrfUrl = apiRoot.origin+prefix+'/sanctum/csrf-cookie';
      let csrfResponse;
      try {
        csrfResponse = await fetch(csrfUrl, {
          method: 'GET',
          credentials: 'include',
          headers: { Accept: 'application/json' },
        });
      } catch (error) {
        return { status: 0, body: null, networkError: 'csrf-cookie '+csrfUrl+' '+String(error), origin: location.origin };
      }
      if (!csrfResponse.ok && csrfResponse.status !== 204) {
        return { status: csrfResponse.status, body: null, networkError: 'csrf-cookie returned '+csrfResponse.status, origin: location.origin };
      }
      xsrfPair = document.cookie.split('; ')
        .find((item) => item.startsWith('XSRF-TOKEN='));
    }
    const headers = {
      Accept: 'application/json',
      'X-Tenant-ID': String(tenantId),
    };
    if (method !== 'GET') {
      headers['Content-Type'] = 'application/json';
      if (xsrfPair) headers['X-XSRF-TOKEN'] = decodeURIComponent(xsrfPair.slice('XSRF-TOKEN='.length));
    }
    const targetUrl = apiRoot.origin+prefix+path;
    let response;
    try {
      response = await fetch(targetUrl, {
        method,
        credentials: 'include',
        headers,
        ...(method === 'GET' ? {} : { body: JSON.stringify(payload ?? {}) }),
      });
    } catch (error) {
      return { status: 0, body: null, networkError: 'api '+method+' '+targetUrl+' '+String(error), origin: location.origin, xsrfCookiePresent: Boolean(xsrfPair) };
    }
    let body = null;
    try { body = await response.json(); } catch { /* Status is still asserted by the caller. */ }
    return { status: response.status, body };
  }, { apiBaseUrl, tenantId, method, path, payload });

  if (result.networkError) throw new Error(result.networkError+'; browser origin='+result.origin);
  expect(result.status, method+' '+path+' response: '+JSON.stringify(result.body)).toBe(expectedStatus);
  return result.body?.data ?? null;
}

test('authenticated browser drives the isolated election from source capture through independent certification', async ({ browser }) => {
  test.setTimeout(180_000);
  const fixture = loadFixture();
  const tenantId = Number(fixture.tenant_id);
  const electionId = Number(fixture.election_id);
  const shareholderId = Number(fixture.shareholder_id);
  const candidateId = Number(fixture.candidate_id);
  expect(tenantId).toBeGreaterThan(0);
  expect(electionId).toBeGreaterThan(0);
  expect(shareholderId).toBeGreaterThan(0);
  expect(candidateId).toBeGreaterThan(0);

  const actors = {};
  try {
    const roles = ['preparer', 'reconciler', 'reviewer', 'voter', 'custodian_a', 'custodian_b', 'certifier'];
    for (let index = 0; index < roles.length; index += 1) {
      if (index === 5) {
        // Respect the API's production five-login-per-minute throttle.
        await actors.custodian_a.page.waitForTimeout(61_000);
      }
      const role = roles[index];
      actors[role] = await loginActor(browser, fixture, role, role === 'preparer');
    }

    const electionPath = '/api/governance/elections/'+electionId;
    const captured = await api(
      actors.preparer.page, tenantId, 'POST',
      electionPath+'/shareholder-source-snapshots',
      { record_date_time: new Date().toISOString() }, 201,
    );
    expect(captured.id).toBeTruthy();

    const reconciled = await api(
      actors.reconciler.page, tenantId, 'POST',
      electionPath+'/shareholder-source-snapshots/'+captured.id+'/reconcile',
      { reason: 'Independent CI reconciliation of the exact captured shareholder source.' },
    );
    expect(reconciled.result).toBe('matched');

    const legalEvidence = Array.from({ length: 4 }, (_, index) => ({
      type: fixture['legal_evidence.'+index+'.type'],
      file_id: Number(fixture['legal_evidence.'+index+'.file_id']),
      sha256: fixture['legal_evidence.'+index+'.sha256'],
    }));
    const pending = await api(
      actors.preparer.page, tenantId, 'POST',
      electionPath+'/electorate-acceptances',
      { snapshot_id: Number(captured.id), legal_evidence: legalEvidence }, 201,
    );
    expect(pending.state).toBe('pending_review');

    await api(
      actors.preparer.page, tenantId, 'POST',
      electionPath+'/electorate-acceptances/'+pending.id+'/accept',
      { reason: 'The preparer must not accept their own electorate submission.' }, 422,
    );
    const accepted = await api(
      actors.reviewer.page, tenantId, 'POST',
      electionPath+'/electorate-acceptances/'+pending.id+'/accept',
      { reason: 'Independent reviewer verifies the exact snapshot and four published legal evidence digests.' },
    );
    expect(accepted.state).toBe('accepted');
    expect(Number(accepted.prepared_by)).not.toBe(Number(accepted.accepted_by));

    const reservation = await api(
      actors.preparer.page, tenantId, 'POST',
      electionPath+'/entitlement-claims',
      { shareholder_id: shareholderId, channel: 'personal' }, 201,
    );
    expect(reservation.eligible).toBe(true);
    expect(reservation.status).toBe('reserved');

    const issued = await api(
      actors.reviewer.page, tenantId, 'POST',
      electionPath+'/ballot-credentials',
      { entitlement_claim_id: Number(reservation.claim_id) }, 201,
    );
    expect(issued.status).toBe('issued');
    expect(issued.credential).toMatch(/^[a-f0-9]{64}$/i);

    const opened = await api(
      actors.custodian_a.page, tenantId, 'POST',
      electionPath+'/ballot-box/open',
      { custodian_user_id: Number(fixture['actors.custodian_a.id']), seal_reference: 'E2E-SEAL-OPEN-001' }, 201,
    );
    expect(opened.state).toBe('open');

    const cast = await api(
      actors.voter.page, tenantId, 'POST',
      electionPath+'/anonymous-ballots',
      { credential: issued.credential, choice: [{ candidate_id: candidateId, rank: 1 }] }, 201,
    );
    expect(cast.accepted).toBe(true);
    expect(cast.receipt).toBeTruthy();
    await api(
      actors.voter.page, tenantId, 'POST',
      electionPath+'/anonymous-ballots',
      { credential: issued.credential, choice: [{ candidate_id: candidateId, rank: 1 }] }, 409,
    );

    const transferred = await api(
      actors.custodian_a.page, tenantId, 'POST',
      electionPath+'/ballot-box/custody-transfers',
      {
        from_custodian_user_id: Number(fixture['actors.custodian_a.id']),
        to_custodian_user_id: Number(fixture['actors.custodian_b.id']),
        seal_reference: 'E2E-SEAL-TRANSFER-002',
      },
    );
    expect(Number(transferred.current_custodian_user_id)).toBe(Number(fixture['actors.custodian_b.id']));

    const closureCounts = { issued: 1, cast: 1, spoiled: 0, unused: 0, returned: 0 };
    const closure = await api(
      actors.custodian_b.page, tenantId, 'POST',
      electionPath+'/ballot-box/closure-proposals',
      { counts: closureCounts, reason: 'Current custodian reconciles all issued and cast synthetic ballots.' },
    );
    expect(closure.state).toBe('closure_pending');
    await api(
      actors.custodian_b.page, tenantId, 'POST',
      electionPath+'/ballot-box/closure-confirmation',
      { reason: 'A closure proposer cannot independently confirm their own proposal.' }, 422,
    );
    const closed = await api(
      actors.reviewer.page, tenantId, 'POST',
      electionPath+'/ballot-box/closure-confirmation',
      { reason: 'Independent reviewer confirms the sealed box and physical ballot accounting.' },
    );
    expect(closed.state).toBe('closed');

    const reconciliation = {
      issued: 1, cast: 1, spoiled: 0, unused: 0, returned: 0,
      valid: 1, invalid: 0, challenged: 0,
    };
    const candidateTallies = [{ candidate_id: candidateId, votes: 1, voting_weight: '1.00' }];
    const tally = await api(
      actors.preparer.page, tenantId, 'POST',
      electionPath+'/tallies',
      {
        reconciliation,
        candidate_tallies: candidateTallies,
        tally_sheet_reference: 'E2E-TALLY-SHEET-001',
        teller_signature_reference: 'E2E-TELLER-SIGNATURE-001',
        reason: 'Initial synthetic tally prepared from the closed anonymous ballot set.',
      }, 201,
    );
    expect(tally.state).toBe('pending_review');
    await api(
      actors.preparer.page, tenantId, 'POST',
      electionPath+'/tallies/'+tally.id+'/approve',
      { reason: 'The tally preparer must not approve their own tally record.' }, 422,
    );
    const approved = await api(
      actors.reviewer.page, tenantId, 'POST',
      electionPath+'/tallies/'+tally.id+'/approve',
      { reason: 'Independent reviewer approves the initial synthetic tally.' },
    );
    expect(approved.state).toBe('approved');

    const recount = await api(
      actors.preparer.page, tenantId, 'POST',
      electionPath+'/tallies/'+approved.id+'/recounts',
      {
        reconciliation,
        candidate_tallies: candidateTallies,
        tally_sheet_reference: 'E2E-RECOUNT-SHEET-001',
        teller_signature_reference: 'E2E-RECOUNT-SIGNATURE-001',
        reason: 'Independent synthetic recount linked to the latest approved tally.',
      }, 201,
    );
    expect(recount.record_type).toBe('recount');
    expect(Number(recount.parent_record_id)).toBe(Number(approved.id));
    const recountApproved = await api(
      actors.reviewer.page, tenantId, 'POST',
      electionPath+'/tallies/'+recount.id+'/approve',
      { reason: 'Independent reviewer approves the linked recount.' },
    );
    expect(recountApproved.state).toBe('approved');

    const certification = await api(
      actors.certifier.page, tenantId, 'POST',
      electionPath+'/certifications',
      {
        tally_record_id: Number(recountApproved.id),
        evidence_reference: 'E2E-CERTIFICATION-EVIDENCE-001',
        reason: 'Independent synthetic certification after approval of the linked recount.',
      }, 201,
    );
    expect(certification.state).toBe('certified');

    const result = await api(
      actors.certifier.page, tenantId, 'GET',
      electionPath+'/results',
      null,
    );
    expect(result.record_type).toBe('recount');
    expect(result.reconciliation.cast).toBe(1);
    expect(result.candidate_tallies[0].votes).toBe(1);
    expect(result).not.toHaveProperty('winner');

    const appIdentity = await actors.preparer.page.evaluate(async (apiBaseUrl) => {
      const apiRoot = new URL(apiBaseUrl);
    const prefix = apiRoot.pathname.replace(/\/$/, '');
      const response = await fetch(apiRoot.origin+prefix+'/api/user', { credentials: 'include', headers: { Accept: 'application/json' } });
      return { status: response.status, body: await response.json() };
    }, apiBaseUrl);
    expect(appIdentity.status).toBe(200);
    expect(appIdentity.body?.data?.email).toBe(fixture['actors.preparer.email']);
  } finally {
    for (const actor of Object.values(actors)) {
      await actor.context.close().catch(() => {});
    }
  }
});
