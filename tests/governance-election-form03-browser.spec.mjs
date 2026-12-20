import { expect, test } from '@playwright/test';

const baseUrl = process.env.FORM03_APP_URL ?? 'http://127.0.0.1:4184/';
const election = {
  id: 41, code: 'ELECT-2026-01', title_am: 'የ2026 ምርጫ', title_en: '2026 Election',
  election_scope: 'board', election_type: 'annual', status: 'authorized', version: 7,
  timezone: 'Africa/Addis_Ababa', created_at: '2026-12-01T00:00:00Z', updated_at: '2026-12-01T00:00:00Z',
};
const initialCandidate = {
  id: 71, person_id: 701, status: 'eligibility_pending', consent_status: 'accepted', version: 7,
  person: { first_name_am: 'ሙሉ ስም', father_name_am: 'የአባት ስም', grandfather_name_am: 'የአያት ስም', first_name_en: 'Mulu', father_name_en: 'Candidate', grandfather_name_en: 'Person', public_id: 'P-00701' },
  nominations: [{ application_number: 'ARNA-EL-41-001' }],
  evidence: [{ id: 501, evidence_type: 'qualification', attached_at: '2026-12-20T09:00:00Z' }],
  decisions: [],
};

async function mount(page) {
  let candidate = structuredClone(initialCandidate);
  const captured = { decision: null };
  await page.route('**/api/governance/elections/41', async route => route.fulfill({
    status: 200, contentType: 'application/json',
    body: JSON.stringify({ success: true, data: election, meta: { transitions: [] } }),
  }));
  await page.route('**/api/governance/elections/41/candidates', async route => {
    if (route.request().method() === 'GET') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: [candidate] }) });
    }
    return route.continue();
  });
  await page.route('**/api/governance/elections/41/candidates/71/eligibility-decision', async route => {
    captured.decision = route.request().postDataJSON();
    candidate = {
      ...candidate, status: captured.decision.outcome, version: candidate.version + 1,
      decisions: [{
        outcome: captured.decision.outcome,
        decided_at: '2026-12-20T10:00:00Z',
        rationale: captured.decision.rationale,
      }],
    };
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: candidate }) });
  });
  await page.goto(new URL('/tests/fixtures/governance-election-form03-browser.html', baseUrl).toString());
  await expect(page.locator('#form03-print')).toBeVisible();
  return captured;
}

