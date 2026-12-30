<script lang="ts">
export type { LoanReconciliationViewLabels } from './labels';
</script>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import PageHeader from '@/components/patterns/PageHeader';
import Card from '@/components/patterns/Card';
import LoadingState from '@/components/composites/LoadingState';
import EmptyState from '@/components/composites/EmptyState';
import ErrorState from '@/components/composites/ErrorState';
import PageTitle from '@/layouts/AppShell/PageTitle';
import { formatCalendarDate } from '@/core/dates/calendar';
import { formatAmount, getLoanReconciliation } from '@/features/loans/service';
import type { LoanReconciliation } from '@/features/loans/api';
import type { LoanReconciliationViewLabels } from './labels';

interface Props { labels: LoanReconciliationViewLabels; }
const props = defineProps<Props>();
const route = useRoute();
const appName: string = import.meta.env.VITE_APP_NAME;
const routeId = computed<number | null>(() => {
  const raw = route.params.id;
  const parsed = Number.parseInt(typeof raw === 'string' ? raw : '', 10);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
});
type ViewState = 'loading' | 'error' | 'empty' | 'ready';
const report = ref<LoanReconciliation | null>(null);
const isLoading = ref(false);
const loadError = ref<unknown | null>(null);
const notFound = ref(false);
const state = computed<ViewState>(() => isLoading.value ? 'loading' : notFound.value ? 'empty' : loadError.value !== null ? 'error' : 'ready');
interface ApiErrorLike { readonly category?: unknown; readonly httpStatus?: unknown; readonly status?: unknown; }
function isNotFoundError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const value = error as ApiErrorLike;
  return value.category === 'not-found' || value.httpStatus === 404 || value.status === 404;
}
async function load(): Promise<void> {
  const id = routeId.value;
  if (id === null) { report.value = null; notFound.value = true; loadError.value = null; isLoading.value = false; return; }
  isLoading.value = true; loadError.value = null; notFound.value = false;
  try { report.value = await getLoanReconciliation(id); }
  catch (error) {
    report.value = null;
    if (isNotFoundError(error)) { notFound.value = true; loadError.value = null; }
    else { notFound.value = false; loadError.value = error; }
  } finally { isLoading.value = false; }
}
onMounted(() => { void load(); });
watch(routeId, () => { void load(); });
const currency = computed(() => report.value?.currency ?? '');
const loanId = computed(() => report.value?.loan_id ?? routeId.value);
function amount(value: string | null | undefined): string {
  return value === null || value === undefined ? '—' : formatAmount(value, currency.value);
}
function rawAmount(value: string | null | undefined): string {
  return value === null || value === undefined ? '' : value;
}
function formatReportDate(value: string | null): string {
  return value === null ? '—' : formatCalendarDate(value, { dateStyle: 'medium', timeStyle: 'short' });
}
function loanStatusLabel(status: LoanReconciliation['status']): string {
  if (status === null) return '—';
  const statusLabels: Record<NonNullable<LoanReconciliation['status']>, string> = {
    draft: props.labels.statusDraft, submitted: props.labels.statusSubmitted,
    under_review: props.labels.statusUnderReview, approved: props.labels.statusApproved,
    rejected: props.labels.statusRejected, disbursed: props.labels.statusDisbursed,
    active: props.labels.statusActive, in_arrears: props.labels.statusInArrears,
    restructured: props.labels.statusRestructured, written_off: props.labels.statusWrittenOff,
    settled: props.labels.statusSettled, closed: props.labels.statusClosed,
  };
  return statusLabels[status];
}
function installmentStatusLabel(status: string): string {
  switch (status) {
    case 'pending': return props.labels.installmentStatusPending;
    case 'partial': return props.labels.installmentStatusPartial;
    case 'settled': return props.labels.installmentStatusSettled;
    case 'overdue': return props.labels.installmentStatusOverdue;
    case 'superseded': return props.labels.installmentStatusSuperseded;
    default: return status;
  }
}
</script>

