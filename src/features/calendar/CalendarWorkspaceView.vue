<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { ethiopicDateToGregorian, formatCalendarDate, formatCalendarDateOnly, getEthiopicDateParts, localDateTimeToIso, useCalendarPreference } from '@/core/dates/calendar';
import { useAuthStore } from '@/stores/auth';
import { useLocaleStore } from '@/stores/locale';
import { cancelCalendarOccurrence, createCalendarEvent, listCalendarDashboard, listCalendarEvents, listCalendarOccurrences, listCalendars, listCalendarResources, listCalendarGovernanceBodies, listCalendarGovernanceMeetings, listCalendarOrganizationUnits, listTaskDeadlines, moveCalendarOccurrence, reserveCalendarResource, respondToCalendarEvent, updateCalendarEvent } from './api';
import type { CalendarDashboardRecord, CalendarEventFilters, CalendarEventRecord, CalendarOccurrenceRecord, CalendarRecord, CalendarResourceRecord, CalendarGovernanceBodyOption, CalendarGovernanceMeetingOption, CalendarOrganizationUnitOption, TaskDeadlineRecord } from './api';

type CalendarView = 'agenda' | 'day' | 'week' | 'month' | 'timeline';

const auth = useAuthStore();
const locale = useLocaleStore();
const tx = (am: string, en: string): string => locale.locale === 'en' ? en : am;
const { calendarSystem } = useCalendarPreference();
const calendars = ref<readonly CalendarRecord[]>([]);
const resources = ref<readonly CalendarResourceRecord[]>([]);
const governanceBodies = ref<readonly CalendarGovernanceBodyOption[]>([]);
const governanceMeetings = ref<readonly CalendarGovernanceMeetingOption[]>([]);
const organizationUnits = ref<readonly CalendarOrganizationUnitOption[]>([]);
const selectedGovernanceBodyIds = ref<string[]>([]);
const selectedMeetingIds = ref<string[]>([]);
const selectedOrganizationUnitIds = ref<string[]>([]);
const selectedTaskIds = ref<string[]>([]);
const selectedEventId = ref('');
const selectedResourceId = ref('');
const savingLifecycle = ref(false);
const events = ref<readonly CalendarEventRecord[]>([]);
const dashboard = ref<CalendarDashboardRecord | null>(null);
const taskDeadlines = ref<readonly TaskDeadlineRecord[]>([]);
const selectedCalendar = ref('');
const selectedDate = ref(new Date());
const viewMode = ref<CalendarView>('agenda');
const title = ref('');
const description = ref('');
const todayEthiopic = getEthiopicDateParts(new Date());
const allDay = ref(false);
const recurrenceFrequency = ref<'none' | 'daily' | 'weekly' | 'monthly' | 'yearly'>('none');
const recurrenceInterval = ref(1);
const hasRecurrenceUntil = ref(false);
const recurrenceUntilGregorian = ref('');
const recurrenceUntilEthiopic = ref({ ...todayEthiopic });
const occurrenceItems = ref<readonly CalendarOccurrenceRecord[]>([]);
const movingOccurrence = ref<CalendarOccurrenceRecord | null>(null);
const moveStartEthiopicDate = ref({ ...todayEthiopic });
const moveEndEthiopicDate = ref({ ...todayEthiopic });
const startGregorianDate = ref(dateKey(new Date()));
const endGregorianDate = ref(dateKey(new Date()));
const startEthiopicDate = ref({ ...todayEthiopic });
const endEthiopicDate = ref({ ...todayEthiopic });
const startTime = ref('09:00');
const endTime = ref('09:30');
const ethiopicMonths = computed(() => locale.locale === 'en' ? ['Meskerem', 'Tikimt', 'Hidar', 'Tahsas', 'Tir', 'Yekatit', 'Megabit', 'Miazia', 'Ginbot', 'Sene', 'Hamle', 'Nehase', 'Pagume'] : ['መስከረም', 'ጥቅምት', 'ኅዳር', 'ታኅሣሥ', 'ጥር', 'የካቲት', 'መጋቢት', 'ሚያዝያ', 'ግንቦት', 'ሰኔ', 'ሐምሌ', 'ነሐሴ', 'ጳጉሜ']);
const loading = ref(false);
const saving = ref(false);
const error = ref('');
const success = ref('');
const showComposer = ref(false);
const weekdays = computed(() => locale.locale === 'en' ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] : ['ሰ', 'ማ', 'ረ', 'ሐ', 'ዓ', 'ቅ', 'እ']);
const viewOptions = computed<readonly { value: CalendarView; label: string }[]>(() => [
  { value: 'agenda', label: tx('አጀንዳ', 'Agenda') },
  { value: 'day', label: tx('ቀን', 'Day') },
  { value: 'week', label: tx('ሳምንት', 'Week') },
  { value: 'month', label: tx('ወር', 'Month') },
  { value: 'timeline', label: tx('የጊዜ መስመር', 'Timeline') },
]);

watch(allDay, (enabled) => {
  if (!enabled) {
    recurrenceFrequency.value = 'none';
    hasRecurrenceUntil.value = false;
    movingOccurrence.value = null;
  }
});

const canCreate = computed(() => {
  const start = dateValue(startGregorianDate.value, startEthiopicDate.value);
  const end = dateValue(endGregorianDate.value, endEthiopicDate.value);
  return selectedCalendar.value !== '' && title.value.trim() !== '' && !!start && !!end
    && end >= start && (allDay.value || (startTime.value !== '' && endTime.value !== ''))
    && (recurrenceFrequency.value === 'none' || (allDay.value && Number.isInteger(recurrenceInterval.value)
      && recurrenceInterval.value >= 1 && recurrenceInterval.value <= 365
      && (!hasRecurrenceUntil.value || (calendarSystem.value === 'ethiopic'
        ? !!dateValue('', recurrenceUntilEthiopic.value) && dateValue('', recurrenceUntilEthiopic.value)! >= start
        : !!recurrenceUntilGregorian.value && recurrenceUntilGregorian.value >= start))));
});
const periodLabel = computed(() => formatCalendarDate(selectedDate.value, { dateStyle: 'full' }));
const selectedEvent = computed(() => events.value.find((event) => event.id === selectedEventId.value) ?? null);
const selectedCalendarRecord = computed(() => calendars.value.find((calendar) => calendar.id === selectedCalendar.value) ?? null);
const canUpdateEvents = computed(() => auth.permissions.includes('calendar.update'));
const canReserveResources = computed(() => auth.permissions.includes('calendar.reserve'));
const canViewTaskDeadlines = computed(() => auth.permissions.includes('task.view'));
const canViewGovernanceBodies = computed(() => auth.permissions.includes('governance.body.view'));
const canViewGovernanceMeetings = computed(() => auth.permissions.includes('governance.meeting.view'));
const canViewOrganizationUnits = computed(() => auth.permissions.includes('organization.unit.view'));
const domainLinks = computed(() => [
  ...selectedGovernanceBodyIds.value.map((id) => ({ domain: 'governance' as const, resource_type: 'body' as const, resource_id: id, relationship: 'agenda' as const })),
  ...selectedMeetingIds.value.map((id) => ({ domain: 'governance' as const, resource_type: 'meeting' as const, resource_id: id, relationship: 'agenda' as const })),
  ...selectedOrganizationUnitIds.value.map((id) => ({ domain: 'organization' as const, resource_type: 'unit' as const, resource_id: id, relationship: 'context' as const })),
  ...selectedTaskIds.value.map((id) => ({ domain: 'task' as const, resource_type: 'task' as const, resource_id: id, relationship: 'related' as const })),
]);
const monthDays = computed(() => {
  let first: Date;
  if (calendarSystem.value === 'ethiopic') {
    const selected = getEthiopicDateParts(selectedDate.value);
    const gregorianFirst = ethiopicDateToGregorian({ year: selected.year, month: selected.month, day: 1 });
    if (!gregorianFirst) return [];
    const [year, month, day] = gregorianFirst.split('-').map(Number);
    first = new Date(year, month - 1, day, 12);
  } else {
    first = new Date(selectedDate.value.getFullYear(), selectedDate.value.getMonth(), 1);
  }
  const mondayOffset = (first.getDay() + 6) % 7;
  const start = new Date(first);
  start.setDate(first.getDate() - mondayOffset);
  return Array.from({ length: 42 }, (_, index) => {
    const day = new Date(start);
    day.setDate(start.getDate() + index);
    return day;
  });
});

function isOutsideMonth(day: Date): boolean {
  if (calendarSystem.value === 'ethiopic') {
    const selected = getEthiopicDateParts(selectedDate.value);
    const candidate = getEthiopicDateParts(day);
    return candidate.year !== selected.year || candidate.month !== selected.month;
  }
  return day.getFullYear() !== selectedDate.value.getFullYear()
    || day.getMonth() !== selectedDate.value.getMonth();
}

function dateValue(gregorian: string, ethiopic: { year: number; month: number; day: number }): string | null {
  return calendarSystem.value === 'ethiopic' ? ethiopicDateToGregorian(ethiopic) : (gregorian || null);
}

function dateKey(date: Date): string {
  const pad = (part: number) => String(part).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function eventDateKey(event: CalendarEventRecord): string {
  if (event.all_day && event.starts_on) return event.starts_on;
  if (!event.starts_at) return '';
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: event.timezone || 'Africa/Addis_Ababa',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(event.starts_at));
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  return `${value('year')}-${value('month')}-${value('day')}`;
}

