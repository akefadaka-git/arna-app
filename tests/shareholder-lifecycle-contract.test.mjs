import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

const form = read('../src/features/shareholders/ShareholderForm/ShareholderForm.vue');
const api = read('../src/features/shareholders/api.ts');
const service = read('../src/features/shareholders/service.ts');
const labels = read('../src/features/shareholders/labels.ts');

test('shareholder form uses tenant-scoped account pickers instead of raw numeric IDs', () => {
  assert.match(form, /listShareholderUserLinks/);
  assert.match(form, /:options="userLinkOptions"/);
  assert.match(form, /data-testid="shareholder-form-user"/);
  assert.match(form, /data-testid="shareholder-form-representative"/);
  assert.doesNotMatch(form, /inputmode="numeric"/);
});

test('individual direct account link is optional while legal-entity representative remains required', () => {
  assert.match(form, /user_id\s*=\s*\n\s*userId\.value !== '' \? Number\.parseInt\(userId\.value, 10\) : null/);
  assert.doesNotMatch(form, /userRequiredError/);
  assert.match(form, /:required="!isIndividual"/);
  assert.match(form, /if \(representativeUserId\.value\.trim\(\) === ''\)/);
});

test('account picker API preserves the current shareholder link during edit and exposes only minimal options', () => {
  assert.match(api, /\/api\/shareholders\/user-links/);
  assert.match(api, /for_shareholder\?: number/);
  assert.match(api, /display_name: string/);
  assert.match(api, /email: string/);
  assert.match(service, /listShareholderUserLinks/);
});

test('account picker labels explain optional direct links and required representatives', () => {
  assert.match(labels, /userPickerPlaceholder/);
  assert.match(labels, /representativePickerPlaceholder/);
  assert.match(labels, /userLookupError/);
});
