<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { listElectionCandidates } from './election-api';
import type { ElectionCandidate } from './election-api';

const route = useRoute();
const electionId = Number(route.params.electionId);
const language = ref<'en' | 'am'>('en');
const candidates = ref<readonly ElectionCandidate[]>([]);
const loading = ref(true);
const error = ref('');
const search = ref('');
const statusFilter = ref('all');

const labels = computed(() => language.value === 'am' ? {
  title: 'የዕጩዎች ዝርዝር',
  subtitle: 'ከምርጫ መዝገብ የተገኘ የእጩ መረጃ · ለማየት ብቻ',
  back: 'ወደ ምርጫዎች',
  refresh: 'አድስ',
  search: 'በስም ወይም በመለያ ፈልግ',
  status: 'ሁኔታ',
  all: 'ሁሉም',
  candidate: 'ዕጩ',
  nomination: 'የዕጩነት ማመልከቻ',
  consent: 'ፈቃድ',
  decision: 'የብቃት ውሳኔ',
  evidence: 'ማስረጃዎች',
  records: 'ዕጩዎች',
  none: 'ዕጩ አልተገኘም።',
  loading: 'በመጫን ላይ…',
  retry: 'መረጃውን ማምጣት አልተቻለም። ፈቃድዎን ያረጋግጡና እንደገና ይሞክሩ።',
  readOnly: 'ይህ ገጽ ከAPI የተመለሱ የእጩ መዝገቦችን ብቻ ያሳያል፤ የብቃት ውሳኔ አይሰጥም።',
} : {
  title: 'Candidate register',
  subtitle: 'Candidate records returned by the election API · read-only',
  back: 'Back to elections',
  refresh: 'Refresh',
  search: 'Search by name or public ID',
  status: 'Status',
  all: 'All',
  candidate: 'Candidate',
  nomination: 'Nomination',
  consent: 'Consent',
  decision: 'Eligibility decision',
  evidence: 'Evidence',
  records: 'Candidates',
  none: 'No candidates found.',
  loading: 'Loading candidates…',
  retry: 'Candidate records could not be loaded. Check your access and retry.',
  readOnly: 'This page displays candidate records returned by the API. It does not make eligibility decisions.',
});

const filtered = computed(() => {
  const query = search.value.trim().toLocaleLowerCase();
  return candidates.value.filter((candidate) => {
    const person = candidate.person;
    const name = [person?.first_name_en, person?.father_name_en, person?.grandfather_name_en,
      person?.first_name_am, person?.father_name_am, person?.grandfather_name_am]
      .filter(Boolean).join(' ').toLocaleLowerCase();
    const matchesSearch = !query || name.includes(query) || String(person?.public_id ?? '').toLocaleLowerCase().includes(query);
    return matchesSearch && (statusFilter.value === 'all' || candidate.status === statusFilter.value);
  });
});

const statuses = computed(() => [...new Set(candidates.value.map((candidate) => candidate.status))].sort());

function displayName(candidate: ElectionCandidate): string {
  const person = candidate.person;
  const en = [person?.first_name_en, person?.father_name_en, person?.grandfather_name_en].filter(Boolean).join(' ');
  const am = [person?.first_name_am, person?.father_name_am, person?.grandfather_name_am].filter(Boolean).join(' ');
  return (language.value === 'am' ? am || en : en || am) || person?.public_id || `Candidate #${candidate.id}`;
}

function latestDecision(candidate: ElectionCandidate): string {
  const latest = [...candidate.decisions].sort((left, right) =>
    Date.parse(right.decided_at) - Date.parse(left.decided_at),
  )[0];
  return pretty(latest?.outcome);
}

function pretty(value: string | null | undefined): string {
  return value ? value.replaceAll('_', ' ').replace(/\\b\\w/g, (letter) => letter.toUpperCase()) : '—';
}

