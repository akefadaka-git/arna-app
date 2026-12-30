# ARNA UDME W1.1 — App Contract Consumer Freeze

**Phase:** W1.1 only  
**Base SHA:** 2e0fb07b1239f372846be26a76043502e9c2c376  
**Branch:** feat/udme-w1-contract-freeze-app-20261230  
**Paired API base:** 37876bbb0bc145a9e251e5b6ff23e21f65a28ecc  
**Status:** candidate implementation; exact paired-SHA acceptance pending

## Scope

This package ports the typed TypeScript contract, manifest validator, runtime response validator, and contract tests. It consumes API contract version **1.0.0** and manifest schema **1.1.0**; the two version identifiers have distinct purposes.

## Boundaries

- No API fetching client, dashboard renderer, family route, navigation item, launcher change or route-guard change is included.
- Existing Workspace dashboard, Executive Overview, Admin, Finance and Shareholder Portal routes remain untouched.
- No client-side authorization, tenant resolution, entity/currency consolidation or aggregation is introduced.
- Sensitive runtime payloads must not be persisted to browser/shared caches or logs when the later client package is implemented.
- No public dashboard route or authenticated public-navigation link is introduced.
- No domain nodes are populated or exposed. The constitutional 24-domain catalogue remains owner-governed; D01–D30 remains non-canonical.

## Acceptance gates

1. TypeScript type-check and focused manifest/runtime contract tests.
2. Negative fixtures reject unknown fields, unsupported versions, invalid scope, stale status inconsistencies and unsanitized provider errors.
3. Frontend verification and Executive Overview/Admin route regression checks pass on this exact App SHA.
4. Paired API/App integration asserts the exact API candidate SHA once the API W1.1 contract is accepted.

Any later source commit invalidates this candidate's evidence. W1.2+ client/runtime work remains separately gated.
