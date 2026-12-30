<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, ref, watch } from 'vue';

import PageHeader from '@/components/patterns/PageHeader';
import Card from '@/components/patterns/Card';
import LoadingState from '@/components/composites/LoadingState';
import { MetricWidget } from '@/components/visual';
import PageTitle from '@/layouts/AppShell/PageTitle';
import { useTenantStore } from '@/stores/tenant';
import { useAuthStore } from '@/stores/auth';
import { formatCalendarDate } from '@/core/dates/calendar';
import { useLocaleStore } from '@/stores/locale';

import { executiveOverviewRequestKey, getExecutiveOverview } from './service';
import type { ExecutiveOverviewResponse } from './api';
import { executiveOverviewEnglishLabels } from './labels';
import type { ExecutiveOverviewLabels } from './labels';

interface Props {
  labels: ExecutiveOverviewLabels;
}

const props = defineProps<Props>();
const appName: string = import.meta.env.VITE_APP_NAME;
const tenant = useTenantStore();
const auth = useAuthStore();
const locale = useLocaleStore();
const labels = computed(() => locale.locale === 'en' ? executiveOverviewEnglishLabels : props.labels);
// Injectable request boundary lets deterministic tests resolve a completed operation
// after AbortSignal cancellation; production defaults to the real API client.
const requestOverview = inject(executiveOverviewRequestKey, getExecutiveOverview);
const isLoading = ref(true);
const loadErrorKind = ref<'forbidden' | 'unavailable' | 'generic' | null>(null);
const overview = ref<ExecutiveOverviewResponse | null>(null);
let activeController: AbortController | null = null;
let requestSequence = 0;

function canViewOverview(): boolean {
  return auth.isAuthenticated
    && auth.hasPermission('dashboard.executive.view')
    && ['ceo', 'president', 'finance_manager'].some((role) => auth.hasRole(role));
}

function clearSensitiveViewState(): void {
  requestSequence += 1;
  activeController?.abort();
  activeController = null;
  overview.value = null;
  loadErrorKind.value = null;
  isLoading.value = false;
}

function formatCount(value: number): string {
  return new Intl.NumberFormat(locale.locale === 'en' ? 'en-ET' : 'am-ET').format(value);
}

function classifyLoadError(error: unknown): 'forbidden' | 'unavailable' | 'generic' {
  if (typeof error !== 'object' || error === null) return 'generic';
  const failure = error as { httpStatus?: unknown; status?: unknown; category?: unknown };
  const status = typeof failure.httpStatus === 'number'
    ? failure.httpStatus
    : typeof failure.status === 'number' ? failure.status : 0;

  if (status === 403) return 'forbidden';
  if (status === 404 || status >= 500 || failure.category === 'network') return 'unavailable';
  return 'generic';
}

async function load(): Promise<void> {
  if (!canViewOverview()) {
    clearSensitiveViewState();
    return;
  }

  activeController?.abort();
  const controller = new AbortController();
  activeController = controller;
  const sequence = ++requestSequence;

  isLoading.value = true;
  loadErrorKind.value = null;
  overview.value = null;

  try {
    const result = await requestOverview({ signal: controller.signal });
    if (sequence === requestSequence) overview.value = result;
  } catch (error) {
    if (sequence === requestSequence && !controller.signal.aborted) {
      overview.value = null;
      loadErrorKind.value = classifyLoadError(error);
    }
  } finally {
    if (sequence === requestSequence) isLoading.value = false;
  }
}

watch(
  () => auth.user,
  (user) => {
    // A refreshed identity/role/permission snapshot is an authorization-context
    // change. Clear sensitive figures immediately and reload only if still eligible.
    clearSensitiveViewState();
    if (user !== null && canViewOverview()) void load();
  },
  { flush: 'sync' },
);

watch(
  () => tenant.effectiveTenantId,
  () => {
    // Remove prior-tenant figures before requesting the newly selected scope.
    clearSensitiveViewState();
    if (canViewOverview()) void load();
  },
);

onMounted(() => {
  void load();
});

onBeforeUnmount(() => {
  requestSequence += 1;
  activeController?.abort();
  activeController = null;
});
</script>

