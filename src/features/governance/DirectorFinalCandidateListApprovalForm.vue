<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { getGovernanceElection, listElectionCandidates, type ElectionCandidate, type GovernanceElection } from '@/features/governance/election-api';
const route = useRoute();
const electionId = Number(route.params.electionId);
const election = ref<GovernanceElection | null>(null);
const candidates = ref<readonly ElectionCandidate[]>([]);
const selectedIds = ref<number[]>([]);
const meetingDate = ref('');
const minutesReference = ref('');
const resolutionNumber = ref('');
const authorityReference = ref('');
const rationale = ref('');
const loading = ref(false);
const error = ref('');
const latest = (row: ElectionCandidate) => row.decisions?.[row.decisions.length - 1] ?? null;
const eligible = computed(() => candidates.value.filter(row => latest(row)?.outcome === 'eligible'));
const excluded = computed(() => candidates.value.filter(row => latest(row)?.outcome !== 'eligible'));
const name = (row: ElectionCandidate) => [row.person?.first_name_am,row.person?.father_name_am,row.person?.grandfather_name_am].filter(Boolean).join(' ') || 'ስም አልተገኘም';
function toggle(id: number, checked: boolean) { selectedIds.value = checked ? [...selectedIds.value,id] : selectedIds.value.filter(x => x !== id); }
async function load() {
  if (!Number.isInteger(electionId) || electionId < 1) { error.value = 'Invalid election identifier.'; return; }
  loading.value = true; error.value = '';
  try {
    const [detail, rows] = await Promise.all([getGovernanceElection(electionId),listElectionCandidates(electionId)]);
    election.value = detail.election; candidates.value = rows;
    selectedIds.value = rows.filter(row => row.decisions?.[row.decisions.length - 1]?.outcome === 'eligible').map(row => row.id);
  } catch (e) { error.value = e instanceof Error ? e.message : 'የምርጫ መረጃ ማግኘት አልተቻለም።'; }
  finally { loading.value = false; }
}
function printForm() { window.print(); }
onMounted(load);
</script>
<template>
<main class="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
<header class="flex flex-wrap items-start justify-between gap-3">
<div><p class="text-xs uppercase tracking-wide text-slate-500">Maale Arna Share Company · Director Election · Form 04</p><h1 class="mt-1 text-2xl font-semibold">የዕጩ የመጨረሻ ዝርዝር ማጽደቂያ ቅጽ</h1><p class="text-sm text-slate-500">{{ election?.title_am || election?.title_en || election?.code }} · Election #{{ electionId }}</p></div>
<div class="screen-only flex gap-2"><button class="rounded-lg border px-3 py-2 text-sm" :disabled="loading" @click="load">Refresh</button><button class="rounded-lg bg-slate-900 px-3 py-2 text-sm text-white" @click="printForm">Print / Save PDF</button></div>
</header>
<p v-if="error" role="alert" class="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">{{ error }}</p><p v-if="loading" class="text-sm text-slate-500">Loading candidate register…</p>
<section v-if="!loading && candidates.length" id="form04-print" class="space-y-5 rounded-xl border p-4">
<header class="border-b pb-3 text-center"><h2 class="font-semibold">ማሌ ዓርና አክሲዮን ማኅበር</h2><p class="text-sm">የዳይሬክተር ምርጫ — ቅጽ 04</p><h3 class="mt-2 text-lg font-semibold">የዕጩ የመጨረሻ ዝርዝር ማጽደቂያ ቅጽ</h3></header>
<section class="grid gap-3 text-sm sm:grid-cols-2"><h4 class="col-span-full font-semibold">ሀ. የመጨረሻ ዝርዝሩ መሠረት</h4><div><label>የምርጫ መለያ</label><p>{{ election?.code || electionId }}</p></div><div><label>የምርጫ ወሰን / መደብ</label><p>{{ election?.election_scope || election?.election_type }}</p></div>
<label>የስብሰባ ቀን<input v-model="meetingDate" type="date" class="field screen-only"/><span class="print-only">{{ meetingDate || '________________' }}</span></label>
<label>የቃለ ጉባኤ ቁጥር<input v-model="minutesReference" class="field screen-only"/><span class="print-only">{{ minutesReference || '________________' }}</span></label>
<label>የውሳኔ ቁጥር<input v-model="resolutionNumber" class="field screen-only"/><span class="print-only">{{ resolutionNumber || '________________' }}</span></label>
<label>የሥልጣን / ሕግ ማጣቀሻ<input v-model="authorityReference" class="field screen-only"/><span class="print-only">{{ authorityReference || '________________' }}</span></label></section>
<section class="space-y-2"><h4 class="font-semibold">ሀ. ለድምፅ መስጫ የቀረቡ ዕጩዎች</h4><p class="text-xs text-slate-500">በቅጽ 03 የመጨረሻ ውሳኔ “eligible” የተመዘገበላቸው ዕጩዎች ብቻ ይቀርባሉ።</p>
<div class="overflow-x-auto"><table class="w-full text-left text-sm"><thead><tr><th>ምርጫ</th><th>ሙሉ ስም</th><th>መለያ</th><th>ማመልከቻ</th><th>የብቁነት ውሳኔ</th><th>የውሳኔ ማጣቀሻ</th></tr></thead><tbody><tr v-for="row in eligible" :key="row.id" class="border-t"><td><input type="checkbox" class="screen-only" :checked="selectedIds.includes(row.id)" @change="toggle(row.id,($event.target as HTMLInputElement).checked)"/><span class="print-only">☑</span></td><td>{{ name(row) }}</td><td>{{ row.person?.public_id || row.person_id }}</td><td>{{ row.nominations?.[0]?.application_number || '—' }}</td><td>{{ latest(row)?.outcome }}</td><td>#{{ latest(row)?.id }} · {{ latest(row)?.decided_at }}</td></tr></tbody></table></div><p>የተመረጡ ዕጩዎች ብዛት፦ <strong>{{ selectedIds.length }}</strong></p><p v-if="!eligible.length" class="text-amber-700">ብቁ ዕጩ አልተገኘም።</p></section>
<section><h4 class="font-semibold">ለ. ያልተካተቱ / የተገደቡ መዝገቦች</h4><ul class="list-disc pl-5 text-sm"><li v-for="row in excluded" :key="row.id">{{ name(row) }} — {{ latest(row)?.outcome || 'የብቁነት ውሳኔ የለም' }}</li></ul></section>
<section class="space-y-2"><h4 class="font-semibold">ሐ. የኮሚቴ ማረጋገጫ</h4><p>☐ የተካተቱት ዕጩዎች ብቁነታቸው ተረጋግጧል።</p><p>☐ የተቃውሞና ይግባኝ ጉዳዮች ተመርምረዋል።</p><p>☐ የጥቅም ግጭት ያለባቸው አባላት ተቆጥበዋል።</p><p>☐ ዝርዝሩ ከተረጋገጡ ሕጎችና የማኅበሩ ሰነዶች ጋር ተጣጥሟል።</p></section>
<section class="space-y-2"><h4 class="font-semibold">መ. የኮሚቴ ውሳኔ</h4><p>☐ ጸድቋል　 ☐ ለማስተካከያ ተመልሷል　 ☐ ውሳኔው ተላልፏል</p><label>የውሳኔ ምክንያት<textarea v-model="rationale" rows="3" maxlength="2000" class="field screen-only"/></label><p class="print-only whitespace-pre-wrap">{{ rationale || '____________________________' }}</p></section>
<section class="grid gap-3 border-t pt-3 text-sm sm:grid-cols-2"><h4 class="col-span-full font-semibold">ረ. የአባላት ማረጋገጫና ፊርማ</h4><p>የሰብሳቢ ስምና ፊርማ፦ __________________</p><p>የጸሐፊ ስምና ፊርማ፦ __________________</p><p>የአባላት ማረጋገጫ / ፊርማ፦ _____________</p><p>የማጽደቂያ ቀን፦ __________________</p></section>
<p class="text-xs text-slate-500">ይህ የዲጂታል ቅጽ ረቂቅ ነው። የመጨረሻ ማጽደቂያ ማስቀመጫ የAPI አገልግሎት እስኪጠናቀቅና እስኪረጋገጥ ድረስ ውሳኔ እንደተመዘገበ አይቆጠርም።</p>
</section><p v-if="!loading && !candidates.length && !error" class="rounded-xl border p-4 text-sm">No candidate records are available.</p>
</main></template>
<style scoped>
.field{display:block;width:100%;margin-top:.25rem;border:1px solid #cbd5e1;border-radius:.5rem;padding:.55rem;background:transparent;color:inherit}.print-only{display:none}
@media print{:global(body){background:white!important;color:black!important}:global(body *){visibility:hidden!important}#form04-print,#form04-print *{visibility:visible!important}#form04-print{position:absolute;inset:0;width:100%;border:0;padding:0;color:black!important;background:white!important}.screen-only,button{display:none!important}.print-only{display:inline!important}.field{display:none!important}@page{size:A4;margin:14mm}}
</style>