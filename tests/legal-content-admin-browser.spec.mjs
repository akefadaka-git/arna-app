import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const baseUrl = process.env.LEGAL_CONTENT_APP_URL ?? 'http://127.0.0.1:4187/';
const record = {
  id: 41, uuid: 'legal-qa-41', document_key: 'QA-POLICY-01',
  document_class: 'policy', slug: 'qa-policy-01', primary_locale: 'am',
  lifecycle_state: 'draft', last_event_sequence: 2,
};
const events = [
  { id: 1, sequence: 1, event_type: 'draft_created', from_state: null, to_state: 'draft', occurred_at: '2026-12-20T09:00:00Z' },
  { id: 2, sequence: 2, event_type: 'version_created', from_state: 'draft', to_state: 'draft', occurred_at: '2026-12-20T09:05:00Z' },
];
const evidenceLink = {
  id: 7, evidence_kind: 'supporting_instrument', description: 'Verified source record',
  file_id: 55, file_version: 3, immutable_file_version_id: 503,
  sha256: 'a'.repeat(64),
};

async function mountLegalContent(page) {
  const calls = [];
  let lifecycle = 'draft';
  let hasVersion = true;
  let links = [];
  await page.route('**/api/admin/legal-content**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/\/$/, '');
    const method = request.method();
    const body = request.postDataJSON?.() ?? null;
    calls.push({ path, method, body });

    const respond = (data, status = 200) => route.fulfill({
      status, contentType: 'application/json',
      body: JSON.stringify({ success: true, data }),
    });
    if (path === '/api/admin/legal-content' && method === 'GET') {
      return respond([{ ...record, lifecycle_state: lifecycle }]);
    }
    if (path === '/api/admin/legal-content' && method === 'POST') {
      return respond({ ...record, id: 41 }, 201);
    }
    if (path === '/api/admin/legal-content/41/events' && method === 'GET') return respond(events);
    if (path === '/api/admin/legal-content/41' && method === 'GET') {
      return respond({
        document: { ...record, lifecycle_state: lifecycle },
        head: { lifecycle_state: lifecycle, draft_version_set_id: hasVersion ? 71 : null, last_event_sequence: events.length },
        versions: [{ id: 71, revision: 1, materiality: 'minor', manifest_sha256: 'b'.repeat(64), created_at: '2026-12-20T09:05:00Z' }],
        locale_versions: [],
        evidence_links: links,
        reviews: [],
      });
    }
    if (path === '/api/admin/legal-content/41/versions' && method === 'POST') {
      hasVersion = true;
      calls.at(-1).body = body;
      return respond({ id: 71, revision: 1 }, 201);
    }
    if (path === '/api/admin/legal-content/41/submit' && method === 'POST') {
      lifecycle = 'submitted';
      return respond({ lifecycle_state: lifecycle });
    }
    if (path === '/api/admin/legal-content/41/reviews' && method === 'POST') return respond({ id: 81 }, 201);
    if (path === '/api/admin/legal-content/41/return' && method === 'POST') {
      lifecycle = 'returned';
      return respond({ lifecycle_state: lifecycle });
    }
    if (path === '/api/admin/legal-content/41/reject' && method === 'POST') {
      lifecycle = 'rejected';
      return respond({ lifecycle_state: lifecycle });
    }
    if (path === '/api/admin/legal-content/41/evidence-links' && method === 'POST') {
      links = [evidenceLink];
      return respond(evidenceLink, 201);
    }
    return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ success: false }) });
  });

  await page.goto(new URL('/tests/fixtures/legal-content-admin-browser.html', baseUrl).toString());
  await expect(page.getByTestId('legal-compliance-route-root')).toBeVisible();
  await expect(page.getByTestId('legal-compliance-library')).toBeVisible();
  return calls;
}

