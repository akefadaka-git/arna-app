import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = (path) => readFile(new URL('../' + path, import.meta.url), 'utf8');
const [routes, identity, layout, home, holdings, certificates, walletPage, loansPage, loanDetail, proxyPage, candidacy, cases, shareholderApi, walletApi, walletService, loanApi, loanService, electionApi, proxyApi, localeClient, labels] = await Promise.all([
  read('src/router/routes-portal.ts'), read('src/features/portal/useMyShareholder.ts'),
  read('src/features/portal/PortalLayout.vue'), read('src/features/portal/PortalHomePage.vue'),
  read('src/features/portal/MyShareholdingsPage.vue'), read('src/features/portal/MyCertificatesPage.vue'),
  read('src/features/portal/MyWalletPage.vue'), read('src/features/portal/MyLoansPage.vue'),
  read('src/features/portal/MyLoanDetailPage.vue'), read('src/features/portal/MyProxyAuthorizationsPage.vue'),
  read('src/features/portal/MyElectionCandidacyPage.vue'), read('src/features/portal/MyElectionCandidateCasesPage.vue'),
  read('src/features/shareholders/api.ts'), read('src/features/wallet/api.ts'), read('src/features/wallet/service.ts'),
  read('src/features/loans/api.ts'), read('src/features/loans/service.ts'), read('src/features/governance/election-api.ts'),
  read('src/features/governance/proxy-api.ts'), read('src/core/api/client.ts'), read('src/features/portal/labels.ts'),
]);

