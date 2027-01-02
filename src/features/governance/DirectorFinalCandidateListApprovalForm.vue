<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import {
  getGovernanceElection,
  getElectionFinalCandidateListApproval,
  recordElectionFinalCandidateListApproval,
  type GovernanceElection,
  type FinalCandidateListApproval,
  type FinalCandidateListApprovalState,
  type FinalCandidateListRegisterRow,
} from '@/features/governance/election-api';

const route = useRoute();
const electionId = Number(route.params.electionId);
const election = ref<GovernanceElection | null>(null);
const approvalState = ref<FinalCandidateListApprovalState | null>(null);
const approval = ref<FinalCandidateListApproval | null>(null);
const meetingDate = ref('');
const minutesReference = ref('');
const resolutionNumber = ref('');
const authorityReference = ref('');
const nominationClosureReference = ref('');
const eligibilityReference = ref('');
const casesReference = ref('');
const rationale = ref('');
const decision = ref<'approved' | 'returned' | 'deferred'>('approved');
const attestations = ref({
  eligibility_verified: false,
  cases_resolved: false,
  recusals_checked: false,
  authority_verified: false,
});
const loading = ref(false);
const saving = ref(false);
const error = ref('');
const success = ref('');
const latestVersion = computed(() => approvalState.value?.latest_version ?? 0);
const finalized = computed(() => approval.value?.decision === 'approved');
const savedSnapshot = computed(() => approval.value?.candidate_snapshot as {
  candidates?: readonly FinalCandidateListRegisterRow[];
  excluded_candidates?: readonly FinalCandidateListRegisterRow[];
} | undefined);
const eligible = computed(() => finalized.value && savedSnapshot.value?.candidates
  ? savedSnapshot.value.candidates
  : approvalState.value?.eligible_candidates ?? []);
const excluded = computed(() => finalized.value && savedSnapshot.value?.excluded_candidates
  ? savedSnapshot.value.excluded_candidates
  : approvalState.value?.excluded_candidates ?? []);
const canSubmit = computed(() => !loading.value && !saving.value && !finalized.value && eligible.value.length > 0);
const name = (row: { first_name_am: string | null; father_name_am: string | null; grandfather_name_am: string | null }) => [row.first_name_am,row.father_name_am,row.grandfather_name_am].filter(Boolean).join(' ') || 'ስም አልተገኘም';

async function load() {
  if (!Number.isInteger(electionId) || electionId < 1) { error.value = 'Invalid election identifier.'; return; }
  loading.value = true; error.value = ''; success.value = '';
  try {
    const [detail, state] = await Promise.all([
      getGovernanceElection(electionId),
      getElectionFinalCandidateListApproval(electionId),
    ]);
    election.value = detail.election;
    approvalState.value = state;
    approval.value = state.approval;
    authorityReference.value = state.approval?.authority_reference || detail.election.authority_reference || '';
    if (state.approval) {
      meetingDate.value = state.approval.meeting_date;
      minutesReference.value = state.approval.minutes_reference;
      resolutionNumber.value = state.approval.resolution_number;
      nominationClosureReference.value = state.approval.nomination_closure_reference;
      eligibilityReference.value = state.approval.eligibility_reference;
      casesReference.value = state.approval.cases_reference;
      rationale.value = state.approval.rationale;
      decision.value = state.approval.decision;
      attestations.value = {
        eligibility_verified: state.approval.attestations.eligibility_verified === true,
        cases_resolved: state.approval.attestations.cases_resolved === true,
        recusals_checked: state.approval.attestations.recusals_checked === true,
        authority_verified: state.approval.attestations.authority_verified === true,
      };
    }
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'የምርጫና የቅጽ 04 መረጃ ማግኘት አልተቻለም።';
  } finally { loading.value = false; }
}

