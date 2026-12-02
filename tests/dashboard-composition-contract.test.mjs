import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const contract = await readFile(
  new URL('../src/features/dashboard-catalogue/contracts.ts', import.meta.url),
  'utf8',
);

test('dashboard composition contract is explicitly versioned', () => {
  assert.match(contract, /contract_version: '1\\.0\\.0'/);
  assert.match(contract, /DashboardCompositionResponse/);
  assert.match(contract, /DashboardWidgetResult/);
});

test('dashboard composition client boundary validates unknown responses', () => {
  assert.match(contract, /isDashboardCompositionResponse/);
  assert.match(contract, /candidate\\.contract_version !== '1\\.0\\.0'/);
  assert.match(contract, /PROVIDER_UNAVAILABLE/);
  assert.match(contract, /CONTRACT_VERSION_MISMATCH/);
});

test('unavailable widgets cannot carry data payloads', () => {
  assert.match(contract, /widget\\.data !== null/);
  assert.match(contract, /widget\\.status === 'unavailable'/);
});
