import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import test from 'node:test';

const root = process.env.ARNA_API_ROOT;
assert.ok(root, 'ARNA_API_ROOT must point to the checked-out pinned arna-api source');
const read = (path) => readFile(join(root, path), 'utf8');
const [shareholder, wallet, loan, shareholderRoutes, walletRoutes, loanRoutes] = await Promise.all([
  read('arna_core/src/Domains/Shareholder/Http/Controllers/MyShareholderController.php'),
  read('arna_core/src/Domains/Wallet/Http/Controllers/MyWalletController.php'),
  read('arna_core/src/Domains/Loan/Http/Controllers/MyLoanController.php'),
  read('arna_core/src/Domains/Shareholder/Routes/api.php'),
  read('arna_core/src/Domains/Wallet/Routes/api.php'),
  read('arna_core/src/Domains/Loan/Config/loan.php'),
]);

test('shareholder /me resolves only the authenticated user inside server tenant context', () => {
  assert.match(shareholder, /resolveTenantId\(\)/);
  assert.match(shareholder, /\$request->user\(\)/);
  assert.match(shareholder, /findByUser\(\s*\$tenantId,\s*\(int\)\s*\$user->id/s);
  assert.match(shareholder, /'linked'\s*=>\s*false/);
  assert.match(shareholder, /'shareholder'\s*=>\s*null/);
  assert.doesNotMatch(shareholder, /\$request->(?:input|query|get)\(['\"](?:shareholder_id|user_id|tenant_id)/);
  assert.match(shareholderRoutes, /\/me/);
});

test('wallet /me derives shareholder and wallet from the same server tenant and caller', () => {
  assert.match(wallet, /resolveTenantId\(\)/);
  assert.match(wallet, /\$request->user\(\)/);
  assert.match(wallet, /findByUser\(\s*\$tenantId,\s*\(int\)\s*\$user->id/s);
  assert.match(wallet, /findForShareholder\(\s*\$tenantId,\s*\(int\)\s*\$shareholder->id/s);
  assert.match(wallet, /'linked'\s*=>\s*false/);
  assert.match(wallet, /'wallet'\s*=>\s*null/);
  assert.doesNotMatch(wallet, /\$request->(?:input|query|get)\(['\"](?:wallet_id|shareholder_id|user_id|tenant_id)/);
  assert.match(walletRoutes, /\/me/);
});

test('loan /me derives the direct shareholder link and scopes loan retrieval by tenant', () => {
  assert.match(loan, /arna_tenant_id\(\)/);
  assert.match(loan, /\$request->user\(\)->id/);
  assert.match(loan, /where\('tenant_id',\s*\$tenantId\)/);
  assert.match(loan, /where\('user_id',\s*\$userId\)/);
  assert.match(loan, /listForBorrower\(\s*\$tenantId,\s*\$shareholderId/s);
  assert.doesNotMatch(loan, /\$request->(?:input|query|get)\(['\"](?:loan_id|shareholder_id|user_id|tenant_id)/);
  assert.match(loanRoutes, /\/me/);
});
