<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import {
  getMyElectionCandidacies,
  recordMyElectionConsent,
  recordMyElectionDeclarations,
  submitMyElectionNomination,
} from '@/features/governance/election-api';
import type { MyElectionCandidacy } from '@/features/governance/election-api';

const language = ref<'en' | 'am'>('en');
const rows = ref<readonly MyElectionCandidacy[]>([]);
const declarationsJson = ref<Record<number, string>>({});
const idempotencyKeys = ref<Record<string, string>>({});
const statements = ref<Record<number, string>>({});
const loading = ref(true);
const busy = ref(false);
const error = ref('');
const success = ref('');

const labels = computed(() => language.value === 'am' ? {
  title: 'የእኔ የቦርድ ዕጩነት',
  description: 'የእርስዎን የዕጩነት ማመልከቻ፣ ፈቃድ እና መግለጫዎች ይመልከቱ።',
  refresh: 'አድስ',
  loading: 'በመጫን ላይ…',
  empty: 'ለእርስዎ የተመዘገበ ዕጩነት ወይም ክፍት የማመልከቻ ጊዜ የለም።',
  submit: 'ራሴን ለዕጩነት አቅርብ',
  statement: 'የዕጩነት ማብራሪያ',
  consent: 'የዕጩነት ፈቃዴን አረጋግጣለሁ',
  declarations: 'የእጩ መግለጫዎች (JSON)',
  save: 'መግለጫዎቼን አስቀምጥ',
  status: 'ሁኔታ',
  window: 'የማመልከቻ ጊዜ',
  opened: 'ይከፈታል',
  closes: 'ይዘጋል',
  noCandidate: 'ገና ማመልከቻ አልቀረበም።',
  identity: 'ማመልከቻው ከተረጋገጠው የእርስዎ የሰው መዝገብ ጋር ተያይዟል።',
  blocked: 'ራስዎን ለዕጩነት ማቅረብ አልተፈቀደም፤ የአክሲዮን መዝገብዎን ያረጋግጡ።',
  retry: 'እንደገና ሞክር',
  error: 'መረጃ ማምጣት ወይም ማስቀመጥ አልተቻለም።',
} : {
  title: 'My board candidacy',
  description: 'Review and manage your own nomination, consent and declarations.',
  refresh: 'Refresh',
  loading: 'Loading…',
  empty: 'No open nomination window or candidacy is linked to your verified identity.',
  submit: 'Submit my candidacy',
  statement: 'Nomination statement',
  consent: 'I confirm my consent to stand as a candidate',
  declarations: 'Candidate declarations (JSON)',
  save: 'Save my declarations',
  status: 'Status',
  window: 'Nomination window',
  opened: 'Opens',
  closes: 'Closes',
  noCandidate: 'No candidacy has been submitted yet.',
  identity: 'This workflow is bound to your verified canonical Person identity.',
  blocked: 'Self-nomination is unavailable for this account. Contact the shareholder registry to verify your individual shareholder link.',
  retry: 'Retry',
  error: 'The request could not be completed.',
});

function idempotencyKey(electionId: number, personId: number): string {
  const storageKey = `arna:election:self-nomination:${electionId}:${personId}`;
  if (idempotencyKeys.value[storageKey]) return idempotencyKeys.value[storageKey];
  try {
    const existing = localStorage.getItem(storageKey);
    if (existing) { idempotencyKeys.value[storageKey] = existing; return existing; }
    const created = crypto.randomUUID();
    idempotencyKeys.value[storageKey] = created;
    localStorage.setItem(storageKey, created);
    return created;
  } catch {
    const created = crypto.randomUUID();
    idempotencyKeys.value[storageKey] = created;
    return created;
  }
}
async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    rows.value = await getMyElectionCandidacies();
    for (const row of rows.value) {
      if (row.candidacy) {
        declarationsJson.value[row.candidacy.id] = JSON.stringify(row.candidacy.declarations ?? {}, null, 2);
      }
    }
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : labels.value.error;
  } finally {
    loading.value = false;
  }
}
async function run(action: () => Promise<unknown>, message: string): Promise<void> {
  busy.value = true;
  error.value = '';
  success.value = '';
  try {
    await action();
    success.value = message;
    await load();
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : labels.value.error;
  } finally {
    busy.value = false;
  }
}
async function nominate(row: MyElectionCandidacy): Promise<void> {
  if (!row.can_self_nominate || !row.nomination_window) return;
  const key = idempotencyKey(row.election.id, row.person_id);
  await run(async () => {
    await submitMyElectionNomination(
      row.election.id,
      row.person_id,
      key,
      statements.value[row.election.id]?.trim() || undefined,
    );
    const storageKey = `arna:election:self-nomination:${row.election.id}:${row.person_id}`;
    delete idempotencyKeys.value[storageKey];
    try { localStorage.removeItem(storageKey); } catch { /* optional browser persistence */ }
  }, 'Your nomination was submitted and saved.');
}
async function consent(row: MyElectionCandidacy): Promise<void> {
  if (!row.candidacy) return;
  await run(() => recordMyElectionConsent(row.election.id, row.candidacy!.id), 'Your candidate consent was recorded.');
}
async function saveDeclarations(row: MyElectionCandidacy): Promise<void> {
  if (!row.candidacy) return;
  let parsed: unknown;
  try { parsed = JSON.parse(declarationsJson.value[row.candidacy.id] ?? '{}'); }
  catch { error.value = 'Declarations must be valid JSON.'; return; }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || Object.keys(parsed).length === 0) {
    error.value = 'Enter at least one declaration field as a JSON object.';
    return;
  }
  await run(
    () => recordMyElectionDeclarations(row.election.id, row.candidacy!.id, parsed as Record<string, unknown>),
    'Your declarations were saved as a new version.',
  );
}
onMounted(load);
</script>

