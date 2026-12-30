<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useAuthStore } from '@/stores/auth';
import { useLocaleStore } from '@/stores/locale';
import FinanceDocumentsDimensionsPanel from './FinanceDocumentsDimensionsPanel.vue';
import {
  approveFinanceSourceMapping,
  createFinanceJournalDraft,
  getFinanceTrialBalance,
  listFinanceAccounts,
  listFinanceEntities,
  listFinanceJournals,
  listFinancePeriods,
  listFinanceSourceMappings,
  listFinanceDimensions,
  listFinanceDimensionValues,
  postFinanceJournal,
  requestFinanceSourceMapping,
  revokeFinanceSourceMapping,
  type FinanceAccount,
  type FinanceEntity,
  type FinanceJournal,
  type FinanceDimension,
  type FinanceDimensionValue,
  type FinanceMappingStatus,
  type FinancePeriod,
  type FinanceSourceMapping,
  type FinanceSourceType,
  type FinanceTrialBalance,
} from './api';
import type { FinanceWorkspaceLabels } from './labels';
import { financeWorkspaceEnglishLabels } from './labels';
import { formatMoneyUnits, isSingleSidedPositive, sumMoney } from './money';

interface Props {
  labels: FinanceWorkspaceLabels;
}

interface DraftLine {
  readonly key: number;
  accountId: number | null;
  debit: string;
  credit: string;
  dimensionValues: Record<number, number | null>;
}

const props = defineProps<Props>();
const auth = useAuthStore();
const locale = useLocaleStore();
const labels = computed(() => locale.locale === 'en' ? financeWorkspaceEnglishLabels : props.labels);

const entities = ref<readonly FinanceEntity[]>([]);
const selectedEntityId = ref<number | null>(null);
const accounts = ref<readonly FinanceAccount[]>([]);
const periods = ref<readonly FinancePeriod[]>([]);
const journals = ref<readonly FinanceJournal[]>([]);
const mappings = ref<readonly FinanceSourceMapping[]>([]);
const journalDimensions = ref<readonly FinanceDimension[]>([]);
const journalDimensionValues = ref<Record<number, readonly FinanceDimensionValue[]>>({});
const loadingJournalDimensions = ref(false);
const journalDimensionError = ref('');
const trialBalance = ref<FinanceTrialBalance | null>(null);
const reportDate = ref(localGregorianDate());
const loading = ref(false);
const loadingEntities = ref(true);
const saving = ref(false);
const postingId = ref<number | null>(null);
const error = ref('');
const notice = ref('');
const sectionErrors = ref<string[]>([]);

const journalNumber = ref('');
const effectiveDateEc = ref('');
const journalDescription = ref('');
const draftLines = ref<DraftLine[]>([
  { key: 1, accountId: null, debit: '', credit: '', dimensionValues: {} },
  { key: 2, accountId: null, debit: '', credit: '', dimensionValues: {} },
]);
let nextLineKey = 3;
let workspaceLoadSequence = 0;
let journalDimensionLoadSequence = 0;

const sourceType = ref<FinanceSourceType>('shareholder');
const sourceId = ref('');
const mappingReason = ref('');
const actionReason = ref('');
const mappingBusyId = ref<number | null>(null);

const canViewAccounts = computed(() => auth.permissions.includes('finance.account.view'));
const canViewPeriods = computed(() => auth.permissions.includes('finance.period.view'));
const canViewJournals = computed(() => auth.permissions.includes('finance.journal.view'));
const canViewDimensions = computed(() => auth.permissions.includes('finance.dimension.view'));
const canViewReports = computed(() => auth.permissions.includes('finance.report.view'));
const canCreateJournals = computed(() => auth.permissions.includes('finance.journal.create'));
const canPostJournals = computed(() => auth.permissions.includes('finance.journal.post'));
const canManageMappings = computed(() => auth.permissions.includes('finance.entity.manage'));
const selectedEntity = computed(() => entities.value.find((entity) => entity.id === selectedEntityId.value) ?? null);
const visibleMappings = computed(() => mappings.value.filter((mapping) => mapping.legal_entity_id === selectedEntityId.value));

