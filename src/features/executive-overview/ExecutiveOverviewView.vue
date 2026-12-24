<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, ref, watch } from 'vue';

import PageHeader from '@/components/patterns/PageHeader';
import Card from '@/components/patterns/Card';
import LoadingState from '@/components/composites/LoadingState';
import PageTitle from '@/layouts/AppShell/PageTitle';
import { useTenantStore } from '@/stores/tenant';
import { useAuthStore } from '@/stores/auth';
import { formatCalendarDate } from '@/core/dates/calendar';
import { useLocaleStore } from '@/stores/locale';

import { executiveOverviewRequestKey, getExecutiveOverview } from './service';
import type { ExecutiveDashboardWidget, ExecutiveFinanceEntity, ExecutiveOverviewResponse } from './api';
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

function financeEntities(widget: ExecutiveDashboardWidget): readonly ExecutiveFinanceEntity[] {
  if (widget.id !== 'finance.trial_balance' || widget.data === null || !('entities' in widget.data)) return [];
  return Array.isArray(widget.data.entities) ? widget.data.entities : [];
}

function workforceCount(widget: ExecutiveDashboardWidget): number | null {
  if (widget.id !== 'people.workforce.active' || widget.data === null || !('active' in widget.data)) return null;
  return typeof widget.data.active === 'number' ? widget.data.active : null;
}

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
      aria-label="Authorized executive metrics"
      data-testid="executive-overview-widgets"
    >
      <Card
        v-for="widget in overview.widgets"
        :key="widget.id"
        class="executive-overview__card"
      >
        <template v-if="widget.status === 'unavailable'">
          <h2>{{ labels.unavailableTitle }}</h2>
          <p>{{ labels.unavailableDescription }}</p>
        </template>

        <template v-else-if="widget.id === 'finance.trial_balance'">
          <template v-if="financeEntities(widget).length > 0">
            <div
              v-for="entry in financeEntities(widget)"
              :key="entry.entity.code"
              class="executive-overview__entity"
            >
              <div class="executive-overview__card-heading">
                <div>
                  <p class="executive-overview__eyebrow">{{ labels.financeTitle }}</p>
                  <h2>{{ locale.locale === 'en' ? (entry.entity.name_en || entry.entity.name_am) : (entry.entity.name_am || entry.entity.name_en) }}</h2>
                  <p class="executive-overview__entity-code">{{ entry.entity.code }}</p>
                </div>
                <span
                  class="executive-overview__status"
                  :data-balanced="entry.value.is_balanced"
                >
                  {{ entry.value.is_balanced ? labels.balancedLabel : labels.unbalancedLabel }}
                </span>
              </div>

              <dl class="executive-overview__metrics">
                <div>
                  <dt>{{ labels.debitLabel }}</dt>
                  <dd>{{ entry.value.total_debits }} {{ entry.currency }}</dd>
                </div>
                <div>
                  <dt>{{ labels.creditLabel }}</dt>
                  <dd>{{ entry.value.total_credits }} {{ entry.currency }}</dd>
                </div>
                <div>
                  <dt>{{ labels.differenceLabel }}</dt>
                  <dd>{{ entry.value.difference }} {{ entry.currency }}</dd>
                </div>
              </dl>

              <p class="executive-overview__as-of">
                {{ labels.asOfLabel }}: {{ formatCalendarDate(entry.as_of, { dateStyle: 'medium' }) }}
              </p>
            </div>
          </template>
          <template v-else>
            <h2>{{ labels.financeTitle }}</h2>
            <p>{{ labels.emptyDescription }}</p>
          </template>
        </template>

        <template v-else-if="widget.id === 'people.workforce.active'">
          <div class="executive-overview__card-heading">
            <div>
              <p class="executive-overview__eyebrow">{{ labels.workforceTitle }}</p>
              <h2>{{ labels.activeWorkforceLabel }}</h2>
            </div>
          </div>
          <dl class="executive-overview__metrics">
            <div>
              <dt>{{ labels.activeWorkforceLabel }}</dt>
              <dd data-testid="executive-overview-workforce-count">{{ workforceCount(widget) ?? '—' }}</dd>
            </div>
          </dl>
          <p class="executive-overview__as-of">
            {{ labels.observedAtLabel }}: {{ formatCalendarDate(widget.generated_at ?? overview.generated_at, { dateStyle: 'medium', timeStyle: 'short' }) }}
          </p>
        </template>

        <template v-else>
          <h2>{{ labels.unavailableTitle }}</h2>
          <p>{{ labels.unavailableDescription }}</p>
        </template>
      </Card>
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

    <p v-if="overview !== null" class="executive-overview__generated">
      {{ labels.generatedAtLabel }}: {{ formatCalendarDate(overview.generated_at, { dateStyle: 'medium', timeStyle: 'short' }) }}
    </p>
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
}

.executive-overview__card {
  min-width: 0;
}

.executive-overview__card-heading {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--arna-space-3);
}

.executive-overview__eyebrow {
  margin: 0 0 var(--arna-space-1);
  color: var(--arna-color-text-brand);
  font-size: var(--arna-font-size-body-sm);
  font-weight: var(--arna-font-weight-semibold);
}

.executive-overview__card h2,
.executive-overview__empty h2 {
  margin: 0;
  color: var(--arna-color-text-primary);
  font-size: var(--arna-font-size-heading-3);
  line-height: var(--arna-line-height-heading-3);
}

.executive-overview__entity-code,
.executive-overview__as-of,
.executive-overview__generated {
  color: var(--arna-color-text-secondary);
  font-size: var(--arna-font-size-body-sm);
}

.executive-overview__status {
  flex: 0 0 auto;
  padding: var(--arna-space-1) var(--arna-space-2);
  border-radius: var(--arna-radius-md);
  background: var(--arna-color-surface-subtle);
  color: var(--arna-color-text-primary);
  font-size: var(--arna-font-size-body-sm);
}

.executive-overview__metrics {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 140px), 1fr));
  gap: var(--arna-space-3);
  margin: var(--arna-space-5) 0 0;
}

.executive-overview__metrics div {
  min-width: 0;
  padding: var(--arna-space-3);
  border: 1px solid var(--arna-color-border-subtle);
  border-radius: var(--arna-radius-md);
  background: var(--arna-color-surface-page);
}

.executive-overview__metrics dt {
  color: var(--arna-color-text-secondary);
  font-size: var(--arna-font-size-body-sm);
}

.executive-overview__metrics dd {
  margin: var(--arna-space-1) 0 0;
  color: var(--arna-color-text-primary);
  font-weight: var(--arna-font-weight-semibold);
  overflow-wrap: anywhere;
  font-variant-numeric: tabular-nums;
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
}
</style>
