import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

const routes = readFileSync(new URL('../src/router/routes-admin.ts', import.meta.url), 'utf8');
const wrapper = readFileSync(new URL('../src/features/governance/DirectorCandidateEligibilityForm.vue', import.meta.url), 'utf8');
const page = readFileSync(new URL('../src/features/governance/DirectorCandidateEligibilityFormBilingual.vue', import.meta.url), 'utf8');
const api = readFileSync(new URL('../src/features/governance/election-api.ts', import.meta.url), 'utf8');
const printable = readFileSync(new URL('../docs/governance/elections/forms/FORM-03-CANDIDATE-ELIGIBILITY.md', import.meta.url), 'utf8');

test('Form 03 is permission-gated and reuses the existing eligibility decision API', () => {
  for (const contract of [
    'admin/elections/:electionId/candidate-eligibility',
    'admin-election-candidate-eligibility',
    'DirectorCandidateEligibilityForm.vue',
    'governance.election.committee.decide',
  ]) assert.ok(routes.includes(contract), 'Admin route missing ' + contract);
  assert.ok(wrapper.includes('DirectorCandidateEligibilityFormBilingual'));
  assert.ok(page.includes('listElectionCandidates'));
  assert.ok(page.includes('decideElectionCandidateEligibility'));
  assert.ok(api.includes('/eligibility-decision'));
  assert.ok(api.includes('evidence_ids: number[]'));
  assert.ok(page.includes('expected_version: row.version'));
});

test('Form 03 printable and digital versions contain the frozen fields and all API outcomes', () => {
  for (const field of ['criteria', 'legalBasis', 'notes', 'reviewerRole', 'minutesReference', 'recusal', 'recusalDetails', 'evidenceIds', 'reason']) {
    assert.ok(page.includes(field), 'Digital Form 03 missing ' + field);
  }
  for (const outcome of ['eligible', 'ineligible', 'deferred_unresolved']) {
    assert.ok(page.includes(outcome), 'Digital Form 03 missing ' + outcome);
    assert.ok(printable.includes(outcome), 'Printable Form 03 missing ' + outcome);
  }
  for (const heading of ['የዕጩ መረጃ', 'የብቁነት ማስረጃ ግምገማ', 'የተመረጡ ማስረጃዎች', 'የጥቅም ግጭት', 'የኮሚቴ ውሳኔ', 'የገምጋሚ']) {
    assert.ok(page.includes(heading), 'Digital Form 03 missing ' + heading);
    assert.ok(printable.includes(heading), 'Printable Form 03 missing ' + heading);
  }
  for (const field of ['የኮሚቴ ሚና', 'የገምጋሚ ፊርማ', 'የውሳኔ ቀን', 'የስብሰባ ቃለ ጉባኤ']) {
    assert.ok(page.includes(field), 'Digital Form 03 missing ' + field);
    assert.ok(printable.includes(field), 'Printable Form 03 missing ' + field);
  }
  assert.ok(page.includes('@media print'));
  assert.ok(page.includes('window.print()'));
  assert.ok(page.includes('አዲስ የብቁነት መስፈርት'));
});

test('Form 03 blocks unsafe decisions and preserves the existing API validation boundary', () => {
  for (const guard of [
    'if (!decidable(row))',
    "if (d.recusal !== 'no')",
    '!d.criteria.trim()',
    '!d.legalBasis.trim()',
    '!d.reviewerRole.trim()',
    'd.reason.trim().length < 10',
    '!d.evidenceIds.length',
    'rationale.length > 2000',
    'selected.decisions?.length',
    'Final decision recorded',
    'expected_version: row.version',
  ]) assert.ok(page.includes(guard), 'Missing Form 03 safety/decision guard: ' + guard);
});