const debitUnits = computed(() => sumMoney(draftLines.value.map((line) => line.debit.trim() || '0')));
const creditUnits = computed(() => sumMoney(draftLines.value.map((line) => line.credit.trim() || '0')));
const totalsBalanced = computed(() => debitUnits.value !== null && creditUnits.value !== null && debitUnits.value > 0n && debitUnits.value === creditUnits.value);
const validDraftLines = computed(() => draftLines.value.length >= 2 && draftLines.value.every((line) => {
  const account = accounts.value.find((item) => item.id === line.accountId);
  return account?.status === 'active'
    && account.is_posting_allowed
    && isSingleSidedPositive(line.debit.trim() || '0', line.credit.trim() || '0');
}));
const requiredDimensionsHaveValues = computed(() => journalDimensions.value
  .filter((dimension) => dimension.is_required_for_post)
  .every((dimension) => (journalDimensionValues.value[dimension.id] ?? []).length > 0));
const requiredDimensionsAssigned = computed(() => journalDimensions.value
  .filter((dimension) => dimension.is_required_for_post)
  .every((dimension) => draftLines.value.every((line) => line.dimensionValues[dimension.id] !== null && line.dimensionValues[dimension.id] !== undefined)));
const canCreateDraft = computed(() => canCreateJournals.value
  && (!canViewDimensions.value || (!loadingJournalDimensions.value && !journalDimensionError.value && requiredDimensionsHaveValues.value && requiredDimensionsAssigned.value))
  && selectedEntity.value?.base_currency === 'ETB'
  && journalNumber.value.trim().length > 0
  && /^\d{4}-\d{2}-\d{2}$/.test(effectiveDateEc.value)
  && journalDescription.value.trim().length > 0
  && validDraftLines.value
  && totalsBalanced.value
  && !saving.value);

function localGregorianDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function permissionMessage(): string {
  return labels.value.permissionNotice;
}

function displayJournalStatus(status: string): string {
  if (status === 'draft') return labels.value.draft;
  if (status === 'posted') return labels.value.posted;
  if (status === 'cancelled') return labels.value.cancelled;
  if (status === 'reversed') return labels.value.reversed;
  return status;
}

function displaySourceType(type: FinanceSourceType): string {
  const map: Record<FinanceSourceType, string> = {
    shareholder: labels.value.sourceShareholder,
    wallet: labels.value.sourceWallet,
    loan: labels.value.sourceLoan,
    governance_penalty_settlement: labels.value.sourceGovernanceSettlement,
  };
  return map[type];
}

function displayStatus(status: FinanceMappingStatus | string): string {
  if (status === 'pending') return labels.value.pending;
  if (status === 'approved') return labels.value.approved;
  if (status === 'revoked') return labels.value.revoked;
  return status;
}

function failureMessage(cause: unknown): string {
  return cause instanceof Error && cause.message ? cause.message : labels.value.requestFailed;
}

async function loadJournalDimensions(entityId: number): Promise<void> {
  const sequence = ++journalDimensionLoadSequence;
  if (!canViewDimensions.value) {
    journalDimensions.value = [];
    journalDimensionValues.value = {};
    journalDimensionError.value = '';
    loadingJournalDimensions.value = false;
    return;
  }

  loadingJournalDimensions.value = true;
  journalDimensionError.value = '';
  try {
    const result = await listFinanceDimensions(entityId, 100);
    const activeDimensions = result.data.filter((dimension) => dimension.status === 'active');
    const valueEntries = await Promise.all(activeDimensions.map(async (dimension) => {
      const page = await listFinanceDimensionValues(entityId, dimension.id, 100);
      return [dimension.id, page.data.filter((value) => value.status === 'active')] as const;
    }));
    if (sequence !== journalDimensionLoadSequence || selectedEntityId.value !== entityId) return;

    const valuesByDimension: Record<number, readonly FinanceDimensionValue[]> = Object.fromEntries(valueEntries);
    journalDimensions.value = activeDimensions;
    journalDimensionValues.value = valuesByDimension;
    draftLines.value = draftLines.value.map((line) => {
      const dimensionValues: Record<number, number | null> = {};
      for (const dimension of activeDimensions) {
        const currentValueId = line.dimensionValues[dimension.id] ?? null;
        const availableIds = (valuesByDimension[dimension.id] ?? []).map((value) => value.id);
        dimensionValues[dimension.id] = currentValueId !== null && availableIds.includes(currentValueId)
          ? currentValueId
          : null;
      }
      return { ...line, dimensionValues };
    });
  } catch (cause) {
    if (sequence !== journalDimensionLoadSequence || selectedEntityId.value !== entityId) return;
    journalDimensions.value = [];
    journalDimensionValues.value = {};
    journalDimensionError.value = failureMessage(cause);
  } finally {
    if (sequence === journalDimensionLoadSequence) loadingJournalDimensions.value = false;
  }
}

