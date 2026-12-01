import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const [routes, shell, api, view, money, documentsPanel] = await Promise.all([
  readFile(new URL('../src/router/routes-workspace.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/router/shell-labels.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/finance/api.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/finance/FinanceWorkspaceView.vue', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/finance/money.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/finance/FinanceDocumentsDimensionsPanel.vue', import.meta.url), 'utf8'),
]);

test('Finance workspace route and navigation are unique and permission-gated', () => {
  assert.equal((routes.match(/name:\s*'finance-workspace'/g) ?? []).length, 1);
  assert.match(routes, /path:\s*'finance'[\s\S]*?name:\s*'finance-workspace'/);
  assert.match(routes, /component:\s*\(\)\s*=>\s*import\('@\/features\/finance\/FinanceWorkspaceView\.vue'\)/);
  assert.match(routes, /meta:\s*\{\s*permission:\s*'finance\.entity\.view'\s*\}/);
  assert.equal((shell.match(/id:\s*'finance'/g) ?? []).length, 2);
  const financeNav = shell.split('export const financeNavItems:')[1]?.split('export const financeUserMenuItems:')[0] ?? '';
  assert.ok(financeNav.includes("id: 'finance'"));
  assert.ok(financeNav.includes("permission: 'finance.entity.view'"));
  assert.match(shell, /id:\s*'finance'[\s\S]*?to:\s*'\/finance'[\s\S]*?permission:\s*'finance\.entity\.view'/);
});

test('Finance API client matches the verified backend route and request contracts', () => {
  for (const endpoint of [
    '/api/finance/entities',
    '/api/finance/accounts',
    '/api/finance/periods',
    '/api/finance/journals',
    '/api/finance/trial-balance',
    '/api/finance/source-mappings',
  ]) assert.ok(api.includes(endpoint), `missing endpoint ${endpoint}`);
  assert.match(api, /effective_date_ec:\s*string/);
  assert.match(api, /idempotency_key:\s*string/);
  assert.match(api, /params:\s*\{\s*legal_entity_id:\s*legalEntityId,\s*as_of:\s*asOfGregorian\s*\}/);
  assert.match(api, /'governance_penalty_settlement'/);
  assert.match(api, /\/approve/);
  assert.match(api, /\/revoke/);
});

test('Finance entity profile type matches the API Eloquent relation payload', () => {
  assert.match(api, /readonly profile\?:\s*\{/);
  for (const field of [
    'accounting_basis',
    'functional_currency_code',
    'reporting_currency_code',
    'transaction_currency_mode',
    'profile_status',
    'fiscal_year_start_month',
    'fiscal_year_start_day',
    'fiscal_calendar_policy_version',
    'tax_profile_status',
    'tax_policy_version',
    'document_numbering_policy_version',
    'approval_status',
    'approved_by',
    'approved_at',
    'approval_authority_reference',
    'approval_policy_version',
  ]) assert.ok(api.includes('readonly ' + field + ':'), 'missing profile field ' + field);
  assert.doesNotMatch(api, /readonly accounting_profile\?/);
});

test('journal draft arithmetic is exact decimal-string arithmetic', () => {
  assert.match(money, /BigInt\(/);
  assert.match(money, /10_000n/);
  assert.match(money, /MONEY_PATTERN/);
  assert.doesNotMatch(money, /parseFloat|parseInt|Number\(/);
  assert.match(view, /totalsBalanced/);
  assert.match(view, /isSingleSidedPositive/);
  assert.match(view, /debit_amount:\s*line\.debit/);
  assert.match(view, /credit_amount:\s*line\.credit/);
});

test('posting is a separate explicit action and UI checks its permission', () => {
  assert.match(view, /finance\.journal\.create/);
  assert.match(view, /finance\.journal\.post/);
  assert.match(view, /window\.confirm\(labels\.value\.confirmPost\)/);
  assert.match(view, /postFinanceJournal\(journal\.id\)/);
  assert.match(view, /journal\.status === 'draft'/);
});

test('reporting preserves server authority and both Ethiopian and Gregorian dates', () => {
  assert.match(view, /getFinanceTrialBalance\(entityId, reportDate\.value\)/);
  assert.match(view, /trialBalance\.as_of_ec/);
  assert.match(view, /trialBalance\.as_of/);
  assert.match(view, /workspaceLoadSequence/);
  assert.match(view, /entityId !== selectedEntityId\.value/);
  assert.doesNotMatch(view, /reduce\([^)]*debit_amount|calculateTrialBalance/);
});

test('source mappings require explicit reasons and show lifecycle actions', () => {
  assert.match(view, /requestFinanceSourceMapping\(/);
  assert.match(view, /mappingReason\.trim\(\)\.length < 5/);
  assert.match(view, /approveFinanceSourceMapping\(/);
  assert.match(view, /revokeFinanceSourceMapping\(/);
  assert.match(view, /mapping\.status === 'pending'/);
  assert.match(view, /mapping\.status === 'approved'/);
});

test('Finance workspace includes responsive, accessible state and table contracts', () => {
  assert.match(view, /role="alert"/);
  assert.match(view, /role="status"/);
  assert.match(view, /aria-labelledby=/);
  assert.match(view, /overflow-x:\s*auto/);
  assert.match(view, /@media \(max-width:/);
});


test('Finance Documents and Dimensions clients use canonical entity-scoped API contracts', () => {
  for (const endpoint of [
    '/api/finance/dimensions',
    '/api/finance/documents',
    '/values',
  ]) assert.ok(api.includes(endpoint), 'missing Finance integration endpoint ' + endpoint);
  assert.match(api, /listFinanceDimensions/);
  assert.match(api, /interface FinanceDocumentLink/);
  assert.match(api, /interface FinanceDimensionValue/);
  assert.match(api, /legal_entity_id:\s*legalEntityId/);
  assert.match(documentsPanel, /finance\.dimension\.view/);
  assert.match(documentsPanel, /finance\.dimension\.manage/);
  assert.match(documentsPanel, /finance\.document\.view/);
  assert.match(documentsPanel, /createFinanceDimensionValue/);
  assert.match(documentsPanel, /listFinanceDocumentLinks/);
  assert.doesNotMatch(documentsPanel, /Storage\.disk|upload\(|document_number|file_sha256\s*=/);
  assert.match(view, /FinanceDocumentsDimensionsPanel/);
});
