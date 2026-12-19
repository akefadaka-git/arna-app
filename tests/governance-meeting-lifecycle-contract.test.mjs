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
  assert.ok(api.includes("'Idempotency-Key'"));
  assert.ok(api.includes('meeting:${meetingId}:${action}:${expectedVersion}'));
  assert.ok(api.includes('actual_started_at'));
  assert.ok(api.includes('actual_ended_at'));
  assert.ok(api.includes('adjourned_at'));
  assert.ok(api.includes('cancelled_at'));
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

test('meeting discovery filters the loaded set by code and bilingual title, status, and kind', () => {
  assert.ok(view.includes('const filteredMeetings = computed(() =>'));
  assert.ok(view.includes('meeting.meeting_code'));
  assert.ok(view.includes('meeting.title_am'));
  assert.ok(view.includes('meeting.title_en'));
  assert.ok(view.includes('statusFilter.value === \'all\''));
  assert.ok(view.includes('kindFilter.value === \'all\''));
  assert.ok(view.includes('data-testid="meeting-search"'));
  assert.ok(view.includes('data-testid="meeting-status-filter"'));
  assert.ok(view.includes('data-testid="meeting-kind-filter"'));
  assert.ok(view.includes('function resetFilters()'));
  assert.ok(view.includes('latest 100 meetings currently returned by the API'));
  assert.ok(view.includes('No meetings match these filters.'));
});

test('meeting status and kind are presented with bilingual labels', () => {
  for (const status of ['scheduled', 'in_progress', 'adjourned', 'completed', 'cancelled']) {
    assert.ok(view.includes(`${status}:`));
  }
  assert.ok(view.includes('የታቀደ / Scheduled'));
  assert.ok(view.includes('በሂደት ላይ / In progress'));
  assert.ok(view.includes('ተጠናቋል / Completed'));
  assert.ok(view.includes('ተሰርዟል / Cancelled'));
  assert.ok(view.includes('General Assembly'));
  assert.ok(view.includes('ቦርድ / Board'));
});

test('meeting details expose scheduled and actual lifecycle timestamps without adding governance actions', () => {
  for (const field of ['starts_at', 'ends_at', 'actual_started_at', 'adjourned_at', 'actual_ended_at', 'cancelled_at', 'cancellation_reason']) {
    assert.ok(view.includes(`selectedMeeting.${field}`));
  }
  assert.ok(view.includes('Scheduled start'));
  assert.ok(view.includes('Scheduled end'));
  assert.ok(view.includes('Adjourned at'));
  assert.ok(view.includes('Actual completion'));
  assert.ok(view.includes('Cancelled at'));
  assert.ok(!view.includes('quorum'));
  assert.ok(!view.includes('resolution'));
  assert.ok(!view.includes('ballot'));
  assert.ok(!view.includes('agenda'));
});


test('meeting creation and lifecycle controls are gated by their dedicated permissions', () => {
  assert.ok(view.includes("import PermissionGate from '@/components/patterns/PermissionGate'"));
  assert.ok(view.includes('<PermissionGate permission="governance.meeting.create">'));
  assert.ok(view.includes('<PermissionGate permission="governance.meeting.manage">'));
  assert.ok(routes.includes("permission: 'governance.meeting.view'"));
  assert.ok(view.includes("@click=\"transition('start')\""));
  assert.ok(view.includes("@click=\"transition('cancel')\""));
});


const recordEventsApi = readFileSync(new URL('../src/features/governance/record-events-api.ts', import.meta.url), 'utf8');

test('shared governance record-event client exposes read-only meeting history', () => {
  assert.ok(recordEventsApi.includes('GovernanceRecordEvent'));
  assert.ok(recordEventsApi.includes('/api/governance/meetings/'));
  assert.ok(recordEventsApi.includes('/record-events'));
  assert.ok(recordEventsApi.includes('listGovernanceMeetingRecordEvents'));
  assert.ok(recordEventsApi.includes('record_version'));
  assert.ok(recordEventsApi.includes('history_coverage'));
  assert.ok(recordEventsApi.includes('complete_history: false'));
  assert.ok(recordEventsApi.includes('getWithMeta'));
  assert.ok(recordEventsApi.includes('event_type'));
  assert.ok(!recordEventsApi.includes('api.post'));
  assert.ok(!recordEventsApi.includes('api.patch'));
});