async function load(): Promise<void> {
  if (!Number.isSafeInteger(electionId) || electionId < 1) {
    error.value = labels.value.retry;
    loading.value = false;
    return;
  }
  loading.value = true;
  error.value = '';
  try {
    candidates.value = await listElectionCandidates(electionId);
  } catch {
    candidates.value = [];
    error.value = labels.value.retry;
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>

<template>
  <main class="candidate-workspace" aria-labelledby="candidate-workspace-title">
    <header class="workspace-heading">
      <div>
        <p class="eyebrow">ARNA · GOVERNANCE</p>
        <h1 id="candidate-workspace-title">{{ labels.title }}</h1>
        <p class="subtitle">{{ labels.subtitle }}</p>
      </div>
      <div class="heading-actions">
        <RouterLink class="button button-quiet" to="/admin/elections">← {{ labels.back }}</RouterLink>
        <button class="button button-quiet" type="button" @click="language = language === 'en' ? 'am' : 'en'">
          {{ language === 'en' ? 'አማርኛ' : 'English' }}
        </button>
        <button class="button button-primary" type="button" :disabled="loading" @click="load">{{ labels.refresh }}</button>
      </div>
    </header>

    <p class="readonly-notice"><strong>{{ labels.readOnly }}</strong></p>

    <section class="candidate-card" aria-label="Candidate register">
      <div class="register-heading">
        <h2>{{ labels.records }}</h2>
        <span class="record-count">{{ candidates.length }}</span>
      </div>
      <div class="candidate-filters">
        <label class="field-label" for="candidate-search">{{ labels.search }}</label>
        <input id="candidate-search" v-model="search" class="field" type="search" autocomplete="off">
        <label class="field-label" for="candidate-status">{{ labels.status }}</label>
        <select id="candidate-status" v-model="statusFilter" class="field">
          <option value="all">{{ labels.all }}</option>
          <option v-for="status in statuses" :key="status" :value="status">{{ pretty(status) }}</option>
        </select>
      </div>

      <div v-if="loading" class="state-message" role="status">{{ labels.loading }}</div>
      <div v-else-if="error" class="state-message state-error" role="alert">{{ error }}</div>
      <div v-else-if="filtered.length === 0" class="state-message">{{ labels.none }}</div>
      <div v-else class="candidate-list">
        <article v-for="candidate in filtered" :key="candidate.id" class="candidate-row">
          <div class="candidate-primary">
            <div>
              <strong>{{ displayName(candidate) }}</strong>
              <p>{{ candidate.person?.public_id || `#${candidate.person_id}` }}</p>
            </div>
            <span class="status-pill tone-neutral">{{ pretty(candidate.status) }}</span>
          </div>
          <dl class="candidate-metadata">
            <div><dt>{{ labels.consent }}</dt><dd>{{ pretty(candidate.consent_status) }}</dd></div>
            <div><dt>{{ labels.nomination }}</dt><dd>{{ candidate.nominations.length }}</dd></div>
            <div><dt>{{ labels.decision }}</dt><dd>{{ latestDecision(candidate) }}</dd></div>
            <div><dt>{{ labels.evidence }}</dt><dd>{{ candidate.evidence.length }}</dd></div>
          </dl>
        </article>
      </div>
    </section>
  </main>
</template>

<style scoped>
.candidate-workspace { display: grid; gap: 1.25rem; padding: clamp(1rem, 2vw, 2rem); color: var(--color-text, #20252b); }
.workspace-heading, .register-heading, .candidate-primary { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
.workspace-heading h1 { margin: .2rem 0; }
.eyebrow { margin: 0; font-size: .72rem; font-weight: 700; letter-spacing: .09em; opacity: .68; }
.subtitle, .candidate-primary p { margin: .35rem 0 0; color: var(--color-text-muted, #68717b); }
.heading-actions, .candidate-filters { display: flex; align-items: end; gap: .65rem; flex-wrap: wrap; }
.candidate-card { border: 1px solid var(--color-border, #dce1e6); border-radius: 1rem; padding: 1.1rem; background: var(--color-surface, #fff); }
.candidate-filters { margin: 1rem 0; }
.candidate-filters label { display: block; }
.field { min-width: min(16rem, 100%); }
.candidate-list { display: grid; gap: .75rem; }
.candidate-row { border: 1px solid var(--color-border, #e1e5e9); border-radius: .75rem; padding: 1rem; }
.candidate-metadata { display: flex; gap: 1.5rem; flex-wrap: wrap; margin: .9rem 0 0; }
.candidate-metadata div { min-width: 7rem; }
.candidate-metadata dt { color: var(--color-text-muted, #68717b); font-size: .78rem; }
.candidate-metadata dd { margin: .2rem 0 0; font-weight: 650; }
.record-count { border-radius: 99px; padding: .25rem .7rem; background: var(--color-surface-muted, #f0f2f4); }
@media (max-width: 640px) { .workspace-heading, .candidate-primary { align-items: flex-start; flex-direction: column; } .candidate-metadata { gap: .8rem; } }
</style>
