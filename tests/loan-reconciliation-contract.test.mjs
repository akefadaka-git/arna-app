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
  const interfaceBlock = (name) => {
    const startIndex = api.indexOf(`export interface ${name} {`);
    const endIndex = api.indexOf('}', startIndex);
    assert.ok(startIndex >= 0 && endIndex >= 0, `typed ${name} section exists`);
    return api.slice(startIndex, endIndex + 1);
  };
  const moneyFields = ['outstanding_principal', 'outstanding_interest', 'outstanding_penalty', 'outstanding_total'];
  const projected = interfaceBlock('LoanReconciliationProjected');
  for (const field of [...moneyFields, 'settled_amount']) {
    assert.ok(projected.includes(`readonly ${field}: string;`), `${field} remains a decimal string`);
  }
  for (const [name, fields] of [
    ['LoanReconciliationWalletLinked', moneyFields],
    ['LoanReconciliationContractual', ['total_expected_principal', 'total_expected_interest', 'total_expected_repayment']],
    ['LoanReconciliationWalletPayments', ['total_received', 'total_allocated', 'total_unapplied']],
    ['LoanReconciliationInstallment', ['expected_principal', 'expected_interest', 'expected_total', 'settled_amount', 'remaining_total', 'wallet_linked_outstanding']],
    ['LoanReconciliationDivergence', ['principal', 'interest', 'penalty', 'total']],
  ]) {
    const block = interfaceBlock(name);
    for (const field of fields) {
      assert.ok(block.includes(`readonly ${field}: string;`), `${name}.${field} remains a decimal string`);
    }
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
