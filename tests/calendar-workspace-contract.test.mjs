import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const [route, navigation, api, view, dates] = await Promise.all([
  readFile(new URL('../src/router/routes-workspace.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/router/shell-labels.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/calendar/api.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/calendar/CalendarWorkspaceView.vue', import.meta.url), 'utf8'),
  readFile(new URL('../src/core/dates/calendar.ts', import.meta.url), 'utf8'),
]);

test('Calendar workspace is registered behind the canonical view permission', () => {
  assert.match(route, /path: 'calendar'[\s\S]*?name: 'calendar'[\s\S]*?CalendarWorkspaceView\.vue'[\s\S]*?permission: 'calendar\.view'/);
  assert.match(navigation, /id: 'calendar'[\s\S]*?to: '\/calendar'[\s\S]*?permission: 'calendar\.view'/);
});

test('Calendar client uses only tenant-context API endpoints and typed event operations', () => {
  assert.match(api, /\/api\/calendar\/calendars/);
  assert.match(api, /\/api\/calendar\/events/);
  assert.match(api, /\/api\/calendar\/events/);
  assert.match(api, /createCalendarEvent/);
  assert.match(api, /respondToCalendarEvent/);
  assert.match(api, /reserveCalendarResource/);
  assert.match(api, /updateCalendarEvent/);
  assert.match(api, /CalendarDomainLinkInput/);
  assert.match(api, /listCalendarGovernanceBodies/);
  assert.match(api, /listCalendarGovernanceMeetings/);
  assert.match(api, /listCalendarOrganizationUnits/);
  assert.match(api, /resource_type: 'task'/);
  assert.match(view, /domainLinks\.value/);
  assert.match(view, /calendar-governance-body-links/);
  assert.match(view, /calendar-governance-links/);
  assert.match(view, /calendar-organization-links/);
  assert.match(view, /calendar-task-links/);
  assert.match(view, /calendar-linked-domains/);
  assert.doesNotMatch(api, /tenant_id\s*:/);
});

test('Calendar workspace labels and page content follow the active Amharic or English locale', () => {
  assert.match(view, /import \{ useLocaleStore \} from '\@\/stores\/locale'/);
  assert.match(view, /const tx = \(am: string, en: string\): string => locale\.locale === 'en' \? en : am/);
  assert.match(view, /label: tx\('አጀንዳ', 'Agenda'\)/);
  assert.match(view, /tx\('የቀን መቁጠሪያ', 'Calendar'\)/);
  assert.match(view, /tx\('የኢትዮጵያ ወርሃዊና ዓመታዊ ድግግሞሽ/);
  assert.match(view, /'Meskerem'.*'Tikimt'.*'Hidar'/);
  const untranslatedLines = view.split('\n').filter((line) =>
    /[\u1200-\u137F]/.test(line)
      && !line.includes('tx(')
      && !line.includes("computed(() => locale.locale === 'en'"));
  assert.deepEqual(untranslatedLines, [], 'Calendar UI strings must be localized or intentionally retained as Ethiopic calendar names');
});

test('Calendar view preserves E.C.-first shared date formatting and mobile layout', () => {
  assert.match(view, /formatCalendarDate/);
  assert.match(view, /formatCalendarDateOnly/);
  assert.match(view, /calendarSystem === 'ethiopic'/);
  assert.match(view, /startEthiopicDate/);
  assert.match(dates, /ethiopicDateToGregorian/);
  assert.match(dates, /getEthiopicDateParts/);
  assert.match(view, /value: 'month'/);
  assert.match(view, /value: 'week'/);
  assert.match(view, /value: 'day'/);
  assert.match(view, /value: 'timeline'/);
  assert.match(view, /calendar-workspace__month-grid/);
  assert.match(view, /Africa\/Addis_Ababa/);
  assert.match(view, /aria-live="polite"/);
  assert.match(view, /ዝርዝር እይታ/);
  assert.match(view, /ሀብት ያስይዙ/);
  assert.match(view, /@media \(max-width: 640px\)/);
  assert.match(view, /role="alert"/);
});


test('E.C. API contract uses native civil-date input, output and range filters', () => {
  assert.match(api, /starts_on_ec/);
  assert.match(api, /ends_on_ec/);
  assert.match(api, /starts_at_ec/);
  assert.match(api, /ends_at_ec/);
  assert.match(api, /from_ec/);
  assert.match(api, /to_ec/);
  assert.match(api, /until_ec/);
  assert.match(api, /calendar_system/);
  assert.match(view, /starts_on_ec/);
  assert.match(view, /ethiopian_time/);
  assert.match(view, /listCalendarEvents\(range\(\)\)/);
  assert.match(view, /from_ec/);
  assert.match(view, /allDay/);
  assert.match(view, /calendarSystem\.value === 'ethiopic'/);
});

test('Timed Calendar events are converted in the selected calendar timezone, not the browser timezone', () => {
  assert.match(dates, /export function localDateTimeToIso/);
  assert.match(dates, /This local time does not exist/);
  assert.match(dates, /This local time occurs twice/);
  assert.match(view, /localDateTimeToIso\(startDate, startTime\.value, timezone\)/);
  assert.match(view, /localDateTimeToIso\(endDate, endTime\.value, timezone\)/);
  assert.match(view, /selectedCalendarRecord = computed/);
  assert.match(view, /const timezone = selectedCalendarRecord\.value\?\.timezone/);
  assert.doesNotMatch(view, /Intl\.DateTimeFormat\(\)\.resolvedOptions\(\)\.timeZone/);
});

test('Calendar displays D08-owned task deadlines through the tenant-scoped task API', () => {
  assert.match(api, /interface TaskDeadlineRecord/);
  assert.match(api, /listTaskDeadlines/);
  assert.match(api, /\/api\/tasks\/deadlines/);
  assert.match(api, /return api\.get<readonly TaskDeadlineRecord\[]>\('\/api\/tasks\/deadlines'/);
  assert.match(view, /canViewTaskDeadlines = computed\(\(\) => auth\.permissions\.includes\('task\.view'\)\)/);
  assert.match(view, /listTaskDeadlines\(taskDeadlineRange\(\)\)/);
  assert.match(view, /function taskDeadlineRange\(\)/);
  assert.match(view, /return \{ from: dateKey\(start\), to: dateKey\(end\) \}/);
  assert.match(view, /tasksForDate\(day\)/);
  assert.match(view, /calendar-workspace__task-deadline/);
  assert.match(view, /የተግባር ቀነ ገደብ/);
});

test('E.C. recurrence exceptions use the authenticated Calendar API', () => {
  assert.match(api, /listCalendarOccurrences/);
  assert.match(api, /occurrences\/cancel/);
  assert.match(api, /occurrences\/move/);
  assert.match(view, /listCalendarOccurrences/);
  assert.match(view, /cancelCalendarOccurrence/);
  assert.match(view, /moveCalendarOccurrence/);
  assert.match(view, /original_starts_on_ec/);
  assert.match(view, /override_starts_on_ec/);
  assert.match(view, /override_ends_on_ec/);
  assert.match(view, /hasRecurrenceUntil/);
  assert.match(view, /watch\(allDay/);
});

test('Calendar dashboard uses the authenticated tenant-context aggregate and renders source availability', () => {
  assert.match(api, /listCalendarDashboard/);
  assert.match(api, /\/api\/calendar\/dashboard/);
  assert.match(api, /interface CalendarDashboardRecord/);
  assert.match(view, /data-testid="calendar-dashboard"/);
  assert.match(view, /dashboard\.today/);
  assert.match(view, /dashboard\.upcoming/);
  assert.match(view, /dashboard\.appointments/);
  assert.match(view, /dashboard\.invitations/);
  assert.match(api, /readonly overdue: readonly TaskDeadlineRecord\[\]/);
  assert.match(api, /readonly deadlines: readonly TaskDeadlineRecord\[\]/);
  assert.match(view, /data-testid="calendar-dashboard-overdue"/);
  assert.match(view, /dashboard\.sources\.overdue\?\.available/);
  assert.match(view, /data-testid="calendar-dashboard-deadlines"/);
  assert.match(view, /dashboard\.sources\.deadlines\?\.available/);
  assert.match(api, /interface CalendarDashboardNotification/);
  assert.match(api, /interface CalendarDashboardReminder/);
  assert.match(view, /data-testid="calendar-dashboard-reminders"/);
  assert.match(view, /dashboard\.sources\.reminders\?\.available/);
  assert.match(view, /data-testid="calendar-dashboard-notifications"/);
  assert.match(view, /dashboard\.sources\.notifications\?\.available/);
  assert.match(api, /interface CalendarDashboardOrganizationActivity/);
  assert.match(view, /data-testid="calendar-dashboard-team-activity"/);
  assert.match(view, /dashboard\.sources\.team_activity\?\.available/);
  assert.match(view, /data-testid="calendar-dashboard-department-activity"/);
  assert.match(view, /dashboard\.sources\.department_activity\?\.available/);
  assert.match(view, /dashboard\.sources\[source\]/);
  assert.match(view, /Africa\/Addis_Ababa/);
});
