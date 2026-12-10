<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { useLocaleStore } from '@/stores/locale';
import PageTitle from '@/layouts/AppShell/PageTitle';
import PageHeader from '@/components/patterns/PageHeader';
import LoadingState from '@/components/composites/LoadingState';
import ErrorState from '@/components/composites/ErrorState';
import EmptyState from '@/components/composites/EmptyState';
import {
  createElectionSourceSnapshot,
  getElectionSourceSnapshot,
  listElectionSourceSnapshots,
  reconcileElectionSourceSnapshot,
} from '@/features/governance/electionSourceSnapshotsApi';
import type {
  GovernanceElectionSourceSnapshot,
  GovernanceElectionSourceSnapshotDetail,
} from '@/features/governance/electionSourceSnapshotsApi';
import { electionSourceSnapshotLabels } from '@/features/governance/electionLabels';

type ViewState = 'loading' | 'error' | 'empty' | 'ready';

const route = useRoute();
const auth = useAuthStore();
const locale = useLocaleStore();
const labels = computed(() => electionSourceSnapshotLabels[locale.locale]);
const appName: string = import.meta.env.VITE_APP_NAME;
const electionId = computed(() => Number(route.params.electionId));
const snapshots = ref<readonly GovernanceElectionSourceSnapshot[]>([]);
const state = ref<ViewState>('loading');
const loadError = ref<string | null>(null);
const actionMessage = ref<string | null>(null);
const actionError = ref<string | null>(null);
const recordDateTime = ref('');
const reasons = reactive<Record<number, string>>({});
const snapshotDetails = reactive<Record<number, GovernanceElectionSourceSnapshotDetail | null>>({});
const detailBusy = ref<number | null>(null);
const busyAction = ref<string | null>(null);
const canPrepare = computed(() => auth.hasPermission('governance.election.register.prepare'));
const canReconcile = computed(() => auth.hasPermission('governance.election.register.reconcile'));

function shortDigest(value: string): string {
  return value.length > 18 ? `${value.slice(0, 18)}…` : value;
}

async function load(): Promise<void> {
  if (!Number.isSafeInteger(electionId.value) || electionId.value < 1) {
    state.value = 'error';
    loadError.value = labels.value.invalidElectionIdentifier;
    return;
  }

  state.value = 'loading';
  loadError.value = null;
  try {
    snapshots.value = await listElectionSourceSnapshots(electionId.value);
    state.value = snapshots.value.length === 0 ? 'empty' : 'ready';
  } catch (error) {
    loadError.value = labels.value.loadError;
    state.value = 'error';
  }
}

async function capture(): Promise<void> {
  actionError.value = null;
  actionMessage.value = null;
  if (recordDateTime.value.trim() === '') {
    actionError.value = labels.value.recordDateHint;
    return;
  }
  busyAction.value = 'capture';
  try {
    const created = await createElectionSourceSnapshot(electionId.value, recordDateTime.value.trim());
    actionMessage.value = labels.value.captureSuccess.replace('{version}', String(created.version));
    recordDateTime.value = '';
    await load();
  } catch (error) {
    actionError.value = error instanceof Error ? error.message : labels.value.loadError;
  } finally {
    busyAction.value = null;
  }
}

function holderNumberFor(snapshotId: number, shareholderId: number): string {
  const holder = snapshotDetails[snapshotId]?.holders.find((item) => item.shareholder_id === shareholderId);
  return holder?.shareholder_number ?? String(shareholderId);
}

async function toggleDetail(snapshotId: number): Promise<void> {
  if (snapshotDetails[snapshotId]) {
    snapshotDetails[snapshotId] = null;
    return;
  }

  detailBusy.value = snapshotId;
  actionError.value = null;
  try {
    snapshotDetails[snapshotId] = await getElectionSourceSnapshot(electionId.value, snapshotId);
  } catch (error) {
    actionError.value = error instanceof Error ? error.message : labels.value.loadError;
  } finally {
    detailBusy.value = null;
  }
}

async function reconcile(snapshot: GovernanceElectionSourceSnapshot): Promise<void> {
  actionError.value = null;
  actionMessage.value = null;
  const reason = (reasons[snapshot.id] ?? '').trim();
  if (reason.length < 10) {
    actionError.value = labels.value.reconcileReasonHint;
    return;
  }

  busyAction.value = `reconcile-${snapshot.id}`;
  try {
    const result = await reconcileElectionSourceSnapshot(electionId.value, snapshot.id, reason);
    actionMessage.value = labels.value.actionSuccess;
    reasons[snapshot.id] = '';
    await load();
  } catch (error) {
    actionError.value = error instanceof Error ? error.message : labels.value.loadError;
  } finally {
    busyAction.value = null;
  }
}

