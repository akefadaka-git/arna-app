import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('shareholder detail mounts related activity with the live holdings ledger', () => {
  const detail = read('../src/features/shareholders/ShareholderDetailView/ShareholderDetailView.vue');
  assert.match(detail, /ShareholderRelatedActivityPanel/);
  assert.match(detail, /:shareholder-id="shareholder\.id"/);
  assert.match(detail, /:holdings="holdings"/);
  assert.match(detail, /id="shareholder-detail-view-holdings"/);
});

test('shareholder detail client requests dividend history and ledger entries', () => {
  const api = read('../src/features/shareholders/api.ts');
  const panel = read('../src/features/shareholders/ShareholderRelatedActivityPanel.vue');
  assert.match(api, /listShareholderDividendStatements/);
  assert.match(api, /\/api\/shareholders\/' \+ shareholderId \+ '\/dividends/);
  assert.match(api, /include_entries: true/);
  assert.match(panel, /holding\.entries\?\.length/);
  assert.match(panel, /finance\.entity\.view/);
  assert.match(panel, /listShareholderMeetingAttendance/);
  assert.match(panel, /listProxyAuthorizations\(props\.shareholderId\)/);
  assert.match(panel, /meeting\.attendance_status/);
  assert.match(panel, /proxy\.reference_code/);
});

test('related activity links GA, proxies, elections and dividends with legal voting guard', () => {
  const panel = read('../src/features/shareholders/ShareholderRelatedActivityPanel.vue');
  assert.match(panel, /to="\/governance\/meetings"/);
  assert.match(panel, /to="\/governance\/proxies"/);
  assert.match(panel, /to="\/governance\/elections"/);
  assert.match(panel, /to="\/admin\/dividend-engine"/);
  assert.match(panel, /votingNotice/);
  assert.match(panel, /notificationNote/);
  assert.match(panel, /independently verified/);
});

test('related activity labels follow the selected app locale without bilingual labels', () => {
  const panel = read('../src/features/shareholders/ShareholderRelatedActivityPanel.vue');
  assert.match(panel, /locale\.locale === 'am' \?/);
  assert.doesNotMatch(panel, /Dividend history\s*\/\s*የትርፍ/);
});


test('cross-repository acceptance workflows pin the exact API integration head', () => {
  const expectedApiSha = 'd3df13c86bd8b8ba89e9d5e09587fd9d8e88c094';
  const financeWorkflow = read('../.github/workflows/finance-api-integration.yml');
  const filesWorkflow = read('../.github/workflows/files-api-app-integration.yml');
  assert.ok(financeWorkflow.includes(expectedApiSha));
  assert.ok(filesWorkflow.includes(expectedApiSha));
});


test('shareholder governance APIs are tenant-filtered by the selected shareholder', () => {
  const attendanceApi = read('../src/features/governance/attendance-api.ts');
  const proxyApi = read('../src/features/governance/proxy-api.ts');
  assert.match(attendanceApi, /governance\/shareholders\/\$\{shareholderId\}\/meeting-attendance/);
  assert.match(proxyApi, /shareholder_id: shareholderId/);
});
