<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import PageHeader from '@/components/patterns/PageHeader';
import Card from '@/components/patterns/Card';
import LoadingState from '@/components/composites/LoadingState';
import ErrorState from '@/components/composites/ErrorState';
import PageTitle from '@/layouts/AppShell/PageTitle';
import DatePicker from '@/components/composites/DatePicker';
import type { DatePickerLabels } from '@/components/composites/DatePicker';
import { formatCalendarDate, localDateTimeToIso } from '@/core/dates/calendar';
import {
  createGovernanceMeeting,
  listGovernanceMeetings,
  transitionGovernanceMeeting,
  type GovernanceMeeting,
  type GovernanceMeetingLifecycleAction,
} from '@/features/governance/attendance-api';

const appName = import.meta.env.VITE_APP_NAME;
const datePickerLabels: DatePickerLabels = {
  weekdaysShort: ['እሑ', 'ሰኞ', 'ማክ', 'ረቡ', 'ሐሙ', 'ዓር', 'ቅዳ'],
  monthsLong: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  previousMonth: 'ያለፈው ወር',
  nextMonth: 'ቀጣዩ ወር',
  openCalendar: 'ቀን መምረጫ ክፈት',
};
const meetingTimezone = 'Africa/Addis_Ababa';
const meetings = ref<readonly GovernanceMeeting[]>([]);
const selectedMeeting = ref<GovernanceMeeting | null>(null);
const loading = ref(false);
const saving = ref(false);
const errorMessage = ref('');
const notice = ref('');
const cancelReason = ref('');
const form = ref({
  governance_body_id: '',
  meeting_code: '',
  meeting_kind: 'general_assembly' as 'general_assembly' | 'board',
  title_am: '',
  title_en: '',
  starts_date: '',
  starts_time: '09:00',
  ends_date: '',
  ends_time: '10:00',
});

const canStart = computed(() => selectedMeeting.value?.status === 'scheduled');
const canAdjourn = computed(() => selectedMeeting.value?.status === 'in_progress');
const canResume = computed(() => selectedMeeting.value?.status === 'adjourned');
const canComplete = computed(() => selectedMeeting.value?.status === 'in_progress');
const canCancel = computed(() => ['scheduled', 'in_progress', 'adjourned'].includes(selectedMeeting.value?.status ?? ''));

async function load(): Promise<void> {
  loading.value = true;
  errorMessage.value = '';
  try {
    meetings.value = await listGovernanceMeetings();
    if (selectedMeeting.value) {
      selectedMeeting.value = meetings.value.find((item) => item.id === selectedMeeting.value?.id) ?? null;
    }
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'የስብሰባ መረጃ መጫን አልተቻለም።';
  } finally {
    loading.value = false;
  }
}

async function createMeeting(): Promise<void> {
  errorMessage.value = '';
  notice.value = '';
  const bodyId = Number(form.value.governance_body_id);
  if (!Number.isSafeInteger(bodyId) || bodyId < 1) {
    errorMessage.value = 'ትክክለኛ የአስተዳደር አካል መለያ ያስገቡ።';
    return;
  }
  if (!form.value.title_am.trim() && !form.value.title_en.trim()) {
    errorMessage.value = 'የስብሰባ ርዕስ በአማርኛ ወይም በእንግሊዝኛ ያስገቡ።';
    return;
  }
  saving.value = true;
  try {
    const startsAt = localDateTimeToIso(form.value.starts_date, form.value.starts_time, meetingTimezone);
    const endsAt = form.value.ends_date && form.value.ends_time
      ? localDateTimeToIso(form.value.ends_date, form.value.ends_time, meetingTimezone)
      : undefined;
    if (!!form.value.ends_date !== !!form.value.ends_time) {
      throw new Error('የመጨረሻ ቀንና ሰዓት ሁለቱንም ያስገቡ።');
    }
    const created = await createGovernanceMeeting({
      governance_body_id: bodyId,
      meeting_code: form.value.meeting_code.trim(),
      meeting_kind: form.value.meeting_kind,
      ...(form.value.title_am.trim() ? { title_am: form.value.title_am.trim() } : {}),
      ...(form.value.title_en.trim() ? { title_en: form.value.title_en.trim() } : {}),
      starts_at: startsAt,
      ...(endsAt ? { ends_at: endsAt } : {}),
    });
    form.value = {
      governance_body_id: '',
      meeting_code: '',
      meeting_kind: 'general_assembly',
      title_am: '',
      title_en: '',
      starts_date: '',
      starts_time: '09:00',
      ends_date: '',
      ends_time: '10:00',
    };
    selectedMeeting.value = created;
    notice.value = 'ስብሰባው ተመዝግቧል / Meeting created.';
    await load();
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'ስብሰባውን መፍጠር አልተቻለም።';
  } finally {
    saving.value = false;
  }
}

function selectMeeting(meeting: GovernanceMeeting): void {
  selectedMeeting.value = meeting;
  cancelReason.value = '';
  errorMessage.value = '';
  notice.value = '';
}

