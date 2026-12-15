import { expect, test } from '@playwright/test';

const baseUrl=process.env.GOVERNANCE_AUTHORITY_APP_URL ?? 'http://127.0.0.1:4182/';
const evidenceRecord={id:601,instrument_type:'general_assembly_resolution',instrument_reference:'GA-2026-01',instrument_date:'2026-12-01',document_id:501,content_sha256:'a'.repeat(64),status:'pending_review',recorded_by:7001,reviewed_by:null,reviewed_at:null,review_reason:null,verified_by:null,verified_at:null,verification_reason:null};

async function mount(page,query=''){
 await page.route('**/api/files/upload',async route=>route.fulfill({status:201,contentType:'application/json',body:JSON.stringify({success:true,data:{id:501,status:'published',original_name:'authority.pdf',mime_type:'application/pdf',size:1024}})}));
 await page.goto(new URL('/tests/fixtures/governance-election-authority-browser.html'+query,baseUrl).toString());
 await expect(page.locator('.authority-admin')).toBeVisible();
}
function captureApi(page){
 const captured={record:null,review:null,verify:null,transition:null};
 page.route('**/api/governance/elections/41/authority-evidence',async route=>{
  if(route.request().method()==='POST'){captured.record=route.request().postDataJSON();return route.fulfill({status:201,contentType:'application/json',body:JSON.stringify({success:true,data:evidenceRecord})});}
  return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({success:true,data:[evidenceRecord]})});
 });
 page.route('**/api/governance/elections/41/authority-evidence/601/review',async route=>{
  captured.review=route.request().postDataJSON();return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({success:true,data:{...evidenceRecord,status:'reviewed'}})});
 });
 page.route('**/api/governance/elections/41/authority-evidence/601/verify',async route=>{
  captured.verify=route.request().postDataJSON();return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({success:true,data:{id:41,status:'draft',version:7,authority_evidence_id:601}})});
 });
 page.route('**/api/governance/elections/41/transitions',async route=>{
  captured.transition=route.request().postDataJSON();
  if(route.request().headers()['x-test-stale']==='true') return route.fulfill({status:422,contentType:'application/json',body:JSON.stringify({success:false,error:{code:'VALIDATION_ERROR',message:'The given data was invalid.',validation_errors:{version:['The election was changed by another request. Reload and retry with the current version.']}}})});
  return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({success:true,data:{id:41,status:'scheduled',version:8}})});
 });
 return captured;
}

