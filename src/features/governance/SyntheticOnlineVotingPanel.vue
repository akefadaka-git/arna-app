<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  castSyntheticBallot,
  closeSyntheticElection,
  createSyntheticElection,
  getSyntheticElectionTally,
  issueSyntheticCredential,
  type SyntheticElectionTally,
} from './synthetic-election-api';

const syntheticVoters = ['SYNTH-VOTER-101', 'SYNTH-VOTER-102'] as const;
const candidateIds = [11, 12] as const;
const electionId = ref<number | null>(null);
const voterRef = ref<string>(syntheticVoters[0]);
const candidateId = ref<number>(11);
const credential = ref('');
const receipts = ref<string[]>([]);
const tally = ref<SyntheticElectionTally | null>(null);
const status = ref<'not_created' | 'open' | 'closed'>('not_created');
const busy = ref(false);
const error = ref('');
const currentIdempotencyKey = computed(() => `synthetic-${voterRef.value}-candidate-${candidateId.value}`);

async function perform(action: () => Promise<void>): Promise<void> {
  busy.value = true;
  error.value = '';
  try {
    await action();
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Synthetic voting request failed.';
  } finally {
    busy.value = false;
  }
}

function createElection(): Promise<void> {
  return perform(async () => {
    const result = await createSyntheticElection(syntheticVoters, candidateIds);
    electionId.value = result.election_id;
    status.value = 'open';
    credential.value = '';
    receipts.value = [];
    tally.value = null;
  });
}

function issueCredential(): Promise<void> {
  return perform(async () => {
    if (electionId.value === null) throw new Error('Create the synthetic election first.');
    const result = await issueSyntheticCredential(electionId.value, voterRef.value);
    credential.value = result.credential;
  });
}

function castBallot(): Promise<void> {
  return perform(async () => {
    if (electionId.value === null || !credential.value) throw new Error('Issue a synthetic credential first.');
    const result = await castSyntheticBallot(
      electionId.value,
      credential.value,
      candidateId.value,
      currentIdempotencyKey.value,
    );
    if (!receipts.value.includes(result.receipt)) receipts.value.push(result.receipt);
    credential.value = '';
  });
}

function closeElection(): Promise<void> {
  return perform(async () => {
    if (electionId.value === null) throw new Error('Create the synthetic election first.');
    await closeSyntheticElection(electionId.value);
    status.value = 'closed';
  });
}

function loadTally(): Promise<void> {
  return perform(async () => {
    if (electionId.value === null || status.value !== 'closed') throw new Error('Close the synthetic election before tallying.');
    tally.value = await getSyntheticElectionTally(electionId.value);
  });
}
</script>

<template>
  <section class="synthetic-voting-panel" aria-labelledby="synthetic-voting-title">
    <p class="eyebrow">ISOLATED TEST HARNESS · NOT A PRODUCTION FEATURE</p>
    <h2 id="synthetic-voting-title">Synthetic online-voting journey</h2>
    <p class="safeguard">Only fabricated voter references and candidate IDs are accepted. This panel is mounted only by the browser-test harness; production election workspace controls remain disabled.</p>
    <p role="status">Simulation status: <strong>{{ status }}</strong></p>
    <p v-if="error" role="alert">{{ error }}</p>
    <button type="button" :disabled="busy || status !== 'not_created'" @click="createElection">Create synthetic election</button>
    <div class="synthetic-fields">
      <label>
        Synthetic voter reference
        <select v-model="voterRef" :disabled="busy || status !== 'open'">
          <option v-for="voter in syntheticVoters" :key="voter" :value="voter">{{ voter }}</option>
        </select>
      </label>
      <label>
        Candidate ID
        <select v-model.number="candidateId" :disabled="busy || status !== 'open'">
          <option v-for="candidate in candidateIds" :key="candidate" :value="candidate">{{ candidate }}</option>
        </select>
      </label>
    </div>
    <div class="synthetic-actions">
      <button type="button" :disabled="busy || status !== 'open' || !!credential" @click="issueCredential">Issue synthetic credential</button>
      <button type="button" :disabled="busy || status !== 'open' || !credential" @click="castBallot">Cast synthetic ballot</button>
      <button type="button" :disabled="busy || status !== 'open'" @click="closeElection">Close synthetic election</button>
      <button type="button" :disabled="busy || status !== 'closed'" @click="loadTally">View synthetic tally</button>
    </div>
    <p v-if="credential" class="credential-state">Synthetic credential issued and held in memory for this test session.</p>
    <ul v-if="receipts.length" aria-label="Synthetic ballot receipts">
      <li v-for="receipt in receipts" :key="receipt">{{ receipt }}</li>
    </ul>
    <section v-if="tally" class="synthetic-tally" aria-label="Synthetic tally">
      <h3>Verified synthetic tally</h3>
      <p>Total ballots: <strong>{{ tally.ballot_count }}</strong></p>
      <ul>
        <li v-for="candidate in candidateIds" :key="candidate">Candidate {{ candidate }}: {{ tally.votes[candidate] ?? 0 }}</li>
      </ul>
    </section>
  </section>
</template>

<style scoped>
.synthetic-voting-panel { display: grid; gap: .75rem; margin: 1.5rem 0; padding: 1rem; border: 2px dashed #7b8798; border-radius: .9rem; }
.synthetic-voting-panel h2, .synthetic-voting-panel h3, .synthetic-voting-panel p { margin: 0; }
.eyebrow { font-size: .72rem; font-weight: 700; letter-spacing: .1em; }
.safeguard { color: #586477; font-size: .9rem; }
.synthetic-fields, .synthetic-actions { display: flex; flex-wrap: wrap; gap: .75rem; align-items: end; }
.synthetic-fields label { display: grid; gap: .25rem; }
.synthetic-voting-panel select, .synthetic-voting-panel button { min-height: 2.5rem; padding: .45rem .7rem; }
.credential-state { font-size: .9rem; }
.synthetic-tally { border-top: 1px solid #9aa4b2; padding-top: .75rem; }
</style>
