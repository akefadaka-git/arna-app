import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
const routes=readFileSync(new URL('../src/router/routes-admin.ts',import.meta.url),'utf8');
const page=readFileSync(new URL('../src/features/governance/DirectorFinalCandidateListApprovalForm.vue',import.meta.url),'utf8');
const api=readFileSync(new URL('../src/features/governance/election-api.ts',import.meta.url),'utf8');
const printable=readFileSync(new URL('../docs/governance/elections/forms/FORM-04-FINAL-CANDIDATE-LIST-APPROVAL.md',import.meta.url),'utf8');
test('Form 04 uses the permission-gated admin route and existing election/candidate read APIs',()=>{
 assert.ok(routes.includes('admin-election-final-candidate-list-approval'));
 assert.ok(routes.includes('governance.election.committee.decide'));
 assert.ok(page.includes('getGovernanceElection')); assert.ok(page.includes('listElectionCandidates')); assert.ok(api.includes('/candidates'));
});
test('Form 04 printable and digital records share the approval fields and sections',()=>{
 for(const h of ['የመጨረሻ ዝርዝሩ መሠረት','ለድምፅ መስጫ የቀረቡ ዕጩዎች','ያልተካተቱ','የኮሚቴ ማረጋገጫ','የኮሚቴ ውሳኔ','የአባላት ማረጋገጫ']){assert.ok(printable.includes(h));assert.ok(page.includes(h));}
 for(const f of ['meetingDate','minutesReference','resolutionNumber','authorityReference','rationale'])assert.ok(page.includes(f));
});
test('Form 04 includes only candidates with an eligible Form 03 decision and does not claim persistence',()=>{
 assert.ok(page.includes("latest(row)?.outcome === 'eligible'"));
 assert.ok(page.includes("latest(row)?.outcome !== 'eligible'"));
 assert.ok(page.includes('ውሳኔ እንደተመዘገበ አይቆጠርም'));
 assert.ok(!page.includes('decideElectionCandidateEligibility'));
});