test.describe('BOARD-FORM-03 Chromium and print acceptance', () => {
  test('loads the candidate, renders the review contract and gates the route by committee permission', async ({ page }) => {
    await mount(page);
    await expect(page.locator('#form03-print').getByRole('heading', { name: 'የዕጩ ብቁነት ማረጋገጫ ቅጽ', exact: true })).toBeVisible();
    await expect(page.getByText('ARNA-EL-41-001')).toBeVisible();
    await expect(page.locator('#form03-print').getByText('ሙሉ ስም የአባት ስም የአያት ስም', { exact: true })).toBeVisible();
    await expect(page.getByText('የተመረመሩ የብቁነት መስፈርቶች')).toBeVisible();
    await page.goto(new URL('/tests/fixtures/governance-election-form03-browser.html?no-permissions=1', baseUrl).toString());
    await expect(page.getByRole('alert')).toHaveText('Permission denied');
    await expect(page.locator('#form03-print')).toHaveCount(0);
  });

  test('blocks a recused reviewer, submits the versioned evidence-backed decision and reads it back', async ({ page }) => {
    const captured = await mount(page);
    await page.locator('input[type="radio"][value="yes"]').check();
    await page.getByLabel('ዝርዝር ማብራሪያ').fill('I have a declared conflict and must recuse.');
    await page.getByRole('button', { name: 'Record committee decision' }).click();
    await expect(page.getByRole('alert')).toContainText('A recused reviewer must not decide');
    expect(captured.decision).toBeNull();

    await page.locator('input[type="radio"][value="no"]').check();
    await page.getByLabel('የተመረመሩ የብቁነት መስፈርቶች').fill('Review the criteria in the cited governing documents.');
    await page.getByLabel('የሕግ / የመመሥረቻ ሰነድ / የመተዳደሪያ ደንብ አንቀጽ').fill('Applicable bylaw clause reference — pending legal confirmation.');
    await page.getByLabel('የገምጋሚው የኮሚቴ ሚና').fill('Authorized committee reviewer');
    await page.getByLabel('የውሳኔ ምክንያት').fill('The evidence was reviewed against the verified applicable authority.');
    await page.locator('input[type="radio"][value="eligible"]').check();
    await expect(page.locator('input[type="checkbox"]')).toBeChecked();
    await page.getByRole('button', { name: 'Record committee decision' }).click();

    await expect.poll(() => captured.decision).not.toBeNull();
    expect(captured.decision).toMatchObject({ expected_version: 7, outcome: 'eligible', evidence_ids: [501] });
    expect(captured.decision.rationale).toContain('Applicable criteria reviewed / የተመረመሩ መስፈርቶች: Review the criteria');
    expect(captured.decision.rationale).toContain('Conflict / recusal declaration / የጥቅም ግጭትና መታቀብ: No conflict declared');
    await expect(page.getByRole('heading', { name: 'የቀድሞ የብቁነት ውሳኔ' })).toBeVisible();
    await expect(page.getByText('የውሳኔ ውጤት · Decision outcome: eligible', { exact: true })).toBeVisible();
    await expect(page.getByText('የውሳኔ ቀንና ሰዓት · Decision date and time: 2026-12-20T10:00:00Z', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Record committee decision' })).toBeDisabled();
  });

  test('prints the completed form sheet while excluding navigation and interactive controls', async ({ page }) => {
    await page.addInitScript(() => { window.print = () => { window.__form03Printed = true; }; });
    await mount(page);
    await page.getByRole('button', { name: 'Print Form 03' }).click();
    expect(await page.evaluate(() => window.__form03Printed)).toBe(true);

    await page.emulateMedia({ media: 'print' });
    const printState = await page.locator('#form03-print').evaluate(node => ({
      visibility: getComputedStyle(node).visibility,
      display: getComputedStyle(node).display,
      text: node.textContent,
      controls: [...node.querySelectorAll('button, input[type="checkbox"], input[type="radio"]')].map(control => ({
        tag: control.tagName, display: getComputedStyle(control).display,
      })),
      textareaDisplay: getComputedStyle(node.querySelector('textarea')).display,
      candidateRegister: getComputedStyle(document.querySelector('aside')).display,
    }));
    expect(printState.visibility).toBe('visible');
    expect(printState.display).not.toBe('none');
    expect(printState.text).toContain('የዕጩ ብቁነት ማረጋገጫ ቅጽ');
    expect(printState.controls.every(control => control.display === 'none')).toBe(true);
    expect(printState.textareaDisplay).not.toBe('none');
    expect(printState.candidateRegister).toBe('none');
  });
 
  test('renders English-Amharic parity for every Form 03 section and preserves both languages in print', async ({ page }) => {
    await mount(page);
    const sheet = page.locator('#form03-print');
    for (const label of [
      'Candidate Eligibility Verification Form',
      'A. Candidate Information',
      'Election year / identifier',
      'Application number',
      'Candidate full name',
      'Candidate / person ID',
      'Director position / election scope',
      'Candidate record status',
      'B. Eligibility Evidence Review',
      'Eligibility criteria reviewed',
      'Law / Memorandum / bylaw clause',
      'Committee review notes',
      'Reviewer committee role',
      'Committee minutes reference',
      'C. Selected Evidence',
      'D. Conflict of Interest / Recusal',
      'No conflict / recusal ground declared',
      'Conflict / recusal ground exists',
      'E. Committee Decision',
      'Eligible',
      'Ineligible',
      'Deferred / referred',
      'Reasoned decision',
      'Reviewer name / user ID',
      'Decision date / time',
      'Reviewer signature',
    ]) {
      await expect(sheet).toContainText(label);
    }
    await page.emulateMedia({ media: 'print' });
    const printText = await sheet.textContent();
    expect(printText).toContain('Candidate Eligibility Verification Form');
    expect(printText).toContain('A. Candidate Information');
    expect(printText).toContain('B. Eligibility Evidence Review');
    expect(printText).toContain('C. Selected Evidence');
    expect(printText).toContain('D. Conflict of Interest / Recusal');
    expect(printText).toContain('E. Committee Decision');
  });
});
