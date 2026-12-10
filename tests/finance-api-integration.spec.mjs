import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const appUrl = process.env.FINANCE_API_INTEGRATION_APP_URL ?? 'http://127.0.0.1:4180/';
const apiBaseUrl = process.env.FINANCE_API_BASE_URL ?? 'http://127.0.0.1:8000';

function fixture() {
  const keys = [
    'TENANT_ID', 'OWNER_ID', 'OWNER_TOKEN', 'APPROVER_TOKEN', 'LIMITED_TOKEN', 'NO_FINANCE_ENTITY_VIEW_TOKEN',
    'MAIN_ENTITY_ID', 'BRANCH_ENTITY_ID', 'FOREIGN_ENTITY_ID',
    'MAIN_CASH_ID', 'MAIN_EQUITY_ID', 'BRANCH_CASH_ID', 'BRANCH_EQUITY_ID',
    'FOREIGN_CASH_ID', 'SHAREHOLDER_ID', 'FOREIGN_SHAREHOLDER_ID', 'EFFECTIVE_DATE_EC',
    'REPORT_DATE_GREGORIAN', 'REPORT_DATE_EC', 'DOCUMENT_ID', 'DOCUMENT_NUMBER',
  ];
  const fixturePath = process.env.FINANCE_FIXTURE_FILE;
  const fixtureValues = fixturePath
    ? Object.fromEntries(readFileSync(fixturePath, 'utf8').split(/\r?\n/).filter(Boolean).map((line) => {
      const separator = line.indexOf('=');
      assert.ok(separator > 0, 'Malformed isolated Finance fixture line.');
      const key = line.slice(0, separator).toUpperCase();
      const value = Buffer.from(line.slice(separator + 1), 'base64').toString('utf8');
      return [key, value];
    }))
    : {};
  const values = Object.fromEntries(keys.map((key) => {
    const value = process.env['FINANCE_' + key] ?? fixtureValues[key];
    assert.ok(value, 'Missing FINANCE_' + key + ' from the isolated fixture.');
    return [key, value];
  }));
  return {
    apiBaseUrl,
    tenantId: Number(values.TENANT_ID),
    ownerId: Number(values.OWNER_ID),
    ownerToken: values.OWNER_TOKEN,
    approverToken: values.APPROVER_TOKEN,
    limitedToken: values.LIMITED_TOKEN,
    noFinanceEntityViewToken: values.NO_FINANCE_ENTITY_VIEW_TOKEN,
    mainEntityId: Number(values.MAIN_ENTITY_ID),
    branchEntityId: Number(values.BRANCH_ENTITY_ID),
    foreignEntityId: Number(values.FOREIGN_ENTITY_ID),
    mainCashId: Number(values.MAIN_CASH_ID),
    mainEquityId: Number(values.MAIN_EQUITY_ID),
    branchCashId: Number(values.BRANCH_CASH_ID),
    branchEquityId: Number(values.BRANCH_EQUITY_ID),
    foreignCashId: Number(values.FOREIGN_CASH_ID),
    shareholderId: values.SHAREHOLDER_ID,
    foreignShareholderId: values.FOREIGN_SHAREHOLDER_ID,
    effectiveDateEc: values.EFFECTIVE_DATE_EC,
    reportDateGregorian: values.REPORT_DATE_GREGORIAN,
    reportDateEc: values.REPORT_DATE_EC,
    documentId: Number(values.DOCUMENT_ID),
    documentNumber: values.DOCUMENT_NUMBER,
  };
}

const fixtureConfig = fixture();