onMounted(() => {
  void load();
});
</script>

<template>
  <PageTitle :title="labels.pageTitle" :suffix="appName" />
  <main class="election-source" data-testid="election-source-snapshot-view">
    <div class="election-source__back">
      <RouterLink to="/governance/elections">{{ labels.back }}</RouterLink>
    </div>
    <PageHeader :title="labels.pageTitle" :description="labels.description" />

    <section class="election-source__warning" role="note" aria-labelledby="election-source-warning-title">
      <h2 id="election-source-warning-title">{{ labels.warningTitle }}</h2>
      <p>{{ labels.warning }}</p>
    </section>

    <section v-if="canPrepare" class="election-source__capture" aria-labelledby="election-source-capture-title">
      <h2 id="election-source-capture-title">{{ labels.capture }}</h2>
      <label for="election-source-record-date">{{ labels.recordDate }}</label>
      <input
        id="election-source-record-date"
        v-model="recordDateTime"
        type="text"
        inputmode="text"
        autocomplete="off"
        :placeholder="labels.recordDatePlaceholder"
        aria-describedby="election-source-record-date-hint"
        :disabled="busyAction !== null"
      />
      <p id="election-source-record-date-hint">{{ labels.recordDateHint }}</p>
      <button
        type="button"
        class="election-source__primary"
        :disabled="busyAction !== null || recordDateTime.trim() === ''"
        @click="capture"
      >
        {{ busyAction === 'capture' ? labels.loading : labels.capture }}
      </button>
    </section>

    <p v-if="actionMessage" class="election-source__success" role="status" aria-live="polite">{{ actionMessage }}</p>
    <p v-if="actionError" class="election-source__error" role="alert">{{ actionError }}</p>

    <section class="election-source__list" aria-labelledby="election-source-list-title">
      <div class="election-source__list-heading">
        <h2 id="election-source-list-title">{{ labels.snapshots }}</h2>
        <button type="button" class="election-source__refresh" :disabled="state === 'loading'" @click="load">
          {{ labels.retry }}
        </button>
      </div>

      <LoadingState v-if="state === 'loading'" :label="labels.loading" />
      <ErrorState
        v-else-if="state === 'error'"
        :title="loadError ?? labels.loadError"
        :action-label="labels.retry"
        @action="load"
      />
      <EmptyState
        v-else-if="state === 'empty'"
        :title="labels.emptyTitle"
        :description="labels.emptyDescription"
      />

      <div v-else class="election-source__cards">
        <article v-for="snapshot in snapshots" :key="snapshot.id" class="election-source__card">
          <header class="election-source__card-header">
            <h3>{{ labels.version }} {{ snapshot.version }}</h3>
            <span class="election-source__blocked">{{ labels.electorateBlocked }}</span>
          </header>

          <dl class="election-source__facts">
            <div><dt>{{ labels.preparedAt }}</dt><dd>{{ snapshot.prepared_at_utc }}</dd></div>
            <div><dt>{{ labels.recordDateCaptured }}</dt><dd>{{ snapshot.record_date_time_utc }} ({{ snapshot.record_date_timezone }})</dd></div>
            <div><dt>{{ labels.shareholders }}</dt><dd>{{ snapshot.shareholder_count }}</dd></div>
            <div><dt>{{ labels.holdings }}</dt><dd>{{ snapshot.holding_count }}</dd></div>
            <div><dt>{{ labels.entries }}</dt><dd>{{ snapshot.ledger_entry_count }}</dd></div>
            <div><dt>{{ labels.state }}</dt><dd>{{ snapshot.snapshot_state }} / {{ snapshot.electorate_state }}</dd></div>
          </dl>

          <p class="election-source__digest">
            {{ labels.digest }}:
            <code :title="snapshot.source_digest">{{ shortDigest(snapshot.source_digest) }}</code>
          </p>

          <button
            type="button"
            class="election-source__refresh"
            :disabled="detailBusy !== null"
            @click="toggleDetail(snapshot.id)"
          >
            {{ detailBusy === snapshot.id ? labels.loading : (snapshotDetails[snapshot.id] ? labels.hideDetail : labels.viewDetail) }}
          </button>

          <div v-if="snapshotDetails[snapshot.id]" class="election-source__detail" :data-testid="`snapshot-detail-${snapshot.id}`">
            <p>{{ labels.shareholders }}: {{ snapshotDetails[snapshot.id]?.holders.length }} · {{ labels.entries }}: {{ snapshotDetails[snapshot.id]?.source_entries.length }}</p>
            <h4>{{ labels.holder }} / Holder records</h4>
            <ul>
              <li v-for="holder in snapshotDetails[snapshot.id]?.holders ?? []" :key="holder.shareholder_id">
                {{ holder.shareholder_number ?? holder.shareholder_id }} — {{ holder.current_status }} — {{ holder.identity_temporal_state }}
              </li>
            </ul>
            <h4>{{ labels.shareClass }} / Holding records</h4>
            <div class="election-source__table-wrap">
              <table class="election-source__table">
                <thead>
                  <tr>
                    <th scope="col">{{ labels.holder }}</th>
                    <th scope="col">{{ labels.shareClass }}</th>
                    <th scope="col">{{ labels.quantityAtCutoff }}</th>
                    <th scope="col">{{ labels.currentProjection }}</th>
                    <th scope="col">{{ labels.ledgerRows }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="holding in snapshotDetails[snapshot.id]?.holdings ?? []" :key="holding.source_holding_id">
                    <td>{{ holderNumberFor(snapshot.id, holding.shareholder_id) }}</td>
                    <td>{{ holding.share_class_code }}</td>
                    <td>{{ holding.quantity_at_cutoff }}</td>
                    <td>{{ holding.current_projection }}</td>
                    <td>
                      {{ holding.ledger_entry_count }}
                      <code :title="holding.ledger_digest">{{ shortDigest(holding.ledger_digest) }}</code>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p class="election-source__detail-note">{{ labels.englishWarning }}</p>
          </div>

          <div v-if="snapshot.reconciliations?.length" class="election-source__history">
            <h4>የማስታረቂያ ታሪክ / Reconciliation history</h4>
            <ul>
              <li v-for="item in snapshot.reconciliations" :key="item.id">
                {{ item.result === 'matched' ? labels.matched : labels.changed }}
                — {{ item.reconciled_at_utc }}
              </li>
            </ul>
          </div>

          <div v-if="canReconcile" class="election-source__reconcile">
            <label :for="`reconcile-reason-${snapshot.id}`">{{ labels.reconcileReason }}</label>
            <textarea
              :id="`reconcile-reason-${snapshot.id}`"
              v-model="reasons[snapshot.id]"
              rows="2"
              :placeholder="labels.reconcilePlaceholder"
              :disabled="busyAction !== null"
            />
            <button
              type="button"
              class="election-source__secondary"
              :disabled="busyAction !== null || (reasons[snapshot.id] ?? '').trim().length < 10"
              @click="reconcile(snapshot)"
            >
              {{ busyAction === `reconcile-${snapshot.id}` ? labels.loading : labels.reconcile }}
            </button>
          </div>
        </article>
      </div>
    </section>
  </main>
</template>

<style scoped>
.election-source {
  display: flex;
  flex-direction: column;
  gap: var(--arna-space-5);
  width: 100%;
  min-width: 0;
}
.election-source__back a,
.election-source__refresh {
  color: var(--arna-color-text-brand);
  font: inherit;
  text-decoration: none;
}
.election-source__back a:hover {
  text-decoration: underline;
}
.election-source__warning {
  padding: var(--arna-space-4);
  border: 1px solid var(--arna-color-border-warning, var(--arna-color-border-subtle));
  border-radius: var(--arna-radius-lg);
  background: var(--arna-color-surface-subtle);
}
.election-source__warning h2,
.election-source__capture h2,
.election-source__list h2 {
  margin: 0 0 var(--arna-space-2);
  font-size: var(--arna-font-size-heading-6);
}
.election-source__warning p {
  margin: var(--arna-space-2) 0 0;
  color: var(--arna-color-text-secondary);
  line-height: var(--arna-line-height-body);
}
.election-source__capture,
.election-source__card {
  display: flex;
  flex-direction: column;
  gap: var(--arna-space-3);
  padding: var(--arna-space-4);
  border: 1px solid var(--arna-color-border-subtle);
  border-radius: var(--arna-radius-lg);
  background: var(--arna-color-surface-raised);
}
.election-source__capture label,
.election-source__reconcile label {
  font-weight: var(--arna-font-weight-semibold);
}
.election-source__capture input,
.election-source__reconcile textarea {
  width: 100%;
  min-height: 2.75rem;
  padding: 0.65rem 0.75rem;
  border: 1px solid var(--arna-color-border-subtle);
  border-radius: var(--arna-radius-md);
  color: var(--arna-color-text-primary);
  background: var(--arna-color-surface-page);
  font: inherit;
}
.election-source__capture p {
  margin: 0;
  color: var(--arna-color-text-secondary);
  font-size: var(--arna-font-size-body-sm);
}
.election-source__primary,
.election-source__secondary {
  align-self: flex-start;
  min-height: 2.75rem;
  padding: 0.65rem 0.9rem;
  border-radius: var(--arna-radius-md);
  font: inherit;
  font-weight: var(--arna-font-weight-semibold);
  cursor: pointer;
}
.election-source__primary {
  border: 1px solid var(--arna-color-action-primary);
  color: var(--arna-color-text-inverse);
  background: var(--arna-color-action-primary);
}
.election-source__secondary {
  border: 1px solid var(--arna-color-border-subtle);
  color: var(--arna-color-text-primary);
  background: var(--arna-color-surface-page);
}
.election-source__primary:disabled,
.election-source__secondary:disabled,
.election-source__refresh:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.election-source__list {
  display: flex;
  flex-direction: column;
  gap: var(--arna-space-3);
}
.election-source__list-heading,
.election-source__card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--arna-space-3);
  flex-wrap: wrap;
}
.election-source__cards {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--arna-space-3);
}
.election-source__card-header h3 {
  margin: 0;
  font-size: var(--arna-font-size-heading-6);
}
.election-source__blocked {
  padding: 0.2rem 0.55rem;
  border-radius: var(--arna-radius-full);
  color: var(--arna-color-text-secondary);
  background: var(--arna-color-surface-subtle);
  font-size: var(--arna-font-size-body-sm);
}
.election-source__facts {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
  gap: var(--arna-space-3);
  margin: 0;
}
.election-source__facts dt {
  color: var(--arna-color-text-secondary);
  font-size: var(--arna-font-size-body-sm);
}
.election-source__facts dd {
  margin: 0.2rem 0 0;
  color: var(--arna-color-text-primary);
  font-variant-numeric: tabular-nums;
}
.election-source__digest {
  margin: 0;
  overflow-wrap: anywhere;
}
.election-source__detail {
  display: flex;
  flex-direction: column;
  gap: var(--arna-space-2);
  padding-top: var(--arna-space-3);
  border-top: 1px solid var(--arna-color-border-subtle);
}
.election-source__detail h4 {
  margin: var(--arna-space-2) 0 0;
}
.election-source__detail ul {
  margin: 0;
  padding-inline-start: 1.25rem;
}
.election-source__detail-note {
  margin: 0;
  color: var(--arna-color-text-secondary);
  font-size: var(--arna-font-size-body-sm);
}
.election-source__table-wrap {
  overflow-x: auto;
}
.election-source__table {
  width: 100%;
  border-collapse: collapse;
  text-align: start;
}
.election-source__table th,
.election-source__table td {
  padding: var(--arna-space-2);
  border-bottom: 1px solid var(--arna-color-border-subtle);
  vertical-align: top;
}
.election-source__table th {
  color: var(--arna-color-text-secondary);
  font-size: var(--arna-font-size-body-sm);
  font-weight: var(--arna-font-weight-semibold);
}
.election-source__table td code {
  display: block;
  overflow-wrap: anywhere;
}
.election-source__history h4 {
  margin: 0 0 var(--arna-space-2);
}
.election-source__history ul {
  margin: 0;
  padding-inline-start: 1.25rem;
}
.election-source__success {
  color: var(--arna-color-status-success-text);
}
.election-source__error {
  color: var(--arna-color-status-danger-text);
}
.election-source__refresh:focus-visible,
.election-source__primary:focus-visible,
.election-source__secondary:focus-visible,
.election-source__back a:focus-visible {
  outline: var(--arna-focus-ring-width) solid var(--arna-focus-ring-color);
  outline-offset: var(--arna-focus-ring-offset);
}
@media (prefers-reduced-motion: reduce) {
  .election-source {
    scroll-behavior: auto;
  }
}
</style>
