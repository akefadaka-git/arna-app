<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { uploadFile } from '@/features/files/service';
import {
  fileMyElectionCandidateAppeal,
  getMyElectionCandidacies,
  getMyElectionCandidateCaseWindows,
  getMyElectionCandidateCases,
} from '@/features/governance/election-api';
import type {
  ElectionCandidateCase,
  ElectionCandidateCaseWindow,
  MyElectionCandidacy,
} from '@/features/governance/election-api';

const language = ref<'en' | 'am'>('en');
const candidacies = ref<readonly MyElectionCandidacy[]>([]);
const cases = ref<readonly ElectionCandidateCase[]>([]);
const windows = ref<Record<number, readonly ElectionCandidateCaseWindow[]>>({});
const grounds = ref<Record<number, string>>({});
const selectedFiles = ref<Record<number, File | null>>({});
const idempotencyKeys = ref<Record<number, string>>({});
const loading = ref(true);
const busy = ref(false);
const error = ref('');
const success = ref('');

const labels = computed(() => language.value === 'am' ? {
  title: 'የእጩነት ተቃውሞ እና ይግባኝ',
  subtitle: 'የራስዎ የእጩነት ጉዳዮች እና በሥልጣን የተፈቀደ የይግባኝ ጊዜ',
  refresh: 'አድስ', loading: 'በመጫን ላይ…', cases: 'የእኔ ጉዳዮች',
  appeal: 'ይግባኝ አቅርብ', grounds: 'የይግባኝ ምክንያት',
  evidence: 'የማስረጃ ፋይል', submit: 'ይግባኙን አስገባ',
  none: 'የተመዘገቡ የእኔ ጉዳዮች የሉም።',
  noWindow: 'በአሁኑ ጊዜ ክፍት የይግባኝ ጊዜ የለም።',
  noAppeal: 'ይግባኝ ለማቅረብ የራስዎ የተመዘገበ የብቃት እጦት ውሳኔ ያስፈልጋል።',
  filed: 'ይግባኙ ከማስረጃ ጋር በአገልጋዩ ተመዝግቧል።',
} : {
  title: 'Candidate objections and appeals',
  subtitle: 'Your own candidacy cases and authority-configured appeal periods',
  refresh: 'Refresh', loading: 'Loading…', cases: 'My filed cases',
  appeal: 'File an appeal', grounds: 'Grounds for appeal',
  evidence: 'Supporting evidence file', submit: 'Submit appeal',
  none: 'You have no filed candidate cases.',
  noWindow: 'There is no open appeal period at this time.',
  noAppeal: 'An appeal requires your own recorded adverse eligibility decision.',
  filed: 'Appeal and evidence were persisted by the server.',
});

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const [mine, myCases] = await Promise.all([getMyElectionCandidacies(), getMyElectionCandidateCases()]);
    candidacies.value = mine;
    cases.value = myCases;
    const electionIds = [...new Set(mine.map((row) => row.election.id))];
    const rows = await Promise.all(electionIds.map(async (id) => [id, await getMyElectionCandidateCaseWindows(id)] as const));
    windows.value = Object.fromEntries(rows);
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : 'Candidate case data could not be loaded.';
  } finally {
    loading.value = false;
  }
}

async function submitAppeal(row: MyElectionCandidacy): Promise<void> {
  const candidate = row.candidacy;
  if (!candidate || candidate.status !== 'ineligible') return;
  const file = selectedFiles.value[candidate.id];
  if (!file) { error.value = 'Select supporting evidence.'; return; }
  if ((grounds.value[candidate.id] ?? '').trim().length < 20) { error.value = 'Provide reasoned grounds of at least 20 characters.'; return; }
  busy.value = true; error.value = ''; success.value = '';
  try {
    const storageKey = `arna:election-case:appeal:${row.election.id}:${candidate.id}`;
    const storedGrounds = localStorage.getItem(`${storageKey}:grounds`);
    const submittedGrounds = storedGrounds ?? grounds.value[candidate.id].trim();
    if (storedGrounds) grounds.value[candidate.id] = storedGrounds;
    else localStorage.setItem(`${storageKey}:grounds`, submittedGrounds);
    const key = localStorage.getItem(`${storageKey}:idempotency`)
      ?? (idempotencyKeys.value[candidate.id] ?? (idempotencyKeys.value[candidate.id] = crypto.randomUUID()));
    localStorage.setItem(`${storageKey}:idempotency`, key);
    let evidenceFileId = Number(localStorage.getItem(`${storageKey}:evidence-file-id`));
    if (!Number.isSafeInteger(evidenceFileId) || evidenceFileId < 1) {
      const uploaded = await uploadFile(file);
      evidenceFileId = uploaded.id;
      localStorage.setItem(`${storageKey}:evidence-file-id`, String(evidenceFileId));
    }
    await fileMyElectionCandidateAppeal(
      row.election.id, candidate.id, key, submittedGrounds, [evidenceFileId],
    );
    localStorage.removeItem(`${storageKey}:idempotency`);
    localStorage.removeItem(`${storageKey}:evidence-file-id`);
    localStorage.removeItem(`${storageKey}:grounds`);
    delete idempotencyKeys.value[candidate.id];
    grounds.value[candidate.id] = '';
    selectedFiles.value[candidate.id] = null;
    success.value = labels.value.filed;
    await load();
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : 'Appeal could not be submitted.';
  } finally {
    busy.value = false;
  }
}

