<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { RouterLink } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { useLocaleStore } from '@/stores/locale';
import { listShareholderDividendStatements, type MyDividendStatement, type ShareHolding } from '@/features/shareholders/api';
import { listShareholderMeetingAttendance, type ShareholderMeetingAttendance } from '@/features/governance/attendance-api';
import { listProxyAuthorizations, type ProxyAuthorization } from '@/features/governance/proxy-api';

const props = defineProps<{ shareholderId: number; holdings: readonly ShareHolding[] }>();
const auth = useAuthStore();
const locale = useLocaleStore();
const labels = computed(() => locale.locale === 'am' ? {
  title: 'የተያያዙ የፋይናንስና አስተዳደር መረጃዎች',
  description: 'የትርፍ ድርሻ፣ የአክሲዮን እንቅስቃሴ እና የአጠቃላይ ጉባኤ መዳረሻዎች።',
  dividends: 'የትርፍ ድርሻ ታሪክ', loading: 'የትርፍ ድርሻ መረጃ በመጫን ላይ…',
  loadError: 'የትርፍ ድርሻ መረጃን ማምጣት አልተቻለም።',
  empty: 'ለዚህ ባለአክሲዮን የተፈቀደ የትርፍ ድርሻ መዝገብ የለም።',
  year: 'ዓመት', gross: 'ጠቅላላ', tax: 'ተቀናሽ', net: 'የተጣራ', remaining: 'ቀሪ ክፍያ', status: 'ሁኔታ',
  paid: 'ተከፍሏል', pending: 'በመክፈያ ሂደት ላይ',
  financePermission: 'የትርፍ ድርሻ ዝርዝርን ለማየት የፋይናንስ ፈቃድ ያስፈልጋል።',
  transactions: 'የአክሲዮን እንቅስቃሴ ታሪክ', transactionType: 'የእንቅስቃሴ ዓይነት',
  direction: 'አቅጣጫ', quantity: 'ብዛት', balance: 'ቀድሞ / አሁን', date: 'ቀን', reference: 'ማጣቀሻ',
  noTransactions: 'የሌጀር እንቅስቃሴ መዝገብ የለም።', in: 'ገቢ', out: 'ወጪ', neutral: 'ገለልተኛ',
  meetings: 'የአጠቃላይ ጉባኤዎችና የተሳትፎ መዝገቦች',
  proxies: 'የውክልና ፈቃዶች', elections: 'ምርጫና የመራጭ ምንጭ ቅጾች',
  dividendAdmin: 'የትርፍ ድርሻ አስተዳደር',
  votingNotice: 'የሕጋዊ የባለአክሲዮን መዝገብና የምርጫ ሥልጣን በገለልተኛ ሁኔታ እስኪረጋገጡ ድረስ የመራጭ ብቁነትና የድምፅ ክብደት አይወሰኑም።',
  notificationNote: 'ለዚህ ባለአክሲዮን የተላኩ ማሳወቂያዎች በተገናኘው መለያ የማሳወቂያ ማዕከል ውስጥ ይታያሉ።',
  holdingsAnchor: 'ወደ ድርሻ መዝገቦች ተመለስ',
  meetingLoading: 'የጉባኤ ተሳትፎ መረጃ በመጫን ላይ…',
  meetingError: 'የጉባኤ ተሳትፎ መረጃን ማምጣት አልተቻለም።',
  meetingEmpty: 'የተመዘገበ የጉባኤ ተሳትፎ የለም።',
  meetingDate: 'የጉባኤ ቀን',
  attendanceStatus: 'የተሳትፎ ሁኔታ',
  present: 'ተገኝቷል', late: 'ዘግይቷል', absent: 'አልተገኘም', excused: 'ተፈቅዷል', represented: 'በውክልና ተወክሏል',
  proxyLoading: 'የውክልና መረጃ በመጫን ላይ…',
  proxyError: 'የውክልና መረጃን ማምጣት አልተቻለም።',
  proxyEmpty: 'ለዚህ ባለአክሲዮን የውክልና ፈቃድ የለም።',
  representative: 'ተወካይ', proxyScope: 'የውክልና ወሰን', proxyPeriod: 'የተፈጻሚነት ጊዜ', proxyActivities: 'የተፈቀዱ እንቅስቃሴዎች',
  general: 'አጠቃላይ', limited: 'የተገደበ',
  scheduled: 'ታቅዷል', in_progress: 'በሂደት ላይ', adjourned: 'ተራዝሟል', completed: 'ተጠናቋል', cancelled: 'ተሰርዟል',
  attend_meeting: 'በጉባኤ መገኘት', vote: 'ድምፅ መስጠት', reserved: 'ተይዟል', consumed: 'ተጠቅሟል',
  approved: 'ጸድቋል', rejected: 'ውድቅ ተደርጓል', submitted: 'ቀርቧል', reviewed: 'ተገምግሟል',
  correction_requested: 'ማስተካከያ ተጠይቋል', suspended: 'ታግዷል', revoked: 'ተሽሯል', expired: 'ጊዜው አልፏል', draft: 'ረቂቅ',
} : {
  title: 'Related finance and governance',
  description: 'Dividend statements, share ledger activity and general-meeting access.',
  dividends: 'Dividend history', loading: 'Loading dividend history…',
  loadError: 'Could not load dividend history.',
  empty: 'No approved dividend statements exist for this shareholder.',
  year: 'Year', gross: 'Gross', tax: 'Withholding', net: 'Net', remaining: 'Remaining payable', status: 'Status',
  paid: 'Paid', pending: 'Pending',
  financePermission: 'Finance permission is required to view dividend history.',
  transactions: 'Share transaction history', transactionType: 'Transaction type',
  direction: 'Direction', quantity: 'Quantity', balance: 'Before / after', date: 'Date', reference: 'Reference',
  noTransactions: 'No ledger entries are available.', in: 'In', out: 'Out', neutral: 'Neutral',
  meetings: 'General meetings and attendance', proxies: 'Proxy authorizations',
  elections: 'Elections and voter-source snapshots', dividendAdmin: 'Dividend administration',
  votingNotice: 'Voter eligibility and voting weight remain undetermined until the statutory shareholder register and election authority are independently verified.',
  notificationNote: 'Notifications for this shareholder are delivered to the notification center of the linked account.',
  holdingsAnchor: 'Return to share holdings',
  meetingLoading: 'Loading general-meeting attendance…',
  meetingError: 'Could not load general-meeting attendance.',
  meetingEmpty: 'No general-meeting attendance has been recorded.',
  meetingDate: 'Meeting date',
  attendanceStatus: 'Attendance',
  present: 'Present', late: 'Late', absent: 'Absent', excused: 'Excused', represented: 'Represented',
  proxyLoading: 'Loading proxy authorizations…',
  proxyError: 'Could not load proxy authorizations.',
  proxyEmpty: 'No proxy authorizations exist for this shareholder.',
  representative: 'Representative', proxyScope: 'Authority scope', proxyPeriod: 'Effective period', proxyActivities: 'Permitted activities',
  general: 'General', limited: 'Limited',
  scheduled: 'Scheduled', in_progress: 'In progress', adjourned: 'Adjourned', completed: 'Completed', cancelled: 'Cancelled',
  attend_meeting: 'Attend meeting', vote: 'Vote', reserved: 'Reserved', consumed: 'Consumed',
  approved: 'Approved', rejected: 'Rejected', submitted: 'Submitted', reviewed: 'Reviewed',
  correction_requested: 'Correction requested', suspended: 'Suspended', revoked: 'Revoked', expired: 'Expired', draft: 'Draft',
});
const canViewFinance = computed(() => auth.hasPermission('finance.entity.view'));
const canViewMeetings = computed(() => auth.hasPermission('governance.meeting.view'));
const canViewProxies = computed(() => auth.hasPermission('governance.proxy.view'));
const canViewElections = computed(() => auth.hasPermission('governance.election.view'));
const statements = ref<readonly MyDividendStatement[]>([]);
const loading = ref(false);
const failed = ref(false);
const meetings = ref<readonly ShareholderMeetingAttendance[]>([]);
const proxies = ref<readonly ProxyAuthorization[]>([]);
const loadingMeetings = ref(false);
const failedMeetings = ref(false);
const loadingProxies = ref(false);
const failedProxies = ref(false);

