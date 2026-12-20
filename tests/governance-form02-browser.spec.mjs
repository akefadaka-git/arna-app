import { expect, test } from '@playwright/test';

const baseUrl = process.env.GOVERNANCE_FORM02_APP_URL ?? 'http://127.0.0.1:4185/';

test.describe('ARNA Form 02 candidate application receipt browser acceptance', () => {
  test('records the bilingual committee receipt, reload-ready values and isolated print output', async ({ page }) => {
    let payload = null;
    await page.route('**/api/governance/elections/41/nominations/501/committee-status', async route => {
      payload = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            id: 501,
            application_number: 'ARNA-EL-41-000501',
            submitted_at: '2026-12-20T06:00:00Z',
            nominator_phone: '+251911000202',
            committee_status: 'received',
            committee_received_at: '2026-12-20T07:00:00Z',
            committee_received_by_user_id: 77,
            committee_received_by_name: 'Election Committee Secretary',
            committee_signature: 'Election Committee Secretary',
            committee_signed_date: '2026-12-20',
            committee_signed_at: '2026-12-20T07:00:00Z',
          },
        }),
      });
    });
    await page.goto(new URL('/tests/fixtures/governance-form02-browser.html?lang=am', baseUrl).toString());
    await expect(page.locator('#form02-receipt-title')).toBeVisible();
    await expect(page.getByText('ARNA-EL-41-000501')).toBeVisible();
    await expect(page.getByText('ማመልከቻው መቅረቡንና መቀበሉን ብቻ ያረጋግጣል', { exact: false })).toBeVisible();

    await page.locator('.receipt-editor select').selectOption('received');
    await page.locator('.receipt-editor input[autocomplete="name"]').fill('Election Committee Secretary');
    await page.locator('.receipt-editor input[type="date"]').fill('2026-12-20');
    await page.getByRole('button', { name: 'መቀበያውን መዝግብ' }).click();

    await expect.poll(() => payload).toMatchObject({
      committee_status: 'received',
      committee_signature: 'Election Committee Secretary',
      committee_signed_date: '2026-12-20',
    });
    await expect(page.getByRole('status').filter({ hasText: 'የመቀበያ ውሳኔ ተመዝግቧል' })).toBeVisible();
    await expect(page.locator('.receipt-fields')).toContainText('Election Committee Secretary');
    await expect(page.locator('.receipt-fields')).toContainText('2026-12-20');
    await expect(page.locator('.receipt-editor')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'ቅጹን አትም' })).toBeVisible();

    await page.evaluate(() => { window.__printCalls = 0; window.print = () => { window.__printCalls += 1; }; });
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('.receipt-print')).toHaveCSS('visibility', 'visible');
    await expect(page.locator('.receipt-editor')).toHaveCount(0);
    await expect(page.locator('.receipt-heading')).toHaveCSS('visibility', 'hidden');
    await page.emulateMedia({ media: 'screen' });
    await page.getByRole('button', { name: 'ቅጹን አትም' }).click();
    expect(await page.evaluate(() => window.__printCalls)).toBe(1);
  });

  test('keeps receipt mutation controls hidden for a read-only viewer', async ({ page }) => {
    await page.goto(new URL('/tests/fixtures/governance-form02-browser.html?lang=en&manage=false', baseUrl).toString());
    await expect(page.locator('#form02-receipt-title')).toBeVisible();
    await expect(page.locator('.receipt-editor')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Print receipt' })).toHaveCount(0);
    await expect(page.locator('.receipt-print')).toContainText('ARNA-EL-41-000501');
  });
});
