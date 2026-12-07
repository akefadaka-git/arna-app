import { expect, test } from '@playwright/test';

const financeHostUrl = process.env.FINANCE_HOST_URL ?? 'http://127.0.0.1:4181';

const envelope = (data) => ({ success: true, data });

async function authenticateFinanceRole(page, permissions) {
  const user = {
    id: 71,
    name: 'Finance Role Browser Test',
    email: 'finance-role@example.test',
    locale: 'am',
    default_tenant_id: 7,
    roles: [],
    permissions,
    tenants: [{ id: 7, slug: 'test-tenant', name: 'Test Tenant', is_active: true }],
  };

  await page.route('**/api/**', async (route) => {
    if (route.request().url().endsWith('/api/user')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(envelope(user)),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(envelope({
        data: [],
        current_page: 1,
        last_page: 1,
        per_page: 15,
        total: 0,
      })),
    });
  });

  await page.goto(financeHostUrl);
  await expect(page.getByTestId('finance-dashboard')).toBeVisible();
}

test.describe('ARNA Finance host role-aware landing', () => {
  test('application-authorized user without entity-view permission receives the safe dashboard', async ({ page }) => {
    await authenticateFinanceRole(page, ['app.finance.access']);

    await expect(page.getByTestId('finance-dashboard-no-workspace-permission')).toBeVisible();
    await expect(page.getByTestId('finance-dashboard-workspace-link')).toHaveCount(0);
  });

  test('Finance workspace link appears only when the operational permission is granted', async ({ page }) => {
    await authenticateFinanceRole(page, ['app.finance.access', 'finance.entity.view']);

    // The API fixture returns an empty entity list; wait for the terminal empty state,
    // not a transiently absent loading node, before asserting the role-gated link.
    await expect(page.getByTestId('finance-dashboard-empty')).toBeVisible();
    await expect(page.getByTestId('finance-dashboard-workspace-link')).toBeVisible();
  });
});
