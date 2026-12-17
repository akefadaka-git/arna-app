import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

const routes = readFileSync(new URL('../src/router/routes-admin.ts', import.meta.url), 'utf8');
const page = readFileSync(new URL('../src/features/governance/DirectorCandidateEligibilityForm.vue', import.meta.url), 'utf8');
const api = readFileSync(new URL('../src/features/governance/election-api.ts', import.meta.url), 'utf8');
const printable = readFileSync(new URL('../docs/governance/elections/forms/FORM-03-CANDIDATE-ELIGIBILITY.md', import.meta.url), 'utf8');

test('Form 03 is permission-gated and reuses the existing eligibility decision API', () => {
  assert.match(routes, /admin\\/elections\\/:electionId\\/candidate-eligibility/);
  assert.match(routes, /admin-election-candidate-eligibility/);
  assert.match(routes, /DirectorCandidateEligibilityForm\\.vue/);
  assert.match(routes, /governance\\.election\\.committee\\.decide/);
  assert.match(page, /listElectionCandidates/);
  assert.match(page, /decideElectionCandidateEligibility/);
  assert.match(api, /eligibility-decision/);
  assert.match(page, /expected_version: row\\.version/);
  assert.match(api, /evidence_ids: number\\[\\]/);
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
  assert.match(page, /@media print/);
  assert.match(page, /window\\.print\\(\\)/);
  assert.match(page, /አዲስ የብቁነት መስፈርት/);
});

test('Form 03 blocks unsafe decisions and preserves the existing API validation boundary', () => {
  assert.match(page, /if \\(!decidable\\(row\\)\\)/);
  assert.match(page, /if \\(d\\.recusal !== 'no'\\)/);
  assert.match(page, /!d\\.criteria\\.trim\\(\\)/);
  assert.match(page, /!d\\.legalBasis\\.trim\\(\\)/);
  assert.match(page, /!d\\.reviewerRole\\.trim\\(\\)/);
  assert.match(page, /d\\.reason\\.trim\\(\\)\\.length < 10/);
  assert.match(page, /!d\\.evidenceIds\\.length/);
  assert.match(page, /rationale\\.length > 2000/);
  assert.match(page, /selected\\.decisions\\?\\.length/);
  assert.match(page, /Final decision recorded/);
  assert.match(page, /expected_version: row\\.version/);
});
