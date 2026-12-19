import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const shell = readFileSync('src/layouts/AppShell/AppShell.vue', 'utf8');

test('shared header formats its date with the Ethiopian calendar in Addis Ababa', () => {
  assert.match(shell, /calendar:\s*'ethiopic'/);
  assert.match(shell, /timeZone:\s*'Africa\/Addis_Ababa'/);
  assert.match(shell, /am-ET-u-ca-ethiopic/);
  assert.match(shell, /en-ET-u-ca-ethiopic/);
  assert.match(shell, /hourCycle:\s*'h23'/);
  assert.match(shell, /EAT\s*·\s*E\.C\./);
});

test('the sidebar does not render a second date or CalendarContext', () => {
  assert.doesNotMatch(shell, /CalendarContext/);
  assert.doesNotMatch(shell, /app-shell-aside-calendar/);
  assert.match(shell, /<CalendarPreferenceControl\s*\/>/);
});

test('the header clock refreshes after background-tab suspension and is cleaned up', () => {
  assert.match(shell, /setInterval\([\s\S]*?30_000\)/);
  assert.match(shell, /document\.addEventListener\('visibilitychange', refreshAddisClockOnVisibility\)/);
  assert.match(shell, /document\.removeEventListener\('visibilitychange', refreshAddisClockOnVisibility\)/);
});

test('the runtime Intl implementation resolves the requested E.C. calendar and timezone', () => {
  const formatter = new Intl.DateTimeFormat('am-ET-u-ca-ethiopic', {
    calendar: 'ethiopic',
    timeZone: 'Africa/Addis_Ababa',
    dateStyle: 'medium',
    timeStyle: 'short',
    hourCycle: 'h23',
  });
  const options = formatter.resolvedOptions();
  assert.equal(options.calendar, 'ethiopic');
  assert.equal(options.timeZone, 'Africa/Addis_Ababa');
  assert.match(formatter.format(new Date('2026-12-19T18:22:00.000Z')), /\d/);
});