async function loadEntities(): Promise<void> {
  loadingEntities.value = true;
  error.value = '';
  try {
    const result = await listFinanceEntities();
    entities.value = result.data;
    selectedEntityId.value = result.data[0]?.id ?? null;
    if (selectedEntityId.value !== null) {
      await Promise.all([loadWorkspace(), loadJournalDimensions(selectedEntityId.value)]);
    }
  } catch (cause) {
    error.value = failureMessage(cause);
  } finally {
    loadingEntities.value = false;
  }
}

async function loadWorkspace(): Promise<void> {
  if (selectedEntityId.value === null) return;
  loading.value = true;
  error.value = '';
  sectionErrors.value = [];
  const entityId = selectedEntityId.value;
  const sequence = ++workspaceLoadSequence;
  accounts.value = [];
  periods.value = [];
  journals.value = [];
  mappings.value = [];
  trialBalance.value = null;

  const tasks = await Promise.allSettled([
    canViewAccounts.value ? listFinanceAccounts(entityId) : Promise.resolve(null),
    canViewPeriods.value ? listFinancePeriods(entityId) : Promise.resolve(null),
    canViewJournals.value ? listFinanceJournals(entityId) : Promise.resolve(null),
    canViewReports.value ? getFinanceTrialBalance(entityId, reportDate.value) : Promise.resolve(null),
    listFinanceSourceMappings(),
  ]);

  if (sequence !== workspaceLoadSequence || entityId !== selectedEntityId.value) return;
  const [accountResult, periodResult, journalResult, reportResult, mappingResult] = tasks;
  if (accountResult.status === 'fulfilled') accounts.value = accountResult.value?.data ?? [];
  else { accounts.value = []; sectionErrors.value.push(labels.value.accounts); }
  if (periodResult.status === 'fulfilled') periods.value = periodResult.value?.data ?? [];
  else { periods.value = []; sectionErrors.value.push(labels.value.periods); }
  if (journalResult.status === 'fulfilled') journals.value = journalResult.value?.data ?? [];
  else { journals.value = []; sectionErrors.value.push(labels.value.journals); }
  if (reportResult.status === 'fulfilled') trialBalance.value = reportResult.value;
  else { trialBalance.value = null; sectionErrors.value.push(labels.value.trialBalance); }
  if (mappingResult.status === 'fulfilled') mappings.value = mappingResult.value.data;
  else { mappings.value = []; sectionErrors.value.push(labels.value.sourceMappings); }
  loading.value = false;
}

watch(reportDate, () => {
  if (selectedEntityId.value !== null && canViewReports.value) void loadTrialBalance();
});

watch(selectedEntityId, (next, previous) => {
  if (next !== null && previous !== null && next !== previous) {
    void loadWorkspace();
    void loadJournalDimensions(next);
  }
});

async function loadTrialBalance(): Promise<void> {
  if (selectedEntityId.value === null || !canViewReports.value) return;
  const entityId = selectedEntityId.value;
  const asOf = reportDate.value;
  trialBalance.value = null;
  try {
    const result = await getFinanceTrialBalance(entityId, asOf);
    if (selectedEntityId.value === entityId && reportDate.value === asOf) trialBalance.value = result;
  } catch (cause) {
    if (selectedEntityId.value === entityId && reportDate.value === asOf) {
      trialBalance.value = null;
      error.value = failureMessage(cause);
    }
  }
}

function addDraftLine(): void {
  if (draftLines.value.length < 200) {
    draftLines.value.push({ key: nextLineKey++, accountId: null, debit: '', credit: '', dimensionValues: {} });
  }
}

function removeDraftLine(key: number): void {
  if (draftLines.value.length > 2) draftLines.value = draftLines.value.filter((line) => line.key !== key);
}

function resetDraft(): void {
  journalNumber.value = '';
  effectiveDateEc.value = '';
  journalDescription.value = '';
  draftLines.value = [
    { key: nextLineKey++, accountId: null, debit: '', credit: '', dimensionValues: {} },
    { key: nextLineKey++, accountId: null, debit: '', credit: '', dimensionValues: {} },
  ];
}

