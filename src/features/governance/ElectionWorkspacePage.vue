<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import {
  getGovernanceElection,
  listGovernanceElections,
  type GovernanceElection,
} from './election-api';

const elections = ref<readonly GovernanceElection[]>([]);
const selected = ref<GovernanceElection | null>(null);
const transitions = ref<readonly { id: number; from_status: string | null; to_status: string; action: string; reason: string | null; created_at: string }[]>([]);
const loading = ref(true);
const detailLoading = ref(false);
const error = ref('');
const page = ref(1);
const total = ref(0);
const lastPage = ref(1);
const canGoBack = computed(() => page.value > 1);
const canGoForward = computed(() => page.value < lastPage.value);

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const result = await listGovernanceElections(25, page.value);
    elections.value = result.data;
    page.value = result.current_page;
    total.value = result.total;
    lastPage.value = result.last_page;
  } catch {
    error.value = 'Election records could not be loaded. Check your access and retry.';
  } finally {
    loading.value = false;
  }
}

async function openElection(election: GovernanceElection): Promise<void> {
  selected.value = election;
  detailLoading.value = true;
  transitions.value = [];
  try {
    const result = await getGovernanceElection(election.id);
    selected.value = result.election;
    transitions.value = result.transitions;
  } catch {
    error.value = 'Election detail could not be loaded. The list remains available.';
  } finally {
    detailLoading.value = false;
  }
}

onMounted(load);
</script>

<template>
  <main class="election-workspace">
    <header class="page-heading">
      <div>
        <p class="eyebrow">GOVERNANCE · ELECTIONS</p>
        <h1>Board Election Workspace</h1>
        <p class="muted">Read-only election register and lifecycle history.</p>
      </div>
      <button type="button" class="secondary" @click="load" :disabled="loading">Refresh</button>
    </header>

    <p v-if="error" class="notice" role="alert">{{ error }}</p>
    <p v-if="loading" class="muted" role="status">Loading election records…</p>
    <section v-else class="workspace-grid">
      <div class="panel">
        <div class="panel-heading">
          <h2>Election register</h2>
          <span>{{ total }} records</span>
        </div>
        <p v-if="elections.length === 0" class="muted">No election records are available in this tenant.</p>
        <button
          v-for="election in elections"
          :key="election.id"
          type="button"
          class="election-row"
          :aria-pressed="selected?.id === election.id"
          @click="openElection(election)"
        >
          <span class="record-title">{{ election.title_en || election.title_am || election.code }}</span>
          <span class="record-meta">{{ election.code }} · {{ election.status }}</span>
        </button>
        <div class="pagination">
          <button class="secondary" type="button" :disabled="!canGoBack" @click="page = Math.max(1, page - 1); load()">Previous</button>
          <span>Page {{ page }} of {{ lastPage }}</span>
          <button class="secondary" type="button" :disabled="!canGoForward" @click="page = Math.min(lastPage, page + 1); load()">Next</button>
        </div>
      </div>

      <aside class="panel detail-panel">
        <template v-if="selected">
          <p class="eyebrow">ELECTION DETAIL</p>
          <h2>{{ selected.title_en || selected.title_am || selected.code }}</h2>
          <dl>
            <div><dt>Reference</dt><dd>{{ selected.code }}</dd></div>
            <div><dt>Status</dt><dd>{{ selected.status }}</dd></div>
            <div><dt>Scope</dt><dd>{{ selected.election_scope }}</dd></div>
            <div><dt>Type</dt><dd>{{ selected.election_type }}</dd></div>
            <div><dt>Version</dt><dd>{{ selected.version }}</dd></div>
          </dl>
          <p v-if="detailLoading" class="muted">Loading lifecycle history…</p>
          <h3>Lifecycle history</h3>
          <p v-if="!detailLoading && transitions.length === 0" class="muted">No lifecycle transitions recorded.</p>
          <ol v-else>
            <li v-for="event in transitions" :key="event.id">
              <strong>{{ event.action }}</strong>
              <span>{{ event.from_status || '—' }} → {{ event.to_status }}</span>
              <small>{{ event.reason || 'No reason supplied' }}</small>
            </li>
          </ol>
        </template>
        <div v-else class="empty-detail">
          <h2>Select an election</h2>
          <p class="muted">Choose a record to inspect its current lifecycle state and recorded transitions.</p>
        </div>
      </aside>
    </section>

    <footer class="safeguard">
      This workspace does not activate elections, determine shareholder voting rights, expose ballot choices, or enable online voting. Authority and election rules remain subject to verified evidence and approved procedures.
    </footer>
  </main>
</template>

<style scoped>
.election-workspace { display: grid; gap: 1.25rem; min-width: 0; color: var(--color-text, inherit); }
.page-heading, .panel-heading, .pagination { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
.page-heading h1 { margin: .2rem 0; font-size: clamp(1.5rem, 3vw, 2rem); }
.eyebrow { font-size: .72rem; letter-spacing: .12em; font-weight: 700; opacity: .7; }
.muted, .record-meta, .panel-heading span { color: var(--color-muted, #687386); }
.workspace-grid { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(18rem, .9fr); gap: 1rem; }
.panel { border: 1px solid var(--color-border, #d9dee7); border-radius: 1rem; padding: 1rem; min-width: 0; background: var(--color-surface, white); }
.panel h2 { margin-top: 0; }
.election-row { display: grid; width: 100%; text-align: left; gap: .3rem; padding: .9rem .65rem; border: 0; border-top: 1px solid var(--color-border, #e3e7ee); background: transparent; cursor: pointer; color: inherit; }
.election-row[aria-pressed="true"] { background: var(--color-surface-subtle, #f2f5f9); border-radius: .5rem; }
.record-title { font-weight: 650; }
.pagination { padding-top: 1rem; font-size: .85rem; }
button.secondary { border: 1px solid var(--color-border, #cbd2dd); border-radius: .55rem; padding: .55rem .8rem; background: transparent; color: inherit; cursor: pointer; }
button:disabled { opacity: .45; cursor: not-allowed; }
dl { display: grid; gap: .6rem; }
dl div { display: flex; justify-content: space-between; gap: 1rem; border-bottom: 1px solid var(--color-border, #e3e7ee); padding-bottom: .4rem; }
dt, small { color: var(--color-muted, #687386); }
dd { margin: 0; text-align: right; overflow-wrap: anywhere; }
li { display: grid; gap: .2rem; margin: .75rem 0; }
.notice { padding: .8rem; border: 1px solid #d49a42; border-radius: .6rem; }
.safeguard { font-size: .85rem; color: var(--color-muted, #687386); border-left: 3px solid var(--color-border, #cbd2dd); padding: .5rem .8rem; }
@media (max-width: 760px) { .workspace-grid { grid-template-columns: 1fr; } .page-heading { align-items: flex-start; } }
</style>
