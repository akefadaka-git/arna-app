import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const baseUrl = process.env.FINANCE_WORKSPACE_APP_URL ?? 'http://127.0.0.1:4180/';

const entities = [
  { id: 71, tenant_id: 9001, code: 'HQ', name_en: 'Head Office', name_am: 'ዋና መሥሪያ ቤት', base_currency: 'ETB', status: 'active' },
  { id: 72, tenant_id: 9001, code: 'BR1', name_en: 'Branch One', name_am: 'ቅርንጫፍ አንድ', base_currency: 'ETB', status: 'active' },
];

const accountRows = [
  { id: 701, code: '1000', name_en: 'Cash', name_am: 'ጥሬ ገንዘብ', account_type: 'asset', normal_balance: 'debit', status: 'active', is_posting_allowed: true },
  { id: 702, code: '3000', name_en: 'Capital', name_am: 'ካፒታል', account_type: 'equity', normal_balance: 'credit', status: 'active', is_posting_allowed: true },
];

function page(data) {
  return { data, current_page: 1, last_page: 1, per_page: 50, total: data.length };
}

async function installFinanceApi(pageObject) {
  const captured = { draft: null, posts: [], mappingRequests: [], mappingActions: [], dimensionRequests: [], valueRequests: [] };
  let journals = [];
  let mappings = [];
  let dimensions = [{ id: 101, legal_entity_id: 71, code: 'DEPT', dimension_type: 'department', name_en: 'Department', name_am: 'ክፍል', status: 'active', is_required_for_post: true }];
  let values = [{ id: 201, dimension_id: 101, parent_id: null, code: 'FIN', name_en: 'Finance', name_am: 'ፋይናንስ', status: 'active', effective_from: '2026-10-01', effective_to: null }];
  const documents = [{ id: 301, legal_entity_id: 71, document_id: 401, source_domain: 'finance', source_type: 'trial_balance', source_id: 'tb:2026-10', purpose: 'reconciliation_evidence', is_primary: false, linked_at: '2026-11-30T08:00:00Z', document: { canonical_number: 'ማዓ/01/01/08/2019/0001', document_type_code: 'RPT', document_type_number: '08', title: 'October Trial Balance', status: 'issued', issued_at: '2026-11-30T08:00:00Z', file_id: 501, file_version: 1, file_sha256: 'abc123' } }];
  await pageObject.route('**/api/finance/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/^.*\/api\/finance/, '/api/finance');
    const method = request.method();

    if (method === 'GET' && path === '/api/finance/entities') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: page(entities) }) });
    }
    if (method === 'GET' && path === '/api/finance/accounts') {
      const rows = url.searchParams.get('legal_entity_id') === '72' ? accountRows.map((item) => ({ ...item, id: item.id + 100 })) : accountRows;
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: page(rows) }) });
    }
    if (method === 'GET' && path === '/api/finance/periods') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: page([{ id: 81, code: 'FY-2019', starts_on: '2026-07-08', ends_on: '2027-07-07', status: 'open' }]) }) });
    }
    if (method === 'GET' && path === '/api/finance/journals') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: page(journals) }) });
    }
    if (method === 'GET' && path === '/api/finance/trial-balance') {
      const entityId = Number(url.searchParams.get('legal_entity_id'));
      const asOf = url.searchParams.get('as_of');
      const amount = entityId === 72 ? '250.0000' : '100.0000';
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            legal_entity_id: entityId,
            as_of: asOf,
            as_of_ec: entityId === 72 ? '2019-03-17' : '2019-03-16',
            currency: 'ETB',
            accounts: [{ id: entityId * 10, code: '1000', name_en: 'Cash', name_am: 'ጥሬ ገንዘብ', account_type: 'asset', debit_total: amount, credit_total: '0.0000', net_debit: amount, net_credit: '0.0000' }],
            summary: { total_debits: amount, total_credits: amount, difference: '0.0000', is_balanced: true },
          },
        }),
      });
    }
    if (method === 'GET' && path === '/api/finance/dimensions') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: page(dimensions) }) });
    }
    if (method === 'GET' && path === '/api/finance/documents') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: page(documents) }) });
    }
    const dimensionValuesMatch = path.match(/^\/api\/finance\/dimensions\/(\d+)\/values$/);
    if (method === 'GET' && dimensionValuesMatch) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: page(values.filter((item) => item.dimension_id === Number(dimensionValuesMatch[1]))) }) });
    }
    if (method === 'POST' && path === '/api/finance/dimensions') {
      const body = request.postDataJSON();
      captured.dimensionRequests.push(body);
      const created = { id: 102, legal_entity_id: body.legal_entity_id, code: body.code, dimension_type: body.dimension_type, name_en: body.name_en, name_am: body.name_am, status: 'active', is_required_for_post: body.is_required_for_post };
      dimensions = [...dimensions, created];
      return route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ success: true, data: created }) });
    }
    if (method === 'POST' && dimensionValuesMatch) {
      const body = request.postDataJSON();
      captured.valueRequests.push({ dimensionId: Number(dimensionValuesMatch[1]), body });
      const created = { id: 202, dimension_id: Number(dimensionValuesMatch[1]), parent_id: body.parent_id ?? null, code: body.code, name_en: body.name_en, name_am: body.name_am, status: 'active', effective_from: body.effective_from, effective_to: body.effective_to };
      values = [...values, created];
      return route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ success: true, data: created }) });
    }
    if (method === 'GET' && path === '/api/finance/source-mappings') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: page(mappings) }) });
    }
    if (method === 'POST' && path === '/api/finance/journals') {
      captured.draft = request.postDataJSON();
      const journal = { id: 901, journal_number: captured.draft.journal_number, effective_date: '2026-11-29', status: 'draft', currency: 'ETB', description: captured.draft.description };
      journals = [journal, ...journals];
      return route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ success: true, data: journal }) });
    }
    const postMatch = path.match(/^\/api\/finance\/journals\/(\d+)\/post$/);
    if (method === 'POST' && postMatch) {
      captured.posts.push(Number(postMatch[1]));
      journals = journals.map((journal) => journal.id === Number(postMatch[1]) ? { ...journal, status: 'posted' } : journal);
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: journals[0] }) });
    }
    if (method === 'POST' && path === '/api/finance/source-mappings') {
      captured.mappingRequests.push(request.postDataJSON());
      const mapping = { id: 1001, tenant_id: 9001, legal_entity_id: 71, source_type: 'shareholder', source_id: '5501', status: 'pending', mapping_reason: 'Verified source owner' };
      mappings = [mapping, ...mappings];
      return route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ success: true, data: mapping }) });
    }
    const mappingMatch = path.match(/^\/api\/finance\/source-mappings\/(\d+)\/(approve|revoke)$/);
    if (method === 'POST' && mappingMatch) {
      captured.mappingActions.push({ id: Number(mappingMatch[1]), action: mappingMatch[2], body: request.postDataJSON() });
      mappings = mappings.map((mapping) => mapping.id === Number(mappingMatch[1]) ? { ...mapping, status: mappingMatch[2] === 'approve' ? 'approved' : 'revoked' } : mapping);
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: mappings[0] }) });
    }
    return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ success: false, error: { message: 'Unexpected Finance API route' } }) });
  });
  return captured;
}