onMounted(load);
</script>

<template>
  <main class="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
    <header class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 class="text-2xl font-semibold text-slate-900 dark:text-white">{{ labels.title }}</h1>
        <p class="mt-1 text-sm text-slate-600 dark:text-slate-300">{{ labels.subtitle }}</p>
      </div>
      <div class="flex gap-2">
        <button type="button" class="rounded-lg border px-3 py-2 text-sm" @click="language = language === 'en' ? 'am' : 'en'">{{ language.toUpperCase() }}</button>
        <button type="button" class="rounded-lg border px-3 py-2 text-sm disabled:opacity-50" :disabled="loading || busy" @click="load">{{ labels.refresh }}</button>
      </div>
    </header>

    <p v-if="error" role="alert" class="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">{{ error }}</p>
    <p v-if="success" role="status" class="rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-800">{{ success }}</p>
    <p v-if="loading" class="text-sm text-slate-500">{{ labels.loading }}</p>

    <section class="space-y-3">
      <h2 class="text-lg font-semibold">{{ labels.cases }}</h2>
      <p v-if="!loading && cases.length === 0" class="rounded-xl border p-4 text-sm text-slate-500">{{ labels.none }}</p>
      <article v-for="item in cases" :key="item.id" class="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
        <div class="flex flex-wrap justify-between gap-2">
          <strong>{{ item.case_type.toUpperCase() }} #{{ item.id }}</strong>
          <span class="rounded-full bg-slate-100 px-3 py-1 text-xs dark:bg-slate-800">{{ item.status }}</span>
        </div>
        <p class="mt-2 whitespace-pre-wrap text-sm">{{ item.grounds }}</p>
        <p class="mt-2 text-xs text-slate-500">{{ item.election_code }} · {{ new Date(item.filed_at).toLocaleString() }}</p>
      </article>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-semibold">{{ labels.appeal }}</h2>
      <article v-for="row in candidacies.filter((item) => item.candidacy?.status === 'ineligible')" :key="row.election.id" class="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
        <div>
          <h3 class="font-semibold">{{ row.election.title_en || row.election.title_am || row.election.code }}</h3>
          <p class="text-sm text-slate-500">{{ row.candidacy?.status }} · Candidate #{{ row.candidacy?.id }}</p>
        </div>
        <template v-if="windows[row.election.id]?.some((window) => window.case_type === 'appeal' && window.status === 'open')">
          <label class="block text-sm font-medium">{{ labels.grounds }}
            <textarea v-model="grounds[row.candidacy!.id]" rows="4" minlength="20" maxlength="10000" class="mt-1 w-full rounded-lg border p-3 text-sm" />
          </label>
          <label class="block text-sm font-medium">{{ labels.evidence }}
            <input type="file" accept=".pdf,.jpg,.jpeg,.png" class="mt-1 block w-full text-sm" @change="selectedFiles[row.candidacy!.id] = ($event.target as HTMLInputElement).files?.[0] ?? null" />
          </label>
          <button type="button" class="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-slate-900" :disabled="busy" @click="submitAppeal(row)">{{ labels.submit }}</button>
        </template>
        <p v-else class="text-sm text-slate-500">{{ labels.noWindow }}</p>
      </article>
      <p v-if="!loading && !candidacies.some((item) => item.candidacy?.status === 'ineligible')" class="rounded-xl border p-4 text-sm text-slate-500">{{ labels.noAppeal }}</p>
    </section>
  </main>
</template>
