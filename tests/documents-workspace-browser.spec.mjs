import { expect, test } from '@playwright/test';

const baseUrl = process.env.DOCUMENTS_WORKSPACE_APP_URL ?? 'http://127.0.0.1:4178/';

async function installApi(page) {
  const captured = { create: null, update: null, submit: null, upload: null };
  let workflow = {
    id: 41, uuid: 'd7a1f2c0-0000-4000-8000-000000000041', title: 'የሙከራ ደብዳቤ',
    document_type_number: '01', status: 'draft', workflow_revision: 0,
    content_revision: 1, updated_at: '2027-01-02T08:00:00Z',
    submitted_file_id: null, submitted_file_version: null,
  };
  let content = [{ type: 'paragraph', text: 'ሰላም ዓለም' }];
  let revision = 1;

  await page.route('**/api/documents/categories', (route) => route.fulfill({
    status: 200, contentType: 'application/json',
    body: JSON.stringify({ success: true, data: [{ numeric_code: '01', legacy_code: 'LET', category: 'correspondence', name_am: 'ደብዳቤ', name_en: 'Letter', direction: 'outgoing' }] }),
  }));
  await page.route('**/api/documents/issuers', (route) => route.fulfill({
    status: 200, contentType: 'application/json',
    body: JSON.stringify({ success: true, data: {
      legal_entities: [{ id: 3, code: '01', name_am: 'ማዕሌ አርና', name_en: 'Maale Arna' }],
      organization_units: [{ id: 8, legal_entity_id: 3, code: '01', name_am: 'ዋና መሥሪያ ቤት', name_en: 'Head Office' }],
    } }),
  }));
  await page.route('**/api/documents/templates**', (route) => route.fulfill({
    status: 200, contentType: 'application/json',
    body: JSON.stringify({ success: true, data: { data: [], current_page: 1, last_page: 1, total: 0 } }),
  }));
  await page.route('**/api/documents/workflows**', async (route) => {
    if (route.request().method() === 'GET') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: { data: [workflow], current_page: 1, last_page: 1, total: 1 } }) });
    }
    if (route.request().method() === 'POST') {
      captured.create = route.request().postDataJSON();
      return route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ success: true, data: workflow }) });
    }
    return route.fulfill({ status: 405, body: '{}' });
  });
  await page.route('**/api/documents/workflows/41/content', async (route) => {
    captured.update = route.request().postDataJSON();
    revision += 1;
    workflow = { ...workflow, title: captured.update.title, content_revision: revision };
    content = captured.update.content;
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: workflow }) });
  });
  await page.route('**/api/documents/workflows/41/preview', (route) => route.fulfill({
    status: 200, contentType: 'application/json',
    body: JSON.stringify({ success: true, data: {
      workflow_id: 41, workflow_status: workflow.status, content_revision: revision,
      content_sha256: 'a'.repeat(64), content, immutable: workflow.status !== 'draft',
      preview_stage: workflow.status === 'draft' ? 'draft' : 'submitted',
      submitted_file_id: workflow.submitted_file_id, submitted_file_version: workflow.submitted_file_version,
    } }),
  }));
  await page.route('**/api/files/upload', async (route) => {
    captured.upload = true;
    return route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ success: true, data: { id: 77, version: 1, original_name: 'document.html' } }) });
  });
  await page.route('**/api/documents/workflows/41/submit', async (route) => {
    captured.submit = route.request().postDataJSON();
    workflow = { ...workflow, status: 'submitted', workflow_revision: 1, submitted_file_id: 77, submitted_file_version: 1 };
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: workflow }) });
  });
  return captured;
}

test.describe('ARNA Documents workspace P1', () => {
  test('creates a draft, previews Amharic content, and requires preview before submission', async ({ page }) => {
    await page.addInitScript(() => { window.__documentsPrintCalled = false; window.print = () => { window.__documentsPrintCalled = true; }; });
    const captured = await installApi(page);
    await page.goto(new URL('/tests/fixtures/documents-workspace-browser.html', baseUrl).toString());
    await expect(page.getByRole('heading', { name: 'ሰነዶች', exact: true })).toBeVisible();

    await page.getByTestId('document-entity').selectOption('3');
    await page.getByTestId('document-unit').selectOption('8');
    await page.getByTestId('document-title').fill('የሙከራ ደብዳቤ');
    await page.getByTestId('document-create').click();
    expect(captured.create).toMatchObject({ legal_entity_id: 3, organization_unit_id: 8, document_type_number: '01' });

    await expect(page.getByTestId('document-submit')).toBeDisabled();
    const paragraph = page.getByTestId('document-content-editor').locator('textarea').first();
    await paragraph.fill('ሰላም ዓለም');
    await page.getByTestId('document-preview').click();
    await expect(page.getByTestId('document-preview-area')).toContainText('ሰላም ዓለም');
    await expect(page.getByTestId('document-submit')).toBeEnabled();
    await page.getByTestId('document-submit').click();
    await expect.poll(() => captured.upload).toBe(true);
    await expect.poll(() => captured.submit).not.toBeNull();
    expect(captured.submit).toMatchObject({ expected_content_revision: 2, file_id: 77, file_version: 1 });
    await page.getByTestId('document-print').click();
    await expect.poll(() => page.evaluate(() => window.__documentsPrintCalled)).toBe(true);
  });
});