async function loadDividends(): Promise<void> {
  if (!canViewFinance.value) { statements.value = []; return; }
  loading.value = true;
  failed.value = false;
  try {
    statements.value = await listShareholderDividendStatements(props.shareholderId);
  } catch {
    failed.value = true;
    statements.value = [];
  } finally {
    loading.value = false;
  }
}
async function loadGovernanceHistory(): Promise<void> {
  if (canViewMeetings.value) {
    loadingMeetings.value = true;
    failedMeetings.value = false;
    try {
      meetings.value = await listShareholderMeetingAttendance(props.shareholderId);
    } catch {
      meetings.value = [];
      failedMeetings.value = true;
    } finally {
      loadingMeetings.value = false;
    }
  } else {
    meetings.value = [];
  }

  if (canViewProxies.value) {
    loadingProxies.value = true;
    failedProxies.value = false;
    try {
      proxies.value = await listProxyAuthorizations(props.shareholderId);
    } catch {
      proxies.value = [];
      failedProxies.value = true;
    } finally {
      loadingProxies.value = false;
    }
  } else {
    proxies.value = [];
  }
}

watch(
  () => [props.shareholderId, canViewMeetings.value, canViewProxies.value] as const,
  () => {
    void loadDividends();
    void loadGovernanceHistory();
  },
  { immediate: true },
);