async function createDraft(): Promise<void> {
  if (!canCreateDraft.value || selectedEntityId.value === null) return;
  saving.value = true;
  error.value = '';
  notice.value = '';
  try {
    await createFinanceJournalDraft({
      legal_entity_id: selectedEntityId.value,
      journal_number: journalNumber.value.trim(),
      effective_date_ec: effectiveDateEc.value,
      currency: 'ETB',
      description: journalDescription.value.trim(),
      idempotency_key: crypto.randomUUID(),
      lines: draftLines.value.map((line) => ({
        account_id: line.accountId as number,
        debit_amount: line.debit.trim() || '0',
        credit_amount: line.credit.trim() || '0',
        dimensions: journalDimensions.value.flatMap((dimension) => {
          const dimensionValueId = line.dimensionValues[dimension.id];
          return dimensionValueId ? [{ dimension_id: dimension.id, dimension_value_id: dimensionValueId }] : [];
        }),
      })),
    });
    notice.value = labels.value.saved;
    resetDraft();
    await loadWorkspace();
  } catch (cause) {
    error.value = failureMessage(cause);
  } finally {
    saving.value = false;
  }
}

async function postDraft(journal: FinanceJournal): Promise<void> {
  if (!canPostJournals.value || journal.status !== 'draft' || postingId.value !== null) return;
  if (!window.confirm(labels.value.confirmPost)) return;
  postingId.value = journal.id;
  error.value = '';
  notice.value = '';
  try {
    await postFinanceJournal(journal.id);
    notice.value = labels.value.saved;
    await loadWorkspace();
  } catch (cause) {
    error.value = failureMessage(cause);
  } finally {
    postingId.value = null;
  }
}

async function submitMapping(): Promise<void> {
  if (!canManageMappings.value || selectedEntityId.value === null || !sourceId.value.trim() || mappingReason.value.trim().length < 5) return;
  mappingBusyId.value = -1;
  error.value = '';
  try {
    await requestFinanceSourceMapping({
      source_type: sourceType.value,
      source_id: sourceId.value.trim(),
      legal_entity_id: selectedEntityId.value,
      reason: mappingReason.value.trim(),
    });
    sourceId.value = '';
    mappingReason.value = '';
    notice.value = labels.value.saved;
    await loadWorkspace();
  } catch (cause) {
    error.value = failureMessage(cause);
  } finally {
    mappingBusyId.value = null;
  }
}

async function changeMapping(mapping: FinanceSourceMapping, action: 'approve' | 'revoke'): Promise<void> {
  if (!canManageMappings.value || actionReason.value.trim().length < 5 || mappingBusyId.value !== null) return;
  mappingBusyId.value = mapping.id;
  error.value = '';
  try {
    if (action === 'approve') await approveFinanceSourceMapping(mapping.id, actionReason.value.trim());
    else await revokeFinanceSourceMapping(mapping.id, actionReason.value.trim());
    actionReason.value = '';
    notice.value = labels.value.saved;
    await loadWorkspace();
  } catch (cause) {
    error.value = failureMessage(cause);
  } finally {
    mappingBusyId.value = null;
  }
}

function handleDimensionsRefreshed(): void {
  if (selectedEntityId.value !== null) void loadJournalDimensions(selectedEntityId.value);
}

onMounted(loadEntities);
</script>

