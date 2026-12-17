<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { decideElectionCandidateEligibility, getGovernanceElection, listElectionCandidates } from './election-api';
import type { ElectionCandidate, GovernanceElection } from './election-api';

const electionId = Number(useRoute().params.electionId);
const election = ref<GovernanceElection | null>(null);
const candidates = ref<readonly ElectionCandidate[]>([]);
const selectedId = ref<number | null>(null);
const loading = ref(true);
const busy = ref(false);
const error = ref('');
const success = ref('');
type Draft = { criteria: string; legalBasis: string; notes: string; reviewerRole: string; minutesReference: string; outcome: 'eligible' | 'ineligible' | 'deferred_unresolved'; reason: string; recusal: 'no' | 'yes' | ''; recusalDetails: string; evidenceIds: number[] };
const drafts = reactive<Record<number, Draft>>({});
const selected = computed(() => candidates.value.find((row) => row.id === selectedId.value) ?? null);
const draft = computed(() => selected.value ? drafts[selected.value.id] : null);
const selectedName = computed(() => {
  const p = selected.value?.person;
  return [p?.first_name_am, p?.father_name_am, p?.grandfather_name_am].filter(Boolean).join(' ')
    || [p?.first_name_en, p?.father_name_en, p?.grandfather_name_en].filter(Boolean).join(' ')
    || ('Person #' + (selected.value?.person_id ?? ''));
});
const decidable = (row: ElectionCandidate) => ['eligibility_pending', 'deferred_unresolved'].includes(row.status);
const finalDecision = (row: ElectionCandidate) => ['eligible', 'ineligible'].includes(row.status);

function initDraft(row: ElectionCandidate) {
  if (!drafts[row.id]) drafts[row.id] = {
    criteria: '', legalBasis: '', notes: '', reviewerRole: '', minutesReference: '', outcome: row.status === 'eligible' ? 'eligible' : row.status === 'ineligible' ? 'ineligible' : 'deferred_unresolved', reason: '',
    recusal: '', recusalDetails: '', evidenceIds: row.evidence.map((e) => e.id),
  };
}
function fail(reason: unknown) { return reason instanceof Error ? reason.message : 'Form 03 operation failed.'; }
async function load() {
  loading.value = true; error.value = '';
  try {
    const [detail, rows] = await Promise.all([getGovernanceElection(electionId), listElectionCandidates(electionId)]);
    election.value = detail.election; candidates.value = rows; rows.forEach(initDraft);
    if (!selectedId.value || !rows.some((row) => row.id === selectedId.value)) selectedId.value = rows[0]?.id ?? null;
  } catch (reason) { error.value = fail(reason); }
  finally { loading.value = false; }
}
function toggleEvidence(id: number, checked: boolean) {
  if (!draft.value) return;
  draft.value.evidenceIds = checked ? [...new Set([...draft.value.evidenceIds, id])] : draft.value.evidenceIds.filter((x) => x !== id);
}
function compiledRationale() {
  const d = draft.value!;
  return [
    'FORM 03 — Candidate eligibility review',
    'Applicable criteria reviewed: ' + (d.criteria.trim() || 'Not itemized'),
    'Applicable legal/bylaw basis: ' + (d.legalBasis.trim() || 'Not specified'),
    'Committee review notes: ' + (d.notes.trim() || 'None'),
    'Reviewer committee role: ' + (d.reviewerRole.trim() || 'Not specified'),
    'Committee minutes reference: ' + (d.minutesReference.trim() || 'Not supplied'),
    'Conflict / recusal declaration: ' + (d.recusal === 'no' ? 'No conflict declared; no recusal required.' : d.recusalDetails.trim()),
    'Decision reason: ' + d.reason.trim(),
  ].join('\n');
}
async function submitDecision() {
  const row = selected.value; const d = draft.value;
  if (!row || !d) return;
  if (!decidable(row)) { error.value = 'This candidate is not awaiting an eligibility decision.'; return; }
  if (d.recusal !== 'no') { error.value = d.recusal === 'yes' ? 'A recused reviewer must not decide. Assign an independent authorized reviewer.' : 'Complete the conflict and recusal declaration.'; return; }
  if (!d.criteria.trim() || !d.legalBasis.trim() || !d.reviewerRole.trim() || d.reason.trim().length < 10) { error.value = 'Enter the criteria reviewed, legal/bylaw clause, committee role, and a reasoned decision of at least 10 characters.'; return; }
  if (!d.evidenceIds.length) { error.value = 'Select at least one evidence item belonging to this candidate.'; return; }
  const rationale = compiledRationale();
  if (rationale.length > 2000) { error.value = 'Combined review record exceeds the API 2,000-character limit. Shorten the notes.'; return; }
  busy.value = true; error.value = ''; success.value = '';
  try {
    await decideElectionCandidateEligibility(electionId, row.id, {
      expected_version: row.version, outcome: d.outcome, rationale, evidence_ids: d.evidenceIds,
    });
    success.value = 'Form 03 decision saved. Reviewer identity and decision time are recorded by the API.';
    await load();
  } catch (reason) { error.value = fail(reason); }
  finally { busy.value = false; }
}
function printForm() { window.print(); }
onMounted(load);
</script>