function money(value: string | null | undefined, currency = 'ETB'): string {
  if (value === null || value === undefined || value === '') return '—';
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return '—';
  return new Intl.NumberFormat(locale.locale === 'am' ? 'am-ET' : 'en-US', {
    style: 'currency', currency, maximumFractionDigits: 2,
  }).format(numeric);
}
function directionLabel(value: string): string {
  if (value === 'in') return labels.value.in;
  if (value === 'out') return labels.value.out;
  return labels.value.neutral;
}
function statusLabel(value: string | null): string {
  if (value === 'paid') return labels.value.paid;
  if (value === 'pending' || value === 'partially_paid' || value === 'payable') return labels.value.pending;
  return value ?? '—';
}
function displayDateTime(value: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString(locale.locale === 'am' ? 'am-ET' : 'en-US');
}
function attendanceLabel(value: string): string {
  return labels.value[value as keyof typeof labels.value] ?? value;
}
function proxyStatusLabel(value: string): string {
  return labels.value[value as keyof typeof labels.value] ?? value;
}
function proxyScopeLabel(value: string): string {
  return labels.value[value as keyof typeof labels.value] ?? value;
}
function proxyActivities(value: ProxyAuthorization['permitted_activities']): string {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value.map((item) => labels.value[item as keyof typeof labels.value] ?? item).join(' · ');
  return '—';
}
function electionClaimStatuses(proxy: ProxyAuthorization): string {
  return proxy.entitlement_claims?.map((claim) => labels.value[claim.status as keyof typeof labels.value] ?? claim.status).join(' · ') || '—';
}
</script>

