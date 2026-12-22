<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { useTenantStore } from '@/stores/tenant';
import { isDashboardRequestCurrent } from './dashboard-request-guard.mjs';
import { fetchDashboardCompositionV2, fetchDashboardNodesV2 } from './dashboard-api-v2';
import type { DashboardCompositionV2, DashboardNodeDiscoveryV2, DashboardNodeV2 } from './contracts-v2';

type LoadState = 'loading' | 'ready' | 'empty' | 'unavailable' | 'forbidden' | 'error';
const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const tenant = useTenantStore();
const discovery = ref<DashboardNodeDiscoveryV2 | null>(null);
const composition = ref<DashboardCompositionV2 | null>(null);
const state = ref<LoadState>('loading');
const errorMessage = ref('');
let activeController: AbortController | null = null;
let requestSequence = 0;

const nodeId = computed(() => typeof route.params.nodeId === 'string' ? route.params.nodeId : null);
const nodeById = computed(() => new Map<string, DashboardNodeV2>((discovery.value?.nodes ?? []).map(node => [node.node_id, node] as const)));
const breadcrumbs = computed(() => {
  if (!nodeId.value) return [];
  const result: DashboardNodeV2[] = [];
  const visited = new Set<string>();
  let cursor = nodeById.value.get(nodeId.value);
  while (cursor && !visited.has(cursor.node_id)) {
    visited.add(cursor.node_id);
    result.unshift(cursor);
    cursor = cursor.parent_node_id ? nodeById.value.get(cursor.parent_node_id) : undefined;
  }
  return result;
});
const children = computed(() => discovery.value?.nodes.filter(node => node.parent_node_id === nodeId.value) ?? []);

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
    const options = { signal: controller.signal };
    const nodes = await fetchDashboardNodesV2(options);
    if (!isDashboardRequestCurrent(sequence, requestSequence, controller.signal)) return;
    discovery.value = nodes;
    if (nodeId.value) {
      const selected = nodes.nodes.find(node => node.node_id === nodeId.value);
      if (!selected || selected.lifecycle_state !== 'active') {
        state.value = 'forbidden';
        return;
      }
      const composed = await fetchDashboardCompositionV2(nodeId.value, options);
      if (!isDashboardRequestCurrent(sequence, requestSequence, controller.signal)) return;
      composition.value = composed;
    }
    state.value = nodes.nodes.length === 0 ? 'empty' : 'ready';
  } catch (error) {
    if (!isDashboardRequestCurrent(sequence, requestSequence, controller.signal)) return;
    const normalized = error as { code?: string; message?: string };
    state.value = normalized.code && /(FORBIDDEN|PERMISSION|AUTHORIZATION)/.test(normalized.code) ? 'forbidden' : 'error';
    errorMessage.value = normalized.message ?? 'The universal dashboard could not be loaded.';
  }
}

function openNode(node: DashboardNodeV2): void {
  void router.push({ name: 'universal-dashboard-node', params: { nodeId: node.node_id } });
}
function openGlobal(): void {
  void router.push({ name: 'universal-dashboard-home' });
}

watch(
  () => [nodeId.value, tenant.effectiveTenantId, auth.userId, auth.token] as const,
  () => { void load(); },
  { immediate: true },
);
onBeforeUnmount(() => {
  requestSequence += 1;
  activeController?.abort();
});
</script>

<template>
  <main class="universal-dashboard" aria-labelledby="universal-dashboard-title">
    <header class="universal-dashboard__header">
      <p class="universal-dashboard__eyebrow">ARNA · Universal Dashboard</p>
      <h1 id="universal-dashboard-title">{{ breadcrumbs[breadcrumbs.length - 1]?.label_key ?? 'Global dashboard' }}</h1>
      <nav v-if="breadcrumbs.length" aria-label="Dashboard hierarchy">
        <ol>
          <li v-for="crumb in breadcrumbs" :key="crumb.node_id">
            <button type="button" @click="openNode(crumb)">{{ crumb.label_key }}</button>
          </li>
        </ol>
      </nav>
    </header>

    <p v-if="state === 'loading'" role="status">Loading authorized dashboard nodes…</p>
    <section v-else-if="state === 'error'" role="alert">
      <h2>Dashboard unavailable</h2>
      <p>{{ errorMessage }}</p>
      <button type="button" @click="load">Retry</button>
    </section>
    <section v-else-if="state === 'forbidden'" role="alert">
      <h2>Access restricted</h2>
      <p>This dashboard is not available to the current account.</p>
    </section>
    <section v-else-if="state === 'empty'" role="status">
      <h2>No dashboard nodes are available</h2>
    </section>

    <template v-else-if="discovery">
      <section v-if="!nodeId" aria-label="Authorized dashboard hierarchy" class="universal-dashboard__grid">
        <button v-for="node in discovery.nodes.filter(item => item.parent_node_id === null)" :key="node.node_id" type="button" @click="openNode(node)">
          {{ node.label_key }}
        </button>
      </section>
      <section v-else aria-label="Dashboard child nodes" class="universal-dashboard__grid">
        <button v-for="node in children" :key="node.node_id" type="button" @click="openNode(node)">
          {{ node.label_key }}
        </button>
      </section>
      <section v-if="composition" aria-label="Dashboard widgets" class="universal-dashboard__widgets">
        <p v-if="composition.status === 'partial'" role="status">Some authorized dashboard data is temporarily unavailable.</p>
        <article v-for="widget in composition.widgets" :key="widget.widget_id">
          <h2>{{ widget.widget_id }}</h2>
          <p>{{ widget.status }}</p>
          <time :datetime="widget.generated_at">{{ widget.generated_at }}</time>
        </article>
      </section>
    </template>
  </main>
</template>
