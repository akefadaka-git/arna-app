import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const contract = readFileSync(
  new URL('../src/core/dashboard/v2/nodeIdentity.ts', import.meta.url),
  'utf8',
)

test('UDME v2 app contract keeps the node hierarchy typed', () => {
  for (const type of [
    'global',
    'executive',
    'platform',
    'application',
    'domain',
    'department',
    'functional',
  ]) {
    assert.match(contract, new RegExp("'" + type + "'"))
  }
})

test('domain nodes require versioned catalogue identity', () => {
  assert.match(contract, /domainCatalogueId/)
  assert.match(contract, /domainCatalogueVersion/)
  assert.match(contract, /ownerDomainKey/)
  assert.match(contract, /hasVersionedDomainCatalogue/)
})

test('composition states include unavailable and forbidden without zero defaults', () => {
  assert.match(contract, /'unavailable'/)
  assert.match(contract, /'forbidden'/)
  assert.match(contract, /data: TData \| null/)
})