function eventsForDate(day: Date): readonly CalendarEventRecord[] {
  const key = dateKey(day);
  return events.value.filter((event) => eventDateKey(event) === key);
}

function tasksForDate(day: Date): readonly TaskDeadlineRecord[] {
  const key = dateKey(day);
  return taskDeadlines.value.filter((task) => task.due_on === key);
}

function taskStatusLabel(status: TaskDeadlineRecord['status']): string {
  return ({
    todo: tx('ያልተጀመረ', 'Not started'),
    in_progress: tx('በሂደት ላይ', 'In progress'),
    blocked: tx('ታግዷል', 'Blocked'),
    completed: tx('ተጠናቋል', 'Completed'),
    cancelled: tx('ተሰርዟል', 'Cancelled'),
  })[status];
}

function taskPriorityLabel(priority: TaskDeadlineRecord['priority']): string {
  return ({
    low: tx('ዝቅተኛ', 'Low'),
    normal: tx('መደበኛ', 'Normal'),
    high: tx('ከፍተኛ', 'High'),
    urgent: tx('አስቸኳይ', 'Urgent'),
  })[priority];
}

function dashboardSourceLabel(source: string): string {
  switch (source) {
    case 'deadlines': return tx('ቀጣይ ቀነ-ገደቦች', 'Deadlines');
    case 'pending_approvals': return tx('በመጠባበቅ ላይ ያሉ ማጽደቆች', 'Pending approvals');
    case 'team_activity': return tx('የቡድን እንቅስቃሴ', 'Team activity');
    case 'department_activity': return tx('የመምሪያ እንቅስቃሴ', 'Department activity');
    case 'project_milestones': return tx('የፕሮጀክት ምዕራፎች', 'Project milestones');
    case 'plan_checkpoints': return tx('የዕቅድ ማረጋገጫዎች', 'Plan checkpoints');
    case 'performance_checkpoints': return tx('የአፈጻጸም ማረጋገጫዎች', 'Performance checkpoints');
    case 'reminders': return tx('ማሳሰቢያዎች', 'Reminders');
    case 'notifications': return tx('ማሳወቂያዎች', 'Notifications');
    default: return source.replaceAll('_', ' ');
  }
}
function eventStatusLabel(status: string): string {
  if (status === 'scheduled') return tx('የታቀደ', 'Scheduled');
  if (status === 'completed') return tx('የተጠናቀቀ', 'Completed');
  if (status === 'cancelled') return tx('የተሰረዘ', 'Cancelled');
  return status;
}

function invitationResponseLabel(response: string | null): string {
  if (response === 'accepted') return tx('ተቀባይነት ተሰጥቷል', 'Accepted');
  if (response === 'declined') return tx('ውድቅ ተደርጓል', 'Declined');
  if (response === 'tentative') return tx('ጊዜያዊ', 'Tentative');
  return response ?? tx('ምላሽ የለም', 'No response');
}

function rangeBounds(): { start: Date; end: Date } {
  const start = new Date(selectedDate.value);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);

  if (viewMode.value === 'day') {
    // Same local day.
  } else if (viewMode.value === 'week') {
    const offset = (start.getDay() + 6) % 7;
    start.setDate(start.getDate() - offset);
    end.setTime(start.getTime());
    end.setDate(start.getDate() + 6);
  } else if (viewMode.value === 'month') {
    start.setDate(1);
    end.setFullYear(start.getFullYear(), start.getMonth() + 1, 0);
  } else if (viewMode.value === 'timeline') {
    start.setDate(1);
    end.setTime(start.getTime());
    end.setDate(start.getDate() + 89);
  } else {
    end.setDate(end.getDate() + 44);
  }

  end.setHours(23, 59, 59, 0);
  return { start, end };
}

function range(): CalendarEventFilters {
  const { start, end } = rangeBounds();
  if (calendarSystem.value === 'ethiopic') {
    return { from_ec: getEthiopicDateParts(start), to_ec: getEthiopicDateParts(end) };
  }
  return {
    from: start.toISOString().slice(0, 19).replace('T', ' '),
    to: end.toISOString().slice(0, 19).replace('T', ' '),
  };
}

function dashboardRange(): { from: string; to: string; timezone: string } {
  const { start, end } = rangeBounds();
  const timezone = selectedCalendarRecord.value?.timezone ?? 'Africa/Addis_Ababa';
  return {
    from: localDateTimeToIso(dateKey(start), '00:00', timezone),
    to: localDateTimeToIso(dateKey(end), '23:59', timezone),
    timezone,
  };
}

function taskDeadlineRange(): CalendarEventFilters {
  const { start, end } = rangeBounds();
  if (calendarSystem.value === 'ethiopic') {
    return { from_ec: getEthiopicDateParts(start), to_ec: getEthiopicDateParts(end) };
  }
  return { from: dateKey(start), to: dateKey(end) };
}

async function refresh(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const [calendarPage, eventPage, dashboardPage, resourcePage, deadlinePage, bodyPage, meetingPage, unitPage] = await Promise.all([
      listCalendars(),
      listCalendarEvents(range()),
      listCalendarDashboard(dashboardRange()).catch(() => null),
      listCalendarResources(),
      canViewTaskDeadlines.value ? listTaskDeadlines(taskDeadlineRange()) : Promise.resolve([]),
      canViewGovernanceBodies.value ? listCalendarGovernanceBodies() : Promise.resolve([] as readonly CalendarGovernanceBodyOption[]),
      canViewGovernanceMeetings.value ? listCalendarGovernanceMeetings() : Promise.resolve([]),
      canViewOrganizationUnits.value ? listCalendarOrganizationUnits() : Promise.resolve({ data: [] as readonly CalendarOrganizationUnitOption[] }),
    ]);
    calendars.value = calendarPage.data ?? [];
    events.value = eventPage.data ?? [];
    dashboard.value = dashboardPage;
    resources.value = resourcePage.data ?? [];
    taskDeadlines.value = deadlinePage ?? [];
    governanceBodies.value = bodyPage ?? [];
    governanceMeetings.value = meetingPage ?? [];
    organizationUnits.value = unitPage.data ?? [];
    if (selectedEventId.value && !events.value.some((event) => event.id === selectedEventId.value)) selectedEventId.value = '';
    if (!selectedCalendar.value && calendars.value.length) selectedCalendar.value = calendars.value[0].id;
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : tx('የቀን መቁጠሪያ መረጃ ማግኘት አልተቻለም።', 'Unable to load calendar data.');
  } finally {
    loading.value = false;
  }
}

function movePeriod(direction: number): void {
  const next = new Date(selectedDate.value);
  if (viewMode.value === 'day') next.setDate(next.getDate() + direction);
  else if (viewMode.value === 'week') next.setDate(next.getDate() + direction * 7);
  else if (viewMode.value === 'timeline') next.setMonth(next.getMonth() + direction * 3);
  else next.setMonth(next.getMonth() + direction);
  selectedDate.value = next;
  void refresh();
}

function goToday(): void {
  selectedDate.value = new Date();
  void refresh();
}

function chooseView(view: CalendarView): void {
  viewMode.value = view;
  void refresh();
}

function selectMonthDay(day: Date): void {
  selectedDate.value = day;
  viewMode.value = 'day';
  void refresh();
}

async function saveEvent(): Promise<void> {
  if (!canCreate.value) return;
  saving.value = true;
  error.value = '';
  success.value = '';
  try {
    const startDate = dateValue(startGregorianDate.value, startEthiopicDate.value);
    const endDate = dateValue(endGregorianDate.value, endEthiopicDate.value);
    if (!startDate || !endDate || endDate < startDate) throw new Error(tx('የመጀመሪያና የመጨረሻ ቀኖች ትክክለኛ አይደሉም።', 'The start and end dates are invalid.'));
    const timezone = selectedCalendarRecord.value?.timezone;
    if (!timezone) throw new Error(tx('የቀን መቁጠሪያው የጊዜ ዞን አልተገኘም።', 'The calendar time zone is unavailable.'));
    const recurrence = recurrenceFrequency.value === 'none' ? undefined : {
      frequency: recurrenceFrequency.value,
      interval: recurrenceInterval.value,
      calendar_system: calendarSystem.value === 'ethiopic' ? 'ethiopian' as const : 'gregorian' as const,
      ...(hasRecurrenceUntil.value
        ? (calendarSystem.value === 'ethiopic' ? { until_ec: recurrenceUntilEthiopic.value } : { until: recurrenceUntilGregorian.value })
        : {}),
    };
    if (allDay.value) {
      await createCalendarEvent({
        calendar_id: selectedCalendar.value,
        title: title.value.trim(),
        description: description.value.trim() || undefined,
        all_day: true,
        timezone,
        ...(calendarSystem.value === 'ethiopic'
          ? { starts_on_ec: startEthiopicDate.value, ends_on_ec: endEthiopicDate.value }
          : { starts_on: startDate, ends_on: endDate }),
        ...(recurrence ? { recurrence_rule: recurrence } : {}),
        ...(domainLinks.value.length ? { links: domainLinks.value } : {}),
      });
    } else {
      const start = localDateTimeToIso(startDate, startTime.value, timezone);
      const end = localDateTimeToIso(endDate, endTime.value, timezone);
      if (Date.parse(end) <= Date.parse(start)) throw new Error(tx('የመጨረሻ ሰዓት ከመጀመሪያ ሰዓት በኋላ መሆን አለበት።', 'The end time must be after the start time.'));
      await createCalendarEvent({
        calendar_id: selectedCalendar.value,
        title: title.value.trim(),
        description: description.value.trim() || undefined,
        all_day: false,
        starts_at: start,
        ends_at: end,
        timezone,
        ...(domainLinks.value.length ? { links: domainLinks.value } : {}),
      });
    }
    title.value = '';
    description.value = '';
    startGregorianDate.value = dateKey(new Date());
    endGregorianDate.value = dateKey(new Date());
    startEthiopicDate.value = getEthiopicDateParts(new Date());
    endEthiopicDate.value = getEthiopicDateParts(new Date());
    startTime.value = '09:00';
    endTime.value = '09:30';
    allDay.value = false;
    recurrenceFrequency.value = 'none';
    recurrenceInterval.value = 1;
    hasRecurrenceUntil.value = false;
    recurrenceUntilGregorian.value = '';
    selectedGovernanceBodyIds.value = [];
    selectedMeetingIds.value = [];
    selectedOrganizationUnitIds.value = [];
    selectedTaskIds.value = [];
    showComposer.value = false;
    success.value = tx('ቀጠሮው ተመዝግቧል።', 'Event created.');
    await refresh();
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : tx('ቀጠሮውን ማስቀመጥ አልተቻለም።', 'Unable to save the event.');
  } finally {
    saving.value = false;
  }
}