<template>
  <PageTitle :title="labels.pageTitle" :suffix="appName" />

  <main class="executive-overview" data-testid="executive-overview-root">
    <PageHeader :title="labels.pageTitle" :description="labels.pageDescription" />

    <LoadingState
      v-if="isLoading"
      :message="labels.loadingMessage"
      data-testid="executive-overview-loading"
    />

    <section
      v-else-if="loadErrorKind !== null"
      class="executive-overview__empty"
      role="alert"
      data-testid="executive-overview-error"
    >
      <h2>
        {{ loadErrorKind === 'forbidden' ? labels.forbiddenTitle
          : loadErrorKind === 'unavailable' ? labels.unavailableTitle : labels.errorTitle }}
      </h2>
      <p>
        {{ loadErrorKind === 'forbidden' ? labels.forbiddenDescription
          : loadErrorKind === 'unavailable' ? labels.unavailableDescription : labels.errorDescription }}
      </p>
      <button type="button" class="executive-overview__retry" @click="load">
        {{ labels.retryLabel }}
      </button>
    </section>

    <section
      v-else-if="overview !== null && overview.widgets.length > 0"
      class="executive-overview__grid"
      :aria-label="labels.metricsRegionLabel"
      data-testid="executive-overview-widgets"
    >
      <p
        v-if="overview.status === 'partial'"
        class="executive-overview__data-notice"
        role="status"
        data-testid="executive-overview-partial"
      >
        {{ labels.partialDataMessage }}
      </p>
      <p
        v-else
        class="executive-overview__data-notice executive-overview__data-notice--complete"
        role="status"
        data-testid="executive-overview-complete"
      >
        {{ labels.completeDataMessage }}
      </p>

      <template v-for="(widget, index) in overview.widgets" :key="widget.key + ':' + index">
        <Card
          v-if="widget.key === 'finance.trial_balance'"
          class="executive-overview__card"
          variant="raised"
          padding="lg"
          data-testid="executive-overview-finance-card"
        >
          <template #header>
            <div class="executive-overview__card-heading">
              <div class="executive-overview__card-title">
                <p class="executive-overview__eyebrow">{{ labels.financeTitle }}</p>
                <h2>
                  {{ locale.locale === 'en'
                    ? (widget.entity.name_en || widget.entity.name_am)
                    : (widget.entity.name_am || widget.entity.name_en) }}
                </h2>
                <p class="executive-overview__entity-code">
                  {{ labels.entityCodeLabel }}: {{ widget.entity.code }}
                </p>
              </div>
              <span
                class="executive-overview__status"
                :data-balanced="String(widget.value.is_balanced)"
                role="status"
              >
                {{ widget.value.is_balanced ? labels.balancedLabel : labels.unbalancedLabel }}
              </span>
            </div>
          </template>

          <div class="executive-overview__metrics" data-testid="executive-overview-finance-metrics">
            <MetricWidget
              :label="labels.debitLabel"
              :value="`${widget.value.total_debits} ${widget.currency}`"
              :description="`${labels.asOfLabel}: ${formatCalendarDate(widget.as_of, { dateStyle: 'medium' })}`"
            />
            <MetricWidget
              :label="labels.creditLabel"
              :value="`${widget.value.total_credits} ${widget.currency}`"
              :description="`${labels.asOfLabel}: ${formatCalendarDate(widget.as_of, { dateStyle: 'medium' })}`"
            />
            <MetricWidget
              :label="labels.differenceLabel"
              :value="`${widget.value.difference} ${widget.currency}`"
              :description="widget.value.is_balanced ? labels.balancedLabel : labels.unbalancedLabel"
            />
          </div>

          <template #footer>
            <p class="executive-overview__source">
              {{ labels.sourceVersionLabel }}: {{ widget.source.calculation_version }}
            </p>
          </template>
        </Card>

        <Card
          v-else-if="widget.key === 'people.workforce.active'"
          class="executive-overview__card"
          variant="raised"
          padding="lg"
          data-testid="executive-overview-workforce-card"
        >
          <template #header>
            <div class="executive-overview__card-heading">
              <div class="executive-overview__card-title">
                <p class="executive-overview__eyebrow">{{ labels.workforceTitle }}</p>
                <h2>{{ labels.activeWorkforceLabel }}</h2>
              </div>
            </div>
          </template>

          <div class="executive-overview__metrics executive-overview__metrics--single">
            <div data-testid="executive-overview-workforce-count">
              <MetricWidget
                :label="labels.activeWorkforceLabel"
                :value="formatCount(widget.value.active)"
                :description="`${labels.observedAtLabel}: ${formatCalendarDate(widget.observed_at, { dateStyle: 'medium', timeStyle: 'short' })}`"
              />
            </div>
          </div>

          <template #footer>
            <p class="executive-overview__source">
              {{ labels.sourceVersionLabel }}: {{ widget.source.calculation_version }}
            </p>
          </template>
        </Card>
      </template>
    </section>

    <section
      v-else
      class="executive-overview__empty"
      role="status"
      data-testid="executive-overview-empty"
    >
      <h2>{{ labels.emptyTitle }}</h2>
      <p>{{ labels.emptyDescription }}</p>
    </section>

    <div v-if="overview !== null" class="executive-overview__metadata" data-testid="executive-overview-metadata">
      <p>{{ labels.contractVersionLabel }}: {{ overview.contract_version }}</p>
      <p>{{ labels.generatedAtLabel }}: {{ formatCalendarDate(overview.generated_at, { dateStyle: 'medium', timeStyle: 'short' }) }}</p>
    </div>
  </main>
