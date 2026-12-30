<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import {
  configureElectionCandidateCaseWindow,
  decideElectionCandidateCase,
  getGovernanceElection,
  listElectionCandidateCases,
  reviewElectionCandidateCase,
  transitionElectionCandidateCaseWindow,
} from './election-api';
import type {
  ElectionCandidateCase,
  ElectionCandidateCaseWindow,
  ElectionCandidateCasesResponse,
  GovernanceElection,
} from './election-api';
import { downloadFile } from '@/features/files/api';

const route = useRoute();
const electionId = Number(route.params.electionId);
const caseTypes = ['objection', 'appeal'] as const;
const election = ref<GovernanceElection | null>(null);
const data = ref<ElectionCandidateCasesResponse>({ windows: [], cases: [] });
const opensAt = ref<Record<string, string>>({ objection: '', appeal: '' });
const closesAt = ref<Record<string, string>>({ objection: '', appeal: '' });
const reasons = ref<Record<number, string>>({});
const outcomes = ref<Record<number, 'upheld' | 'dismissed'>>({});
const loading = ref(true);
const busy = ref(false);
const error = ref('');
const success = ref('');

const windows = computed(() => ({
  objection: data.value.windows.find((item) => item.case_type === 'objection') ?? null,
  appeal: data.value.windows.find((item) => item.case_type === 'appeal') ?? null,
}));

function iso(value: string): string { return new Date(value).toISOString(); }
function errorText(reason: unknown): string { return reason instanceof Error ? reason.message : 'Candidate case operation failed.'; }

async function load(): Promise<void> {
  loading.value = true; error.value = '';
  try {
    const [detail, cases] = await Promise.all([getGovernanceElection(electionId), listElectionCandidateCases(electionId)]);
    election.value = detail.election;
    data.value = cases;
    for (const window of cases.windows) {
      if (window.status === 'draft') {
        opensAt.value[window.case_type] = new Date(new Date(window.opens_at).getTime() - new Date(window.opens_at).getTimezoneOffset() * 60000).toISOString().slice(0, 16);
        closesAt.value[window.case_type] = new Date(new Date(window.closes_at).getTime() - new Date(window.closes_at).getTimezoneOffset() * 60000).toISOString().slice(0, 16);
      }
    }
  } catch (reason) { error.value = errorText(reason); }
  finally { loading.value = false; }
}

async function perform(action: () => Promise<unknown>, message: string): Promise<void> {
  busy.value = true; error.value = ''; success.value = '';
  try { await action(); success.value = message; await load(); }
  catch (reason) { error.value = errorText(reason); }
  finally { busy.value = false; }
}

async function saveWindow(type: 'objection' | 'appeal'): Promise<void> {
  const current = election.value;
  if (!current?.rule_set_version || !current.rule_set_digest || !current.authority_reference) {
    error.value = 'Cannot configure a filing period without verified election authority and an approved rule-set snapshot.';
    return;
  }
  if (!opensAt.value[type] || !closesAt.value[type]) { error.value = 'Set both filing-period boundaries.'; return; }
  await perform(() => configureElectionCandidateCaseWindow(electionId, {
    case_type: type, opens_at: iso(opensAt.value[type]), closes_at: iso(closesAt.value[type]),
    rule_set_version: current.rule_set_version!, rule_set_digest: current.rule_set_digest!,
    authority_reference: current.authority_reference!,
  }), `${type} filing window saved.`);
}

async function transitionWindow(window: ElectionCandidateCaseWindow, action: 'open' | 'close'): Promise<void> {
  await perform(() => transitionElectionCandidateCaseWindow(
    electionId, window.case_type, action, window.version,
    action === 'close' ? 'Closed by authorized election administration.' : undefined,
  ), `${window.case_type} filing window ${action}ed.`);
}

async function startReview(item: ElectionCandidateCase): Promise<void> {
  await perform(() => reviewElectionCandidateCase(electionId, item.id, item.version), `Case #${item.id} moved to review.`);
}