test('identity resolves only the authenticated caller and validates the two-outcome contract', () => {
  assert.match(shareholderApi, /getMyShareholder\(\): Promise<MyShareholderResponse>[\s\S]*?api\.get<MyShareholderResponse>\('\/api\/shareholders\/me'\)/);
  assert.match(identity, /getMyShareholder\(\)/);
  assert.match(identity, /response\.linked === true && response\.shareholder !== null/);
  assert.match(identity, /response\.linked === false && response\.shareholder === null/);
  assert.doesNotMatch(identity, /getShareholder\(|shareholderId\s*:/);
});

test('identity responses are sequenced and disposed requests cannot overwrite a newer tenant identity', () => {
  assert.match(identity, /let requestSequence = 0/);
  assert.match(identity, /const requestId = \+\+requestSequence/);
  assert.match(identity, /if \(requestId !== requestSequence\) return/);
  assert.match(identity, /onScopeDispose\(\(\) => \{ requestSequence \+= 1; \}\)/);
  assert.match(layout, /watch\(\(\) => tenantStore\.effectiveTenantId/);
  assert.match(layout, /void shareholderIdentity\.load\(\)/);
  assert.match(layout, /<RouterView :key="tenantStore\.effectiveTenantId \?\? 'default'" \/>/);
});

test('Portal routes stay authenticated and preserve server-owned OR authorization', () => {
  assert.match(routes, /meta: \{ requiresAuth: true, applicationAccess: 'app\.portal\.access' \}/);
  for (const route of ['my/holdings','my/certificates','my/wallet','my/loans','my/loans/:id','my/proxies','my/candidacy','my/candidate-cases']) assert.ok(routes.includes("path: '" + route + "'"), 'missing Portal route ' + route);
  assert.doesNotMatch(routes, /meta:\s*\{\s*permission:/);
  assert.doesNotMatch(routes, /my\/dividends|my\/general-assembly|my\/meetings/);
});

test('holdings and append-only history use the shareholder returned by shared identity', () => {
  assert.match(holdings, /useMyShareholder\(\)/);
  assert.match(holdings, /loadHoldings\(s\.id\)/);
  assert.match(holdings, /listShareHoldings\(shareholderId\)/);
  assert.match(holdings, /getShareHolding\(holdingId\)/);
  assert.match(shareholderApi, /listShareHoldings\([\s\S]*?params:\s*\{ shareholder_id: shareholderId \}/);
  assert.match(holdings, /aria-expanded/);
  assert.match(holdings, /aria-controls/);
  assert.match(holdings, /ledgerState\.value = entries\.length === 0 \? 'empty' : 'ready'/);
});

test('certificates are own-record reads and expose loading, unlinked, empty and error states', () => {
  assert.match(certificates, /useMyShareholder\(\)/);
  assert.match(certificates, /loadCertificates\(s\.id\)/);
  assert.match(certificates, /listCertificates\(shareholderId\)/);
  assert.match(shareholderApi, /listCertificates\([\s\S]*?params:\s*\{ shareholder_id: shareholderId \}/);
  for (const state of ['loading','unlinked','error','empty','ready']) assert.ok(certificates.includes("return '" + state + "'"), 'missing certificate state ' + state);
});

test('wallet self-service uses only the server-resolved /me endpoint and distinguishes no-wallet from unlinked', () => {
  assert.match(walletApi, /GET \/api\/wallets\/me/);
  assert.match(walletApi, /api\.get<MyWalletResponse>\('\/api\/wallets\/me'\)/);
  assert.match(walletService, /getMyWallet\(\)/);
  assert.match(walletPage, /getMyWallet\(\)/);
  assert.match(walletPage, /'no-wallet'/);
  assert.match(walletPage, /'unlinked'/);
  assert.match(walletPage, /data-testid="my-wallet-page-no-wallet"/);
});

test('loan self-service uses /me and detail is a single authorized aggregate lookup', () => {
  assert.match(loanApi, /GET\s+\/api\/loans\/me/);
  assert.match(loanService, /getMyLoans\(\)/);
  assert.match(loansPage, /getMyLoans\(\)/);
  assert.match(loansPage, /useMyShareholder\(\)/);
  assert.match(loanDetail, /fetchLoanDetail\(id\)/);
  assert.match(loanDetail, /404/);
  assert.match(loanApi, /getLoan\(id: number\)/);
});

test('proxy self-service derives shareholder ID from resolved identity and blocks inactive records', () => {
  assert.match(proxyPage, /useMyShareholder\(\)/);
  assert.match(proxyPage, /identity\.shareholder\.value\.id/);
  assert.match(proxyPage, /!identity\.shareholder\.value\.is_active/);
  assert.match(proxyPage, /Proxy management is available only for an active shareholder record/);
  assert.match(proxyPage, /role="status"/);
  assert.match(proxyApi, /listMyProxyAuthorizations/);
});

test('candidacy and candidate cases use server-owned current-person endpoints', () => {
  assert.match(electionApi, /getMyElectionCandidacies\(\)/);
  assert.match(electionApi, /getMyElectionCandidateCases\(\)/);
  assert.match(electionApi, /\/api\/governance\/elections\/my\/candidate-cases/);
  assert.match(candidacy, /getMyElectionCandidacies\(\)/);
  assert.match(cases, /getMyElectionCandidacies\(\)/);
  assert.match(cases, /getMyElectionCandidateCases\(\)/);
  assert.match(electionApi, /candidate_person_id: personId/);
});

test('Amharic-first and English locale delivery is propagated through the shared API client', () => {
  assert.match(localeClient, /Accept-Language/);
  assert.match(localeClient, /document\.documentElement\.lang/);
  assert.match(candidacy, /language\.value === 'am'/);
  assert.match(cases, /language\.value === 'am'/);
  assert.match(proxyPage, /locale\.locale === 'am'/);
  assert.ok(labels.includes('My loans'));
});

test('Portal pages expose accessible controls and state announcements', () => {
  assert.match(holdings, /aria-expanded/);
  assert.match(holdings, /aria-controls/);
  assert.match(candidacy, /role="status"/);
  assert.match(candidacy, /role="alert"/);
  assert.match(cases, /role="status"/);
  assert.match(cases, /role="alert"/);
  assert.match(proxyPage, /role="status"/);
  assert.match(proxyPage, /role="alert"/);
  assert.match(cases, /<label/);
  assert.match(candidacy, /<label/);
});