test.describe('ARNA Legal Content Admin browser acceptance', () => {
  test('creates a draft, opens it and submits an Amharic/English version', async ({ page }) => {
    const calls = await mountLegalContent(page);
    const create = page.getByTestId('legal-compliance-library').locator('form').first();
    await create.getByLabel('መለያ').fill('QA-POLICY-01');
    await create.getByRole('button', { name: 'አዲስ ረቂቅ ፍጠር' }).click();
    await expect(page.getByTestId('legal-content-row-41')).toBeVisible();
    await page.getByTestId('legal-content-row-41').getByRole('button').click();
    await expect(page.getByTestId('legal-compliance-version-editor')).toBeVisible();

    const editor = page.getByTestId('legal-compliance-version-editor');
    const form = editor.locator('form');
    await form.getByLabel('Change summary').fill('Initial bilingual policy content');
    await form.locator('fieldset').nth(0).getByLabel('Title').fill('የሙከራ ፖሊሲ');
    await form.locator('fieldset').nth(0).getByLabel('Body').fill('ይህ የሙከራ ይዘት ነው።');
    await form.locator('fieldset').nth(1).getByLabel('Title').fill('QA Policy');
    await form.locator('fieldset').nth(1).getByLabel('Body').fill('This is test policy content.');
    await form.getByRole('button', { name: 'አስቀምጥ' }).click();
    await expect.poll(() => calls.some((call) => call.path.endsWith('/versions') && call.method === 'POST')).toBe(true);
    const versionCall = calls.find((call) => call.path.endsWith('/versions'));
    expect(versionCall.body.locales.am.title).toBe('የሙከራ ፖሊሲ');
    expect(versionCall.body.locales.en.title).toBe('QA Policy');

    await editor.getByRole('button', { name: 'ለግምገማ አስገባ' }).click();
    await expect.poll(() => calls.some((call) => call.path.endsWith('/submit'))).toBe(true);
  });

  test('records review and return decision with a reason', async ({ page }) => {
    const calls = await mountLegalContent(page);
    await page.getByTestId('legal-content-row-41').getByRole('button').click();
    await page.getByTestId('legal-compliance-version-editor').getByRole('button', { name: 'ለግምገማ አስገባ' }).click();
    await expect.poll(() => calls.some((call) => call.path.endsWith('/submit'))).toBe(true);
    await page.getByTestId('legal-compliance-section-navigation').getByRole('button', { name: 'የግምገማ ቦታ' }).click();
    const review = page.getByTestId('legal-compliance-review-workspace');
    await review.getByLabel('Review dimension').fill('content');
    await review.getByLabel('Reviewer capacity').fill('legal_reviewer');
    await review.getByLabel('ዝርዝር ምክንያት').first().fill('The content needs a clearer clause.');
    await review.getByRole('button', { name: 'ግምገማ መዝግብ' }).click();
    await expect.poll(() => calls.some((call) => call.path.endsWith('/reviews'))).toBe(true);
    await review.getByLabel('ዝርዝር ምክንያት').last().fill('Please clarify clause 4 and resubmit.');
    await review.getByRole('button', { name: 'ለማሻሻያ መልስ' }).click();
    await expect.poll(() => calls.some((call) => call.path.endsWith('/return'))).toBe(true);
  });

  test('links immutable evidence, reads event history and keeps approval/publication disabled', async ({ page }) => {
    const calls = await mountLegalContent(page);
    await page.getByTestId('legal-content-row-41').getByRole('button').click();
    await page.getByTestId('legal-compliance-section-navigation').getByRole('button', { name: 'የማስረጃ መዝገብ' }).click();
    const evidence = page.getByTestId('legal-compliance-evidence-register');
    await evidence.getByLabel('File ID').fill('55');
    await evidence.getByLabel('Captured file version').fill('3');
    await evidence.getByLabel('Immutable evidence version ID').fill('503');
    await evidence.getByLabel('Evidence kind').fill('supporting_instrument');
    await evidence.getByLabel('Description').fill('Verified source record');
    await evidence.getByRole('button', { name: 'የማይለወጥ ማስረጃ አገናኝ' }).click();
    await expect.poll(() => calls.some((call) => call.path.endsWith('/evidence-links'))).toBe(true);

    await page.getByTestId('legal-compliance-section-navigation').getByRole('button', { name: 'ስሪትና ማህደር' }).click();
    await expect(page.getByTestId('legal-compliance-version-archive')).toContainText('version_created');
    expect(calls.some((call) => call.path.endsWith('/events'))).toBe(true);

    await page.getByTestId('legal-compliance-section-navigation').getByRole('button', { name: 'የማጽደቅ ቦታ' }).click();
    const approval = page.getByTestId('legal-compliance-approval-workspace');
    await expect(approval).toContainText('አልተነቃም');
    await expect(approval.getByRole('button')).toHaveCount(0);
    await page.getByTestId('legal-compliance-section-navigation').getByRole('button', { name: 'የህትመት አስተዳደር' }).click();
    const publication = page.getByTestId('legal-compliance-publication-manager');
    await expect(publication).toContainText('አልተነቃም');
    await expect(publication.getByRole('button')).toHaveCount(0);
  });

  test('legal workspace browser surface has no automated WCAG violations', async ({ page }) => {
    await mountLegalContent(page);
    const results = await new AxeBuilder({ page }).include('.legal-compliance-route').analyze();
    expect(results.violations).toEqual([]);
  });
});