async function downloadEvidence(fileId: number, evidenceId: number): Promise<void> {
  busy.value = true; error.value = '';
  try {
    const blob = await downloadFile(fileId);
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `candidate-case-evidence-${evidenceId}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  } catch (reason) { error.value = errorText(reason); }
  finally { busy.value = false; }
}

async function decide(item: ElectionCandidateCase): Promise<void> {
  const evidenceIds = (item.evidence ?? []).map((evidence) => evidence.id);
  if (!evidenceIds.length) { error.value = 'A decision requires evidence belonging to this case.'; return; }
  const rationale = reasons.value[item.id] ?? '';
  if (rationale.trim().length < 10) { error.value = 'Enter a reasoned decision rationale of at least 10 characters.'; return; }
  await perform(() => decideElectionCandidateCase(electionId, item.id, {
    expected_version: item.version,
    outcome: outcomes.value[item.id] ?? 'dismissed',
    rationale,
    evidence_ids: evidenceIds,
  }), `Case #${item.id} decision persisted.`);
}

onMounted(load);
</script>

<template>
  <main class="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
    <header class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 class="text-2xl font-semibold text-slate-900 dark:text-white">Candidate objections and appeals</h1>
        <p class="mt-1 text-sm text-slate-500">{{ election?.title_en || election?.title_am || election?.code }} · authority-backed filing periods and committee case review</p>
      </div>
      <button type="button" class="rounded-lg border px-3 py-2 text-sm disabled:opacity-50" :disabled="loading || busy" @click="load">Refresh</button>
    </header>

    <p v-if="error" role="alert" class="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">{{ error }}</p>
    <p v-if="success" role="status" class="rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-800">{{ success }}</p>
    <p v-if="loading" class="text-sm text-slate-500">Loading persisted case data…</p>

    <section class="grid gap-4 lg:grid-cols-2">
      <article v-for="type in caseTypes" :key="type" class="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
        <div class="flex items-center justify-between">
          <h2 class="font-semibold capitalize">{{ type }} filing period</h2>
          <span class="rounded-full bg-slate-100 px-3 py-1 text-xs dark:bg-slate-800">{{ windows[type]?.status ?? 'not configured' }}</span>
        </div>
        <template v-if="!windows[type] || windows[type]?.status === 'draft'">
          <label class="block text-sm">Opens at<input v-model="opensAt[type]" type="datetime-local" class="mt-1 w-full rounded-lg border p-2" /></label>
          <label class="block text-sm">Closes at<input v-model="closesAt[type]" type="datetime-local" class="mt-1 w-full rounded-lg border p-2" /></label>
          <button type="button" class="rounded-lg bg-slate-900 px-4 py-2 text-sm text-white disabled:opacity-50 dark:bg-white dark:text-slate-900" :disabled="busy" @click="saveWindow(type)">Save authority-backed period</button>
          <button v-if="windows[type]?.status === 'draft'" type="button" class="rounded-lg border px-3 py-2 text-sm disabled:opacity-50" :disabled="busy" @click="transitionWindow(windows[type]!, 'open')">Open period</button>
        </template>
        <template v-else>
          <p class="text-sm text-slate-500">{{ new Date(windows[type]!.opens_at).toLocaleString() }} — {{ new Date(windows[type]!.closes_at).toLocaleString() }}</p>
          <p class="break-all text-xs text-slate-500">Rule {{ windows[type]!.rule_set_version }} · {{ windows[type]!.authority_reference }}</p>
          <button v-if="windows[type]?.status === 'draft'" type="button" class="rounded-lg border px-3 py-2 text-sm" :disabled="busy" @click="transitionWindow(windows[type]!, 'open')">Open period</button>
          <button v-else-if="windows[type]?.status === 'open'" type="button" class="rounded-lg border px-3 py-2 text-sm" :disabled="busy" @click="transitionWindow(windows[type]!, 'close')">Close period</button>
        </template>
      </article>
    </section>

    <section class="space-y-3">
      <h2 class="text-lg font-semibold">Committee case queue ({{ data.cases.length }})</h2>
      <p v-if="!loading && data.cases.length === 0" class="rounded-xl border p-4 text-sm text-slate-500">No objections or appeals have been filed.</p>
      <article v-for="item in data.cases" :key="item.id" class="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <strong class="capitalize">{{ item.case_type }} #{{ item.id }}</strong>
            <p class="text-xs text-slate-500">Candidate #{{ item.candidate_id }} · filer Person #{{ item.filer_person_id }} · {{ new Date(item.filed_at).toLocaleString() }}</p>
          </div>
          <span class="rounded-full bg-slate-100 px-3 py-1 text-xs dark:bg-slate-800">{{ item.status }} · v{{ item.version }}</span>
        </div>
        <p class="whitespace-pre-wrap text-sm">{{ item.grounds }}</p>
        <div class="flex flex-wrap gap-2 text-xs text-slate-500">
          <span v-for="evidence in item.evidence ?? []" :key="evidence.id" class="inline-flex items-center gap-2 rounded border px-2 py-1">
            Evidence #{{ evidence.id }} · file #{{ evidence.file_id }}
            <button type="button" class="underline disabled:opacity-50" :disabled="busy" @click="downloadEvidence(evidence.file_id, evidence.id)">Download</button>
          </span>
        </div>
        <button v-if="item.status === 'submitted'" type="button" class="rounded-lg border px-3 py-2 text-sm disabled:opacity-50" :disabled="busy" @click="startReview(item)">Start review</button>
        <div v-if="item.status === 'under_review'" class="grid gap-3 sm:grid-cols-[180px_1fr_auto]">
          <label class="text-sm">Outcome
            <select v-model="outcomes[item.id]" class="mt-1 w-full rounded-lg border p-2">
              <option value="upheld">Uphold</option>
              <option value="dismissed">Dismiss</option>
            </select>
          </label>
          <label class="text-sm">Reasoned decision
            <textarea v-model="reasons[item.id]" rows="2" class="mt-1 w-full rounded-lg border p-2" />
          </label>
          <button type="button" class="self-end rounded-lg bg-slate-900 px-4 py-2 text-sm text-white disabled:opacity-50 dark:bg-white dark:text-slate-900" :disabled="busy || !(item.evidence?.length)" @click="decide(item)">Record decision</button>
        </div>
        <p class="text-xs text-slate-500">Authority: {{ item.authority_reference }} · Rule {{ item.rule_set_version }} · {{ item.rule_set_digest }}</p>
      </article>
    </section>
  </main>
</template>
