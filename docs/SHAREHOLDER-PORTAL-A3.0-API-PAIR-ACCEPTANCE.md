# Shareholder Portal A3.0 — exact App/API pair acceptance

- App repository: `akefadaka-git/arna-app`
- App branch: `portal-a3/shareholder-core-acceptance-20261230`
- App source at browser implementation start: `9e66872a9033eeef0eb00acc947a85179d8fad67`
- API repository: `akefadaka-git/arna-api`
- Pinned API candidate: `073273b793808e69cdf7e4d56792645fb265155b`

The dedicated workflow checks out both exact SHAs and runs the App route/API-adapter contract suite plus the pinned API's existing security/ownership feature suites. It does not modify arna-api, run production database operations, or deploy.

## API behavioral coverage in the pinned API source

| Portal data | Existing API regression coverage |
|---|---|
| Holdings and append-only ledger | `ShareHoldingTest`: own-list/show success; cross-tenant shareholder/holding not-found cases |
| Certificates | `CertificateTest`: own-list/show success; cross-tenant not-found; `view_own` cannot enumerate another shareholder's certificates |
| Loans | `TenantIsolationTest`: `/me` returns only the caller's direct-linked loans; cross-tenant detail/list protections |
| Loan detail/reconciliation | `LoanReconciliationTest`: own-view success, non-owner denial and cross-tenant non-disclosing not-found |
| Candidacy and candidate cases | `GovernanceElectionCandidateIntakeTest`: own candidacy, canonical Person identity, inactive/cross-tenant candidate rejection, own appeal and evidence tenant checks |
| Governance routes | `GovernanceElectionApiContractTest`: authenticated, tenant-scoped, identity-authorized self-service route contract |

## Explicit API evidence limitations

- The pinned API tree has no dedicated behavioral feature test for `GET /api/shareholders/me` or `GET /api/wallets/me` located by this source audit. The pair workflow adds static source-contract assertions that those controllers resolve the authenticated user and server tenant, never accept caller-supplied identity IDs, and collapse absent links safely. This is not a substitute for a dedicated runtime HTTP test; those two endpoint tests remain API-dependent follow-up work.
- Wallet cross-account and cross-tenant behavioral denial is therefore not represented as passed by this workflow. The Wallet controller's source-level same-tenant resolution is checked, but a dedicated Wallet /me runtime test is still required before the full Portal security gate can be accepted.
- Browser mocks validate App state/rendering only; they do not prove server authorization. Only the pinned API feature tests provide backend behavioral security evidence.

## Acceptance boundary

No dividend or General Assembly endpoint is introduced. No migration, seeder, production DB, merge, or deployment is performed. PR #296 and #297 remain draft.