function linkedResourceLabel(link: { domain: string; resource_type: string; resource_id: string; relationship: string }): string {
  if (link.domain === 'governance' && link.resource_type === 'body') {
    const body = governanceBodies.value.find((item) => String(item.id) === link.resource_id);
    if (body) return `${body.code} · ${body.display_name || body.name_am || body.name_en || body.body_type_label}`;
  }
  if (link.domain === 'governance' && link.resource_type === 'meeting') {
    const meeting = governanceMeetings.value.find((item) => String(item.id) === link.resource_id);
    if (meeting) return `${meeting.meeting_code} · ${meeting.title_am || meeting.title_en || meeting.meeting_kind}`;
  }
  if (link.domain === 'task' && link.resource_type === 'task') {
    const task = taskDeadlines.value.find((item) => String(item.id) === link.resource_id);
    if (task) return task.title;
  }
  if (link.domain === 'organization' && link.resource_type === 'unit') {
    const unit = organizationUnits.value.find((item) => String(item.id) === link.resource_id);
    if (unit) return `${unit.code} · ${unit.name_am || unit.name_en || unit.unit_type}`;
  }
  return `${link.domain} · ${link.resource_type} · #${link.resource_id}`;
}

function myInvitationResponse(event: CalendarEventRecord): string | null {
  const attendee = event.attendees?.find((item) => String(item.user_id) === String(auth.userId));
  return attendee?.response ?? null;
}

function canRespond(event: CalendarEventRecord): boolean {
  return myInvitationResponse(event) !== null;
}

async function respond(event: CalendarEventRecord, response: 'accepted' | 'declined' | 'tentative'): Promise<void> {
  savingLifecycle.value = true;
  error.value = '';
  try {
    await respondToCalendarEvent(event.id, response);
    success.value = response === 'accepted' ? tx('ግብዣውን ተቀብለዋል።', 'Invitation accepted.') : response === 'declined' ? tx('ግብዣውን አልተቀበሉም።', 'Invitation declined.') : tx('ምላሽዎ በጊዜያዊነት ተመዝግቧል።', 'Your tentative response was saved.');
    await refresh();
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : tx('ምላሽዎን ማስቀመጥ አልተቻለም።', 'Unable to save your response.');
  } finally {
    savingLifecycle.value = false;
  }
}

async function changeEventStatus(status: 'cancelled' | 'completed'): Promise<void> {
  if (!selectedEvent.value || !canUpdateEvents.value) return;
  savingLifecycle.value = true;
  error.value = '';
  try {
    await updateCalendarEvent(selectedEvent.value.id, { version: selectedEvent.value.version, status });
    success.value = status === 'completed' ? tx('ቀጠሮው ተጠናቋል።', 'Event completed.') : tx('ቀጠሮው ተሰርዟል።', 'Event cancelled.');
    await refresh();
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : tx('የቀጠሮ ሁኔታን ማዘመን አልተቻለም።', 'Unable to update the event status.');
  } finally {
    savingLifecycle.value = false;
  }
}

async function reserveSelectedResource(): Promise<void> {
  const event = selectedEvent.value;
  if (!event || !selectedResourceId.value || !event.starts_at || !event.ends_at || !canReserveResources.value) return;
  savingLifecycle.value = true;
  error.value = '';
  try {
    await reserveCalendarResource({
      resource_id: selectedResourceId.value,
      event_id: event.id,
      starts_at: event.starts_at,
      ends_at: event.ends_at,
    });
    success.value = tx('ሀብቱ ለቀጠሮው ተይዟል።', 'Resource reserved for the event.');
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : tx('ሀብቱን መያዝ አልተቻለም።', 'Unable to reserve the resource.');
  } finally {
    savingLifecycle.value = false;
  }
}

function ecDateLabel(value: { formatted_am: string; formatted_en: string } | null | undefined): string {
  if (!value) return '—';
  return typeof document !== 'undefined' && document.documentElement.lang.toLowerCase().startsWith('en')
    ? value.formatted_en : value.formatted_am;
}

function eventDate(event: CalendarEventRecord): string {
  if (calendarSystem.value === 'ethiopic') {
    if (event.all_day) {
      const start = ecDateLabel(event.starts_on_ec);
      const end = ecDateLabel(event.ends_on_ec);
      return end !== '—' && end !== start ? `${start} – ${end}` : start;
    }
    if (event.starts_at_ec) {
      const clock = event.starts_at_ec.ethiopian_time || event.starts_at_ec.local_time;
      return `${ecDateLabel(event.starts_at_ec)} · ${clock}`;
    }
  }
  if (event.all_day) return formatCalendarDateOnly(event.starts_on, { dateStyle: 'full' });
  return formatCalendarDate(event.starts_at, { dateStyle: 'medium', timeStyle: 'short' });
}

async function openEventDetail(event: CalendarEventRecord): Promise<void> {
  selectedEventId.value = event.id;
  occurrenceItems.value = [];
  movingOccurrence.value = null;
  if (!event.recurrence_rule) return;
  try {
    occurrenceItems.value = await listCalendarOccurrences(event.id, range());
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : tx('የተደጋጋሚ ቀጠሮ ዝርዝር ማግኘት አልተቻለም።', 'Unable to load recurring events.');
  }
}

function occurrenceDate(item: CalendarOccurrenceRecord): string {
  if (calendarSystem.value === 'ethiopic' && item.starts_on_ec) return ecDateLabel(item.starts_on_ec);
  if (item.starts_on) return formatCalendarDateOnly(item.starts_on, { dateStyle: 'full' });
  if (item.starts_at) return formatCalendarDate(item.starts_at, { dateStyle: 'medium', timeStyle: 'short' });
  return '—';
}

async function cancelOccurrence(item: CalendarOccurrenceRecord): Promise<void> {
  const event = selectedEvent.value;
  if (!event) return;
  savingLifecycle.value = true;
  error.value = '';
  try {
    if (item.all_day && item.starts_on_ec) {
      await cancelCalendarOccurrence(event.id, { original_starts_on_ec: {
        year: item.starts_on_ec.year, month: item.starts_on_ec.month, day: item.starts_on_ec.day,
      } });
    } else if (item.starts_on) {
      await cancelCalendarOccurrence(event.id, { original_starts_at: item.starts_on });
    } else if (item.starts_at) {
      await cancelCalendarOccurrence(event.id, { original_starts_at: item.starts_at });
    }
    success.value = tx('የተመረጠው ተደጋጋሚ ቀጠሮ ተሰርዟል።', 'Selected recurring event cancelled.');
    await openEventDetail(event);
    await refresh();
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : tx('የተደጋጋሚ ቀጠሮ መሰረዝ አልተቻለም።', 'Unable to cancel the recurring event.');
  } finally {
    savingLifecycle.value = false;
  }
}

function beginOccurrenceMove(item: CalendarOccurrenceRecord): void {
  if (!item.all_day || !item.starts_on_ec || !item.ends_on_ec) return;
  movingOccurrence.value = item;
  moveStartEthiopicDate.value = { year: item.starts_on_ec.year, month: item.starts_on_ec.month, day: item.starts_on_ec.day };
  moveEndEthiopicDate.value = { year: item.ends_on_ec.year, month: item.ends_on_ec.month, day: item.ends_on_ec.day };
}

