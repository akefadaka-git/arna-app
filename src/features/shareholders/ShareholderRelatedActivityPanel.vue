<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { RouterLink } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { useLocaleStore } from '@/stores/locale';
import { listShareholderDividendStatements, type MyDividendStatement, type ShareHolding } from '@/features/shareholders/api';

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
});
const canViewFinance = computed(() => auth.hasPermission('finance.entity.view'));
const canViewMeetings = computed(() => auth.hasPermission('governance.meeting.view'));
const canViewProxies = computed(() => auth.hasPermission('governance.proxy.view'));
const canViewElections = computed(() => auth.hasPermission('governance.election.view'));
const statements = ref<readonly MyDividendStatement[]>([]);
const loading = ref(false);
const failed = ref(false);

async function loadDividends(): Promise<void> {
  if (!canViewFinance.value) return;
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
watch(() => props.shareholderId, () => { void loadDividends(); }, { immediate: true });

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
    <section class="shareholder-related__section">
      <h3>{{ labels.transactions }}</h3>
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