<template>
  <main class="finance-workspace" data-testid="finance-workspace">
    <header class="finance-workspace__header">
      <div>
        <h1>{{ labels.pageTitle }}</h1>
        <p>{{ labels.pageDescription }}</p>
      </div>
      <button type="button" class="finance-workspace__secondary" :disabled="loading || selectedEntityId === null" @click="loadWorkspace">
        {{ labels.refresh }}
      </button>
    </header>

    <section class="finance-workspace__filters" aria-label="Finance filters">
      <label>
        <span>{{ labels.entity }}</span>
        <select v-model.number="selectedEntityId" :disabled="loadingEntities || entities.length === 0">
          <option v-for="entity in entities" :key="entity.id" :value="entity.id">{{ entity.code }} — {{ locale.locale === 'en' ? entity.name_en : (entity.name_am || entity.name_en) }}</option>
        </select>
      </label>
      <label v-if="canViewReports">
        <span>{{ labels.asOf }}</span>
        <input v-model="reportDate" type="date">
      </label>
    </section>

    <p v-if="loadingEntities || loading" role="status">{{ labels.loading }}</p>
    <p v-if="entities.length === 0 && !loadingEntities" class="finance-workspace__notice">{{ labels.noEntities }}</p>
    <p v-if="error" role="alert" class="finance-workspace__error">{{ error }}</p>
    <p v-if="notice" role="status" class="finance-workspace__notice">{{ notice }}</p>
    <p v-if="sectionErrors.length" class="finance-workspace__notice" role="status">{{ labels.permissionNotice }} {{ sectionErrors.join(', ') }}</p>
    <p v-if="journalDimensionError" class="finance-workspace__error" role="alert">{{ journalDimensionError }}</p>
    <p v-else-if="canViewDimensions && journalDimensions.some((dimension) => dimension.is_required_for_post) && !requiredDimensionsAssigned" class="finance-workspace__notice" role="status">Assign every required dimension value to each journal line before creating the draft.</p>

    <template v-if="selectedEntity">
      <p v-if="selectedEntity.base_currency !== 'ETB'" class="finance-workspace__notice">{{ labels.currencyNotice }} ({{ selectedEntity.base_currency }})</p>

      <section v-if="canViewReports" class="finance-workspace__panel" aria-labelledby="finance-trial-balance-title">
        <div class="finance-workspace__panel-heading">
          <h2 id="finance-trial-balance-title">{{ labels.trialBalance }}</h2>
          <span :class="trialBalance?.summary.is_balanced ? 'finance-workspace__good' : 'finance-workspace__warning'">
            {{ trialBalance ? (trialBalance.summary.is_balanced ? labels.balanced : labels.unbalanced) : '—' }}
          </span>
        </div>
        <p v-if="trialBalance" class="finance-workspace__muted">E.C. {{ trialBalance.as_of_ec }} · G.C. {{ trialBalance.as_of }} · {{ trialBalance.currency }}</p>
        <div v-if="trialBalance" class="finance-workspace__totals">
          <div><span>{{ labels.totalDebits }}</span><strong>{{ trialBalance.summary.total_debits }} {{ trialBalance.currency }}</strong></div>
          <div><span>{{ labels.totalCredits }}</span><strong>{{ trialBalance.summary.total_credits }} {{ trialBalance.currency }}</strong></div>
          <div><span>{{ labels.difference }}</span><strong>{{ trialBalance.summary.difference }} {{ trialBalance.currency }}</strong></div>
        </div>
        <div v-if="trialBalance" class="finance-workspace__table-wrap" tabindex="0" role="group" :aria-label="labels.trialBalance">
          <table>
            <thead><tr><th scope="col">{{ labels.account }}</th><th scope="col">{{ labels.debit }}</th><th scope="col">{{ labels.credit }}</th><th scope="col">{{ labels.netDebit }}</th><th scope="col">{{ labels.netCredit }}</th></tr></thead>
            <tbody>
              <tr v-for="account in trialBalance.accounts" :key="account.id">
                <th scope="row">{{ account.code }} — {{ locale.locale === 'en' ? account.name_en : (account.name_am || account.name_en) }}</th>
                <td>{{ account.debit_total }}</td><td>{{ account.credit_total }}</td><td>{{ account.net_debit }}</td><td>{{ account.net_credit }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-if="trialBalance && trialBalance.accounts.length === 0" class="finance-workspace__notice">{{ labels.noRows }}</p>
      </section>

      <section v-if="canViewAccounts" class="finance-workspace__panel" aria-labelledby="finance-accounts-title">
        <h2 id="finance-accounts-title">{{ labels.accounts }}</h2>
        <div class="finance-workspace__table-wrap" tabindex="0" role="group" :aria-label="labels.accounts">
          <table><thead><tr><th scope="col">{{ labels.code }}</th><th scope="col">{{ labels.name }}</th><th scope="col">{{ labels.type }}</th><th scope="col">{{ labels.status }}</th></tr></thead>
            <tbody><tr v-for="account in accounts" :key="account.id"><td>{{ account.code }}</td><th scope="row">{{ locale.locale === 'en' ? account.name_en : (account.name_am || account.name_en) }}</th><td>{{ account.account_type }}</td><td>{{ account.status }}</td></tr></tbody>
          </table>
        </div>
        <p v-if="accounts.length === 0" class="finance-workspace__notice">{{ labels.noRows }}</p>
      </section>

      <section v-if="canViewPeriods" class="finance-workspace__panel" aria-labelledby="finance-periods-title">
        <h2 id="finance-periods-title">{{ labels.periods }}</h2>
        <div class="finance-workspace__table-wrap" tabindex="0" role="group" :aria-label="labels.periods">
          <table><thead><tr><th scope="col">{{ labels.code }}</th><th scope="col">{{ labels.startDate }}</th><th scope="col">{{ labels.endDate }}</th><th scope="col">{{ labels.status }}</th></tr></thead>
            <tbody><tr v-for="period in periods" :key="period.id"><th scope="row">{{ period.code }}</th><td>{{ period.starts_on }}</td><td>{{ period.ends_on }}</td><td>{{ period.status }}</td></tr></tbody>
          </table>
        </div>
        <p v-if="periods.length === 0" class="finance-workspace__notice">{{ labels.noRows }}</p>
      </section>

      <section v-if="canCreateJournals || canViewJournals" class="finance-workspace__panel" aria-labelledby="finance-journals-title">
        <h2 id="finance-journals-title">{{ labels.journals }}</h2>
        <p>{{ labels.draftOnlyNotice }}</p>
        <form v-if="canCreateJournals" class="finance-workspace__draft" @submit.prevent="createDraft">
          <label><span>{{ labels.journalNumber }}</span><input v-model.trim="journalNumber" maxlength="64" required></label>
          <label><span>{{ labels.effectiveDateEc }}</span><input v-model="effectiveDateEc" inputmode="numeric" pattern="[0-9]{4}-[0-9]{2}-[0-9]{2}" placeholder="YYYY-MM-DD" required></label>
          <label class="finance-workspace__wide"><span>{{ labels.description }}</span><textarea v-model.trim="journalDescription" maxlength="500" rows="2" required /></label>
          <div v-for="line in draftLines" :key="line.key" class="finance-workspace__line">
            <label><span>{{ labels.account }}</span><select v-model.number="line.accountId" required><option :value="null" disabled>—</option><option v-for="account in accounts.filter((item) => item.status === 'active' && item.is_posting_allowed)" :key="account.id" :value="account.id">{{ account.code }} — {{ account.name_en }}</option></select></label>
            <label><span>{{ labels.debit }}</span><input v-model="line.debit" inputmode="decimal" placeholder="0.0000" pattern="[0-9]{1,16}(\.[0-9]{1,4})?"></label>
            <label><span>{{ labels.credit }}</span><input v-model="line.credit" inputmode="decimal" placeholder="0.0000" pattern="[0-9]{1,16}(\.[0-9]{1,4})?"></label>
            <button type="button" class="finance-workspace__secondary" :disabled="draftLines.length <= 2" @click="removeDraftLine(line.key)">{{ labels.removeLine }}</button>
            <div v-if="journalDimensions.length" class="finance-workspace__line-dimensions">
              <label v-for="dimension in journalDimensions" :key="dimension.id">
                <span>{{ dimension.name_am || dimension.name_en }} · {{ dimension.code }}{{ dimension.is_required_for_post ? ' · Required' : ' · Optional' }}</span>
                <select v-model.number="line.dimensionValues[dimension.id]" :data-testid="`finance-line-dimension-${dimension.code}`" :required="dimension.is_required_for_post" :disabled="(journalDimensionValues[dimension.id] ?? []).length === 0">
                  <option :value="null">—</option>
                  <option v-for="value in journalDimensionValues[dimension.id] ?? []" :key="value.id" :value="value.id">{{ value.code }} — {{ value.name_en }}</option>
                </select>
              </label>
            </div>
          </div>
          <div class="finance-workspace__draft-footer">
            <button type="button" class="finance-workspace__secondary" :disabled="draftLines.length >= 200" @click="addDraftLine">{{ labels.addLine }}</button>
            <p aria-live="polite">{{ labels.totalDebits }}: {{ formatMoneyUnits(debitUnits ?? 0n) }} ETB · {{ labels.totalCredits }}: {{ formatMoneyUnits(creditUnits ?? 0n) }} ETB</p>
            <button type="submit" :disabled="!canCreateDraft">{{ saving ? labels.loading : labels.createDraft }}</button>
          </div>
        </form>
        <p v-else class="finance-workspace__notice">{{ permissionMessage() }}</p>
        <div v-if="canViewJournals" class="finance-workspace__table-wrap" tabindex="0" role="group" :aria-label="labels.journals">
          <table><thead><tr><th scope="col">{{ labels.journalNumber }}</th><th scope="col">{{ labels.startDate }}</th><th scope="col">{{ labels.status }}</th><th scope="col">{{ labels.action }}</th></tr></thead>
            <tbody>
              <tr v-for="journal in journals" :key="journal.id">
                <th scope="row">{{ journal.journal_number }}</th><td>{{ journal.effective_date }}</td><td>{{ displayJournalStatus(journal.status) }}</td>
                <td><button v-if="journal.status === 'draft' && canPostJournals" type="button" :disabled="postingId !== null" @click="postDraft(journal)">{{ postingId === journal.id ? labels.loading : labels.post }}</button><span v-else>—</span></td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-if="canViewJournals && journals.length === 0" class="finance-workspace__notice">{{ labels.noRows }}</p>
      </section>

      <section class="finance-workspace__panel" aria-labelledby="finance-source-mappings-title">
        <h2 id="finance-source-mappings-title">{{ labels.sourceMappings }}</h2>
        <form v-if="canManageMappings" class="finance-workspace__draft" @submit.prevent="submitMapping">
          <label><span>{{ labels.sourceType }}</span><select v-model="sourceType"><option value="shareholder">{{ labels.sourceShareholder }}</option><option value="wallet">{{ labels.sourceWallet }}</option><option value="loan">{{ labels.sourceLoan }}</option><option value="governance_penalty_settlement">{{ labels.sourceGovernanceSettlement }}</option></select></label>
          <label><span>{{ labels.sourceId }}</span><input v-model.trim="sourceId" required maxlength="128"></label>
          <label class="finance-workspace__wide"><span>{{ labels.mappingReason }}</span><textarea v-model.trim="mappingReason" minlength="5" maxlength="2000" rows="2" required /></label>
          <button type="submit" :disabled="mappingBusyId !== null || !sourceId.trim() || mappingReason.trim().length < 5">{{ labels.requestMapping }}</button>
        </form>
        <div v-if="canManageMappings && visibleMappings.length" class="finance-workspace__draft">
          <label><span>{{ labels.actionReason }}</span><input v-model.trim="actionReason" minlength="5" maxlength="2000"></label>
        </div>
        <p v-if="!canManageMappings" class="finance-workspace__notice">{{ permissionMessage() }}</p>
        <div class="finance-workspace__table-wrap" tabindex="0" role="group" :aria-label="labels.sourceMappings">
          <table><thead><tr><th scope="col">{{ labels.sourceType }}</th><th scope="col">{{ labels.sourceId }}</th><th scope="col">{{ labels.status }}</th><th scope="col">Action</th></tr></thead>
            <tbody>
              <tr v-for="mapping in visibleMappings" :key="mapping.id">
                <td>{{ displaySourceType(mapping.source_type) }}</td><th scope="row">{{ mapping.source_id }}</th><td>{{ displayStatus(mapping.status) }}</td>
                <td>
                  <button v-if="canManageMappings && mapping.status === 'pending'" type="button" :disabled="mappingBusyId !== null || actionReason.trim().length < 5" @click="changeMapping(mapping, 'approve')">{{ labels.approve }}</button>
                  <button v-else-if="canManageMappings && mapping.status === 'approved'" type="button" class="finance-workspace__secondary" :disabled="mappingBusyId !== null || actionReason.trim().length < 5" @click="changeMapping(mapping, 'revoke')">{{ labels.revoke }}</button>
                  <span v-else>—</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-if="visibleMappings.length === 0" class="finance-workspace__notice">{{ labels.noRows }}</p>
      </section>
    </template>
    <FinanceDocumentsDimensionsPanel v-if="selectedEntityId !== null" :legal-entity-id="selectedEntityId" @dimensions-refreshed="handleDimensionsRefreshed" />
  </main>
</template>

<style scoped>
.finance-workspace { display: grid; width: 100%; max-width: 100%; min-width: 0; box-sizing: border-box; gap: var(--arna-space-5, 20px); min-width: 0; }
.finance-workspace__header > div { min-width: 0; flex: 1; }
.finance-workspace__filters > label, .finance-workspace__line > * { min-width: 0; }
.finance-workspace__header, .finance-workspace__panel-heading, .finance-workspace__draft-footer { display: flex; align-items: center; justify-content: space-between; gap: var(--arna-space-3, 12px); flex-wrap: wrap; }
.finance-workspace__header h1, .finance-workspace__panel h2 { margin: 0; color: var(--arna-color-text-primary, #141009); }
.finance-workspace__header p, .finance-workspace__panel p { color: var(--arna-color-text-secondary, #514a3e); }
.finance-workspace__filters, .finance-workspace__draft, .finance-workspace__totals { display: grid; min-width: 0; width: 100%; grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr)); gap: var(--arna-space-3, 12px); }
.finance-workspace__filters label, .finance-workspace__draft label { display: grid; width: 100%; box-sizing: border-box; gap: var(--arna-space-2, 8px); min-width: 0; }
.finance-workspace input, .finance-workspace select, .finance-workspace textarea { max-width: 100%; min-width: 0; box-sizing: border-box; }
.finance-workspace__filters input, .finance-workspace__filters select, .finance-workspace__draft input, .finance-workspace__draft select, .finance-workspace__draft textarea { width: 100%; min-width: 0; min-height: 44px; padding: var(--arna-space-3, 12px); border: 1px solid var(--arna-color-border-strong, #b9b1a2); border-radius: var(--arna-radius-md, 8px); background: var(--arna-color-surface-page, #fff); color: var(--arna-color-text-primary, #141009); font: inherit; }
.finance-workspace__panel { display: grid; gap: var(--arna-space-3, 12px); min-width: 0; padding: var(--arna-space-4, 16px); border: 1px solid var(--arna-color-border-subtle, #e5e0d2); border-radius: var(--arna-radius-lg, 12px); background: var(--arna-color-surface-raised, #fff); }
.finance-workspace__table-wrap { width: 100%; overflow-x: auto; }
.finance-workspace__table-wrap:focus-visible { outline: 2px solid var(--arna-color-border-brand, #2446a8); outline-offset: 2px; }
.finance-workspace table { width: 100%; border-collapse: collapse; text-align: start; }
.finance-workspace th, .finance-workspace td { padding: var(--arna-space-2, 8px); border-bottom: 1px solid var(--arna-color-border-subtle, #e5e0d2); text-align: start; white-space: nowrap; }
.finance-workspace__totals > div { display: grid; gap: 4px; padding: var(--arna-space-3, 12px); background: var(--arna-color-surface-subtle, #f8f6f0); border-radius: var(--arna-radius-md, 8px); }
.finance-workspace__muted { color: var(--arna-color-text-secondary, #514a3e); }
.finance-workspace__good { color: var(--arna-color-state-success, #18794e); }
.finance-workspace__warning, .finance-workspace__error { color: var(--arna-color-state-danger, #b42318); }
.finance-workspace__notice { padding: var(--arna-space-3, 12px); border-radius: var(--arna-radius-md, 8px); background: var(--arna-color-surface-subtle, #f8f6f0); }
.finance-workspace__wide { grid-column: 1 / -1; }
.finance-workspace__line { display: grid; grid-template-columns: minmax(180px, 2fr) repeat(2, minmax(110px, 1fr)) auto; gap: var(--arna-space-2, 8px); align-items: end; }
.finance-workspace__line-dimensions { display: grid; grid-column: 1 / -1; grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr)); gap: var(--arna-space-2, 8px); min-width: 0; }
.finance-workspace__line-dimensions label { display: grid; gap: var(--arna-space-1, 4px); min-width: 0; }
.finance-workspace__line-dimensions span { color: var(--arna-color-text-secondary, #514a3e); font-size: .9rem; }
.finance-workspace button { min-height: 44px; padding: var(--arna-space-2, 8px) var(--arna-space-3, 12px); border: 1px solid var(--arna-color-border-brand, #2446a8); border-radius: var(--arna-radius-md, 8px); background: var(--arna-color-action-primary, #2446a8); color: var(--arna-color-text-on-brand, #fff); font: inherit; cursor: pointer; }
.finance-workspace button:disabled { opacity: .55; cursor: not-allowed; }
.finance-workspace button.finance-workspace__secondary { background: var(--arna-color-surface-subtle, #f8f6f0); color: var(--arna-color-text-primary, #141009); border-color: var(--arna-color-border-strong, #b9b1a2); }
@media (max-width: 720px) {
  .finance-workspace__line { grid-template-columns: 1fr 1fr; }
  .finance-workspace__line label:first-child { grid-column: 1 / -1; }
  .finance-workspace__panel { padding: var(--arna-space-3, 12px); }
}
</style>