<template>
  <section class="shareholder-related" data-testid="shareholder-related-activity">
    <header class="shareholder-related__header">
      <h2>{{ labels.title }}</h2>
      <p>{{ labels.description }}</p>
    </header>
    <nav class="shareholder-related__links" :aria-label="labels.title">
      <RouterLink v-if="canViewFinance" to="/admin/dividend-engine">{{ labels.dividendAdmin }}</RouterLink>
      <RouterLink v-if="canViewMeetings" to="/governance/meetings">{{ labels.meetings }}</RouterLink>
      <RouterLink v-if="canViewProxies" to="/governance/proxies">{{ labels.proxies }}</RouterLink>
      <RouterLink v-if="canViewElections" to="/governance/elections">{{ labels.elections }}</RouterLink>
      <a href="#shareholder-detail-view-holdings">{{ labels.holdingsAnchor }}</a>
    </nav>
    <section v-if="canViewFinance" class="shareholder-related__section">
      <h3>{{ labels.dividends }}</h3>
      <p v-if="loading" class="shareholder-related__muted">{{ labels.loading }}</p>
      <p v-else-if="failed" class="shareholder-related__error" role="alert">{{ labels.loadError }}</p>
      <p v-else-if="statements.length === 0" class="shareholder-related__muted">{{ labels.empty }}</p>
      <div v-else class="shareholder-related__table-wrap">
        <table>
          <thead><tr><th>{{ labels.year }}</th><th>{{ labels.gross }}</th><th>{{ labels.tax }}</th><th>{{ labels.net }}</th><th>{{ labels.remaining }}</th><th>{{ labels.status }}</th></tr></thead>
          <tbody>
            <tr v-for="statement in statements" :key="statement.id">
              <td>{{ statement.financial_year }}</td>
              <td>{{ money(statement.gross_amount, statement.currency) }}</td>
              <td>{{ money(statement.withholding_amount, statement.currency) }}</td>
              <td>{{ money(statement.net_amount, statement.currency) }}</td>
              <td>{{ money(statement.remaining_payable_amount, statement.currency) }}</td>
              <td>{{ statusLabel(statement.payable_status) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
    <p v-else class="shareholder-related__muted">{{ labels.financePermission }}</p>
    <section v-if="canViewMeetings" class="shareholder-related__section">
      <h3>{{ labels.meetings }}</h3>
      <p v-if="loadingMeetings" class="shareholder-related__muted">{{ labels.meetingLoading }}</p>
      <p v-else-if="failedMeetings" class="shareholder-related__error" role="alert">{{ labels.meetingError }}</p>
      <p v-else-if="meetings.length === 0" class="shareholder-related__muted">{{ labels.meetingEmpty }}</p>
      <div v-else class="shareholder-related__table-wrap">
        <table>
          <thead><tr><th>{{ labels.meetingDate }}</th><th>{{ labels.meetings }}</th><th>{{ labels.status }}</th><th>{{ labels.attendanceStatus }}</th></tr></thead>
          <tbody>
            <tr v-for="meeting in meetings" :key="meeting.attendance_id">
              <td>{{ displayDateTime(meeting.starts_at) }}</td>
              <td>{{ locale.locale === 'am' ? (meeting.title_am || meeting.meeting_code) : (meeting.title_en || meeting.meeting_code) }}</td>
              <td>{{ attendanceLabel(meeting.meeting_status) }}</td>
              <td>{{ attendanceLabel(meeting.attendance_status) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
    <section v-if="canViewProxies" class="shareholder-related__section">
      <h3>{{ labels.proxies }}</h3>
      <p v-if="loadingProxies" class="shareholder-related__muted">{{ labels.proxyLoading }}</p>
      <p v-else-if="failedProxies" class="shareholder-related__error" role="alert">{{ labels.proxyError }}</p>
      <p v-else-if="proxies.length === 0" class="shareholder-related__muted">{{ labels.proxyEmpty }}</p>
      <div v-else class="shareholder-related__table-wrap">
        <table>
          <thead><tr><th>{{ labels.reference }}</th><th>{{ labels.representative }}</th><th>{{ labels.proxyScope }}</th><th>{{ labels.status }}</th><th>{{ labels.proxyPeriod }}</th><th>{{ labels.proxyActivities }}</th><th>{{ labels.elections }}</th></tr></thead>
          <tbody>
            <tr v-for="proxy in proxies" :key="proxy.id">
              <td>{{ proxy.reference_code }}</td>
              <td>{{ locale.locale === 'am' ? (proxy.representative_name_am || proxy.representative_name_en || proxy.representative_user_id || '—') : (proxy.representative_name_en || proxy.representative_name_am || proxy.representative_user_id || '—') }}</td>
              <td>{{ proxyScopeLabel(proxy.authority_scope) }}</td>
              <td>{{ proxyStatusLabel(proxy.status) }}</td>
              <td>{{ displayDateTime(proxy.effective_from) }} – {{ displayDateTime(proxy.effective_until) }}</td>
              <td>{{ proxyActivities(proxy.permitted_activities) }}</td><td>{{ electionClaimStatuses(proxy) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
    <section class="shareholder-related__section">
      <h3>{{ labels.transactions }}</h3>
      <p v-if="props.holdings.length === 0" class="shareholder-related__muted">{{ labels.noTransactions }}</p>
      <div v-for="holding in props.holdings" :key="holding.id" class="shareholder-related__holding">
        <h4>{{ holding.share_class?.display_name ?? holding.share_class_id }}</h4>
        <div v-if="holding.entries?.length" class="shareholder-related__table-wrap">
          <table>
            <thead><tr><th>{{ labels.transactionType }}</th><th>{{ labels.direction }}</th><th>{{ labels.quantity }}</th><th>{{ labels.balance }}</th><th>{{ labels.date }}</th><th>{{ labels.reference }}</th></tr></thead>
            <tbody>
              <tr v-for="entry in holding.entries" :key="entry.id">
                <td>{{ entry.entry_type }}</td>
                <td>{{ directionLabel(entry.direction) }}</td>
                <td>{{ entry.quantity }}</td>
                <td>{{ entry.balance_before }} / {{ entry.balance_after }}</td>
                <td>{{ entry.occurred_at_display }}</td>
                <td>{{ entry.reference_type ?? '—' }} {{ entry.reference_id ?? '' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-else class="shareholder-related__muted">{{ labels.noTransactions }}</p>
      </div>
    </section>
    <p class="shareholder-related__notice">{{ labels.votingNotice }}</p>
    <p class="shareholder-related__muted">{{ labels.notificationNote }}</p>
  </section>
</template>

<style scoped>
.shareholder-related { display: grid; gap: var(--arna-space-4); padding: var(--arna-space-4); border: 1px solid var(--arna-color-border-subtle); border-radius: var(--arna-radius-lg); background: var(--arna-color-surface); }
.shareholder-related__header h2, .shareholder-related__section h3, .shareholder-related__holding h4 { margin: 0; color: var(--arna-color-text-primary); }
.shareholder-related__header p, .shareholder-related__muted { margin: var(--arna-space-1) 0 0; color: var(--arna-color-text-secondary); }
.shareholder-related__links { display: flex; flex-wrap: wrap; gap: var(--arna-space-2); }
.shareholder-related__links a { color: var(--arna-color-text-link); text-decoration: underline; text-underline-offset: 2px; }
.shareholder-related__section, .shareholder-related__holding { display: grid; gap: var(--arna-space-2); }
.shareholder-related__table-wrap { width: 100%; overflow-x: auto; }
.shareholder-related table { width: 100%; border-collapse: collapse; font-size: var(--arna-font-size-body-sm); }
.shareholder-related th, .shareholder-related td { padding: var(--arna-space-2) var(--arna-space-3); border-bottom: 1px solid var(--arna-color-border-subtle); text-align: start; white-space: nowrap; }
.shareholder-related th { color: var(--arna-color-text-secondary); font-weight: var(--arna-font-weight-semibold); }
.shareholder-related__notice { margin: 0; padding: var(--arna-space-3); border-inline-start: 3px solid var(--arna-color-border-strong); background: var(--arna-color-surface-subtle); color: var(--arna-color-text-primary); }
.shareholder-related__error { color: var(--arna-color-text-danger); }
</style>