async function mount(pageObject) {
  await pageObject.goto(new URL('/tests/fixtures/finance-workspace-browser.html', baseUrl).toString());
  await expect(pageObject.getByTestId('finance-workspace')).toBeVisible();
  await expect(pageObject.getByRole('heading', { name: 'ፋይናንስ' })).toBeVisible();
}

test.describe('ARNA Finance workspace', () => {
  test('creates a balanced decimal-string draft and posts only after explicit confirmation', async ({ page }) => {
    const captured = await installFinanceApi(page);
    page.on('dialog', (dialog) => dialog.accept());
    await mount(page);

    await page.getByLabel('የጆርናል ቁጥር').fill('QA-JRN-001');
    await page.getByLabel('የተፈጻሚነት ቀን (ዓ.ም.)').fill('2019-03-16');
    await page.getByLabel('መግለጫ').fill('Browser QA balanced journal');
    const lines = page.locator('.finance-workspace__line');
    await lines.nth(0).getByLabel('አካውንት').selectOption('701');
    await lines.nth(0).getByLabel('ዴቢት').fill('100.2500');
    await lines.nth(0).getByLabel('ክሬዲት').fill('0');
    await lines.nth(1).getByLabel('አካውንት').selectOption('702');
    await lines.nth(1).getByLabel('ዴቢት').fill('0');
    await lines.nth(1).getByLabel('ክሬዲት').fill('100.2500');
    const requiredDimensionSelectors = page.locator('[data-testid="finance-line-dimension-DEPT"]');
    await expect(requiredDimensionSelectors).toHaveCount(2);
    const createButton = page.getByRole('button', { name: 'ረቂቅ ጆርናል ፍጠር' });
    await expect(createButton).toBeDisabled();
    await requiredDimensionSelectors.nth(0).selectOption('201');
    await requiredDimensionSelectors.nth(1).selectOption('201');
    await expect(createButton).toBeEnabled();
    const draftDiagnostics = await createButton.evaluate((button) => ({
      disabled: button.disabled,
      inputs: [...button.closest('form').querySelectorAll('input, select, textarea')].map((field) => ({
        tag: field.tagName,
        value: field.value,
        required: field.required,
        disabled: field.disabled,
      })),
      accountRows: [...document.querySelectorAll('.finance-workspace__line select')].map((select) => ({
        value: select.value,
        options: [...select.options].map((option) => ({ value: option.value, text: option.textContent })),
      })),
    }));
    if (await createButton.isDisabled()) throw new Error(`Journal draft remained disabled: ${JSON.stringify(draftDiagnostics)}`);
    await page.getByRole('button', { name: 'ረቂቅ ጆርናል ፍጠር' }).click();
    await expect.poll(() => captured.draft).not.toBeNull();
    expect(captured.draft).toMatchObject({
      legal_entity_id: 71,
      journal_number: 'QA-JRN-001',
      effective_date_ec: '2019-03-16',
      currency: 'ETB',
      lines: [
        { account_id: 701, debit_amount: '100.2500', credit_amount: '0', dimensions: [{ dimension_id: 101, dimension_value_id: 201 }] },
        { account_id: 702, debit_amount: '0', credit_amount: '100.2500', dimensions: [{ dimension_id: 101, dimension_value_id: 201 }] },
      ],
    });
    expect(captured.posts).toEqual([]);

    const journalRow = page.getByRole('row').filter({ hasText: 'QA-JRN-001' });
    await journalRow.getByRole('button', { name: 'መዝገብ ላይ ለጥፍ' }).click();
    await expect.poll(() => captured.posts).toEqual([901]);
  });

  test('switches legal entities without showing stale trial-balance data', async ({ page }) => {
    await installFinanceApi(page);
    await mount(page);
    await expect(page.getByText('100.0000 ETB').first()).toBeVisible();
    await page.locator('.finance-workspace__filters select').selectOption('72');
    await expect(page.getByText('250.0000 ETB').first()).toBeVisible();
    await expect(page.getByText('100.0000 ETB')).toHaveCount(0);
    await expect(page.getByText('E.C. 2019-03-17')).toBeVisible();
  });

  test('source mapping requests and approvals are explicit and reason-backed', async ({ page }) => {
    const captured = await installFinanceApi(page);
    await mount(page);
    await page.getByLabel('የምንጭ መለያ').fill('5501');
    await page.getByLabel('የማዛመድ ምክንያት').fill('Verified source owner');
    await page.getByRole('button', { name: 'ማዛመድ ጠይቅ' }).click();
    await expect.poll(() => captured.mappingRequests.length).toBe(1);
    expect(captured.mappingRequests[0]).toMatchObject({ source_type: 'shareholder', source_id: '5501', legal_entity_id: 71 });
    await page.getByLabel('የእርምጃ ምክንያት').fill('Owner-approved mapping');
    await page.getByRole('button', { name: 'አጽድቅ' }).click();
    await expect.poll(() => captured.mappingActions.length).toBe(1);
    expect(captured.mappingActions[0]).toMatchObject({ id: 1001, action: 'approve', body: { reason: 'Owner-approved mapping' } });
  });

  test('responsive workspace controls pass automated accessibility checks', async ({ page }) => {
    await installFinanceApi(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await mount(page);
    const results = await new AxeBuilder({ page }).include('.finance-workspace').analyze();
    expect(results.violations).toEqual([]);
    const dimensions = await page.evaluate(() => ({ viewport: window.innerWidth, document: document.documentElement.scrollWidth }));
    if (dimensions.document > dimensions.viewport + 2) {
      const overflow = await page.evaluate(() => [...document.querySelectorAll('body *')]
        .map((element) => ({ element, rect: element.getBoundingClientRect() }))
        .filter(({ element, rect }) => rect.right > window.innerWidth + 1 && rect.width > 0)
        .slice(0, 20)
        .map(({ element, rect }) => ({ tag: element.tagName, className: element.className, right: Math.round(rect.right), width: Math.round(rect.width), scrollWidth: element.scrollWidth, clientWidth: element.clientWidth })));
      throw new Error(`Finance workspace horizontal overflow: ${JSON.stringify({ dimensions, overflow })}`);
    }
  });
});


test('Documents references and entity-scoped dimensions integrate through the Finance workspace', async ({ page }) => {
  const captured = await installFinanceApi(page);
  await mount(page);

  const panel = page.getByTestId('finance-documents-dimensions');
  await expect(panel).toBeVisible();
  await expect(panel.getByText(/department · DEPT/)).toBeVisible();
  await expect(panel.getByText('ማዓ/01/01/08/2019/0001', { exact: true })).toBeVisible();
  await expect(panel.getByText(/October Trial Balance/)).toBeVisible();

  await panel.getByLabel('Code', { exact: true }).first().fill('PROJECT');
  await panel.getByLabel('English name', { exact: true }).first().fill('Project');
  await panel.getByRole('button', { name: 'Create dimension' }).click();
  await expect.poll(() => captured.dimensionRequests.length).toBe(1);
  expect(captured.dimensionRequests[0]).toMatchObject({
    legal_entity_id: 71,
    code: 'PROJECT',
    dimension_type: 'department',
    name_en: 'Project',
    is_required_for_post: false,
  });

  await panel.getByLabel('Code', { exact: true }).nth(1).fill('OPS');
  await panel.getByLabel('English name', { exact: true }).nth(1).fill('Operations');
  await panel.getByRole('button', { name: 'Create value' }).click();
  await expect.poll(() => captured.valueRequests.length).toBe(1);
  expect(captured.valueRequests[0]).toMatchObject({
    dimensionId: 102,
    body: { legal_entity_id: 71, code: 'OPS', name_en: 'Operations' },
  });
});