async function transition(action: GovernanceMeetingLifecycleAction): Promise<void> {
  const meeting = selectedMeeting.value;
  if (!meeting) return;
  if (action === 'cancel' && !cancelReason.value.trim()) {
    errorMessage.value = 'ስብሰባን ለመሰረዝ ምክንያት ያስፈልጋል።';
    return;
  }
  saving.value = true;
  errorMessage.value = '';
  notice.value = '';
  try {
    selectedMeeting.value = await transitionGovernanceMeeting(
      meeting.id,
      action,
      meeting.version,
      action === 'cancel' ? cancelReason.value : undefined,
    );
    notice.value = 'የስብሰባ ሁኔታ ተዘምኗል / Meeting lifecycle updated.';
    await load();
  } catch (error) {
    const message = error instanceof Error
      ? error.message
      : 'ሁኔታውን ማዘመን አልተቻለም። መረጃውን እንደገና ያውርዱ።';
    await load();
    errorMessage.value = message;
  } finally {
    saving.value = false;
  }
}

function titleOf(meeting: GovernanceMeeting): string {
  return meeting.title_am || meeting.title_en || meeting.meeting_code;
}

onMounted(() => { void load(); });
</script>

<template>
  <PageTitle title="የስብሰባ አስተዳደር" :suffix="appName" />
  <main class="governance-meetings" data-testid="governance-meetings-root">
    <PageHeader
      title="የስብሰባ አስተዳደር"
      description="የጠቅላላ ጉባኤና የቦርድ ስብሰባዎችን ይመዝግቡ፣ ይጀምሩ፣ ያቋርጡ ወይም ይዝጉ።"
    />
    <p v-if="notice" class="governance-meetings__notice" role="status" aria-live="polite">{{ notice }}</p>
    <ErrorState v-if="errorMessage" :title="errorMessage" action-label="እንደገና ይሞክሩ" @action="load" />

    <Card class="governance-meetings__card">
      <h2>አዲስ ስብሰባ መመዝገብ</h2>
      <form class="governance-meetings__form" @submit.prevent="createMeeting">
        <label>የአስተዳደር አካል መለያ<input v-model="form.governance_body_id" inputmode="numeric" required /></label>
        <label>የስብሰባ ኮድ<input v-model="form.meeting_code" maxlength="64" required /></label>
        <label>የስብሰባ ዓይነት
          <select v-model="form.meeting_kind">
            <option value="general_assembly">ጠቅላላ ጉባኤ</option>
            <option value="board">ቦርድ</option>
          </select>
        </label>
        <label>ርዕስ በአማርኛ<input v-model="form.title_am" maxlength="190" /></label>
        <label>Title in English<input v-model="form.title_en" maxlength="190" /></label>
        <label>የታቀደ ቀን (የተመረጠውን ካሌንደር ይጠቀማል)
          <DatePicker v-model="form.starts_date" :labels="datePickerLabels" required />
        </label>
        <label>የመጀመሪያ ሰዓት<input v-model="form.starts_time" type="time" required /></label>
        <label>የመጨረሻ ቀን
          <DatePicker v-model="form.ends_date" :labels="datePickerLabels" />
        </label>
        <label>የመጨረሻ ሰዓት<input v-model="form.ends_time" type="time" /></label>
        <button type="submit" :disabled="saving">{{ saving ? 'በመመዝገብ ላይ…' : 'ስብሰባ መዝግብ' }}</button>
      </form>
    </Card>

    <section class="governance-meetings__section" aria-labelledby="governance-meetings-list-title">
      <div class="governance-meetings__section-heading">
        <h2 id="governance-meetings-list-title">የተመዘገቡ ስብሰባዎች</h2>
        <button type="button" class="governance-meetings__secondary" :disabled="loading" @click="load">አድስ</button>
      </div>
      <LoadingState v-if="loading" message="የስብሰባ መረጃ በመጫን ላይ…" />
      <div v-else class="governance-meetings__table-wrap">
        <table>
          <thead><tr><th scope="col">ኮድ</th><th scope="col">ርዕስ</th><th scope="col">የታቀደ ጊዜ</th><th scope="col">ሁኔታ</th><th scope="col">ዝርዝር</th></tr></thead>
          <tbody>
            <tr v-for="meeting in meetings" :key="meeting.id">
              <td>{{ meeting.meeting_code }}</td><td>{{ titleOf(meeting) }}</td><td>{{ formatCalendarDate(new Date(meeting.starts_at), { dateStyle: 'medium', timeStyle: 'short' }) }}</td><td>{{ meeting.status }}</td>
              <td><button type="button" class="governance-meetings__secondary" @click="selectMeeting(meeting)">አስተዳድር</button></td>
            </tr>
            <tr v-if="meetings.length === 0"><td colspan="5">ምንም ስብሰባ አልተመዘገበም።</td></tr>
          </tbody>
        </table>
      </div>
    </section>

    <Card v-if="selectedMeeting" class="governance-meetings__card" data-testid="governance-meeting-lifecycle">
      <h2>{{ titleOf(selectedMeeting) }}</h2>
      <dl class="governance-meetings__details">
        <div><dt>ሁኔታ</dt><dd>{{ selectedMeeting.status }}</dd></div>
        <div><dt>የስሪት ቁጥር</dt><dd>{{ selectedMeeting.version }}</dd></div>
        <div><dt>በእውነት የተጀመረበት</dt><dd>{{ selectedMeeting.actual_started_at ? formatCalendarDate(new Date(selectedMeeting.actual_started_at), { dateStyle: 'medium', timeStyle: 'short' }) : '—' }}</dd></div>
        <div><dt>በእውነት የተጠናቀቀበት</dt><dd>{{ selectedMeeting.actual_ended_at ? formatCalendarDate(new Date(selectedMeeting.actual_ended_at), { dateStyle: 'medium', timeStyle: 'short' }) : '—' }}</dd></div>
        <div v-if="selectedMeeting.cancellation_reason"><dt>የመሰረዣ ምክንያት</dt><dd>{{ selectedMeeting.cancellation_reason }}</dd></div>
      </dl>
      <div class="governance-meetings__actions">
        <button v-if="canStart" type="button" :disabled="saving" @click="transition('start')">ጀምር</button>
        <button v-if="canAdjourn" type="button" :disabled="saving" @click="transition('adjourn')">አቋርጥ</button>
        <button v-if="canResume" type="button" :disabled="saving" @click="transition('resume')">ቀጥል</button>
        <button v-if="canComplete" type="button" :disabled="saving" @click="transition('complete')">ጨርስ</button>
        <label v-if="canCancel" class="governance-meetings__cancel-reason">የመሰረዣ ምክንያት<input v-model="cancelReason" maxlength="2000" /></label>
        <button v-if="canCancel" type="button" class="governance-meetings__danger" :disabled="saving" @click="transition('cancel')">ሰርዝ</button>
      </div>
    </Card>
  </main>
