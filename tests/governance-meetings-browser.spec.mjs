import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const baseUrl = process.env.GOVERNANCE_MEETINGS_APP_URL ?? 'http://127.0.0.1:4181/';

const meetings = [
  {
    id: 101, tenant_id: 9001, governance_body_id: 1, meeting_code: 'GM-001',
    title_am: 'የዓመታዊ ጠቅላላ ጉባኤ', title_en: 'Annual General Assembly',
    meeting_kind: 'general_assembly', starts_at: '2026-12-10T06:00:00Z',
    ends_at: '2026-12-10T08:00:00Z', status: 'scheduled', version: 1,
    actual_started_at: null, actual_ended_at: null, adjourned_at: null,
    cancelled_at: null, cancelled_by: null, cancellation_reason: null,
  },
  {
    id: 102, tenant_id: 9001, governance_body_id: 2, meeting_code: 'BM-002',
    title_am: 'የቦርድ ስትራቴጂ ስብሰባ', title_en: 'Board Strategy Session',
    meeting_kind: 'board', starts_at: '2026-12-11T06:00:00Z',
    ends_at: '2026-12-11T08:00:00Z', status: 'in_progress', version: 2,
    actual_started_at: '2026-12-11T06:05:00Z', actual_ended_at: null,
    adjourned_at: null, cancelled_at: null, cancelled_by: null,
    cancellation_reason: null,
  },
  {
    id: 103, tenant_id: 9001, governance_body_id: 1, meeting_code: 'GM-003',
    title_am: 'የተሰረዘ ጉባኤ', title_en: 'Cancelled Assembly',
    meeting_kind: 'general_assembly', starts_at: '2026-12-12T06:00:00Z',
    ends_at: '2026-12-12T08:00:00Z', status: 'cancelled', version: 3,
    actual_started_at: null, actual_ended_at: null, adjourned_at: null,
    cancelled_at: '2026-12-09T09:30:00Z', cancelled_by: 9001,
    cancellation_reason: 'Severe weather',
  },
];

async function installMeetingsApi(page, records = meetings) {
  await page.route('**/api/governance/meetings**', async (route) => {
    if (route.request().method() !== 'GET') {
      return route.fulfill({ status: 405, contentType: 'application/json', body: '{}' });
    }
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true, data: records }),
    });
  });
}

async function mountMeetings(page, records = meetings) {
  await installMeetingsApi(page, records);
  await page.goto(new URL('/tests/fixtures/governance-meetings-browser.html', baseUrl).toString());
  await expect(page.getByTestId('governance-meetings-root')).toBeVisible();
  if (records.length) {
    await expect(page.getByTestId('governance-meetings-root').getByRole('status').last()).toContainText('3 / 3', { timeout: 10000 });
  }
}

test.describe('ARNA Governance Meetings browser interactions', () => {
  test('searches by meeting code, Amharic title and English title, then combines status and kind filters', async ({ page }) => {
    await mountMeetings(page);
    const search = page.getByTestId('meeting-search');
    const count = page.getByTestId('governance-meetings-root').getByRole('status').last();

    await search.fill('GM-001');
    await expect(count).toContainText('1 / 3');
    await expect(page.getByRole('row').filter({ hasText: 'GM-001' })).toBeVisible();

    await search.fill('ዓመታዊ');
    await expect(count).toContainText('1 / 3');
    await expect(page.getByRole('row').filter({ hasText: 'GM-001' })).toBeVisible();

    await search.fill('Strategy Session');
    await expect(count).toContainText('1 / 3');
    await expect(page.getByRole('row').filter({ hasText: 'BM-002' })).toBeVisible();

    await search.fill('');
    await page.getByTestId('meeting-status-filter').selectOption('in_progress');
    await page.getByTestId('meeting-kind-filter').selectOption('board');
    await expect(count).toContainText('1 / 3');
    await expect(page.getByRole('row').filter({ hasText: 'BM-002' })).toBeVisible();
    await expect(page.getByRole('row').filter({ hasText: 'GM-001' })).toHaveCount(0);
  });

  test('distinguishes no matches from no records and clears all filters', async ({ page }) => {
    await mountMeetings(page);
    await page.getByTestId('meeting-search').fill('not-a-real-meeting');
    await expect(page.getByText('No meetings match these filters.')).toBeVisible();
    await expect(page.getByTestId('governance-meetings-root').getByRole('status').last()).toContainText('0 / 3');

    await page.getByRole('button', { name: /Clear filters/ }).click();
    await expect(page.getByTestId('governance-meetings-root').getByRole('status').last()).toContainText('3 / 3');
    await expect(page.getByRole('row').filter({ hasText: 'GM-001' })).toBeVisible();

    await mountMeetings(page, []);
    await expect(page.getByText('No meetings have been recorded.')).toBeVisible();
  });

  test('shows lifecycle timestamps and cancellation reason; selected details remain explicit when filtered out', async ({ page }) => {
    await mountMeetings(page);
    const cancelledRow = page.getByRole('row').filter({ hasText: 'GM-003' });
    await cancelledRow.getByRole('button', { name: /Manage/ }).click();
    const details = page.getByTestId('governance-meeting-lifecycle');
    await expect(details).toBeVisible();
    await expect(details.getByText('Cancelled Assembly')).toBeVisible();
    await expect(details.getByText('Severe weather')).toBeVisible();
    await expect(details.getByText('Scheduled start')).toBeVisible();
    await expect(details.getByText('Cancelled at')).toBeVisible();

    await page.getByTestId('meeting-search').fill('no-visible-row');
    await expect(page.getByRole('row').filter({ hasText: 'GM-003' })).toHaveCount(0);
    await expect(details).toBeVisible();
    await expect(page.getByTestId('selected-meeting-outside-filters')).toContainText('outside the current filters');
  });

  test('meeting discovery and lifecycle details have no automated WCAG violations', async ({ page }) => {
    await mountMeetings(page);
    const results = await new AxeBuilder({ page }).include('.governance-meetings').analyze();
    expect(results.violations).toEqual([]);
  });
});