async function saveOccurrenceMove(): Promise<void> {
  const event = selectedEvent.value;
  const item = movingOccurrence.value;
  if (!event || !item?.starts_on_ec || !ethiopicDateToGregorian(moveStartEthiopicDate.value) || !ethiopicDateToGregorian(moveEndEthiopicDate.value)
    || ethiopicDateToGregorian(moveEndEthiopicDate.value)! < ethiopicDateToGregorian(moveStartEthiopicDate.value)!) return;
  savingLifecycle.value = true;
  error.value = '';
  try {
    await moveCalendarOccurrence(event.id, {
      original_starts_on_ec: { year: item.starts_on_ec.year, month: item.starts_on_ec.month, day: item.starts_on_ec.day },
      override_starts_on_ec: moveStartEthiopicDate.value,
      override_ends_on_ec: moveEndEthiopicDate.value,
    });
    movingOccurrence.value = null;
    success.value = tx('የተደጋጋሚ ቀጠሮው ቀን ተቀይሯል።', 'Recurring event date changed.');
    await openEventDetail(event);
    await refresh();
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : tx('የተደጋጋሚ ቀጠሮውን ማንቀሳቀስ አልተቻለም።', 'Unable to move the recurring event.');
  } finally {
    savingLifecycle.value = false;
  }
}

onMounted(refresh);
</script>