<template>
  <PageTitle :title="labels.pageTitle" :suffix="appName" />
  <main class="loan-reconciliation-view" :data-state="state" data-testid="loan-reconciliation-view-root">
    <LoadingState v-if="state === 'loading'" :message="labels.loadingMessage" data-testid="loan-reconciliation-view-loading" />
    <ErrorState v-else-if="state === 'error'" :title="labels.errorMessage" :action-label="labels.errorRetryLabel" data-testid="loan-reconciliation-view-error" @action="load" />
    <EmptyState v-else-if="state === 'empty'" :title="labels.notFoundTitle" :description="labels.notFoundDescription" data-testid="loan-reconciliation-view-not-found" />
    <template v-else-if="report !== null">
      <RouterLink v-if="loanId !== null" class="loan-reconciliation-view__back" :to="'/loans/' + loanId" data-testid="loan-reconciliation-view-back">← {{ labels.backToLoanLabel }}</RouterLink>
      <PageHeader :title="labels.pageTitle" :description="labels.pageDescription" />
      <Card data-testid="loan-reconciliation-view-verdict">
        <div class="loan-reconciliation-view__verdict" :data-balanced="report.is_balanced">
          <strong>{{ report.is_balanced ? labels.balancedLabel : labels.divergentLabel }}</strong>
          <span>{{ labels.loanIdLabel }}: {{ report.loan_id }} · {{ loanStatusLabel(report.status) }}</span>
        </div>
        <p class="loan-reconciliation-view__timestamp">{{ labels.reconciledAtLabel }}: {{ formatReportDate(report.reconciled_at) }}</p>
      </Card>

      <div class="loan-reconciliation-view__comparison">
        <Card data-testid="loan-reconciliation-view-loan-projected">
          <template #header><h2>{{ labels.loanProjectedTitle }}</h2></template>
          <dl>
            <div><dt>{{ labels.principalLabel }}</dt><dd :data-raw-amount="rawAmount(report.loan_projected.outstanding_principal)">{{ amount(report.loan_projected.outstanding_principal) }}</dd></div>
            <div><dt>{{ labels.interestLabel }}</dt><dd :data-raw-amount="rawAmount(report.loan_projected.outstanding_interest)">{{ amount(report.loan_projected.outstanding_interest) }}</dd></div>
            <div><dt>{{ labels.penaltyLabel }}</dt><dd :data-raw-amount="rawAmount(report.loan_projected.outstanding_penalty)">{{ amount(report.loan_projected.outstanding_penalty) }}</dd></div>
            <div class="total"><dt>{{ labels.totalLabel }}</dt><dd :data-raw-amount="rawAmount(report.loan_projected.outstanding_total)">{{ amount(report.loan_projected.outstanding_total) }}</dd></div>
            <div><dt>{{ labels.settledLabel }}</dt><dd :data-raw-amount="rawAmount(report.loan_projected.settled_amount)">{{ amount(report.loan_projected.settled_amount) }}</dd></div>
          </dl>
        </Card>
        <Card data-testid="loan-reconciliation-view-wallet-linked">
          <template #header><h2>{{ labels.walletLinkedTitle }}</h2></template>
          <p v-if="report.wallet_linked.wallet_id === null" class="muted">{{ labels.noWalletLabel }}</p>
          <dl>
            <div><dt>{{ labels.principalLabel }}</dt><dd :data-raw-amount="rawAmount(report.wallet_linked.outstanding_principal)">{{ amount(report.wallet_linked.outstanding_principal) }}</dd></div>
            <div><dt>{{ labels.interestLabel }}</dt><dd :data-raw-amount="rawAmount(report.wallet_linked.outstanding_interest)">{{ amount(report.wallet_linked.outstanding_interest) }}</dd></div>
            <div><dt>{{ labels.penaltyLabel }}</dt><dd :data-raw-amount="rawAmount(report.wallet_linked.outstanding_penalty)">{{ amount(report.wallet_linked.outstanding_penalty) }}</dd></div>
            <div class="total"><dt>{{ labels.totalLabel }}</dt><dd :data-raw-amount="rawAmount(report.wallet_linked.outstanding_total)">{{ amount(report.wallet_linked.outstanding_total) }}</dd></div>
            <div><dt>{{ labels.obligationCountLabel }}</dt><dd>{{ report.wallet_linked.obligation_count }}</dd></div>
            <div><dt>{{ labels.settledObligationCountLabel }}</dt><dd>{{ report.wallet_linked.settled_obligation_count }}</dd></div>
          </dl>
        </Card>
      </div>

      <Card data-testid="loan-reconciliation-view-contractual">
        <template #header><h2>{{ labels.contractualTitle }}</h2></template>
        <dl>
          <div><dt>{{ labels.expectedPrincipalLabel }}</dt><dd :data-raw-amount="rawAmount(report.contractual.total_expected_principal)">{{ amount(report.contractual.total_expected_principal) }}</dd></div>
          <div><dt>{{ labels.expectedInterestLabel }}</dt><dd :data-raw-amount="rawAmount(report.contractual.total_expected_interest)">{{ amount(report.contractual.total_expected_interest) }}</dd></div>
          <div><dt>{{ labels.expectedRepaymentLabel }}</dt><dd :data-raw-amount="rawAmount(report.contractual.total_expected_repayment)">{{ amount(report.contractual.total_expected_repayment) }}</dd></div>
          <div><dt>{{ labels.activeInstallmentsLabel }}</dt><dd>{{ report.contractual.active_installment_count }}</dd></div>
          <div><dt>{{ labels.settledInstallmentsLabel }}</dt><dd>{{ report.contractual.settled_installment_count }}</dd></div>
          <div><dt>{{ labels.overdueInstallmentsLabel }}</dt><dd>{{ report.contractual.overdue_installment_count }}</dd></div>
          <div><dt>{{ labels.pendingInstallmentsLabel }}</dt><dd>{{ report.contractual.pending_or_partial_installment_count }}</dd></div>
          <div><dt>{{ labels.supersededInstallmentsLabel }}</dt><dd>{{ report.contractual.superseded_installment_count }}</dd></div>
        </dl>
      </Card>

      <Card data-testid="loan-reconciliation-view-payments">
        <template #header><h2>{{ labels.paymentsTitle }}</h2></template>
        <dl>
          <div><dt>{{ labels.receivedLabel }}</dt><dd :data-raw-amount="rawAmount(report.wallet_payments.total_received)">{{ amount(report.wallet_payments.total_received) }}</dd></div>
          <div><dt>{{ labels.allocatedLabel }}</dt><dd :data-raw-amount="rawAmount(report.wallet_payments.total_allocated)">{{ amount(report.wallet_payments.total_allocated) }}</dd></div>
          <div><dt>{{ labels.unappliedLabel }}</dt><dd :data-raw-amount="rawAmount(report.wallet_payments.total_unapplied)">{{ amount(report.wallet_payments.total_unapplied) }}</dd></div>
          <div><dt>{{ labels.obligationCountLabel }}</dt><dd>{{ report.wallet_payments.payment_count }}</dd></div>
        </dl>
      </Card>

      <Card data-testid="loan-reconciliation-view-divergence">
        <template #header><h2>{{ labels.divergenceTitle }}</h2></template>
        <dl>
          <div><dt>{{ labels.principalLabel }}</dt><dd :data-raw-amount="rawAmount(report.divergence.principal)">{{ amount(report.divergence.principal) }}</dd></div>
          <div><dt>{{ labels.interestLabel }}</dt><dd :data-raw-amount="rawAmount(report.divergence.interest)">{{ amount(report.divergence.interest) }}</dd></div>
          <div><dt>{{ labels.penaltyLabel }}</dt><dd :data-raw-amount="rawAmount(report.divergence.penalty)">{{ amount(report.divergence.penalty) }}</dd></div>
          <div class="total"><dt>{{ labels.totalLabel }}</dt><dd :data-raw-amount="rawAmount(report.divergence.total)">{{ amount(report.divergence.total) }}</dd></div>
        </dl>
      </Card>

      <Card data-testid="loan-reconciliation-view-installments">
        <template #header><h2>{{ labels.installmentsTitle }}</h2></template>
        <p v-if="report.per_installment.length === 0" class="muted">{{ labels.noInstallmentsLabel }}</p>
        <div v-else class="loan-reconciliation-view__table-wrap">
          <table>
            <thead><tr><th>{{ labels.installmentNumberLabel }}</th><th>{{ labels.dueDateLabel }}</th><th>{{ labels.statusLabel }}</th><th>{{ labels.expectedPrincipalLabel }}</th><th>{{ labels.expectedInterestLabel }}</th><th>{{ labels.expectedTotalLabel }}</th><th>{{ labels.settledLabel }}</th><th>{{ labels.remainingLabel }}</th><th>{{ labels.walletLinkedOutstandingLabel }}</th></tr></thead>
            <tbody>
              <tr v-for="item in report.per_installment" :key="item.installment_id">
                <td>{{ item.installment_number }}</td><td>{{ formatReportDate(item.due_date) }}</td><td>{{ installmentStatusLabel(item.status) }}</td>
                <td :data-raw-amount="rawAmount(item.expected_principal)">{{ amount(item.expected_principal) }}</td>
                <td :data-raw-amount="rawAmount(item.expected_interest)">{{ amount(item.expected_interest) }}</td>
                <td :data-raw-amount="rawAmount(item.expected_total)">{{ amount(item.expected_total) }}</td>
                <td :data-raw-amount="rawAmount(item.settled_amount)">{{ amount(item.settled_amount) }}</td>
                <td :data-raw-amount="rawAmount(item.remaining_total)">{{ amount(item.remaining_total) }}</td>
                <td :data-raw-amount="rawAmount(item.wallet_linked_outstanding)">{{ amount(item.wallet_linked_outstanding) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>

      <Card data-testid="loan-reconciliation-view-provenance">
        <template #header><h2>{{ labels.provenanceTitle }}</h2></template>
        <dl>
          <div><dt>{{ labels.walletIdLabel }}</dt><dd>{{ report.provenance.wallet_id ?? '—' }}</dd></div>
          <div><dt>{{ labels.reconcilerLabel }}</dt><dd>{{ report.provenance.reconciler }}</dd></div>
          <div><dt>{{ labels.reconcilerVersionLabel }}</dt><dd>{{ report.provenance.reconciler_version }}</dd></div>
        </dl>
      </Card>
    </template>
  </main>
</template>

<style scoped>
.loan-reconciliation-view { display:flex; flex-direction:column; gap:var(--arna-space-5); width:100%; min-width:0; }
.loan-reconciliation-view__back { align-self:flex-start; color:var(--arna-color-text-brand); text-decoration:none; }
.loan-reconciliation-view__back:hover { text-decoration:underline; }
.loan-reconciliation-view__verdict { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:var(--arna-space-3); }
.loan-reconciliation-view__verdict[data-balanced="true"] { color:var(--arna-color-text-success); }
.loan-reconciliation-view__verdict[data-balanced="false"] { color:var(--arna-color-text-danger); }
.loan-reconciliation-view__timestamp,.muted { color:var(--arna-color-text-secondary); }
.loan-reconciliation-view__comparison { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,22rem),1fr)); gap:var(--arna-space-4); }
.loan-reconciliation-view h2 { margin:0; font-size:var(--arna-font-size-heading-6); }
.loan-reconciliation-view dl { display:grid; gap:var(--arna-space-3); margin:0; }
.loan-reconciliation-view dl > div { display:flex; justify-content:space-between; gap:var(--arna-space-3); flex-wrap:wrap; }
.loan-reconciliation-view dt { color:var(--arna-color-text-secondary); }
.loan-reconciliation-view dd { margin:0; font-variant-numeric:tabular-nums; overflow-wrap:anywhere; }
.loan-reconciliation-view .total { padding-top:var(--arna-space-2); border-top:1px solid var(--arna-color-border-default); font-weight:var(--arna-font-weight-semibold); }
.loan-reconciliation-view__table-wrap { width:100%; overflow-x:auto; }
.loan-reconciliation-view table { width:100%; border-collapse:collapse; font-size:var(--arna-font-size-body-sm); }
.loan-reconciliation-view th,.loan-reconciliation-view td { padding:var(--arna-space-2); border-bottom:1px solid var(--arna-color-border-subtle); text-align:start; white-space:nowrap; }
.loan-reconciliation-view th { color:var(--arna-color-text-secondary); font-weight:var(--arna-font-weight-semibold); }
</style>