<template>
  <main class="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
    <header class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Maale Arna Share Company · Director Election · Form 03</p>
        <h1 class="mt-1 text-2xl font-semibold text-slate-900 dark:text-white">የዕጩ ብቁነት ማረጋገጫ ቅጽ</h1>
        <p class="mt-1 text-sm text-slate-500">{{ election?.title_am || election?.title_en || election?.code }} · Election #{{ electionId }}</p>
      </div>
      <div class="screen-only flex gap-2">
        <button type="button" class="rounded-lg border px-3 py-2 text-sm" :disabled="loading || busy" @click="load">Refresh</button>
        <button type="button" class="rounded-lg bg-slate-900 px-3 py-2 text-sm text-white dark:bg-white dark:text-slate-900" :disabled="!selected" @click="printForm">Print Form 03</button>
      </div>
    </header>
    <p v-if="error" role="alert" class="screen-only rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">{{ error }}</p>
    <p v-if="success" role="status" class="screen-only rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-800">{{ success }}</p>
    <p v-if="loading" class="text-sm text-slate-500">Loading election and candidate records…</p>
    <p v-if="!loading && !candidates.length" class="rounded-xl border p-4 text-sm text-slate-500">No candidate records are available for this election.</p>
    <section v-if="candidates.length" class="grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
      <aside class="screen-only space-y-2">
        <h2 class="font-semibold">Candidate register</h2>
        <button v-for="row in candidates" :key="row.id" type="button" class="block w-full rounded-lg border p-3 text-left text-sm" :class="selectedId === row.id ? 'border-slate-900 bg-slate-50 dark:border-white dark:bg-slate-800' : 'border-slate-200 dark:border-slate-700'" @click="selectedId = row.id">
          <strong>{{ [row.person?.first_name_am, row.person?.father_name_am, row.person?.grandfather_name_am].filter(Boolean).join(' ') || ('Person #' + row.person_id) }}</strong>
          <span class="mt-1 block text-xs text-slate-500">Candidate #{{ row.id }} · {{ row.status }}</span>
        </button>
      </aside>
      <article v-if="selected && draft" id="form03-print" class="print-sheet space-y-5 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
        <header class="border-b pb-3 text-center dark:border-slate-600">
          <h2 class="font-semibold">ማሌ ዓርና አክሲዮን ማኅበር</h2>
          <p class="text-sm">የዳይሬክተር ምርጫ — ቅጽ 03</p>
          <h3 class="mt-2 text-lg font-semibold">የዕጩ ብቁነት ማረጋገጫ ቅጽ</h3>
        </header>
        <section class="grid gap-3 sm:grid-cols-2 text-sm">
          <h4 class="col-span-full font-semibold">ሀ. የዕጩ መረጃ</h4>
          <div><span class="field-label">የምርጫ ዓመት / መለያ</span><p>{{ election?.code || electionId }}</p></div>
          <div><span class="field-label">የማመልከቻ ቁጥር</span><p>{{ selected.nominations?.[0]?.application_number || '—' }}</p></div>
          <div><span class="field-label">የዕጩ ሙሉ ስም</span><p>{{ selectedName }}</p></div>
          <div><span class="field-label">የዕጩ / የሰው መለያ</span><p>{{ selected.person?.public_id || selected.person_id }}</p></div>
          <div><span class="field-label">የቀረበበት የዳይሬክተር መደብ / የምርጫ ወሰን</span><p>{{ election?.election_scope || election?.election_type || 'በማኅበሩ ሰነድ መሠረት ይሙሉ' }}</p></div>
          <div><span class="field-label">የዕጩ መዝገብ ሁኔታ</span><p>{{ selected.status }} · v{{ selected.version }}</p></div>
        </section>
        <section v-if="selected.decisions?.length" class="rounded-lg border p-3 text-sm">
          <h4 class="font-semibold">የቀድሞ የብቁነት ውሳኔ</h4>
          <p>{{ selected.decisions[selected.decisions.length - 1].outcome }} · {{ selected.decisions[selected.decisions.length - 1].decided_at }}</p>
          <p class="mt-1 whitespace-pre-wrap text-slate-600 dark:text-slate-300">{{ selected.decisions[selected.decisions.length - 1].rationale }}</p>
        </section>
        <section class="space-y-2">
          <h4 class="font-semibold">ለ. የብቁነት ማስረጃ ግምገማ</h4>
          <label class="block text-sm">የተመረመሩ የብቁነት መስፈርቶች<textarea v-model="draft.criteria" rows="3" maxlength="450" class="form-control" placeholder="በተፈጻሚ ሕግና የማኅበሩ ደንብ የተቀመጡትን መስፈርቶች ይጻፉ።" /></label>
          <label class="block text-sm">የሕግ / የመመሥረቻ ሰነድ / የመተዳደሪያ ደንብ አንቀጽ<textarea v-model="draft.legalBasis" rows="2" maxlength="300" class="form-control" placeholder="የሕግ ስም፣ አንቀጽ፣ የሰነድ ማጣቀሻ።" /></label>
          <label class="block text-sm">የኮሚቴ ግምገማ ማስታወሻ<textarea v-model="draft.notes" rows="2" maxlength="300" class="form-control" /></label>
          <label class="block text-sm">የገምጋሚው የኮሚቴ ሚና<input v-model="draft.reviewerRole" maxlength="100" class="form-control" /></label>
          <label class="block text-sm">የስብሰባ ቃለ ጉባኤ ማጣቀሻ<input v-model="draft.minutesReference" maxlength="120" class="form-control" /></label>
        </section>
        <section class="space-y-2">
          <h4 class="font-semibold">ሐ. የተመረጡ ማስረጃዎች</h4>
          <p v-if="!selected.evidence.length" class="text-sm text-amber-700">ለዚህ ዕጩ የተያያዘ ማስረጃ የለም። ውሳኔ ከመስጠት በፊት በተፈቀደው ሂደት ማስረጃ ያያይዙ።</p>
          <label v-for="item in selected.evidence" :key="item.id" class="flex items-center gap-2 text-sm">
            <input type="checkbox" class="screen-only" :checked="draft.evidenceIds.includes(item.id)" @change="toggleEvidence(item.id, ($event.target as HTMLInputElement).checked)" />
            <span>{{ draft.evidenceIds.includes(item.id) ? "☑" : "☐" }} ማስረጃ #{{ item.id }} · {{ item.evidence_type }} · {{ new Date(item.attached_at).toLocaleDateString() }}</span>
          </label>
        </section>
        <section class="space-y-2">
          <h4 class="font-semibold">መ. የጥቅም ግጭት / ከግምገማ መታቀብ</h4>
          <p class="text-xs text-slate-500">የጥቅም ግጭት ወይም የመታቀብ ምክንያት ካለ ውሳኔውን ሌላ ሥልጣን ያለው ገምጋሚ ይወስን።</p>
          <label class="flex items-center gap-2 text-sm"><input v-model="draft.recusal" type="radio" value="no" class="screen-only" /> {{ draft.recusal === "no" ? "☑" : "☐" }} የጥቅም ግጭት / የመታቀብ ምክንያት የለም</label>
          <label class="flex items-center gap-2 text-sm"><input v-model="draft.recusal" type="radio" value="yes" class="screen-only" /> {{ draft.recusal === "yes" ? "☑" : "☐" }} የጥቅም ግጭት / የመታቀብ ምክንያት አለ</label>
          <label v-if="draft.recusal === 'yes'" class="block text-sm">ዝርዝር ማብራሪያ<textarea v-model="draft.recusalDetails" rows="2" maxlength="250" class="form-control" /></label>
        </section>
        <section class="space-y-2">
          <h4 class="font-semibold">ሠ. የኮሚቴ ውሳኔ</h4>
          <div class="grid gap-2 sm:grid-cols-3">
            <label class="flex items-center gap-2 text-sm"><input v-model="draft.outcome" type="radio" value="eligible" class="screen-only" /> {{ draft.outcome === "eligible" ? "☑" : "☐" }} ብቁ ነው</label>
            <label class="flex items-center gap-2 text-sm"><input v-model="draft.outcome" type="radio" value="ineligible" class="screen-only" /> {{ draft.outcome === "ineligible" ? "☑" : "☐" }} ብቁ አይደለም</label>
            <label class="flex items-center gap-2 text-sm"><input v-model="draft.outcome" type="radio" value="deferred_unresolved" class="screen-only" /> {{ draft.outcome === "deferred_unresolved" ? "☑" : "☐" }} ውሳኔው ተላልፏል</label>
          </div>
          <label class="block text-sm">የውሳኔ ምክንያት<textarea v-model="draft.reason" rows="3" maxlength="500" class="form-control" placeholder="የውሳኔውን ሕጋዊና ማስረጃ-ተኮር ምክንያት ይጻፉ።" /></label>
        </section>
        <section class="grid gap-3 border-t pt-3 text-sm sm:grid-cols-2 dark:border-slate-600">
          <div><span class="field-label">የገምጋሚ ስም / የተጠቃሚ መለያ</span><p>በተረጋገጠው የመግቢያ መለያ ከAPI ይመዘገባል።</p></div>
          <div><span class="field-label">የውሳኔ ቀን / ሰዓት</span><p>በAPI የኦዲት መዝገብ ይመዘገባል።</p></div>
          <div><span class="field-label">የገምጋሚ ፊርማ</span><p>የተረጋገጠ የተጠቃሚ መለያ / የዲጂታል ኦዲት መዝገብ</p></div>
          <div><span class="field-label">የስብሰባ ቃለ ጉባኤ ማጣቀሻ</span><p>በማኅበሩ መዝገብ ውስጥ ይመዝገብ።</p></div>
        </section>
        <div class="screen-only flex flex-wrap gap-2 border-t pt-4 dark:border-slate-600">
          <button type="button" class="rounded-lg border px-4 py-2 text-sm" @click="printForm">Print / Save PDF</button>
          <button type="button" class="rounded-lg bg-slate-900 px-4 py-2 text-sm text-white disabled:opacity-50 dark:bg-white dark:text-slate-900" :disabled="busy || !decidable(selected)" @click="submitDecision">{{ busy ? 'Saving…' : 'Record committee decision' }}</button>
          <span v-if="finalDecision(selected)" class="self-center text-sm text-slate-500">Final decision recorded; changes must use the independent objections and appeals process.</span>
        </div>
        <p class="text-xs text-slate-500">ይህ ቅጽ አዲስ የብቁነት መስፈርት አይፈጥርም። ውሳኔው በተረጋገጡ የሕግና የማኅበሩ ሰነዶች ላይ ይመሠረት። የሰብሳቢ መደብ ልዩ የባለአክሲዮን መስፈርት ከአጠቃላይ የዳይሬክተር ብቁነት በተለይ ይመርመር።</p>
      </article>
    </section>
  </main>
</template>

<style scoped>
.field-label { display: block; color: #64748b; font-size: .75rem; }
.form-control { display: block; width: 100%; margin-top: .25rem; border: 1px solid #cbd5e1; border-radius: .5rem; padding: .55rem .7rem; background: transparent; color: inherit; }
@media print {
  :global(body) { background: white !important; color: black !important; }
  :global(body *) { visibility: hidden !important; }
  #form03-print, #form03-print * { visibility: visible !important; }
  #form03-print { position: absolute; inset: 0; width: 100%; border: 0; padding: 0; color: black !important; background: white !important; }
  .screen-only, button, input[type="checkbox"], input[type="radio"] { display: none !important; }
  textarea { border: 0 !important; resize: none; padding: 0 !important; }
  .form-control { border: 0; border-bottom: 1px solid #aaa; border-radius: 0; }
  @page { size: A4; margin: 14mm; }
}
</style>
