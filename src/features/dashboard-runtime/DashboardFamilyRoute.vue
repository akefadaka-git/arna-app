<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { useTenantStore } from '@/stores/tenant';
import {
  DashboardApiError,
  fetchDashboardFamilies,
  fetchDashboardFamilyComposition,
} from './dashboard-api';
import type {
  DashboardFamilyCompositionData,
  DashboardFamilyDiscoveryData,
} from './contracts';

type LoadState = 'loading' | 'ready' | 'empty' | 'unavailable' | 'forbidden' | 'error';
const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const tenant = useTenantStore();
const discovery = ref<DashboardFamilyDiscoveryData | null>(null);
const composition = ref<DashboardFamilyCompositionData | null>(null);
const state = ref<LoadState>('loading');
const errorMessage = ref('');
let activeController: AbortController | null = null;
let requestSequence = 0;

const familyId = computed(() => typeof route.params.familyId === 'string' ? route.params.familyId : null);
const isComposition = computed(() => familyId.value !== null);
const isPartial = computed(() => composition.value?.status === 'partial');
const isUnavailable = computed(() => composition.value?.status === 'unavailable' ||
  composition.value?.widgets.some(widget => widget.status === 'unavailable' || widget.status === 'error') === true);
const hasStaleWidgets = computed(() => composition.value?.widgets.some(widget =>
  widget.status === 'stale' || widget.freshness.is_stale) === true);

async function load(): Promise<void> {
  activeController?.abort();
  const controller = new AbortController();
  activeController = controller;
  const sequence = ++requestSequence;
  discovery.value = null;
  composition.value = null;
  errorMessage.value = '';
  state.value = 'loading';

  try {
    const options = {
      tenantId: tenant.effectiveTenantId,
      token: auth.token,
      signal: controller.signal,
    };
    if (familyId.value) {
      const response = await fetchDashboardFamilyComposition(familyId.value, options);
      if (sequence !== requestSequence || controller.signal.aborted) return;
      if (!response.success) throw new DashboardApiError(response.error.message, response.error.code, response.error.request_id);
      composition.value = response.data;
      state.value = response.data.status === 'unavailable' ? 'unavailable' : 'ready';
    } else {
      const response = await fetchDashboardFamilies(options);
      if (sequence !== requestSequence || controller.signal.aborted) return;
      if (!response.success) throw new DashboardApiError(response.error.message, response.error.code, response.error.request_id);
      discovery.value = response.data;
      state.value = response.data.families.length === 0 ? 'empty' : 'ready';
    }
  } catch (error) {
    if (controller.signal.aborted || sequence !== requestSequence) return;
    state.value = error instanceof DashboardApiError && error.code === 'PROVIDER_NOT_CONFIGURED'
      ? 'unavailable'
      : error instanceof DashboardApiError && /(FORBIDDEN|PERMISSION|AUTHORIZATION)/.test(error.code)
        ? 'forbidden'
        : 'error';
    errorMessage.value = error instanceof DashboardApiError
      ? error.message
      : 'The dashboard could not be reached. Check your connection and try again.';
  }
}

function openFamily(id: string): void {
  void router.push({ name: 'dashboard-family-composition', params: { familyId: id } });
}

function backToFamilies(): void {
  void router.push({ name: 'dashboard-family-discovery' });
}

watch(
  () => [route.params.familyId, tenant.effectiveTenantId, auth.userId, auth.token] as const,
  () => { void load(); },
  { immediate: true },
);

onBeforeUnmount(() => {
  requestSequence += 1;
  activeController?.abort();
});
</script>

