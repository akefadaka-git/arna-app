import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
const routes=readFileSync(new URL('../src/router/routes-admin.ts',import.meta.url),'utf8');
const page=readFileSync(new URL('../src/features/governance/DirectorFinalCandidateListApprovalForm.vue',import.meta.url),'utf8');
const api=readFileSync(new URL('../src/features/governance/election-api.ts',import.meta.url),'utf8');
const printable=readFileSync(new URL('../docs/governance/elections/forms/FORM-04-FINAL-CANDIDATE-LIST-APPROVAL.md',import.meta.url),'utf8');
const pairWorkflow=readFileSync(new URL('../.github/workflows/form04-app-api-exact-sha.yml',import.meta.url),'utf8');
const apiPin=JSON.parse(readFileSync(new URL('../docs/governance/elections/FORM-04-API-SHA.json',import.meta.url),'utf8'));
test('Form 04 is permission-gated and connected to persisted API read/write operations',()=>{
 assert.ok(routes.includes('admin-election-final-candidate-list-approval'));
 assert.ok(routes.includes('governance.election.committee.decide'));
 assert.ok(page.includes('getElectionFinalCandidateListApproval'));
 assert.ok(page.includes('recordElectionFinalCandidateListApproval'));
 assert.ok(api.includes('/final-candidate-list-approval'));
});
test('Form 04 printable and digital surfaces preserve the same approval sections and references',()=>{
 for(const h of ['የመጨረሻ ዝርዝሩ መሠረት','ለድምፅ መስጫ የቀረቡ ዕጩዎች','ያልተካተቱ','የኮሚቴ ማረጋገጫ','የኮሚቴ ውሳኔ','የአባላት ማረጋገጫ']){assert.ok(printable.includes(h));assert.ok(page.includes(h));}
 for(const f of ['meetingDate','minutesReference','resolutionNumber','authorityReference','nominationClosureReference','eligibilityReference','casesReference','rationale'])assert.ok(page.includes(f));
});
test('Form 04 CI pins and checks out an exact companion API SHA',()=>{
 assert.match(apiPin.api_sha,/^[0-9a-f]{40}$/);
 assert.ok(pairWorkflow.includes('test "$actual_api" = "$API_SHA"'));
 assert.ok(pairWorkflow.includes('GovernanceElectionFinalCandidateListApprovalTest.php'));
 assert.ok(pairWorkflow.includes('npm run build:all'));
});
test('Digital Form 04 submits the server-derived eligible candidate set and displays immutable recorded decisions',()=>{
 assert.ok(page.includes('approvalState.value.eligible_candidates.map'));
 assert.ok(page.includes('approvalState.value?.excluded_candidates'));
 assert.ok(page.includes('row.exclusion_reason'));
 assert.ok(page.includes('expected_version: latestVersion.value'));
 assert.ok(page.includes("approval.value?.decision === 'approved'"));
 assert.ok(page.includes('recorded_by_user_id'));
 assert.ok(page.includes('የሌሎች አባላትን ፊርማ በስማቸው አይፈጥርም'));
});
