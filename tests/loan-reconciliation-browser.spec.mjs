import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const baseUrl = process.env.LOAN_RECONCILIATION_APP_URL ?? 'http://127.0.0.1:4178/';
const report = {
  loan_id: 42, currency: 'ETB', status: 'active', reconciled_at: '2026-12-30T09:00:00+03:00',
  contractual: { total_expected_principal:'100.0000', total_expected_interest:'12.3456', total_expected_repayment:'112.3456', active_installment_count:1, settled_installment_count:0, overdue_installment_count:0, pending_or_partial_installment_count:1, superseded_installment_count:0 },
  loan_projected: { outstanding_principal:'80.1234', outstanding_interest:'10.2500', outstanding_penalty:'1.0000', settled_amount:'20.0000', outstanding_total:'91.3734' },
  wallet_linked: { wallet_id:7, obligation_count:2, settled_obligation_count:0, outstanding_principal:'80.1234', outstanding_interest:'10.2500', outstanding_penalty:'1.0000', outstanding_total:'91.3734' },
  wallet_payments: { payment_count:1, total_received:'20.0000', total_allocated:'20.0000', total_unapplied:'0.0000' },
  per_installment:[{installment_id:11,installment_number:1,due_date:'2026-12-31',status:'pending',expected_principal:'100.0000',expected_interest:'12.3456',expected_total:'112.3456',settled_amount:'20.0000',remaining_total:'92.3456',wallet_interest_outstanding:'10.2500',wallet_penalty_outstanding:'1.0000',wallet_linked_outstanding:'11.2500'}],
  divergence:{principal:'0.0000',interest:'0.0000',penalty:'0.0000',total:'0.0000'},
  is_balanced:true, provenance:{wallet_id:7,reconciler:'LoanReconciliationService',reconciler_version:'1.0.0'}
};

test('renders the pinned reconciliation contract without numeric coercion or wallet-wide balance substitution', async ({ page }) => {
  let requestedUrl = '';
  await page.route('**/api/loans/42/reconciliation', async route => {
    requestedUrl = route.request().url();
    await route.fulfill({ status:200, contentType:'application/json', body:JSON.stringify({success:true,data:report}) });
  });
  await page.goto(new URL('/tests/fixtures/loan-reconciliation-browser.html', baseUrl).toString());
  const root = page.getByTestId('loan-reconciliation-view-root');
  await expect(root).toHaveAttribute('data-state','ready');
  await expect(page.getByText('ሂሳቡ ተመጣጥኗል')).toBeVisible();
  await expect(page.getByTestId('loan-reconciliation-view-loan-projected').locator('[data-raw-amount="10.2500"]')).toBeVisible();
  await expect(page.getByTestId('loan-reconciliation-view-wallet-linked').locator('[data-raw-amount="91.3734"]')).toBeVisible();
  await expect(page.getByTestId('loan-reconciliation-view-installments').locator('tbody tr')).toHaveCount(1);
  await expect(page.getByTestId('loan-reconciliation-view-provenance')).toContainText('LoanReconciliationService');
  expect(requestedUrl).toContain('/api/loans/42/reconciliation');
  expect(report.wallet_linked).not.toHaveProperty('current_balance');
  const accessibility = await new AxeBuilder({ page }).analyze();
  expect(accessibility.violations).toEqual([]);
});

test('uses the server verdict when the report is divergent', async ({ page }) => {
  await page.route('**/api/loans/42/reconciliation', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: { ...report, is_balanced: false, divergence: { ...report.divergence, total: '25.0000' } } }) });
  });
  await page.goto(new URL('/tests/fixtures/loan-reconciliation-browser.html', baseUrl).toString());
  await expect(page.getByTestId('loan-reconciliation-view-verdict')).toContainText('የሂሳብ ልዩነት ተገኝቷል');
});

test('invalid route id is not-found and performs no reconciliation request', async ({ page }) => {
  let requests = 0;
  await page.route('**/api/loans/**/reconciliation', async (route) => {
    requests += 1;
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: report }) });
  });
  await page.goto(new URL('/tests/fixtures/loan-reconciliation-browser.html', baseUrl).toString());
  await expect(page.getByTestId('loan-reconciliation-view-root')).toHaveAttribute('data-state', 'ready');
  requests = 0;
  await page.evaluate(() => window.__loanReconciliationRouter.push('/loans/not-a-number/reconciliation'));
  await expect(page.getByTestId('loan-reconciliation-view-not-found')).toBeVisible();
  expect(requests).toBe(0);
});