<template>
  <main class="my-election-candidacy">
    <header class="page-header">
      <div>
        <h1>{{ labels.title }}</h1>
        <p>{{ labels.description }}</p>
      </div>
      <div class="actions">
        <button type="button" :disabled="busy || loading" @click="language = language === 'en' ? 'am' : 'en'">{{ language === 'en' ? 'አማ' : 'EN' }}</button>
        <button type="button" :disabled="busy || loading" @click="load">{{ labels.refresh }}</button>
      </div>
    </header>

    <p class="identity-note">{{ labels.identity }}</p>
    <p v-if="loading" role="status">{{ labels.loading }}</p>
    <div v-else>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <p v-if="success" class="success" role="status">{{ success }}</p>
      <p v-if="!rows.length && !error" class="empty">{{ labels.empty }}</p>

      <article v-for="row in rows" :key="row.election.id" class="election-card">
        <h2>{{ row.election.title_en || row.election.title_am || row.election.code }}</h2>
        <p>{{ row.election.code }} · {{ row.election.election_scope }} · {{ row.election.status }}</p>
        <section v-if="row.nomination_window" class="window">
          <h3>{{ labels.window }}</h3>
          <p>{{ labels.opened }}: {{ row.nomination_window.opens_at }}</p>
          <p>{{ labels.closes }}: {{ row.nomination_window.closes_at }}</p>
        </section>

        <section v-if="row.can_self_nominate && !row.candidacy" class="workflow">
          <label>{{ labels.statement }}
            <textarea v-model="statements[row.election.id]" rows="4" maxlength="10000"></textarea>
          </label>
          <button type="button" :disabled="busy" @click="nominate(row)">{{ labels.submit }}</button>
        </section>
        <p v-else-if="!row.candidacy && row.nomination_window" class="notice">{{ labels.blocked }}</p>
        <p v-else-if="!row.candidacy" class="empty">{{ labels.noCandidate }}</p>

        <section v-if="row.candidacy" class="workflow">
          <h3>{{ labels.status }}: {{ row.candidacy.status }}</h3>
          <p>{{ labels.status }}: {{ row.candidacy.consent_status || 'pending' }}</p>
          <button v-if="row.candidacy.consent_status === 'pending'" type="button" :disabled="busy" @click="consent(row)">{{ labels.consent }}</button>
          <label>{{ labels.declarations }}
            <textarea v-model="declarationsJson[row.candidacy.id]" rows="7" spellcheck="false"></textarea>
          </label>
          <button type="button" :disabled="busy" @click="saveDeclarations(row)">{{ labels.save }}</button>
        </section>
      </article>
    </div>
    <button v-if="error && !loading" type="button" :disabled="busy" @click="load">{{ labels.retry }}</button>
  </main>
</template>

<style scoped>
.my-election-candidacy { display: grid; gap: 1.25rem; min-width: 0; }
.page-header { display: flex; justify-content: space-between; align-items: start; gap: 1rem; flex-wrap: wrap; }
.page-header h1, .election-card h2 { margin: 0; }
.page-header p, .election-card p { overflow-wrap: anywhere; }
.actions { display: flex; gap: .5rem; }
.election-card { border: 1px solid var(--arna-color-border, #d5d9df); border-radius: .75rem; padding: 1rem; display: grid; gap: 1rem; }
.window, .workflow { display: grid; gap: .75rem; }
label { display: grid; gap: .4rem; }
textarea { width: 100%; min-height: 5rem; padding: .65rem; border: 1px solid var(--arna-color-border, #d5d9df); border-radius: .5rem; font: inherit; }
button { width: fit-content; min-height: 2.5rem; padding: .5rem .85rem; border: 1px solid var(--arna-color-border, #d5d9df); border-radius: .5rem; background: var(--arna-color-surface, #fff); color: inherit; }
button:disabled { opacity: .6; cursor: not-allowed; }
.identity-note, .notice { padding: .75rem; border-radius: .5rem; background: var(--arna-color-surface-subtle, #f4f5f7); }
.error { color: var(--arna-color-danger, #a21); }
.success { color: var(--arna-color-success, #176b42); }
.empty { color: var(--arna-color-text-secondary, #555); }
</style>