<template>
  <main class="dashboard-family-page" aria-labelledby="dashboard-family-title">
    <header class="dashboard-family-page__header">
      <div>
        <p class="dashboard-family-page__eyebrow">ARNA · Dashboard</p>
        <h1 id="dashboard-family-title">{{ isComposition ? familyId : 'Dashboard overview' }}</h1>
        <p class="dashboard-family-page__description">
          Permission-filtered dashboard families and their current runtime status.
        </p>
      </div>
      <button v-if="isComposition" type="button" class="dashboard-family-page__back" @click="backToFamilies">
        All dashboard families
      </button>
    </header>

    <p v-if="state === 'loading'" class="dashboard-family-page__notice" role="status">Loading dashboard data…</p>
    <section v-else-if="state === 'error'" class="dashboard-family-page__notice dashboard-family-page__notice--error" role="alert">
      <h2>Dashboard unavailable</h2>
      <p>{{ errorMessage }}</p>
      <button type="button" @click="load">Retry</button>
    </section>
    <section v-else-if="state === 'forbidden'" class="dashboard-family-page__notice" role="alert">
      <h2>Access restricted</h2>
      <p>Your current permissions do not allow this dashboard view.</p>
    </section>
    <section v-else-if="state === 'empty'" class="dashboard-family-page__notice" role="status">
      <h2>No dashboard families are available</h2>
      <p>Your current access does not include a visible dashboard family.</p>
    </section>
    <section v-else-if="state === 'unavailable' && !composition" class="dashboard-family-page__notice" role="status">
      <h2>Dashboard data is not configured</h2>
      <p>The dashboard service is not currently configured for this view.</p>
    </section>

    <template v-else-if="discovery">
      <section class="dashboard-family-grid" aria-label="Available dashboard families">
        <button
          v-for="family in discovery.families"
          :key="family.family_id"
          type="button"
          class="dashboard-family-card"
          @click="openFamily(family.family_id)"
        >
          <span class="dashboard-family-card__id">{{ family.family_id }}</span>
          <strong>{{ family.visible_widget_count }} visible widgets</strong>
          <span>Open dashboard <span aria-hidden="true">→</span></span>
        </button>
      </section>
    </template>

    <template v-else-if="composition">
      <div v-if="isPartial" class="dashboard-family-page__notice" role="status">
        Some widgets are unavailable. Available values are shown with their individual status.
      </div>
      <div v-if="isUnavailable" class="dashboard-family-page__notice" role="status">
        One or more providers are unavailable. No substitute or fabricated values are displayed.
      </div>
      <div v-if="hasStaleWidgets" class="dashboard-family-page__notice dashboard-family-page__notice--warning" role="status">
        Some values are stale. Check each widget’s freshness metadata before relying on it.
      </div>
      <section class="dashboard-widget-grid" aria-label="Dashboard widgets">
        <article v-for="widget in composition.widgets" :key="widget.id" class="dashboard-widget">
          <header>
            <h2>{{ widget.id }}</h2>
            <span class="dashboard-widget__status">{{ widget.status.replaceAll('_', ' ') }}</span>
          </header>
          <p v-if="widget.status === 'unavailable' || widget.status === 'error'">
            Provider data is unavailable ({{ widget.error_code }}).
          </p>
          <p v-else-if="widget.status === 'empty'">No data is available for this widget.</p>
          <p v-else-if="widget.status === 'not_applicable'">This widget does not apply to the current context.</p>
          <pre v-else>{{ JSON.stringify(widget.value, null, 2) }}</pre>
          <footer>
            <span>Source: {{ widget.lineage.domain }} / {{ widget.lineage.source_key }}</span>
            <span v-if="widget.freshness.observed_at">Updated {{ new Date(widget.freshness.observed_at).toLocaleString() }}</span>
            <span v-else>Not yet observed</span>
          </footer>
        </article>
      </section>
    </template>
  </main>
</template>

<style scoped>
.dashboard-family-page { display: grid; gap: 1.25rem; padding: clamp(1rem, 2vw, 1.75rem); color: var(--color-text, #263238); }
.dashboard-family-page__header { display: flex; align-items: flex-start; justify-content: space-between; gap: 1rem; }
.dashboard-family-page__eyebrow { margin: 0 0 .35rem; color: var(--color-text-muted, #68757a); font-size: .75rem; letter-spacing: .08em; text-transform: uppercase; }
.dashboard-family-page h1 { margin: 0; font-size: clamp(1.5rem, 3vw, 2rem); }
.dashboard-family-page__description { margin: .45rem 0 0; color: var(--color-text-muted, #68757a); }
.dashboard-family-page__back, .dashboard-family-page button { cursor: pointer; }
.dashboard-family-page__notice { padding: 1rem 1.15rem; border: 1px solid var(--color-border, #d9dfdc); border-radius: .8rem; background: var(--color-surface, #fff); }
.dashboard-family-page__notice--error { border-color: var(--color-danger-border, #c66); }
.dashboard-family-page__notice--warning { border-color: var(--color-warning-border, #c99b45); }
.dashboard-family-grid, .dashboard-widget-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr)); gap: 1rem; }
.dashboard-family-card, .dashboard-widget { display: grid; gap: .75rem; padding: 1.1rem; border: 1px solid var(--color-border, #d9dfdc); border-radius: .9rem; background: var(--color-surface, #fff); text-align: left; }
.dashboard-family-card { color: inherit; }
.dashboard-family-card__id { font-weight: 700; }
.dashboard-family-card > span:last-child { color: var(--color-primary, #287c70); }
.dashboard-widget header, .dashboard-widget footer { display: flex; flex-wrap: wrap; justify-content: space-between; gap: .5rem; }
.dashboard-widget h2 { margin: 0; font-size: 1rem; }
.dashboard-widget__status { text-transform: capitalize; color: var(--color-text-muted, #68757a); }
.dashboard-widget pre { overflow: auto; max-height: 22rem; padding: .75rem; border-radius: .5rem; background: var(--color-surface-subtle, #f5f7f6); white-space: pre-wrap; overflow-wrap: anywhere; }
.dashboard-widget footer { color: var(--color-text-muted, #68757a); font-size: .75rem; }
@media (max-width: 640px) { .dashboard-family-page__header { flex-direction: column; } }
</style>
