import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const api = readFileSync(new URL('../src/features/governance/attendance-api.ts', import.meta.url), 'utf8');
const view = readFileSync(new URL('../src/features/governance/GovernanceMeetingsView.vue', import.meta.url), 'utf8');
const routes = readFileSync(new URL('../src/router/routes-workspace.ts', import.meta.url), 'utf8');
const overview = readFileSync(new URL('../src/features/governance/GovernanceOverviewView.vue', import.meta.url), 'utf8');

test('meeting API exposes versioned lifecycle transitions against canonical endpoints', () => {
  for (const action of ['start', 'adjourn', 'resume', 'complete', 'cancel']) {
    assert.ok(api.includes(action));
    assert.ok(view.includes("transition('" + action + "')"));
  }
  assert.ok(api.includes('expected_version: expectedVersion'));
  assert.ok(api.includes('actual_started_at'));
  assert.ok(api.includes('actual_ended_at'));
  assert.ok(api.includes('cancellation_reason'));
  assert.ok(view.includes('DatePicker'));
  assert.ok(view.includes('localDateTimeToIso'));
  assert.ok(view.includes('Africa/Addis_Ababa'));
  assert.ok(!view.includes('type="datetime-local"'));
});

test('meeting lifecycle workspace uses dedicated permission and is discoverable', () => {
  assert.ok(routes.includes("path: 'governance/meetings'"));
  assert.ok(routes.includes("permission: 'governance.meeting.view'"));
  assert.ok(overview.includes('to="/governance/meetings"'));
});

test('cancellation requires a reason and every transition supplies the current version', () => {
  assert.ok(view.includes("action === 'cancel' && !cancelReason.value.trim()"));
  assert.ok(view.includes('meeting.version'));
  assert.ok(view.includes('data-testid="governance-meeting-lifecycle"'));
});
