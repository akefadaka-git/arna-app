import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const [api, routes, detail, view, service, labels] = await Promise.all([
  readFile(new URL('../src/features/loans/api.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/router/routes-workspace.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/loans/LoanDetailView.vue', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/loans/LoanReconciliationView.vue', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/loans/service.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/loans/labels.ts', import.meta.url), 'utf8'),
]);

test('reconciliation endpoint and route use the pinned read-only API contract and loan-view permissions', () => {
  assert.match(api, /getLoanReconciliation\(id: number\)[\s\S]*?\/api\/loans\/\$\{id\}\/reconciliation/);
  assert.match(service, /getLoanReconciliation\(id: number\)[\s\S]*?loanApi\.getLoanReconciliation\(id\)/);
  assert.match(routes, /path: 'loans\/:id\/reconciliation'[\s\S]*?name: 'loan-reconciliation'[\s\S]*?LoanReconciliationView\.vue'[\s\S]*?permission: \['loan\.view', 'loan\.view_own'\][\s\S]*?permissionMode: 'any'/);
  assert.match(detail, /loan-detail-view-reconciliation-link[\s\S]*?goToReconciliation/);
});

test('report types preserve scale-four decimal strings and the authoritative reconciliation verdict', () => {
  assert.match(api, /interface LoanReconciliationProjected[\s\S]*?outstanding_total: string/);
  assert.match(api, /interface LoanReconciliationWalletLinked[\s\S]*?outstanding_total: string/);
  assert.match(api, /interface LoanReconciliationInstallment[\s\S]*?wallet_linked_outstanding: string/);
  assert.match(api, /readonly is_balanced: boolean/);
  const projected = api.match(/export interface LoanReconciliationProjected \\{[\\s\\S]*?\\}/)?.[0];
  assert.ok(projected, 'typed projected-loan section exists');
  assert.doesNotMatch(projected, /number|float/);
  for (const field of ['outstanding_principal', 'outstanding_interest', 'outstanding_penalty', 'settled_amount', 'outstanding_total']) {
    assert.match(projected, new RegExp('readonly\\\\s+' + field + ': string;'));
  }
  for (const field of ['outstanding_principal', 'outstanding_interest', 'outstanding_penalty', 'outstanding_total']) {
    assert.match(api, new RegExp('readonly\\\\s+' + field + ': string;'));
  }
});

test('view renders the report without recalculating or substituting the wallet-wide balance', () => {
  assert.match(view, /report\.is_balanced \? labels\.balancedLabel : labels\.divergentLabel/);
  assert.match(view, /report\.wallet_linked\.outstanding_total/);
  assert.match(view, /report\.loan_projected\.outstanding_total/);
  assert.match(view, /report\.per_installment/);
  assert.match(view, /loanStatusLabel\(report\.status\)/);
  assert.match(view, /installmentStatusLabel\(item\.status\)/);
  assert.match(view, /formatReportDate\(report\.reconciled_at\)/);
  assert.match(labels, /notFoundTitle: 'ብድሩ አልተገኘም'/);
  assert.match(view, /report\.provenance\.reconciler_version/);
  assert.match(view, /formatAmount\(value, currency\.value\)/);
  assert.doesNotMatch(view, /current_balance|parseFloat|Number\(value\)/);
});