<template>
  <section class="calendar-workspace" aria-labelledby="calendar-title">
    <header class="calendar-workspace__header">
      <div>
        <p class="calendar-workspace__eyebrow">ARNA · WORKSPACE</p>
        <h1 id="calendar-title">{{ tx('የቀን መቁጠሪያ', 'Calendar') }}</h1>
        <p class="calendar-workspace__intro">{{ tx('ቀጠሮዎችን፣ ስብሰባዎችን እና የተቋሙን የጊዜ ሰሌዳ በአንድ ቦታ ያስተዳድሩ።', 'Manage appointments, meetings and the organization schedule in one place.') }}</p>
      </div>
      <button class="calendar-workspace__primary" type="button" @click="showComposer = !showComposer">
        {{ showComposer ? tx('ዝጋ', 'Close') : `＋ ${tx('ቀጠሮ ጨምር', 'Add event')}` }}
      </button>
    </header>

    <section v-if="dashboard" class="calendar-dashboard" :aria-label="tx('የቀን መቁጠሪያ ዳሽቦርድ', 'Calendar dashboard')" data-testid="calendar-dashboard">
      <div class="calendar-dashboard__metrics">
        <article class="calendar-dashboard__metric"><span>{{ tx('ዛሬ', 'Today') }}</span><strong>{{ dashboard.today.length }}</strong><small>{{ tx('የዛሬ ክስተቶች', "Today's events") }}</small></article>
        <article class="calendar-dashboard__metric"><span>{{ tx('ቀጣይ', 'Upcoming') }}</span><strong>{{ dashboard.upcoming.length }}</strong><small>{{ tx('በቀጣይ ጊዜ የታቀዱ', 'Upcoming events') }}</small></article>
        <article class="calendar-dashboard__metric"><span>{{ tx('ቀጠሮዎች', 'Appointments') }}</span><strong>{{ dashboard.appointments.length }}</strong><small>{{ tx('የግልና የተቋም ቀጠሮዎች', 'Personal and corporate appointments') }}</small></article>
        <article class="calendar-dashboard__metric"><span>{{ tx('ግብዣዎች', 'Invitations') }}</span><strong>{{ dashboard.invitations.length }}</strong><small>{{ tx('ምላሽ የሚጠብቁ', 'Awaiting response') }}</small></article>
        <article class="calendar-dashboard__metric"><span>{{ tx('ያለፉ ቀነ-ገደቦች', 'Overdue') }}</span><strong>{{ dashboard.overdue.length }}</strong><small>{{ tx('ክፍት የተሻገሩ ቀነ-ገደቦች', 'Open past deadlines') }}</small></article>
        <article class="calendar-dashboard__metric"><span>{{ tx('ቀጣይ ቀነ-ገደቦች', 'Deadlines') }}</span><strong>{{ dashboard.deadlines.length }}</strong><small>{{ tx('በተመረጠው ጊዜ ውስጥ', 'In the selected period') }}</small></article>
      </div>
      <div class="calendar-dashboard__panels">
        <section class="calendar-dashboard__panel" aria-labelledby="calendar-dashboard-today"><h2 id="calendar-dashboard-today">{{ tx('የዛሬ መርሐ ግብር', 'Today') }}</h2><ul v-if="dashboard.today.length"><li v-for="item in dashboard.today.slice(0, 5)" :key="item.id"><strong>{{ item.title }}</strong><span>{{ eventDate(item) }}</span></li></ul><p v-else class="calendar-dashboard__empty">{{ tx('ለዛሬ የተመዘገበ ክስተት የለም።', 'No events scheduled for today.') }}</p></section>
        <section class="calendar-dashboard__panel" aria-labelledby="calendar-dashboard-upcoming"><h2 id="calendar-dashboard-upcoming">{{ tx('ቀጣይ መርሐ ግብሮች', 'Upcoming events') }}</h2><ul v-if="dashboard.upcoming.length"><li v-for="item in dashboard.upcoming.slice(0, 5)" :key="item.id"><strong>{{ item.title }}</strong><span>{{ eventDate(item) }}</span></li></ul><p v-else class="calendar-dashboard__empty">{{ tx('በቀጣይ ጊዜ የታቀደ ክስተት የለም።', 'No upcoming events.') }}</p></section>
        <section class="calendar-dashboard__panel" aria-labelledby="calendar-dashboard-overdue" data-testid="calendar-dashboard-overdue"><h2 id="calendar-dashboard-overdue">{{ tx('ያለፉ ቀነ-ገደቦች', 'Overdue tasks') }}</h2><ul v-if="dashboard.sources.overdue?.available && dashboard.overdue.length"><li v-for="item in dashboard.overdue.slice(0, 5)" :key="item.id"><strong>{{ item.title }}</strong><span>{{ ecDateLabel(item.due_on_ec) }} · {{ taskStatusLabel(item.status) }}</span></li></ul><p v-else class="calendar-dashboard__empty">{{ dashboard.sources.overdue?.available ? tx('ያለፈ ቀነ-ገደብ የለም።', 'No overdue tasks.') : tx('የተግባር መዳረሻ አልተፈቀደም።', 'Task access is not available.') }}</p></section>
        <section class="calendar-dashboard__panel" aria-labelledby="calendar-dashboard-deadlines" data-testid="calendar-dashboard-deadlines"><h2 id="calendar-dashboard-deadlines">{{ tx('ቀጣይ ቀነ-ገደቦች', 'Upcoming deadlines') }}</h2><ul v-if="dashboard.sources.deadlines?.available && dashboard.deadlines.length"><li v-for="item in dashboard.deadlines.slice(0, 5)" :key="item.id"><strong>{{ item.title }}</strong><span>{{ ecDateLabel(item.due_on_ec) }} · {{ taskPriorityLabel(item.priority) }}</span></li></ul><p v-else class="calendar-dashboard__empty">{{ dashboard.sources.deadlines?.available ? tx('በዚህ ጊዜ ውስጥ ቀነ-ገደብ የለም።', 'No deadlines in this period.') : tx('የተግባር መዳረሻ አልተፈቀደም።', 'Task access is not available.') }}</p></section>
        <section class="calendar-dashboard__panel" aria-labelledby="calendar-dashboard-reminders" data-testid="calendar-dashboard-reminders"><h2 id="calendar-dashboard-reminders">{{ tx('ማሳሰቢያዎች', 'Scheduled reminders') }}</h2><ul v-if="dashboard.sources.reminders?.available && dashboard.reminders.length"><li v-for="item in dashboard.reminders.slice(0, 5)" :key="item.id"><strong>{{ item.title }}</strong><span>{{ formatCalendarDate(item.deliver_at, { dateStyle: 'medium', timeStyle: 'short' }) }}</span></li></ul><p v-else class="calendar-dashboard__empty">{{ dashboard.sources.reminders?.available ? tx('የታቀደ ማሳሰቢያ የለም።', 'No scheduled reminders.') : tx('የማሳሰቢያ አገልግሎት አልተገናኘም።', 'Reminder service is not connected.') }}</p></section>
        <section class="calendar-dashboard__panel" aria-labelledby="calendar-dashboard-notifications" data-testid="calendar-dashboard-notifications"><h2 id="calendar-dashboard-notifications">{{ tx('የቀን መቁጠሪያ ማሳወቂያዎች', 'Calendar notifications') }}</h2><ul v-if="dashboard.sources.notifications?.available && dashboard.notifications.length"><li v-for="item in dashboard.notifications.slice(0, 5)" :key="item.id"><strong>{{ tx(item.title.am || item.title.en || item.event_key, item.title.en || item.title.am || item.event_key) }}</strong><span>{{ item.read_at ? tx('የተነበበ', 'Read') : tx('ያልተነበበ', 'Unread') }} · {{ item.created_at ? formatCalendarDate(item.created_at, { dateStyle: 'medium', timeStyle: 'short' }) : '' }}</span></li></ul><p v-else class="calendar-dashboard__empty">{{ dashboard.sources.notifications?.available ? tx('አዲስ ማሳወቂያ የለም።', 'No new notifications.') : tx('የማሳወቂያ አገልግሎት አልተገናኘም።', 'Notification service is not connected.') }}</p></section>
        <section class="calendar-dashboard__panel" aria-labelledby="calendar-dashboard-team" data-testid="calendar-dashboard-team-activity"><h2 id="calendar-dashboard-team">{{ tx('የቡድን እንቅስቃሴ', 'Team activity') }}</h2><ul v-if="dashboard.sources.team_activity?.available && dashboard.team_activity.length"><li v-for="item in dashboard.team_activity.slice(0, 5)" :key="item.id"><strong>{{ tx(item.unit_name_am || item.unit_code, item.unit_name_en || item.unit_code) }}</strong><span>{{ item.action }} · {{ formatCalendarDate(item.created_at, { dateStyle: 'medium', timeStyle: 'short' }) }}</span></li></ul><p v-else class="calendar-dashboard__empty">{{ dashboard.sources.team_activity?.available ? tx('የቡድን እንቅስቃሴ የለም።', 'No team activity.') : tx('የድርጅት እንቅስቃሴ መዳረሻ አልተፈቀደም።', 'Organization activity access is not available.') }}</p></section>
        <section class="calendar-dashboard__panel" aria-labelledby="calendar-dashboard-department" data-testid="calendar-dashboard-department-activity"><h2 id="calendar-dashboard-department">{{ tx('የመምሪያ እንቅስቃሴ', 'Department activity') }}</h2><ul v-if="dashboard.sources.department_activity?.available && dashboard.department_activity.length"><li v-for="item in dashboard.department_activity.slice(0, 5)" :key="item.id"><strong>{{ tx(item.unit_name_am || item.unit_code, item.unit_name_en || item.unit_code) }}</strong><span>{{ item.action }} · {{ formatCalendarDate(item.created_at, { dateStyle: 'medium', timeStyle: 'short' }) }}</span></li></ul><p v-else class="calendar-dashboard__empty">{{ dashboard.sources.department_activity?.available ? tx('የመምሪያ እንቅስቃሴ የለም።', 'No department activity.') : tx('የድርጅት እንቅስቃሴ መዳረሻ አልተፈቀደም።', 'Organization activity access is not available.') }}</p></section>
        <section class="calendar-dashboard__panel calendar-dashboard__panel--sources" aria-labelledby="calendar-dashboard-sources"><h2 id="calendar-dashboard-sources">{{ tx('የሞጁሎች ግንኙነት', 'Source availability') }}</h2><p v-for="source in ['deadlines', 'pending_approvals', 'team_activity', 'department_activity', 'project_milestones', 'plan_checkpoints', 'performance_checkpoints', 'reminders', 'notifications']" :key="source" :data-source="source"><span>{{ dashboardSourceLabel(source) }}</span><strong :class="dashboard.sources[source]?.available ? 'is-available' : 'is-pending'">{{ dashboard.sources[source]?.available ? tx('የተገናኘ', 'Connected') : tx('አልተገናኘም', 'Not connected') }}</strong></p></section>
      </div>
    </section>

    <nav class="calendar-workspace__toolbar"  :aria-label="tx('የቀን መቁጠሪያ እይታ', 'Calendar view')">
      <div class="calendar-workspace__period">
        <button class="calendar-workspace__secondary" type="button"  :aria-label="tx('ያለፈው ጊዜ', 'Previous period')" @click="movePeriod(-1)">‹</button>
        <button class="calendar-workspace__secondary" type="button" @click="goToday">{{ tx('ዛሬ', 'Today') }}</button>
        <button class="calendar-workspace__secondary" type="button"  :aria-label="tx('ቀጣይ ጊዜ', 'Next period')" @click="movePeriod(1)">›</button>
        <strong>{{ periodLabel }}</strong>
      </div>
      <div class="calendar-workspace__view-switch" role="group"  :aria-label="tx('የእይታ አይነት', 'View type')">
        <button v-for="option in viewOptions" :key="option.value" type="button"
          :aria-pressed="viewMode === option.value"
          :class="{ 'is-active': viewMode === option.value }"
          @click="chooseView(option.value)">{{ option.label }}</button>
      </div>
    </nav>

    <p v-if="error" class="calendar-workspace__notice calendar-workspace__notice--error" role="alert">{{ error }}</p>
    <p v-if="success" class="calendar-workspace__notice calendar-workspace__notice--success" role="status">{{ success }}</p>

    <form v-if="showComposer" class="calendar-workspace__composer" @submit.prevent="saveEvent">
      <h2>{{ tx('አዲስ ቀጠሮ', 'New event') }}</h2>
      <label>{{ tx('የቀን መቁጠሪያ', 'Calendar') }}
        <select v-model="selectedCalendar" required>
          <option value="" disabled>{{ tx('ይምረጡ', 'Select') }}</option>
          <option v-for="calendar in calendars" :key="calendar.id" :value="calendar.id">{{ calendar.name }}</option>
        </select>
      </label>
      <label>{{ tx('ርዕስ', 'Title') }}
        <input v-model="title" maxlength="240" required  :placeholder="tx('የቀጠሮ ርዕስ', 'Event title')" />
      </label>
      <label>{{ tx('መግለጫ', 'Description') }}
        <textarea v-model="description" rows="3" maxlength="20000" />
      </label>
      <fieldset v-if="canViewGovernanceBodies && governanceBodies.length" class="calendar-workspace__link-field" data-testid="calendar-governance-body-links">
        <legend>{{ tx('የአስተዳደር አካላት', 'Board, Committee, Subcommittee, GA') }}</legend>
        <label>{{ tx('ከአስተዳደር አካላት ጋር ያገናኙ', 'Link governance bodies') }}
          <select v-model="selectedGovernanceBodyIds" multiple size="5"  :aria-label="tx('የአስተዳደር አካላት', 'Governance bodies')">
            <option v-for="body in governanceBodies.filter((item) => item.is_active)" :key="body.id" :value="String(body.id)">
              {{ body.code }} · {{ body.display_name || body.name_am || body.name_en || body.body_type_label }} · {{ body.body_type_label }}
            </option>
          </select>
        </label>
      </fieldset>
      <fieldset v-if="canViewGovernanceMeetings && governanceMeetings.length" class="calendar-workspace__link-field" data-testid="calendar-governance-links">
        <legend>{{ tx('የአስተዳደር ስብሰባዎች', 'Governance meetings') }}</legend>
        <label>{{ tx('ከስብሰባዎች ጋር ያገናኙ', 'Link meetings') }}
          <select v-model="selectedMeetingIds" multiple size="4"  :aria-label="tx('የአስተዳደር ስብሰባዎች', 'Governance meetings')">
            <option v-for="meeting in governanceMeetings.filter((item) => item.status === 'scheduled')" :key="meeting.id" :value="String(meeting.id)">
              {{ meeting.meeting_code }} · {{ meeting.title_am || meeting.title_en || meeting.meeting_kind }} · {{ formatCalendarDate(new Date(meeting.starts_at), { dateStyle: 'medium', timeStyle: 'short' }) }}
            </option>
          </select>
        </label>
      </fieldset>
      <fieldset v-if="canViewTaskDeadlines && taskDeadlines.length" class="calendar-workspace__link-field" data-testid="calendar-task-links">
        <legend>{{ tx('የተያያዙ ተግባራት', 'Follow-up tasks') }}</legend>
        <label>{{ tx('ተግባራትን ያገናኙ', 'Link tasks') }}
          <select v-model="selectedTaskIds" multiple size="4"  :aria-label="tx('የተያያዙ ተግባራት', 'Related tasks')">
            <option v-for="task in taskDeadlines" :key="task.id" :value="String(task.id)">
              {{ task.title }} · {{ task.status }} · {{ task.due_on_ec.year }}/{{ task.due_on_ec.month }}/{{ task.due_on_ec.day }}
            </option>
          </select>
        </label>
      </fieldset>
      <fieldset v-if="canViewOrganizationUnits && organizationUnits.length" class="calendar-workspace__link-field" data-testid="calendar-organization-links">
        <legend>{{ tx('የድርጅት ክፍሎች', 'Organization units') }}</legend>
        <label>{{ tx('ክፍሎችን ያገናኙ', 'Link units') }}
          <select v-model="selectedOrganizationUnitIds" multiple size="4"  :aria-label="tx('የድርጅት ክፍሎች', 'Organization units')">
            <option v-for="unit in organizationUnits" :key="unit.id" :value="String(unit.id)">
              {{ unit.code }} · {{ unit.name_am || unit.name_en || unit.unit_type }}
            </option>
          </select>
        </label>
      </fieldset>
      <label class="calendar-workspace__all-day"><input v-model="allDay" type="checkbox" /> {{ tx('ሙሉ ቀን የሚቆይ ቀጠሮ', 'All-day event') }}</label>
      <div class="calendar-workspace__time-grid">
        <fieldset class="calendar-workspace__date-field">
          <legend>{{ tx('መጀመሪያ', 'Start') }}</legend>
          <template v-if="calendarSystem === 'ethiopic'">
            <div class="calendar-workspace__ethiopic-date">
              <label>{{ tx('ዓመት', 'Year') }}<input v-model.number="startEthiopicDate.year" type="number" min="1" required /></label>
              <label>{{ tx('ወር', 'Month') }}<select v-model.number="startEthiopicDate.month"><option v-for="(month, index) in ethiopicMonths" :key="month" :value="index + 1">{{ month }}</option></select></label>
              <label>{{ tx('ቀን', 'Day') }}<input v-model.number="startEthiopicDate.day" type="number" min="1" max="30" required /></label>
            </div>
          </template>
          <label v-else>{{ tx('ቀን', 'Date') }}<input v-model="startGregorianDate" type="date" required /></label>
          <label v-if="!allDay">{{ tx('ሰዓት', 'Time') }}<input v-model="startTime" type="time" required /></label>
        </fieldset>
        <fieldset class="calendar-workspace__date-field">
          <legend>{{ tx('መጨረሻ', 'End') }}</legend>
          <template v-if="calendarSystem === 'ethiopic'">
            <div class="calendar-workspace__ethiopic-date">
              <label>{{ tx('ዓመት', 'Year') }}<input v-model.number="endEthiopicDate.year" type="number" min="1" required /></label>
              <label>{{ tx('ወር', 'Month') }}<select v-model.number="endEthiopicDate.month"><option v-for="(month, index) in ethiopicMonths" :key="month" :value="index + 1">{{ month }}</option></select></label>
              <label>{{ tx('ቀን', 'Day') }}<input v-model.number="endEthiopicDate.day" type="number" min="1" max="30" required /></label>
            </div>
          </template>
          <label v-else>{{ tx('ቀን', 'Date') }}<input v-model="endGregorianDate" type="date" required /></label>
          <label v-if="!allDay">{{ tx('ሰዓት', 'Time') }}<input v-model="endTime" type="time" required /></label>
        </fieldset>
      </div>
      <label v-if="allDay">{{ tx('ድግግሞሽ', 'Recurrence') }}
        <select v-model="recurrenceFrequency">
          <option value="none">{{ tx('አንድ ጊዜ', 'Once') }}</option>
          <option value="daily">{{ tx('በየቀኑ', 'Daily') }}</option>
          <option value="weekly">{{ tx('በየሳምንቱ', 'Weekly') }}</option>
          <option value="monthly">{{ tx('በየወሩ', 'Monthly') }}</option>
          <option value="yearly">{{ tx('በየዓመቱ', 'Yearly') }}</option>
        </select>
      </label>
      <div v-if="allDay && recurrenceFrequency !== 'none'" class="calendar-workspace__recurrence">
        <label>{{ tx('የድግግሞሽ ልዩነት', 'Recurrence interval') }}<input v-model.number="recurrenceInterval" type="number" min="1" max="365" required /></label>
        <label class="calendar-workspace__all-day"><input v-model="hasRecurrenceUntil" type="checkbox" /> {{ tx('የመጨረሻ ቀን ይግለጹ', 'Set an end date') }}</label>
        <template v-if="hasRecurrenceUntil && calendarSystem === 'ethiopic'">
          <div class="calendar-workspace__ethiopic-date">
            <label>{{ tx('መጨረሻ ዓመት', 'End year') }}<input v-model.number="recurrenceUntilEthiopic.year" type="number" min="1" /></label>
            <label>{{ tx('መጨረሻ ወር', 'End month') }}<select v-model.number="recurrenceUntilEthiopic.month"><option v-for="(month, index) in ethiopicMonths" :key="month" :value="index + 1">{{ month }}</option></select></label>
            <label>{{ tx('መጨረሻ ቀን', 'End day') }}<input v-model.number="recurrenceUntilEthiopic.day" type="number" min="1" max="30" /></label>
          </div>
          <p class="calendar-workspace__hint">{{ tx('የኢትዮጵያ ወርሃዊና ዓመታዊ ድግግሞሽ 13 ወራትንና ጳጉሜን ይከተላል።', 'Ethiopian monthly and yearly recurrence follows the 13-month calendar, including Pagume.') }}</p>
        </template>
        <label v-else-if="hasRecurrenceUntil">{{ tx('የመጨረሻ ቀን', 'End date') }}<input v-model="recurrenceUntilGregorian" type="date" required /></label>
      </div>
      <p class="calendar-workspace__hint">{{ tx('የቀን ግቤት በተመረጠው አቆጣጠር ይታያል፤ ሰዓቱ በተመረጠው ቀን መቁጠሪያ የጊዜ ዞን ይቀመጣል። የኢትዮጵያ ተደጋጋሚ ሕግ ለሙሉ ቀን ቀጠሮዎች ይተገበራል።', 'Dates follow the selected calendar system. Times use the selected calendar time zone. Ethiopian recurrence rules apply to all-day events.') }}</p>
      <div class="calendar-workspace__actions">
        <button class="calendar-workspace__secondary" type="button" @click="showComposer = false">{{ tx('ሰርዝ', 'Cancel') }}</button>
        <button class="calendar-workspace__primary" type="submit" :disabled="!canCreate || saving">{{ saving ? tx('በማስቀመጥ ላይ…', 'Saving…') : tx('አስቀምጥ', 'Save') }}</button>
      </div>
    </form>

    <div class="calendar-workspace__summary">
      <div><strong>{{ calendars.length }}</strong><span>{{ tx('የቀን መቁጠሪያዎች', 'Calendars') }}</span></div>
      <div><strong>{{ events.length + taskDeadlines.length }}</strong><span>{{ tx('ቀጠሮዎችና የተግባር ቀነ ገደቦች', 'Events and task deadlines') }}</span></div>
      <button type="button" class="calendar-workspace__refresh" :disabled="loading" @click="refresh">{{ loading ? tx('በመጫን ላይ…', 'Loading…') : tx('አድስ', 'Refresh') }}</button>
    </div>

    <div v-if="viewMode === 'month'" class="calendar-workspace__month"  :aria-label="tx('ወርሃዊ የቀን መቁጠሪያ', 'Monthly calendar')">
      <div class="calendar-workspace__month-grid">
        <div v-for="day in weekdays" :key="day" class="calendar-workspace__weekday">{{ day }}</div>
        <button v-for="day in monthDays" :key="dateKey(day)" type="button"
          class="calendar-workspace__month-day"
          :class="{ 'is-outside': isOutsideMonth(day), 'is-today': dateKey(day) === dateKey(new Date()) }"
          @click="selectMonthDay(day)">
          <span class="calendar-workspace__day-number">{{ formatCalendarDate(day, { day: 'numeric' }) }}</span>
          <span v-for="event in eventsForDate(day).slice(0, 2)" :key="event.id" class="calendar-workspace__month-event">{{ event.title }}</span>
          <span v-for="task in tasksForDate(day).slice(0, 1)" :key="task.id" class="calendar-workspace__month-task">◆ {{ task.title }}</span>
          <span v-if="eventsForDate(day).length > 2 || tasksForDate(day).length > 1" class="calendar-workspace__more-events">+{{ Math.max(0, eventsForDate(day).length - 2) + Math.max(0, tasksForDate(day).length - 1) }}</span>
        </button>
      </div>
    </div>

    <div v-else class="calendar-workspace__list" :class="{ 'is-timeline': viewMode === 'timeline' }" aria-live="polite">
      <div v-if="loading && events.length === 0 && taskDeadlines.length === 0" class="calendar-workspace__empty">{{ tx('መረጃ በመጫን ላይ…', 'Loading data…') }}</div>
      <article v-for="event in events" :key="event.id" class="calendar-workspace__event">
        <div class="calendar-workspace__date">{{ eventDate(event) }}</div>
        <div class="calendar-workspace__event-main">
          <h2>{{ event.title }}</h2>
          <p v-if="event.description">{{ event.description }}</p>
          <span class="calendar-workspace__status">{{ eventStatusLabel(event.status) }}</span>
          <button class="calendar-workspace__detail-link" type="button" @click="openEventDetail(event)">{{ tx('ዝርዝር እይታ', 'View details') }}</button>
        </div>
      </article>
      <article v-for="task in taskDeadlines" :key="`task-deadline-${task.id}`" class="calendar-workspace__event calendar-workspace__task-deadline">
        <div class="calendar-workspace__date">{{ formatCalendarDateOnly(task.due_on, { dateStyle: 'full' }) }}</div>
        <div class="calendar-workspace__event-main">
          <h2>{{ task.title }}</h2>
          <p v-if="task.description">{{ task.description }}</p>
          <span class="calendar-workspace__status">{{ tx('የተግባር ቀነ ገደብ', 'Task deadline') }} · {{ taskStatusLabel(task.status) }} · {{ taskPriorityLabel(task.priority) }}</span>
          <p>{{ task.progress_percent }}% · {{ task.task_scope === 'corporate' ? tx('የተቋም ተግባር', 'Organization task') : tx('የግል ተግባር', 'Personal task') }}</p>
        </div>
      </article>
      <div v-if="!loading && events.length === 0 && taskDeadlines.length === 0" class="calendar-workspace__empty">
        {{ tx('በተመረጠው ጊዜ ውስጥ የተመዘገበ ቀጠሮ የለም።', 'No events are recorded for the selected period.') }}
      </div>
    </div>

    <aside v-if="selectedEvent" class="calendar-workspace__detail" aria-labelledby="calendar-event-detail-title">
      <div class="calendar-workspace__detail-heading">
        <div>
          <p class="calendar-workspace__eyebrow">{{ tx('የቀጠሮ ዝርዝር', 'EVENT DETAIL') }}</p>
          <h2 id="calendar-event-detail-title">{{ selectedEvent.title }}</h2>
        </div>
        <button class="calendar-workspace__secondary" type="button" @click="selectedEventId = ''">{{ tx('ዝጋ', 'Close') }}</button>
      </div>
      <p>{{ eventDate(selectedEvent) }}</p>
      <p v-if="selectedEvent.description">{{ selectedEvent.description }}</p>
      <p class="calendar-workspace__hint">{{ tx('ተሳታፊዎች', 'Attendees') }}: {{ selectedEvent.attendees?.length ?? 0 }} · {{ tx('ሁኔታ', 'Status') }}: {{ eventStatusLabel(selectedEvent.status) }}</p>
      <section v-if="selectedEvent.links?.length" class="calendar-workspace__occurrences" data-testid="calendar-linked-domains"  :aria-label="tx('የተገናኙ የድርጅት መዝገቦች', 'Linked organization records')">
        <h3>{{ tx('የተገናኙ መዝገቦች', 'Linked records') }}</h3>
        <ul>
          <li v-for="link in selectedEvent.links" :key="link.domain + ':' + link.resource_type + ':' + link.resource_id">
            {{ linkedResourceLabel(link) }} · {{ link.relationship }}
          </li>
        </ul>
      </section>
      <section v-if="selectedEvent.recurrence_rule" class="calendar-workspace__occurrences"  :aria-label="tx('ተደጋጋሚ ቀጠሮዎች', 'Recurring events')">
        <h3>{{ tx('በቅርቡ የሚመጡ ተደጋጋሚ ቀጠሮዎች', 'Upcoming recurring events') }}</h3>
        <article v-for="item in occurrenceItems" :key="item.occurrence" class="calendar-workspace__occurrence">
          <span>{{ occurrenceDate(item) }}</span>
          <div>
            <button class="calendar-workspace__secondary" type="button" :disabled="savingLifecycle" @click="cancelOccurrence(item)">{{ tx('ይህን ቀጠሮ ሰርዝ', 'Cancel this event') }}</button>
            <button v-if="calendarSystem === 'ethiopic' && item.all_day && item.starts_on_ec" class="calendar-workspace__secondary" type="button" :disabled="savingLifecycle" @click="beginOccurrenceMove(item)">{{ tx('ቀኑን ቀይር', 'Change date') }}</button>
          </div>
        </article>
        <form v-if="movingOccurrence" class="calendar-workspace__occurrence-move" @submit.prevent="saveOccurrenceMove">
          <h4>{{ tx('የተመረጠውን ቀጠሮ ቀን ይቀይሩ', 'Change selected event date') }}</h4>
          <div class="calendar-workspace__ethiopic-date">
            <label>{{ tx('አዲስ ዓመት', 'New year') }}<input v-model.number="moveStartEthiopicDate.year" type="number" min="1" required /></label>
            <label>{{ tx('አዲስ ወር', 'New month') }}<select v-model.number="moveStartEthiopicDate.month"><option v-for="(month, index) in ethiopicMonths" :key="month" :value="index + 1">{{ month }}</option></select></label>
            <label>{{ tx('አዲስ ቀን', 'New day') }}<input v-model.number="moveStartEthiopicDate.day" type="number" min="1" max="30" required /></label>
          </div>
          <div class="calendar-workspace__ethiopic-date">
            <label>{{ tx('መጨረሻ ዓመት', 'End year') }}<input v-model.number="moveEndEthiopicDate.year" type="number" min="1" required /></label>
            <label>{{ tx('መጨረሻ ወር', 'End month') }}<select v-model.number="moveEndEthiopicDate.month"><option v-for="(month, index) in ethiopicMonths" :key="month" :value="index + 1">{{ month }}</option></select></label>
            <label>{{ tx('መጨረሻ ቀን', 'End day') }}<input v-model.number="moveEndEthiopicDate.day" type="number" min="1" max="30" required /></label>
          </div>
          <div class="calendar-workspace__actions">
            <button class="calendar-workspace__secondary" type="button" @click="movingOccurrence = null">{{ tx('ሰርዝ', 'Cancel') }}</button>
            <button class="calendar-workspace__primary" type="submit" :disabled="savingLifecycle">{{ tx('ቀኑን አዘምን', 'Update date') }}</button>
          </div>
        </form>
      </section>
      <div v-if="canRespond(selectedEvent)" class="calendar-workspace__detail-actions">
        <span>{{ tx('የእርስዎ ምላሽ', 'Your response') }}: {{ invitationResponseLabel(myInvitationResponse(selectedEvent)) }}</span>
        <button class="calendar-workspace__secondary" type="button" :disabled="savingLifecycle" @click="respond(selectedEvent, 'accepted')">{{ tx('ተቀበል', 'Accept') }}</button>
        <button class="calendar-workspace__secondary" type="button" :disabled="savingLifecycle" @click="respond(selectedEvent, 'tentative')">{{ tx('ጊዜያዊ', 'Tentative') }}</button>
        <button class="calendar-workspace__secondary" type="button" :disabled="savingLifecycle" @click="respond(selectedEvent, 'declined')">{{ tx('አትቀበል', 'Decline') }}</button>
      </div>
      <div v-if="canReserveResources && selectedEvent.starts_at && selectedEvent.ends_at" class="calendar-workspace__resource-booking">
        <label>{{ tx('ሀብት / ክፍል', 'Resource / room') }}
          <select v-model="selectedResourceId">
            <option value="" disabled>{{ tx('ይምረጡ', 'Select') }}</option>
            <option v-for="resource in resources.filter((item) => item.is_active)" :key="resource.id" :value="resource.id">
              {{ resource.name }} · {{ resource.resource_type }}
            </option>
          </select>
        </label>
        <button class="calendar-workspace__primary" type="button" :disabled="!selectedResourceId || savingLifecycle" @click="reserveSelectedResource">{{ tx('ሀብት ያስይዙ', 'Reserve resource') }}</button>
      </div>
      <div v-if="canUpdateEvents && selectedEvent.status === 'scheduled'" class="calendar-workspace__detail-actions">
        <button class="calendar-workspace__secondary" type="button" :disabled="savingLifecycle" @click="changeEventStatus('completed')">{{ tx('ተጠናቋል', 'Completed') }}</button>
        <button class="calendar-workspace__secondary" type="button" :disabled="savingLifecycle" @click="changeEventStatus('cancelled')">{{ tx('ሰርዝ', 'Cancel') }}</button>
      </div>
    </aside>
  </section>
