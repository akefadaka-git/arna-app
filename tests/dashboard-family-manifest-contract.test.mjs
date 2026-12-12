import test from 'node:test';
import assert from 'node:assert/strict';
import { validateDashboardFamilyManifest } from '../src/features/dashboard-runtime/manifest-validator.mjs';

function manifest() {
  return {
    schema_version: '1.0.0',
    family_id: 'db02.executive',
    audiences: ['ceo', 'president'],
    widgets: [{
      id: 'finance.trial_balance',
      provider: 'finance.trial_balance',
      permission: 'finance.report.trial_balance.view',
      audiences: ['ceo'],
      scope: { tenant: 'required', legal_entity: 'required', currency: 'required' },
      freshness: { max_age_seconds: 3600 },
      cache: { mode: 'private_no_store' },
      empty_state: 'unavailable',
      lineage: { domain: 'finance', source_key: 'trial_balance', calculation_version: 'v1' },
    }],
  };
}

test('accepts the versioned dashboard-family contract', () => {
  assert.equal(validateDashboardFamilyManifest(manifest()), manifest().schema_version === '1.0.0' ? manifest().schema_version : '');
});

test('rejects unsupported schema versions and unknown fields', () => {
  const unsupported = manifest(); unsupported.schema_version = '2.0.0';
  assert.throws(() => validateDashboardFamilyManifest(unsupported), /unsupported schema version/);
  const unknown = manifest(); unknown.is_public = true;
  assert.throws(() => validateDashboardFamilyManifest(unknown), /missing or unsupported fields/);
});

test('rejects duplicate widget ids and audience escalation', () => {
  const duplicate = manifest(); duplicate.widgets.push(duplicate.widgets[0]);
  assert.throws(() => validateDashboardFamilyManifest(duplicate), /must be unique/);
  const escalation = manifest(); escalation.widgets[0].audiences = ['platform_admin'];
  assert.throws(() => validateDashboardFamilyManifest(escalation), /subset of family audiences/);
});

test('rejects optional tenant scope, public cache and negative freshness', () => {
  const scope = manifest(); scope.widgets[0].scope.tenant = 'optional';
  assert.throws(() => validateDashboardFamilyManifest(scope), /unsupported value/);
  const cache = manifest(); cache.widgets[0].cache.mode = 'public';
  assert.throws(() => validateDashboardFamilyManifest(cache), /unsupported value/);
  const freshness = manifest(); freshness.widgets[0].freshness.max_age_seconds = -1;
  assert.throws(() => validateDashboardFamilyManifest(freshness), /non-negative integer/);
});

test('rejects incomplete lineage and duplicate audience declarations', () => {
  const lineage = manifest(); lineage.widgets[0].lineage.calculation_version = '';
  assert.throws(() => validateDashboardFamilyManifest(lineage), /non-empty string/);
  const audiences = manifest(); audiences.audiences.push('ceo');
  assert.throws(() => validateDashboardFamilyManifest(audiences), /duplicates/);
});