async function requestApi(page, token, path, method = 'GET', body) {
  const response = await page.context().request.fetch(new URL(path, apiBaseUrl).toString(), {
    method,
    headers: {
      Accept: 'application/json',
      Authorization: 'Bearer ' + token,
      'X-Tenant-ID': String(fixtureConfig.tenantId),
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    ...(body === undefined ? {} : { data: body }),
  });
  const text = await response.text();
  let json;
  try { json = text ? JSON.parse(text) : null; } catch { json = text; }
  return { status: response.status(), body: json };
}

test('App Finance workspace interoperates with the pinned API over real authenticated HTTP', async ({ page }) => {
  await page.addInitScript((config) => {
    window.__ARNA_FINANCE_INTEGRATION__ = config;
  }, fixtureConfig);

  await page.goto(new URL('/tests/fixtures/finance-api-integration.html', appUrl).toString());
  await expect(page.getByTestId('finance-workspace')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'ፋይናንስ' })).toBeVisible();
  const documentLinks = await requestApi(
    page, fixtureConfig.ownerToken,
    '/api/finance/documents?legal_entity_id=' + fixtureConfig.mainEntityId,
  );
  console.log('FINANCE_DOCUMENT_LINKS_PROBE', JSON.stringify(documentLinks));
  expect(documentLinks.status).toBe(200);
  const linkedDocument = documentLinks.body?.data?.data?.find((item) => item.document_id === fixtureConfig.documentId);
  assert.ok(linkedDocument, 'The Finance API must return the canonical issued Documents reference.');
  expect(linkedDocument.document?.canonical_number).toBe(fixtureConfig.documentNumber);
  expect(linkedDocument.document?.status).toBe('issued');

  const documentsDimensions = page.getByTestId('finance-documents-dimensions');
  await expect(documentsDimensions).toBeVisible();
  await expect(documentsDimensions.getByText(fixtureConfig.documentNumber, { exact: true })).toBeVisible();
  await expect(documentsDimensions.getByText(/Integration October Trial Balance/)).toBeVisible();

  const entitySelect = page.locator('.finance-workspace__filters select').first();
  await expect(entitySelect.locator('option')).toHaveCount(2);
  await expect(entitySelect).toContainText('A-MAIN');
  await expect(entitySelect).toContainText('B-BRANCH');
  await expect(entitySelect).not.toContainText('Must Never Be Visible');

  await page.locator('.finance-workspace__filters input[type="date"]').fill(fixtureConfig.reportDateGregorian);
  await expect(page.getByText('E.C. ' + fixtureConfig.reportDateEc)).toBeVisible();
  await expect(page.getByRole('rowheader', { name: 'Integration Cash', exact: true })).toBeVisible();
  await expect(page.getByRole('rowheader', { name: 'Integration Equity', exact: true })).toBeVisible();
  await expect(page.getByText('FY-2026')).toBeVisible();

  await entitySelect.selectOption(String(fixtureConfig.branchEntityId));
  await expect(page.getByRole('rowheader', { name: 'Branch Cash Only', exact: true })).toBeVisible();
  await expect(page.getByRole('rowheader', { name: 'Branch Equity Only', exact: true })).toBeVisible();
  await expect(page.getByRole('rowheader', { name: 'Integration Cash', exact: true })).toHaveCount(0);
  await expect(documentsDimensions.getByText(fixtureConfig.documentNumber, { exact: true })).toHaveCount(0);
  await entitySelect.selectOption(String(fixtureConfig.mainEntityId));
  await expect(page.getByRole('rowheader', { name: 'Integration Cash', exact: true })).toBeVisible();
  await expect(documentsDimensions.getByText(fixtureConfig.documentNumber, { exact: true })).toBeVisible();
  await expect(page.getByRole('rowheader', { name: 'Branch Cash Only', exact: true })).toHaveCount(0);

  const deniedDocuments = await requestApi(
    page, fixtureConfig.limitedToken,
    '/api/finance/documents?legal_entity_id=' + fixtureConfig.mainEntityId,
  );
  expect(deniedDocuments.status).toBe(403);

  const foreignDocuments = await requestApi(
    page, fixtureConfig.ownerToken,
    '/api/finance/documents?legal_entity_id=' + fixtureConfig.foreignEntityId,
  );
  expect(foreignDocuments.status).toBe(404);

  const createdDimension = await requestApi(
    page, fixtureConfig.ownerToken, '/api/finance/dimensions', 'POST',
    {
      legal_entity_id: fixtureConfig.mainEntityId,
      code: 'APP-PROJECT',
      dimension_type: 'project',
      name_en: 'App Integration Project',
      name_am: 'የመተግበሪያ ፕሮጀክት',
      is_required_for_post: true,
    },
  );
  expect(createdDimension.status).toBe(201);
  const dimensionId = createdDimension.body?.data?.id;
  assert.ok(dimensionId, 'The API must persist the App-created accounting dimension.');

  const createdValue = await requestApi(
    page, fixtureConfig.ownerToken,
    '/api/finance/dimensions/' + dimensionId + '/values', 'POST',
    {
      legal_entity_id: fixtureConfig.mainEntityId,
      code: 'APP-OPS',
      name_en: 'Operations',
      name_am: 'ኦፕሬሽን',
      effective_from: '2026-10-01',
      effective_to: null,
    },
  );
  expect(createdValue.status).toBe(201);
  const valueId = createdValue.body?.data?.id;
  assert.ok(valueId, 'The API must persist the App-created dimension value.');

  const dimensions = await requestApi(
    page, fixtureConfig.ownerToken,
    '/api/finance/dimensions?legal_entity_id=' + fixtureConfig.mainEntityId,
  );
  expect(dimensions.status).toBe(200);
  expect(dimensions.body?.data?.data?.some((item) => item.id === dimensionId && item.code === 'APP-PROJECT')).toBe(true);

  const values = await requestApi(
    page, fixtureConfig.ownerToken,
    '/api/finance/dimensions/' + dimensionId + '/values?legal_entity_id=' + fixtureConfig.mainEntityId,
  );
  expect(values.status).toBe(200);
  expect(values.body?.data?.data?.some((item) => item.id === valueId && item.code === 'APP-OPS')).toBe(true);

  await documentsDimensions.getByRole('button', { name: 'Refresh' }).click();
  await expect(documentsDimensions.getByText(/project · APP-PROJECT/)).toBeVisible();
  await documentsDimensions.getByLabel('Code', { exact: true }).first().fill('APP-UI-DEPT');
  await documentsDimensions.getByLabel('English name', { exact: true }).first().fill('UI Department');
  await documentsDimensions.getByRole('button', { name: 'Create dimension' }).click();
  await expect(documentsDimensions.getByText(/department · APP-UI-DEPT/)).toBeVisible();

  await documentsDimensions.getByLabel('Code', { exact: true }).nth(1).fill('APP-UI-FIN');
  await documentsDimensions.getByLabel('English name', { exact: true }).nth(1).fill('UI Finance');
  await documentsDimensions.getByRole('button', { name: 'Create value' }).click();
  await expect(documentsDimensions.getByText('APP-UI-FIN · active', { exact: true })).toBeVisible();

  const deniedDimensionRead = await requestApi(
    page, fixtureConfig.limitedToken,
    '/api/finance/dimensions?legal_entity_id=' + fixtureConfig.mainEntityId,
  );
  expect(deniedDimensionRead.status).toBe(403);

  const deniedDimensionCreate = await requestApi(
    page, fixtureConfig.limitedToken, '/api/finance/dimensions', 'POST',
    {
      legal_entity_id: fixtureConfig.mainEntityId,
      code: 'DENIED',
      dimension_type: 'department',
      name_en: 'Must not be created',
    },
  );
  expect(deniedDimensionCreate.status).toBe(403);

  const foreignAccounts = await requestApi(
    page, fixtureConfig.ownerToken,
    '/api/finance/accounts?legal_entity_id=' + fixtureConfig.foreignEntityId,
  );
  expect(foreignAccounts.status).toBe(404);

  const crossEntityDraft = await requestApi(
    page, fixtureConfig.ownerToken, '/api/finance/journals', 'POST',
    {
      legal_entity_id: fixtureConfig.mainEntityId,
      journal_number: 'APP12-CROSS-ENTITY-REJECT',
      effective_date_ec: fixtureConfig.effectiveDateEc,
      currency: 'ETB',
      description: 'Reject branch account in main entity journal',
      idempotency_key: 'app12-cross-entity-' + crypto.randomUUID(),
      lines: [
        { account_id: fixtureConfig.mainCashId, debit_amount: '1.0000', credit_amount: '0' },
        { account_id: fixtureConfig.branchEquityId, debit_amount: '0', credit_amount: '1.0000' },
      ],
    },
  );
  expect(crossEntityDraft.status).toBe(422);

  await page.getByLabel('የጆርናል ቁጥር').fill('APP12-LIVE-001');
  await page.getByLabel('የተፈጻሚነት ቀን (ዓ.ም.)').fill(fixtureConfig.effectiveDateEc);
  await page.getByLabel('መግለጫ').fill('APP-12 live API integration journal');
  const lines = page.locator('.finance-workspace__line');
  const requiredDimensionSelectors = page.locator('[data-testid="finance-line-dimension-APP-PROJECT"]');
  await expect(requiredDimensionSelectors).toHaveCount(2);
  await requiredDimensionSelectors.nth(0).selectOption(String(valueId));
  await requiredDimensionSelectors.nth(1).selectOption(String(valueId));
  await lines.nth(0).getByLabel('አካውንት').selectOption(String(fixtureConfig.mainCashId));
  await lines.nth(0).getByLabel('ዴቢት').fill('123.4500');
  await lines.nth(0).getByLabel('ክሬዲት').fill('0');
  await lines.nth(1).getByLabel('አካውንት').selectOption(String(fixtureConfig.mainEquityId));
  await lines.nth(1).getByLabel('ዴቢት').fill('0');
  await lines.nth(1).getByLabel('ክሬዲት').fill('123.4500');

  const createDraft = page.getByRole('button', { name: 'ረቂቅ ጆርናል ፍጠር' });
  await expect(createDraft).toBeEnabled();
  await createDraft.click();
  const journalRow = page.getByRole('row').filter({ hasText: 'APP12-LIVE-001' });
  await expect(journalRow).toBeVisible();

  const journalList = await requestApi(
    page, fixtureConfig.ownerToken,
    '/api/finance/journals?legal_entity_id=' + fixtureConfig.mainEntityId,
  );
  expect(journalList.status).toBe(200);
  const createdJournal = journalList.body?.data?.data?.find((item) => item.journal_number === 'APP12-LIVE-001');
  assert.ok(createdJournal, 'The API must persist the App-created journal draft.');
  expect(createdJournal.status).toBe('draft');

  const deniedPost = await requestApi(
    page, fixtureConfig.limitedToken,
    '/api/finance/journals/' + createdJournal.id + '/post', 'POST', {},
  );
  expect(deniedPost.status).toBe(403);
  const stillDraft = await requestApi(
    page, fixtureConfig.ownerToken,
    '/api/finance/journals?legal_entity_id=' + fixtureConfig.mainEntityId,
  );
  expect(stillDraft.body?.data?.data?.find((item) => item.id === createdJournal.id)?.status).toBe('draft');

  page.on('dialog', (dialog) => dialog.accept());
  await journalRow.getByRole('button', { name: 'መዝገብ ላይ ለጥፍ' }).click();
  await expect.poll(async () => {
    const response = await requestApi(
      page, fixtureConfig.ownerToken,
      '/api/finance/journals?legal_entity_id=' + fixtureConfig.mainEntityId,
    );
    return response.body?.data?.data?.find((item) => item.id === createdJournal.id)?.status;
  }).toBe('posted');

  await expect(page.getByText('123.4500 ETB').first()).toBeVisible();
  const report = await requestApi(
    page, fixtureConfig.ownerToken,
    '/api/finance/trial-balance?legal_entity_id=' + fixtureConfig.mainEntityId + '&as_of=' + fixtureConfig.reportDateGregorian,
  );
  expect(report.status).toBe(200);
  expect(report.body?.data?.summary).toMatchObject({
    total_debits: '123.4500',
    total_credits: '123.4500',
    difference: '0.0000',
    is_balanced: true,
  });
  expect(report.body?.data?.as_of_ec).toBe(fixtureConfig.reportDateEc);

  await page.getByLabel('የምንጭ መለያ').fill(fixtureConfig.shareholderId);
  await page.getByLabel('የማዛመድ ምክንያት').fill('APP-12 verified tenant-owned shareholder source');
  const mappingResponsePromise = page.waitForResponse((response) =>
    response.url().endsWith('/api/finance/source-mappings')
    && response.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'ማዛመድ ጠይቅ' }).click();
  const mappingResponse = await mappingResponsePromise;
  expect(mappingResponse.status()).toBe(201);
  const mappingTable = page.getByRole('group', { name: 'የምንጭ ሕጋዊ አካል ማዛመድ' });
  const mappingRow = mappingTable.getByRole('row').filter({ hasText: fixtureConfig.shareholderId });
  await expect(mappingRow).toBeVisible();
  await page.getByLabel('የእርምጃ ምክንያት').fill('Creator self-approval must be rejected');
  await mappingRow.getByRole('button', { name: 'አጽድቅ' }).click();
  await expect(page.getByRole('alert')).toBeVisible();

  const mappings = await requestApi(page, fixtureConfig.ownerToken, '/api/finance/source-mappings');
  expect(mappings.status).toBe(200);
  const pendingMapping = mappings.body?.data?.data?.find((item) => item.source_id === fixtureConfig.shareholderId);
  assert.ok(pendingMapping, 'The API must persist the App-created source mapping request.');
  expect(pendingMapping.status).toBe('pending');

  const approved = await requestApi(
    page, fixtureConfig.approverToken,
    '/api/finance/source-mappings/' + pendingMapping.id + '/approve',
    'POST',
    { reason: 'Independent Finance approver confirms the source ownership.' },
  );
  expect(approved.status).toBe(200);
  expect(approved.body?.data?.status).toBe('approved');

  await page.reload();
  await expect(page.getByTestId('finance-workspace')).toBeVisible();
  const approvedMappingTable = page.getByRole('group', { name: 'የምንጭ ሕጋዊ አካል ማዛመድ' });
  const approvedRow = approvedMappingTable.getByRole('row').filter({ hasText: fixtureConfig.shareholderId });
  await expect(approvedRow).toBeVisible();

  const deniedMappingRequest = await requestApi(
    page, fixtureConfig.limitedToken, '/api/finance/source-mappings', 'POST',
    {
      source_type: 'shareholder',
      source_id: fixtureConfig.shareholderId,
      legal_entity_id: fixtureConfig.mainEntityId,
      reason: 'User without mapping management permission',
    },
  );
  expect(deniedMappingRequest.status).toBe(403);

  const dividendHistory = await requestApi(
    page, fixtureConfig.ownerToken,
    '/api/shareholders/' + fixtureConfig.shareholderId + '/dividends',
  );
  expect(dividendHistory.status).toBe(200);
  expect(dividendHistory.body?.success).toBe(true);
  expect(Array.isArray(dividendHistory.body?.data)).toBe(true);

  const limitedDividendHistory = await requestApi(
    page, fixtureConfig.limitedToken,
    '/api/shareholders/' + fixtureConfig.shareholderId + '/dividends',
  );
  expect(limitedDividendHistory.status).toBe(200);
  expect(limitedDividendHistory.body?.success).toBe(true);

  const deniedDividendHistory = await requestApi(
    page, fixtureConfig.noFinanceEntityViewToken,
    '/api/shareholders/' + fixtureConfig.shareholderId + '/dividends',
  );
  expect(deniedDividendHistory.status).toBe(403);

  const foreignDividendHistory = await requestApi(
    page, fixtureConfig.ownerToken,
    '/api/shareholders/' + fixtureConfig.foreignShareholderId + '/dividends',
  );
  expect(foreignDividendHistory.status).toBe(404);

  const shareholderAttendance = await requestApi(
    page, fixtureConfig.ownerToken,
    '/api/governance/shareholders/' + fixtureConfig.shareholderId + '/meeting-attendance',
  );
  expect(shareholderAttendance.status).toBe(200);
  expect(Array.isArray(shareholderAttendance.body?.data)).toBe(true);

  const foreignAttendance = await requestApi(
    page, fixtureConfig.ownerToken,
    '/api/governance/shareholders/' + fixtureConfig.foreignShareholderId + '/meeting-attendance',
  );
  expect(foreignAttendance.status).toBe(404);

  const shareholderProxies = await requestApi(
    page, fixtureConfig.ownerToken,
    '/api/governance/proxy-authorizations?shareholder_id=' + fixtureConfig.shareholderId,
  );
  expect(shareholderProxies.status).toBe(200);
  expect(Array.isArray(shareholderProxies.body?.data)).toBe(true);

  const holdingLedger = await requestApi(
    page, fixtureConfig.ownerToken,
    '/api/shareholders/holdings?shareholder_id=' + fixtureConfig.shareholderId + '&include_entries=true',
  );
  expect(holdingLedger.status).toBe(200);
  expect(Array.isArray(holdingLedger.body?.data)).toBe(true);
});
