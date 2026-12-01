import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

// Contract source: akefadaka-git/arna-api @ dda51bfbc3f5ea203470cb6f658edf3e5c2b6311
const [routes, shell, financeApi, journalPanel, financeView] = await Promise.all([
  readFile(new URL('../src/router/routes-workspace.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/router/shell-labels.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/finance/api.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/finance/FinanceJournalDraftPanel.vue', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/finance/FinanceWorkspaceView.vue', import.meta.url), 'utf8'),
]);

test('workspace dashboard navigation points to a registered route', () => {
  assert.ok(shell.includes("id: 'dashboard'") && shell.includes("to: '/dashboard'"));
  assert.ok(routes.includes("path: 'dashboard'") && routes.includes("name: 'dashboard'"));
  assert.ok(routes.includes("@/features/dashboard/DashboardView.vue"));
  assert.ok(routes.includes("labels: dashboardViewLabels"));
});

test('Finance workspace is registered and permission-gated', () => {
  assert.ok(routes.includes("path: 'finance'") && routes.includes("name: 'finance-workspace'"));
  assert.ok(routes.includes("@/features/finance/FinanceWorkspaceView.vue"));
  assert.ok(routes.includes("labels: financeWorkspaceLabels"));
  assert.ok(routes.includes("permission: 'finance.entity.view'"));
});

test('Finance client endpoints and response envelopes match API candidate dda51bfbc3f5ea203470cb6f658edf3e5c2b6311', () => {
  for (const endpoint of [
    '/api/finance/entities',
    '/api/finance/intelligence/evidence',
    '/api/finance/intelligence/proposals',
    '/api/finance/accounts',
    '/api/finance/journals',
    '/api/finance/periods',
    '/api/finance/subledger/inbox',
  ]) assert.ok(financeApi.includes(endpoint), `Missing API endpoint: ${endpoint}`);

  const proposals = financeApi.slice(financeApi.indexOf('export async function listFinanceAiProposals'), financeApi.indexOf('export async function listFinanceAccounts'));
  assert.ok(proposals.includes('ApiEnvelope<{ data: FinanceAiProposal[] }>') && proposals.includes('return result.data.data;'));

  const createDraft = financeApi.slice(financeApi.indexOf('export async function createFinanceJournalDraft'), financeApi.indexOf('export async function postFinanceJournal'));
  assert.ok(createDraft.includes('ApiEnvelope<FinanceJournal>') && createDraft.includes('return result.data;'));

  const postDraft = financeApi.slice(financeApi.indexOf('export async function postFinanceJournal'));
  assert.ok(postDraft.includes('ApiEnvelope<FinanceJournal>') && postDraft.includes('return result.data;'));

  assert.ok(journalPanel.includes('effective_date_ec: effectiveDateEc.value'));
  assert.ok(journalPanel.includes("currency: 'ETB'"));
  assert.ok(financeView.includes('as_of_ec: asOfEc.value'));
  assert.doesNotMatch(financeApi + journalPanel + financeView, /--mases-/);
});