</template>

<style scoped>
.executive-overview {
  display: flex;
  flex-direction: column;
  gap: var(--arna-space-6);
  width: 100%;
  min-width: 0;
}

.executive-overview__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr));
  gap: var(--arna-space-4);
  min-width: 0;
}

.executive-overview__data-notice {
  grid-column: 1 / -1;
  margin: 0;
  padding: var(--arna-space-3) var(--arna-space-4);
  border: 1px solid var(--arna-color-border-subtle);
  border-inline-start: 3px solid var(--arna-color-text-warning);
  border-radius: var(--arna-radius-md);
  background: var(--arna-color-surface-subtle);
  color: var(--arna-color-text-primary);
  font-size: var(--arna-font-size-body-sm);
}

.executive-overview__data-notice--complete {
  border-inline-start-color: var(--arna-color-text-success);
}

.executive-overview__card {
  min-width: 0;
}

.executive-overview__card-heading {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--arna-space-3);
  min-width: 0;
}

.executive-overview__card-title {
  min-width: 0;
}

.executive-overview__card h2,
.executive-overview__empty h2 {
  margin: 0;
  color: var(--arna-color-text-primary);
  font-size: var(--arna-font-size-heading-3);
  line-height: var(--arna-line-height-heading-3);
  overflow-wrap: anywhere;
}

.executive-overview__eyebrow {
  margin: 0 0 var(--arna-space-1);
  color: var(--arna-color-text-brand);
  font-size: var(--arna-font-size-body-sm);
  font-weight: var(--arna-font-weight-semibold);
}

.executive-overview__entity-code,
.executive-overview__source {
  margin: var(--arna-space-1) 0 0;
  color: var(--arna-color-text-secondary);
  font-size: var(--arna-font-size-caption);
  overflow-wrap: anywhere;
}

.executive-overview__status {
  flex: 0 0 auto;
  max-width: 100%;
  padding: var(--arna-space-1) var(--arna-space-2);
  border: 1px solid var(--arna-color-border-subtle);
  border-radius: var(--arna-radius-md);
  background: var(--arna-color-surface-subtle);
  color: var(--arna-color-text-primary);
  font-size: var(--arna-font-size-body-sm);
  font-weight: var(--arna-font-weight-semibold);
  overflow-wrap: anywhere;
}

.executive-overview__status[data-balanced="true"] {
  border-color: var(--arna-color-text-success);
  color: var(--arna-color-text-success);
}

.executive-overview__status[data-balanced="false"] {
  border-color: var(--arna-color-text-danger);
  color: var(--arna-color-text-danger);
}

.executive-overview__metrics {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr));
  gap: var(--arna-space-3);
  min-width: 0;
}

.executive-overview__metrics--single {
  grid-template-columns: minmax(0, 1fr);
}

.executive-overview__metadata {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: var(--arna-space-2) var(--arna-space-4);
  padding-block-start: var(--arna-space-2);
  border-block-start: 1px solid var(--arna-color-border-subtle);
  color: var(--arna-color-text-secondary);
  font-size: var(--arna-font-size-caption);
}

.executive-overview__metadata p {
  margin: 0;
  overflow-wrap: anywhere;
}

.executive-overview__empty {
  padding: var(--arna-space-6);
  border: 1px solid var(--arna-color-border-subtle);
  border-radius: var(--arna-radius-lg);
  background: var(--arna-color-surface-subtle);
}

.executive-overview__empty p {
  color: var(--arna-color-text-secondary);
}

@media (max-width: 639px) {
  .executive-overview__card-heading {
    flex-direction: column;
  }

  .executive-overview__metrics {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
