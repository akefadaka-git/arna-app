import { expect, test } from '@playwright/test';

const baseUrl = process.env.GOVERNANCE_FORM01_APP_URL ?? 'http://127.0.0.1:4182/';

const candidate = {
  id: 101, public_id: 'P-00101',
  first_name_am: 'አከፋ', father_name_am: 'ዳካ', grandfather_name_am: 'ገብረ',
  first_name_en: 'Akefa', father_name_en: 'Daka', grandfather_name_en: 'Gebre',
  phone: '+251911000101', address: 'Addis Ababa',
};
const nominator = {
  shareholder_id: 201, person_id: 202, public_id: 'P-00202',
  first_name_am: 'ማርያም', father_name_am: 'አለሙ', grandfather_name_am: 'ተስፋ',
  first_name_en: 'Mariam', father_name_en: 'Alemu', grandfather_name_en: 'Tesfa',
  phone: '+251911000202', address: 'Addis Ababa',
};

async function mount(page, lang = 'en') {
  await page.route('**/api/governance/elections/41/nomination-form-context', route =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: { can_select_nominator: true, nominator: null } }) }));
  await page.route('**/api/governance/elections/41/nomination-candidates/search**', route =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: [candidate] }) }));
  await page.route('**/api/governance/elections/41/nomination-shareholders/search**', route =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: [nominator] }) }));
  await page.goto(new URL('/tests/fixtures/governance-form01-browser.html?lang=' + lang, baseUrl).toString());
  await expect(page.locator('.director-nomination-form')).toBeVisible();
}
function captureSubmit(page) {
  const captured = { payload: null };
  page.route('**/api/governance/elections/41/nominations', async route => {
    captured.payload = route.request().postDataJSON();
    return route.fulfill({
      status: 201, contentType: 'application/json',
      body: JSON.stringify({ success: true, data: {
        id: 501, candidate_id: 301, application_number: 'ARNA-EL-41-000501',
        committee_status: 'pending_receipt', committee_received_at: null, committee_received_by_name: null,
      } }),
    });
  });
  return captured;
}

test.describe('ARNA Form 01 nomination and consent browser acceptance', () => {
  test('renders Amharic labels and prints the blank paper form without app shell or controls', async ({ page }) => {
    await mount(page, 'am');
    await expect(page.getByRole('heading', { name: 'የዳይሬክተር ዕጩ ማቅረቢያና ስምምነት ቅጽ' })).toBeVisible();
    await page.getByRole('button', { name: 'ባዶ ቅጹን አትም' }).click();
    await expect(page.locator('.blank-print-preview')).toBeVisible();
    await page.evaluate(() => { window.__printCalls = 0; window.print = () => { window.__printCalls += 1; }; });
    await page.getByRole('button', { name: 'ባዶ ቅጹን አትም' }).click();
    expect(await page.evaluate(() => window.__printCalls)).toBe(1);
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('.blank-print-preview')).toHaveCSS('visibility', 'visible');
    await expect(page.locator('.blank-print-preview .form-actions')).toHaveCSS('display', 'none');
    await expect(page.locator('.director-nomination-form > header')).toHaveCSS('visibility', 'hidden');
  });

  test('prints the completed bilingual form, persists the signed fields, and prints committee receipt state after save', async ({ page }) => {
    const captured = captureSubmit(page);
    await mount(page, 'en');
    await page.getByLabel('Type the candidate full name').fill('Akefa');
    await page.getByRole('option').filter({ hasText: 'Akefa Daka Gebre' }).click();
    await page.getByLabel('Type the nominator full name').fill('Mariam');
    await page.getByRole('option').filter({ hasText: 'Mariam Alemu Tesfa' }).click();
    await page.getByLabel('Signature (full name)').nth(0).fill('Mariam Alemu');
    await page.locator('input[type="date"]').nth(0).fill('2026-12-20');
    await page.getByLabel('Signature (full name)').nth(1).fill('Akefa Daka');
    await page.locator('input[type="date"]').nth(1).fill('2026-12-20');
    await page.getByRole('button', { name: 'Preview form' }).click();
    await expect(page.getByRole('heading', { name: 'Director Candidate Nomination and Consent Form — Completed form preview' })).toBeVisible();
    await expect(page.getByText('I accept my nomination as a director candidate and confirm that the information in this form is accurate.')).toBeVisible();
    await page.evaluate(() => { window.__printCalls = 0; window.print = () => { window.__printCalls += 1; }; });
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('.form-preview')).toHaveCSS('visibility', 'visible');
    await expect(page.locator('.form-preview .form-actions')).toHaveCSS('display', 'none');
    await expect(page.locator('.director-nomination-form > header')).toHaveCSS('visibility', 'hidden');
    await page.emulateMedia({ media: 'screen' });
    await page.getByRole('button', { name: 'Save application' }).click();
    await expect.poll(() => captured.payload).not.toBeNull();
    expect(captured.payload).toMatchObject({
      candidate_person_id: 101,
      nominator_shareholder_id: 201,
      candidate_signature: 'Akefa Daka',
      candidate_signed_date: '2026-12-20',
      nominator_signature: 'Mariam Alemu',
      nominator_signed_date: '2026-12-20',
    });
    await expect(page.getByText('ARNA-EL-41-000501', { exact: true })).toBeVisible();
    await expect(page.getByText('Awaiting Election Committee receipt')).toBeVisible();
    await expect(page.locator('.form-preview')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Print completed form' })).toBeVisible();
    await page.getByRole('button', { name: 'Print completed form' }).click();
    expect(await page.evaluate(() => window.__printCalls)).toBe(1);
  });
});