async function submitApproval() {
  if (!approvalState.value || !canSubmit.value) return;
  saving.value = true; error.value = ''; success.value = '';
  try {
    const saved = await recordElectionFinalCandidateListApproval(electionId, {
      expected_version: latestVersion.value,
      decision: decision.value,
      meeting_date: meetingDate.value,
      minutes_reference: minutesReference.value.trim(),
      resolution_number: resolutionNumber.value.trim(),
      authority_reference: authorityReference.value.trim(),
      nomination_closure_reference: nominationClosureReference.value.trim(),
      eligibility_reference: eligibilityReference.value.trim(),
      cases_reference: casesReference.value.trim(),
      candidate_ids: approvalState.value.eligible_candidates.map(row => row.candidate_id),
      attestations: { ...attestations.value },
      rationale: rationale.value.trim(),
    });
    approval.value = saved;
    await load();
    success.value = 'የቅጽ 04 ውሳኔ በማኅደር ተመዝግቧል።';
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'ውሳኔውን ማስቀመጥ አልተቻለም። መረጃውን አድስና እንደገና አረጋግጥ።';
  } finally { saving.value = false; }
}
function printForm() { window.print(); }
onMounted(load);
</script>

<template>
<main class="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
<header class="flex flex-wrap items-start justify-between gap-3">
<div><p class="text-xs uppercase tracking-wide text-slate-500">Maale Arna Share Company · Director Election · Form 04</p><h1 class="mt-1 text-2xl font-semibold">የዕጩ የመጨረሻ ዝርዝር ማጽደቂያ ቅጽ</h1><p class="text-sm text-slate-500">{{ election?.title_am || election?.title_en || election?.code }} · Election #{{ electionId }}</p></div>
<div class="screen-only flex gap-2"><button class="rounded-lg border px-3 py-2 text-sm" :disabled="loading || saving" @click="load">Refresh</button><button class="rounded-lg border px-3 py-2 text-sm" @click="printForm">Print / Save PDF</button></div>
</header>
<p v-if="error" role="alert" class="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">{{ error }}</p>
<p v-if="success" role="status" class="rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-800">{{ success }}</p>
<p v-if="loading" class="text-sm text-slate-500">Loading election, eligibility, appeal and approval records…</p>
<section v-if="!loading && approvalState" id="form04-print" class="space-y-5 rounded-xl border p-4">
<header class="border-b pb-3 text-center"><h2 class="font-semibold">ማሌ ዓርና አክሲዮን ማኅበር</h2><p class="text-sm">የዳይሬክተር ምርጫ — ቅጽ 04</p><h3 class="mt-2 text-lg font-semibold">የዕጩ የመጨረሻ ዝርዝር ማጽደቂያ ቅጽ</h3></header>
<section class="grid gap-3 text-sm sm:grid-cols-2">
<h4 class="col-span-full font-semibold">ሀ. የመጨረሻ ዝርዝሩ መሠረት</h4>
<div><label>የምርጫ መለያ</label><p>{{ election?.code || electionId }}</p></div><div><label>የምርጫ ወሰን / መደብ</label><p>{{ election?.election_scope || election?.election_type }}</p></div>
<label>የስብሰባ ቀን<input v-model="meetingDate" type="date" class="field screen-only" :disabled="finalized"/><span class="print-only">{{ meetingDate || '________________' }}</span></label>
<label>የቃለ ጉባኤ ቁጥር<input v-model="minutesReference" class="field screen-only" :disabled="finalized"/><span class="print-only">{{ minutesReference || '________________' }}</span></label>
<label>የውሳኔ ቁጥር<input v-model="resolutionNumber" class="field screen-only" :disabled="finalized"/><span class="print-only">{{ resolutionNumber || '________________' }}</span></label>
<label>የሥልጣን / ሕግ ማጣቀሻ<input v-model="authorityReference" class="field screen-only" readonly :disabled="finalized"/><span class="print-only">{{ authorityReference || '________________' }}</span></label>
<label>የእጩ ማቅረቢያ መዝጊያ ማጣቀሻ<input v-model="nominationClosureReference" class="field screen-only" :disabled="finalized"/><span class="print-only">{{ nominationClosureReference || '________________' }}</span></label>
<label>የቅጽ 03 ብቁነት መዝገብ ማጣቀሻ<input v-model="eligibilityReference" class="field screen-only" :disabled="finalized"/><span class="print-only">{{ eligibilityReference || '________________' }}</span></label>
<label>የተቃውሞ / ይግባኝ መዝገብ ማጣቀሻ<input v-model="casesReference" class="field screen-only" :disabled="finalized"/><span class="print-only">{{ casesReference || '________________' }}</span></label>
</section>
<section class="space-y-2">
<h4 class="font-semibold">ለ. ለድምፅ መስጫ የቀረቡ ዕጩዎች</h4>
<p class="text-xs text-slate-500">የAPI መዝገቡ የመጨረሻ የብቁነት ውሳኔ “eligible” የሆኑትን ብቻ ያቀርባል፤ ዝርዝሩ በማስቀመጫ ጊዜ ከአገልጋዩ መዝገብ ጋር ይወዳደራል።</p>
<div class="overflow-x-auto"><table class="w-full text-left text-sm"><thead><tr><th>ተካትቷል</th><th>ሙሉ ስም</th><th>መለያ</th><th>ማመልከቻ</th><th>የብቁነት ውሳኔ</th><th>የውሳኔ ማጣቀሻ</th></tr></thead><tbody><tr v-for="row in eligible" :key="row.candidate_id" class="border-t"><td>☑</td><td>{{ name(row) }}</td><td>{{ row.person_public_id || row.person_id }}</td><td>{{ row.application_number || '—' }}</td><td>{{ row.eligibility_outcome }}</td><td>#{{ row.eligibility_decision_id }} · {{ row.eligibility_decided_at }}</td></tr></tbody></table></div>
<p>በዝርዝሩ የተካተቱ ዕጩዎች ብዛት፦ <strong>{{ eligible.length }}</strong></p><p v-if="!eligible.length" class="text-amber-700">በአገልጋዩ መዝገብ የተረጋገጠ ብቁ ዕጩ የለም፤ ማጽደቅ አይቻልም።</p>
</section>
<section><h4 class="font-semibold">ሐ. ያልተካተቱ / የተገደቡ መዝገቦች</h4><ul class="list-disc pl-5 text-sm"><li v-for="row in excluded" :key="row.candidate_id">{{ name(row) }} — {{ row.exclusion_reason || row.eligibility_outcome || row.candidate_status }}</li></ul></section>
<section class="space-y-2"><h4 class="font-semibold">መ. የኮሚቴ ማረጋገጫ</h4>
<label class="flex items-start gap-2"><input v-model="attestations.eligibility_verified" type="checkbox" class="mt-1 screen-only" :disabled="finalized"/><span class="print-only">{{ attestations.eligibility_verified ? '☑' : '☐' }}</span><span>የተካተቱት ዕጩዎች በቅጽ 03 የተመዘገበ ብቁነት ተረጋግጧል።</span></label>
<label class="flex items-start gap-2"><input v-model="attestations.cases_resolved" type="checkbox" class="mt-1 screen-only" :disabled="finalized"/><span class="print-only">{{ attestations.cases_resolved ? '☑' : '☐' }}</span><span>የተቃውሞና ይግባኝ መዝገቦች ተዘግተው የተረጋገጡ ናቸው።</span></label>
<label class="flex items-start gap-2"><input v-model="attestations.recusals_checked" type="checkbox" class="mt-1 screen-only" :disabled="finalized"/><span class="print-only">{{ attestations.recusals_checked ? '☑' : '☐' }}</span><span>የጥቅም ግጭት፣ መታቀብ፣ የዕጩነትና የአቅራቢነት ግንኙነቶች ተፈትሸዋል።</span></label>
<label class="flex items-start gap-2"><input v-model="attestations.authority_verified" type="checkbox" class="mt-1 screen-only" :disabled="finalized"/><span class="print-only">{{ attestations.authority_verified ? '☑' : '☐' }}</span><span>የምርጫው ሥልጣንና የሕግ ማጣቀሻ ተረጋግጧል።</span></label>
</section>
<section class="space-y-2"><h4 class="font-semibold">ሠ. የኮሚቴ ውሳኔ</h4>
<div class="screen-only flex flex-wrap gap-4"><label><input v-model="decision" type="radio" value="approved" :disabled="finalized"/> ጸድቋል</label><label><input v-model="decision" type="radio" value="returned" :disabled="finalized"/> ለማስተካከያ ተመልሷል</label><label><input v-model="decision" type="radio" value="deferred" :disabled="finalized"/> ውሳኔው ተላልፏል</label></div>
<p class="print-only">ውሳኔ፦ {{ decision === 'approved' ? 'ጸድቋል' : decision === 'returned' ? 'ለማስተካከያ ተመልሷል' : 'ውሳኔው ተላልፏል' }}</p>
<label>የውሳኔ ምክንያት<textarea v-model="rationale" rows="3" maxlength="2000" class="field screen-only" :disabled="finalized"/><span class="print-only whitespace-pre-wrap">{{ rationale || '____________________________' }}</span></label>
</section>
<section class="space-y-2 border-t pt-3 text-sm"><h4 class="font-semibold">ረ. የአባላት ማረጋገጫና ፊርማ</h4><div class="grid gap-3 sm:grid-cols-2"><p>የሰብሳቢ ስምና ፊርማ፦ ______________________________</p><p>የጸሐፊ ስምና ፊርማ፦ ______________________________</p></div><div class="overflow-x-auto"><table class="w-full text-left text-xs"><thead><tr><th>ስም</th><th>የኮሚቴ ሚና</th><th>የጥቅም ግጭት / መታቀብ</th><th>ፊርማ</th><th>ቀን</th></tr></thead><tbody><tr v-for="index in 4" :key="index" class="border-t"><td>________________</td><td>________________</td><td>________________</td><td>________________</td><td>__________</td></tr></tbody></table></div><p>የማጽደቂያ ቀን፦ ______________________________</p></section>
<section v-if="approval" class="rounded-lg border p-3 text-sm"><h4 class="font-semibold">የተመዘገበ የዲጂታል ውሳኔ</h4><p>የውሳኔ ቁጥር፦ {{ approval.version }} · ውሳኔ፦ {{ approval.decision }} · የተመዘገበበት ቀን፦ {{ approval.recorded_at }}</p><p>የተመዘገበው በተጠቃሚ መለያ፦ {{ approval.recorded_by_user_id }}</p><p class="break-all">የዕጩ ማኅደር ዲጂታል ማረጋገጫ፦ {{ approval.candidate_snapshot_digest }}</p><p v-if="finalized" class="font-semibold">ይህ የጸደቀ ውሳኔ የማይቀየር ነው።</p></section>
<p class="text-xs text-slate-500">ዲጂታል ውሳኔው በተጠቀመው የተረጋገጠ የኮሚቴ አባል መለያ ይመዘገባል፤ የሌሎች አባላትን ፊርማ በስማቸው አይፈጥርም። የሕግ ወይም የማኅበሩ ሰነዶች የሚጠይቁት የኮሚቴ ድምፅ/ኮረም ማረጋገጫ በተለየ የሥልጣን ሂደት መረጋገጥ አለበት።</p>
</section>
<div class="screen-only flex flex-wrap items-center gap-3"><button class="rounded-lg bg-slate-900 px-4 py-2 text-sm text-white disabled:opacity-50" :disabled="!canSubmit" @click="submitApproval">{{ saving ? 'Saving…' : 'Record committee decision' }}</button><span v-if="finalized" class="text-sm text-slate-600">Final approval is locked against replacement.</span><span class="text-xs text-slate-500">Expected approval version: {{ latestVersion }}</span></div>
<p v-if="!loading && approvalState && !eligible.length && !excluded.length && !error" class="rounded-xl border p-4 text-sm">No candidate records are available.</p>
</main>
</template>
<style scoped>
.field{display:block;width:100%;margin-top:.25rem;border:1px solid #cbd5e1;border-radius:.5rem;padding:.55rem;background:transparent;color:inherit}.print-only{display:none}
@media print{:global(body){background:white!important;color:black!important}:global(body *){visibility:hidden!important}#form04-print,#form04-print *{visibility:visible!important}#form04-print{position:absolute;inset:0;width:100%;border:0;padding:0;color:black!important;background:white!important}.screen-only,button{display:none!important}.print-only{display:inline!important}.field{display:none!important}@page{size:A4;margin:14mm}}
</style>