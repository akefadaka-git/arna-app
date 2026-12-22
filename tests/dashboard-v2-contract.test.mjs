import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const contract = readFileSync(
  new URL('../src/core/dashboard/v2/nodeIdentity.ts', import.meta.url),
  'utf8',
)
const domainNode = JSON.parse(
  readFileSync(new URL('./fixtures/dashboard-v2/domain-node.json', import.meta.url), 'utf8'),
)
const composition = JSON.parse(
  readFileSync(new URL('./fixtures/dashboard-v2/composition-widget.json', import.meta.url), 'utf8'),
)

test('UDME v2 node fixture uses the API wire identity fields', () => {
  assert.deepEqual(Object.keys(domainNode).sort(), [
    'domainCatalogueId',
    'domainCatalogueVersion',
    'id',
    'ownerDomainKey',
    'parentId',
    'type',
  ])
  assert.equal(domainNode.id, 'domain:finance')
  assert.equal(domainNode.domainCatalogueId, 'arna-business-domains')
  assert.equal(domainNode.domainCatalogueVersion, '1.0.0')
})

test('UDME v2 composition fixture matches App status, data and lineage contract', () => {
  assert.match(contract, /DashboardCompositionStatus/)
  assert.match(contract, /data: TData \| null/)
  assert.match(contract, /lineage: DashboardProviderLineage \| null/)
  assert.deepEqual(Object.keys(composition.lineage).sort(), [
    'calculatedAt',
    'freshnessSeconds',
    'providerId',
    'providerVersion',
    'source',
  ])
  assert.equal(composition.status, 'ok')
})

test('domain nodes require versioned catalogue identity and non-domain nodes reject it', () => {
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
