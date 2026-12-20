import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const route = read('../src/features/legal-compliance/LegalComplianceRoute.vue');
const api = read('../src/features/legal-compliance/api.ts');
const routes = read('../src/router/routes-admin.ts');
const labels = read('../src/router/admin-labels.ts');

test('Legal & Compliance Admin Console exposes the nine approved A1 workspaces', () => {
  for (const section of ['dashboard', 'library', 'editor', 'review', 'approval', 'publication', 'evidence', 'archive', 'configuration']) {
    assert.match(route, new RegExp(`['"]${section}['"]`), `missing A1 section: ${section}`);
    assert.match(route, new RegExp(`data-testid="legal-compliance-${section === 'editor' ? 'version-editor' : section === 'review' ? 'review-workspace' : section === 'approval' ? 'approval-workspace' : section === 'publication' ? 'publication-manager' : section === 'evidence' ? 'evidence-register' : section === 'archive' ? 'version-archive' : section === 'configuration' ? 'configuration' : section === 'dashboard' ? 'dashboard' : 'library'}"`));
  }
  assert.match(routes, /path: 'admin\/legal-compliance'[\s\S]*?meta: \{ permission: 'legal\.content\.view' \}/);
  assert.match(labels, /id: 'legal-compliance'[\s\S]*?permission: 'legal\.content\.view'/);
});

test('bilingual snapshots, review, immutable evidence and append-only events use verified endpoints', () => {
  assert.match(route, /locales:\s*\{[\s\S]*am:[\s\S]*en:/);
  assert.match(route, /legalContentApi\.createVersion/);
  assert.match(route, /legalContentApi\.recordReview/);
  assert.match(route, /legalContentApi\.returnForRevision/);
  assert.match(route, /legalContentApi\.reject/);
  assert.match(route, /legalContentApi\.linkEvidence/);
  assert.match(route, /legalContentApi\.events/);
  assert.match(api, /\$\{root\}\/\$\{documentId\}\/evidence-links/);
  assert.match(api, /\$\{root\}\/\$\{documentId\}\/events/);
});

test('corporate approval and publication stay disabled pending verified authority', () => {
  assert.match(route, /data-testid="legal-compliance-approval-workspace"[\s\S]*?labels\.blocked/);
  assert.match(route, /data-testid="legal-compliance-publication-manager"[\s\S]*?labels\.blocked/);
  assert.doesNotMatch(api, /approve\s*:/);
  assert.doesNotMatch(api, /publish\s*:/);
  assert.doesNotMatch(routes, /legal-content-public|public\/legal-content/);
});