</template>

<style scoped>
.calendar-workspace { display: grid; gap: 1.25rem; width: 100%; min-width: 0; max-width: 100%; color: var(--color-text-primary, #202938); }
.calendar-workspace, .calendar-workspace * { box-sizing: border-box; }
.calendar-workspace__composer, .calendar-workspace__time-grid, .calendar-workspace__date-field, .calendar-workspace__link-field, .calendar-workspace__ethiopic-date, .calendar-workspace__ethiopic-date > label { min-width: 0; }
.calendar-workspace__ethiopic-date { grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr) minmax(0, .8fr); }
.calendar-workspace input, .calendar-workspace select, .calendar-workspace textarea { min-width: 0; }
.calendar-workspace__header { display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; flex-wrap: wrap; }
.calendar-workspace__eyebrow { margin: 0 0 .35rem; color: var(--color-text-muted, #667085); font-size: .75rem; letter-spacing: .12em; }
.calendar-workspace h1 { margin: 0; font-size: clamp(1.5rem, 3vw, 2rem); }
.calendar-workspace__intro { margin: .5rem 0 0; color: var(--color-text-secondary, #667085); }
.calendar-workspace__primary, .calendar-workspace__secondary, .calendar-workspace__refresh { min-height: 2.75rem; border-radius: .65rem; padding: .65rem 1rem; font: inherit; cursor: pointer; }
.calendar-workspace__primary { color: white; background: var(--color-action-primary, #244b78); border: 1px solid transparent; }
.calendar-workspace__primary:disabled { opacity: .55; cursor: not-allowed; }
.calendar-workspace__secondary, .calendar-workspace__refresh { color: inherit; background: var(--color-surface-raised, #fff); border: 1px solid var(--color-border-default, #d0d5dd); }
.calendar-workspace__composer { display: grid; gap: .9rem; padding: 1.25rem; border: 1px solid var(--color-border-default, #d0d5dd); border-radius: .9rem; background: var(--color-surface-raised, #fff); }
.calendar-workspace__composer h2 { margin: 0; font-size: 1.15rem; }
.calendar-workspace label { display: grid; gap: .35rem; font-weight: 600; }
.calendar-workspace input, .calendar-workspace select, .calendar-workspace textarea { width: 100%; min-height: 2.7rem; padding: .6rem .7rem; border: 1px solid var(--color-border-default, #d0d5dd); border-radius: .5rem; background: var(--color-surface-canvas, #fff); color: inherit; font: inherit; }
.calendar-workspace__time-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .9rem; }
.calendar-workspace__date-field, .calendar-workspace__link-field { min-width: 0; display: grid; gap: .65rem; padding: .8rem; border: 1px solid var(--color-border-default, #d0d5dd); border-radius: .6rem; }
.calendar-workspace__date-field legend, .calendar-workspace__link-field legend { padding: 0 .3rem; font-weight: 700; }
.calendar-workspace__ethiopic-date { display: grid; grid-template-columns: 1fr 1.4fr .8fr; gap: .4rem; }
.calendar-workspace__all-day { display: flex !important; align-items: center; gap: .6rem !important; }
.calendar-workspace__all-day input { width: 1.1rem; min-height: 1.1rem; }
.calendar-workspace__recurrence, .calendar-workspace__occurrences, .calendar-workspace__occurrence-move { display: grid; gap: .7rem; padding: .9rem; border: 1px solid var(--color-border-default, #d0d5dd); border-radius: .65rem; }
.calendar-workspace__occurrences h3, .calendar-workspace__occurrence-move h4 { margin: 0; font-size: 1rem; }
.calendar-workspace__occurrence { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: .6rem; }
.calendar-workspace__occurrence > div { display: flex; gap: .4rem; flex-wrap: wrap; }

.calendar-workspace__hint { margin: 0; color: var(--color-text-muted, #667085); font-size: .85rem; }
.calendar-workspace__actions { display: flex; justify-content: flex-end; gap: .65rem; }
.calendar-workspace__summary { display: flex; align-items: center; gap: 1.5rem; flex-wrap: wrap; padding: 1rem 1.25rem; border-radius: .85rem; background: var(--color-surface-subtle, #f2f4f7); }
.calendar-workspace__summary div { display: grid; gap: .15rem; }
.calendar-workspace__summary strong { font-size: 1.35rem; }
.calendar-workspace__summary span { color: var(--color-text-secondary, #667085); font-size: .85rem; }
.calendar-workspace__refresh { margin-left: auto; }
.calendar-workspace__toolbar { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: .8rem; min-width: 0; max-width: 100%; }
.calendar-workspace__period { display: flex; align-items: center; gap: .5rem; flex-wrap: wrap; min-width: 0; max-width: 100%; }
.calendar-workspace__period strong { margin-left: .35rem; }
.calendar-workspace__view-switch { display: flex; gap: .2rem; min-width: 0; max-width: 100%; overflow-x: auto; padding: .2rem; border: 1px solid var(--color-border-default, #d0d5dd); border-radius: .7rem; background: var(--color-surface-subtle, #f2f4f7); }
.calendar-workspace__view-switch button { flex: 0 0 auto; white-space: nowrap; }
.calendar-workspace__view-switch button { border: 0; border-radius: .45rem; padding: .5rem .7rem; color: inherit; background: transparent; font: inherit; cursor: pointer; }
.calendar-workspace__view-switch button.is-active { color: var(--color-text-primary, #202938); background: var(--color-surface-raised, #fff); box-shadow: 0 1px 2px #00000018; }
.calendar-workspace__month { overflow-x: auto; border: 1px solid var(--color-border-default, #d0d5dd); border-radius: .8rem; background: var(--color-surface-raised, #fff); }
.calendar-workspace__month-grid { display: grid; grid-template-columns: repeat(7, minmax(5.5rem, 1fr)); min-width: 38.5rem; }
.calendar-workspace__weekday { padding: .6rem; text-align: center; font-weight: 700; color: var(--color-text-secondary, #667085); border-bottom: 1px solid var(--color-border-default, #d0d5dd); }
.calendar-workspace__month-day { min-height: 6.5rem; display: flex; flex-direction: column; align-items: stretch; gap: .25rem; padding: .45rem; text-align: left; color: inherit; background: transparent; border: 0; border-right: 1px solid var(--color-border-default, #d0d5dd); border-bottom: 1px solid var(--color-border-default, #d0d5dd); cursor: pointer; }
.calendar-workspace__month-day.is-outside { color: var(--color-text-muted, #98a2b3); background: var(--color-surface-subtle, #f9fafb); }
.calendar-workspace__month-day.is-today .calendar-workspace__day-number { outline: 2px solid var(--color-action-primary, #244b78); outline-offset: 2px; border-radius: 50%; }
.calendar-workspace__month-task { overflow: hidden; padding: .1rem .2rem; border-radius: .25rem; background: var(--color-surface-subtle, #f2f4f7); color: var(--color-text-secondary, #475467); font-size: .72rem; text-overflow: ellipsis; white-space: nowrap; }
.calendar-workspace__task-deadline { border-style: dashed; }
.calendar-workspace__day-number { align-self: flex-start; min-width: 1.5rem; text-align: center; font-weight: 700; }
.calendar-workspace__month-event { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: .15rem .3rem; border-radius: .25rem; background: var(--color-surface-subtle, #f2f4f7); font-size: .72rem; }
.calendar-workspace__more-events { color: var(--color-text-muted, #667085); font-size: .7rem; }
.calendar-workspace__detail { display: grid; gap: .7rem; padding: 1.2rem; border: 1px solid var(--color-border-default, #d0d5dd); border-radius: .85rem; background: var(--color-surface-raised, #fff); }
.calendar-workspace__detail-heading { display: flex; justify-content: space-between; align-items: flex-start; gap: .8rem; }
.calendar-workspace__detail-heading h2 { margin: 0; font-size: 1.2rem; }
.calendar-workspace__detail-actions, .calendar-workspace__resource-booking { display: flex; align-items: end; flex-wrap: wrap; gap: .55rem; }
.calendar-workspace__resource-booking label { flex: 1 1 14rem; }
.calendar-workspace__detail-link { align-self: flex-start; margin-top: .4rem; border: 0; padding: .25rem 0; color: var(--color-action-primary, #244b78); background: transparent; text-decoration: underline; font: inherit; cursor: pointer; }
.calendar-workspace__list { display: grid; gap: .75rem; }
.calendar-workspace__event { display: grid; grid-template-columns: minmax(9rem, 12rem) minmax(0, 1fr); gap: 1rem; padding: 1rem 1.2rem; border: 1px solid var(--color-border-default, #d0d5dd); border-radius: .8rem; background: var(--color-surface-raised, #fff); }
.calendar-workspace__date { color: var(--color-text-secondary, #475467); font-weight: 600; }
.calendar-workspace__event h2 { margin: 0; font-size: 1rem; }
.calendar-workspace__event p { margin: .4rem 0; color: var(--color-text-secondary, #667085); white-space: pre-wrap; }
.calendar-workspace__status { display: inline-block; margin-top: .35rem; color: var(--color-text-muted, #667085); font-size: .8rem; }
.calendar-workspace__empty { padding: 2rem 1rem; text-align: center; color: var(--color-text-secondary, #667085); border: 1px dashed var(--color-border-default, #d0d5dd); border-radius: .8rem; }
.calendar-workspace__notice { margin: 0; padding: .8rem 1rem; border-radius: .6rem; }
.calendar-workspace__notice--error { color: var(--color-state-danger-text, #b42318); background: var(--color-state-danger-subtle, #fef3f2); }
.calendar-workspace__notice--success { color: var(--color-state-success-text, #067647); background: var(--color-state-success-subtle, #ecfdf3); }
@media (max-width: 640px) { .calendar-workspace__time-grid, .calendar-workspace__event { grid-template-columns: 1fr; } .calendar-workspace__summary { gap: 1rem; } .calendar-workspace__refresh { margin-left: 0; } .calendar-workspace__toolbar { align-items: stretch; } .calendar-workspace__view-switch { overflow-x: auto; } .calendar-workspace__view-switch button { white-space: nowrap; } .calendar-workspace__period strong { width: 100%; } }
.calendar-dashboard { display: grid; gap: 1rem; margin: 1.25rem 0 1.5rem; }
.calendar-dashboard__metrics { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .75rem; }
.calendar-dashboard__metric, .calendar-dashboard__panel { min-width: 0; padding: 1rem; border: 1px solid var(--color-border-default, #d0d5dd); border-radius: .85rem; background: var(--color-surface-raised, #fff); }
.calendar-dashboard__metric { display: grid; gap: .35rem; }
.calendar-dashboard__metric span, .calendar-dashboard__metric small { color: var(--color-text-secondary, #667085); font-size: .82rem; }
.calendar-dashboard__metric strong { font-size: 1.8rem; line-height: 1.1; font-variant-numeric: tabular-nums; }
.calendar-dashboard__panels { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .75rem; }
.calendar-dashboard__panel h2 { margin: 0 0 .8rem; font-size: 1rem; }
.calendar-dashboard__panel ul { display: grid; gap: .6rem; margin: 0; padding: 0; list-style: none; }
.calendar-dashboard__panel li { display: grid; gap: .2rem; padding-bottom: .55rem; border-bottom: 1px solid var(--color-border-default, #e5e7eb); }
.calendar-dashboard__panel li:last-child { padding-bottom: 0; border-bottom: 0; }
.calendar-dashboard__panel li span, .calendar-dashboard__empty { color: var(--color-text-secondary, #667085); font-size: .85rem; }
.calendar-dashboard__panel--sources p { display: flex; justify-content: space-between; gap: .6rem; margin: .45rem 0; font-size: .82rem; }
.calendar-dashboard__panel--sources strong { font-weight: 600; white-space: nowrap; }
.calendar-dashboard__panel--sources .is-available { color: var(--color-state-success-text, #067647); }
.calendar-dashboard__panel--sources .is-pending { color: var(--color-text-muted, #667085); }
@media (max-width: 900px) { .calendar-dashboard__metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); } .calendar-dashboard__panels { grid-template-columns: 1fr; } }
@media (max-width: 420px) { .calendar-dashboard__metric { padding: .8rem; } .calendar-dashboard__metric strong { font-size: 1.5rem; } }
</style>