test.describe('ARNA E3.1 authority and lifecycle browser acceptance',()=>{
 test.use({timezoneId:'UTC'});
 test('renders complete authority/lifecycle controls in Amharic and English',async({page})=>{
  await mount(page,'?lang=am');
  await expect(page.getByRole('heading',{name:'የሥልጣን ማስረጃና የምርጫ ሂደት'})).toBeVisible();
  await expect(page.getByRole('heading',{name:'የሥልጣን ሰነድ መዝግብ'})).toBeVisible();
  await expect(page.getByText('የሰነድ ቁጥር #501')).toBeVisible();
  await expect(page.getByText('ግምገማ በመጠባበቅ ላይ')).toBeVisible();
  await expect(page.getByRole('button',{name:'ጫንና መዝግብ'})).toBeVisible();
  await expect(page.getByRole('heading',{name:'የምርጫ ሂደት ለውጥ'})).toBeVisible();
  await mount(page);
  await expect(page.getByRole('heading',{name:'Authority evidence and lifecycle'})).toBeVisible();
  await expect(page.getByRole('button',{name:'Upload and record'})).toBeVisible();
  await expect(page.getByRole('button',{name:'Submit lifecycle transition'})).toBeVisible();
 });

 test('uploads and records published authority evidence, submits the document ID, and refreshes server state',async({page})=>{
  const captured=captureApi(page);await mount(page);
  await page.getByLabel('Instrument reference').fill('GA-2026-02');
  await page.getByLabel('Published document').setInputFiles({name:'authority.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.7 authority')});
  await page.getByRole('button',{name:'Upload and record'}).click();
  await expect.poll(()=>captured.record).not.toBeNull();
  expect(captured.record).toMatchObject({instrument_type:'general_assembly_resolution',instrument_reference:'GA-2026-02',document_id:501});
  await expect(page.getByRole('status')).toContainText('Authority evidence uploaded');
  await expect.poll(()=>page.evaluate(()=>window.__authorityRefreshes)).toBe(1);
 });

 test('records independent review and verification with mandatory rationales',async({page})=>{
  const captured=captureApi(page);await mount(page);
  await page.getByLabel('Independent review rationale').fill('Independent review completed by authorized reviewer.');
  await page.getByRole('button',{name:'Mark reviewed'}).click();
  await expect.poll(()=>captured.review).not.toBeNull();
  expect(captured.review).toEqual({decision:'reviewed',reason:'Independent review completed by authorized reviewer.'});
  await mount(page,'?evidence=reviewed');
  await page.getByLabel('Verification rationale').fill('Published bytes and digest independently verified.');
  await page.getByRole('button',{name:'Verify authority'}).click();
  await expect.poll(()=>captured.verify).not.toBeNull();
  expect(captured.verify).toEqual({reason:'Published bytes and digest independently verified.'});
 });

 test('submits a versioned, evidence-backed schedule transition and handles stale-version conflict',async({page})=>{
  const captured=captureApi(page);await mount(page,'?status=authorized');
  await page.getByLabel('Action').selectOption('schedule');
  await page.getByLabel('Reason').fill('Schedule approved by the authorized board.');
  await page.getByLabel('Transition evidence document').setInputFiles({name:'schedule.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.7 schedule')});
  await page.getByLabel('Scheduled start').fill('2027-01-10T09:00');
  await page.getByLabel('Scheduled end').fill('2027-01-10T17:00');
  await page.getByRole('button',{name:'Submit lifecycle transition'}).click();
  await expect.poll(()=>captured.transition).not.toBeNull();
  expect(captured.transition).toMatchObject({action:'schedule',expected_version:7,reason:'Schedule approved by the authorized board.',schedule:{timezone:'Africa/Addis_Ababa',scheduled_start_at:'2027-01-10T06:00:00.000Z',scheduled_end_at:'2027-01-10T14:00:00.000Z'}});
  expect(captured.transition.evidence_references[0]).toMatch(/^file:501:[a-f0-9]{64}$/);
  await page.route('**/api/governance/elections/41/transitions',async route=>route.fulfill({status:409,contentType:'application/json',body:JSON.stringify({success:false,message:'Election version conflict. Refresh the election before retrying.'})}));
  await page.getByLabel('Reason').fill('Retry after a stale version conflict.');
  await page.getByLabel('Transition evidence document').setInputFiles({name:'retry.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.7 retry')});
  await page.getByRole('button',{name:'Submit lifecycle transition'}).click();
  await expect(page.getByRole('alert')).toContainText('The election was changed by another request. Reload and retry with the current version.');
 });

 test('permission gates hide authority recording, review and lifecycle actions when permissions are absent',async({page})=>{
  await page.goto(new URL('/tests/fixtures/governance-election-authority-browser.html?no-permissions=1',baseUrl).toString());
  await expect(page.locator('.authority-admin')).toBeVisible();
  await expect(page.getByRole('button',{name:'Upload and record'})).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Mark reviewed'})).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Submit lifecycle transition'})).toHaveCount(0);
 });
 test('exposes only lifecycle actions permitted by the current election state',async({page})=>{
  await mount(page);
  await expect(page.getByLabel('Action').locator('option')).toHaveCount(2);
  expect(await page.getByLabel('Action').locator('option').evaluateAll(nodes=>nodes.map(node=>node.value))).toEqual(['authorize','cancel']);
  await mount(page,'?status=authorized');
  expect(await page.getByLabel('Action').locator('option').evaluateAll(nodes=>nodes.map(node=>node.value))).toEqual(['schedule','suspend','cancel']);
  await mount(page,'?status=suspended');
  expect(await page.getByLabel('Action').locator('option').evaluateAll(nodes=>nodes.map(node=>node.value))).toEqual(['resume','cancel']);
  await mount(page,'?status=cancelled');
  expect(await page.getByLabel('Action').locator('option').evaluateAll(nodes=>nodes.map(node=>node.value))).toEqual(['archive']);
  await mount(page,'?status=archived');
  await expect(page.getByText('No lifecycle actions are available for the current election state.')).toBeVisible();
  await expect(page.getByRole('button',{name:'Submit lifecycle transition'})).toHaveCount(0);
 });

 test('requires private-file view and download permissions for evidence-backed operations',async({page})=>{
  await page.goto(new URL('/tests/fixtures/governance-election-authority-browser.html?missing-file-download=1',baseUrl).toString());
  await expect(page.locator('.authority-admin')).toBeVisible();
  await expect(page.getByRole('button',{name:'Upload and record'})).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Mark reviewed'})).toBeVisible();
  await page.goto(new URL('/tests/fixtures/governance-election-authority-browser.html?evidence=reviewed&missing-file-download=1',baseUrl).toString());
  await expect(page.getByRole('button',{name:'Verify authority'})).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Submit lifecycle transition'})).toHaveCount(0);
  await page.goto(new URL('/tests/fixtures/governance-election-authority-browser.html?missing-file-view=1',baseUrl).toString());
  await expect(page.getByRole('button',{name:'Upload and record'})).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Submit lifecycle transition'})).toHaveCount(0);
 });

});
