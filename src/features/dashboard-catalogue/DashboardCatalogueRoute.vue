<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { RouterLink } from 'vue-router';

import PageHeader from '@/components/patterns/PageHeader';
import Card from '@/components/patterns/Card';
import LoadingState from '@/components/composites/LoadingState';
import PageTitle from '@/layouts/AppShell/PageTitle';
import { useTenantStore } from '@/stores/tenant';
import { useAuthStore } from '@/stores/auth';
import { useLocaleStore } from '@/stores/locale';
import { formatCalendarDate } from '@/core/dates/calendar';

import { dashboardRegistryRequestKey, getDashboardRegistry } from './service';
import type { DashboardRegistryResponse } from './api';
import type { DashboardCatalogueLabels } from './labels';
import { dashboardCatalogueEnglishLabels } from './labels';

interface Props {
  labels: DashboardCatalogueLabels;
}

const props = defineProps<Props>();
const appName: string = import.meta.env.VITE_APP_NAME;
const tenant = useTenantStore();
const auth = useAuthStore();
const locale = useLocaleStore();
const labels = computed(() => locale.locale === 'en' ? dashboardCatalogueEnglishLabels : props.labels);
const requestRegistry = inject(dashboardRegistryRequestKey, getDashboardRegistry);

const isLoading = ref(true);
const hasError = ref(false);
const registry = ref<DashboardRegistryResponse | null>(null);
let activeController: AbortController | null = null;
let requestSequence = 0;

function canViewDirectory(): boolean {
  return auth.isAuthenticated
    && auth.hasPermission('dashboard.executive.view')
    && ['ceo', 'president', 'finance_manager'].some((role) => auth.hasRole(role));
}

function clearSensitiveState(): void {
  requestSequence += 1;
  activeController?.abort();
  activeController = null;
  registry.value = null;
  hasError.value = false;
  isLoading.value = false;
}

async function load(): Promise<void> {
  if (!canViewDirectory()) {
    clearSensitiveState();
    return;
  }

  activeController?.abort();
  const controller = new AbortController();
  activeController = controller;
  const sequence = ++requestSequence;

  isLoading.value = true;
  hasError.value = false;
  registry.value = null;

  try {
    const result = await requestRegistry({ signal: controller.signal });
    if (sequence === requestSequence) registry.value = result;
  } catch {
    if (sequence === requestSequence && !controller.signal.aborted) {
      registry.value = null;
      hasError.value = true;
    }
  } finally {
    if (sequence === requestSequence) isLoading.value = false;
  }
}

watch(
  () => auth.user,
  () => {
    clearSensitiveState();
    if (canViewDirectory()) void load();
  },
  { flush: 'sync' },
);

watch(
  () => tenant.effectiveTenantId,
  () => {
    clearSensitiveState();
    if (canViewDirectory()) void load();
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

  <main class="dashboard-catalogue" data-testid="dashboard-catalogue-root">
    <PageHeader :title="labels.pageTitle" :description="labels.pageDescription" />

    <LoadingState
      v-if="isLoading"
      :message="labels.loadingMessage"
      data-testid="dashboard-catalogue-loading"
    />

    <section
      v-else-if="hasError"
      class="dashboard-catalogue__state"
      role="alert"
      data-testid="dashboard-catalogue-error"
    >
      <h2>{{ labels.errorTitle }}</h2>
      <p>{{ labels.errorDescription }}</p>
      <button type="button" @click="load">{{ labels.retryLabel }}</button>
    </section>

    <section
      v-else-if="registry !== null && registry.dashboards.length > 0"
      class="dashboard-catalogue__grid"
      aria-label="Authorized dashboards"
      data-testid="dashboard-catalogue-grid"
    >
      <Card
        v-for="dashboard in registry.dashboards"
        :key="dashboard.id"
        class="dashboard-catalogue__card"
      >
        <div class="dashboard-catalogue__card-content">
          <div>
            <p class="dashboard-catalogue__eyebrow">{{ dashboard.id }}</p>
            <h2>{{ labels.executiveTitle }}</h2>
            <p>{{ labels.executiveDescription }}</p>
          </div>
          <RouterLink
            :to="dashboard.path"
            class="dashboard-catalogue__link"
            :aria-label="labels.openDashboardLabel"
          >
            {{ labels.openDashboardLabel }}
          </RouterLink>
        </div>
      </Card>
    </section>

    <section
      v-else
      class="dashboard-catalogue__state"
      role="status"
      data-testid="dashboard-catalogue-empty"
    >
      <h2>{{ labels.emptyTitle }}</h2>
      <p>{{ labels.emptyDescription }}</p>
    </section>

    <p v-if="registry !== null" class="dashboard-catalogue__generated">
      {{ labels.generatedAtLabel }}:
      {{ formatCalendarDate(registry.generated_at, { dateStyle: 'medium', timeStyle: 'short' }) }}
    </p>
  </main>
</template>

<style scoped>
.dashboard-catalogue {
  display: flex;
  flex-direction: column;
  gap: var(--arna-space-6);
  width: 100%;
  min-width: 0;
}

.dashboard-catalogue__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr));
  gap: var(--arna-space-4);
}

.dashboard-catalogue__card {
  min-width: 0;
}

.dashboard-catalogue__card-content {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--arna-space-4);
}

.dashboard-catalogue__eyebrow {
  margin: 0 0 var(--arna-space-2);
  color: var(--arna-color-text-secondary);
  font-size: var(--arna-font-size-caption);
}

.dashboard-catalogue__card h2,
.dashboard-catalogue__state h2 {
  margin: 0;
  color: var(--arna-color-text-primary);
  font-size: var(--arna-font-size-heading-5);
  line-height: var(--arna-line-height-heading-5);
  font-weight: var(--arna-font-weight-semibold);
  overflow-wrap: anywhere;
}

.dashboard-catalogue__card p,
.dashboard-catalogue__state p {
  color: var(--arna-color-text-secondary);
  font-size: var(--arna-font-size-body);
  line-height: var(--arna-line-height-body);
  overflow-wrap: anywhere;
}

.dashboard-catalogue__link,
.dashboard-catalogue__state button {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: var(--arna-space-3) var(--arna-space-4);
  border: 1px solid var(--arna-color-border-strong);
  border-radius: var(--arna-radius-md);
  color: var(--arna-color-text-primary);
  text-decoration: none;
}

.dashboard-catalogue__state {
  display: flex;
  flex-direction: column;
  gap: var(--arna-space-3);
}

.dashboard-catalogue__generated {
  margin: 0;
  color: var(--arna-color-text-secondary);
  font-size: var(--arna-font-size-caption);
}

@media (prefers-reduced-motion: reduce) {
  .dashboard-catalogue__link {
    transition: none;
  }
}
</style>
