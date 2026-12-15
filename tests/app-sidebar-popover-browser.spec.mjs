import { expect, test } from '@playwright/test';

const baseUrl = process.env.APP_SIDEBAR_POPOVER_URL ?? 'http://127.0.0.1:4175/tests/fixtures/app-sidebar-popover.html';

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 900 });
  await page.goto(baseUrl);
  await expect(page.getByTestId('app-sidebar-root')).toHaveAttribute('data-collapsed', 'true');
});

test('collapsed group popover exposes filtered children and supports Escape with focus restoration', async ({ page }) => {
  const trigger = page.getByTestId('app-sidebar-group-toggle');
  await expect(trigger).toHaveAttribute('aria-label', 'Finance');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await trigger.click();

  const popover = page.getByTestId('app-sidebar-group-popover');
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(trigger).toHaveAttribute('aria-controls', await popover.getAttribute('id'));
  await expect(popover).toBeVisible();
  await expect(popover.getByRole('link', { name: 'Reports' })).toBeVisible();
  await expect(popover.getByRole('link', { name: 'Invoices' })).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(popover).toHaveCount(0);
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(trigger).toBeFocused();
});

test('collapsed group popover closes on outside interaction and route selection', async ({ page }) => {
  const trigger = page.getByTestId('app-sidebar-group-toggle');
  await trigger.click();
  await expect(page.getByTestId('app-sidebar-group-popover')).toBeVisible();
  await page.getByRole('button', { name: 'Outside sidebar' }).click();
  await expect(page.getByTestId('app-sidebar-group-popover')).toHaveCount(0);

  await trigger.click();
  await page.getByRole('link', { name: 'Reports' }).click();
  await expect(page.getByTestId('sidebar-route')).toHaveText('Reports destination');
  await expect(page.getByTestId('app-sidebar-group-popover')).toHaveCount(0);
});