</template>

<style scoped>
.governance-meetings { display: flex; flex-direction: column; gap: var(--arna-space-5); min-width: 0; }
.governance-meetings__card { display: flex; flex-direction: column; gap: var(--arna-space-4); }
.governance-meetings__card h2, .governance-meetings__section h2 { margin: 0; color: var(--arna-color-text-primary); font-size: var(--arna-font-size-heading-5); }
.governance-meetings__form { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--arna-space-3); }
.governance-meetings__form label, .governance-meetings__cancel-reason { display: flex; flex-direction: column; gap: var(--arna-space-1); color: var(--arna-color-text-secondary); font-size: var(--arna-font-size-body-sm); }
.governance-meetings__form input, .governance-meetings__form select, .governance-meetings__cancel-reason input { min-height: 2.75rem; padding: 0.55rem 0.7rem; border: 1px solid var(--arna-color-border-subtle); border-radius: var(--arna-radius-md); color: var(--arna-color-text-primary); background: var(--arna-color-surface-page); font: inherit; }
.governance-meetings button { min-height: 2.6rem; padding: 0.55rem 0.9rem; border: 0; border-radius: var(--arna-radius-md); color: var(--arna-color-text-inverse); background: var(--arna-color-action-primary); font: inherit; font-weight: var(--arna-font-weight-semibold); cursor: pointer; }
.governance-meetings button:disabled { opacity: 0.55; cursor: not-allowed; }
.governance-meetings__secondary { color: var(--arna-color-text-brand) !important; background: var(--arna-color-surface-accent) !important; }
.governance-meetings__danger { background: var(--arna-color-action-danger, #a52b2b) !important; }
.governance-meetings__section { display: flex; flex-direction: column; gap: var(--arna-space-3); }
.governance-meetings__section-heading, .governance-meetings__actions { display: flex; flex-wrap: wrap; align-items: center; gap: var(--arna-space-3); }
.governance-meetings__table-wrap { overflow-x: auto; border: 1px solid var(--arna-color-border-subtle); border-radius: var(--arna-radius-lg); }
.governance-meetings table { width: 100%; border-collapse: collapse; text-align: start; }
.governance-meetings th, .governance-meetings td { padding: var(--arna-space-3); border-bottom: 1px solid var(--arna-color-border-subtle); vertical-align: top; }
.governance-meetings th { color: var(--arna-color-text-secondary); background: var(--arna-color-surface-subtle); }
.governance-meetings__details { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--arna-space-3); margin: 0; }
.governance-meetings__details div { min-width: 0; }
.governance-meetings__details dt { color: var(--arna-color-text-secondary); font-size: var(--arna-font-size-body-sm); }
.governance-meetings__details dd { margin: var(--arna-space-1) 0 0; overflow-wrap: anywhere; color: var(--arna-color-text-primary); }
.governance-meetings__notice { margin: 0; color: var(--arna-color-text-success); }
@media (max-width: 640px) { .governance-meetings__form, .governance-meetings__details { grid-template-columns: minmax(0, 1fr); } }
</style>
