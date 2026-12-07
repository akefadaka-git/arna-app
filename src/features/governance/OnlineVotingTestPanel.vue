<script setup lang="ts">
import { ref } from 'vue';
import {
  issueOnlineVotingTestCredential,
  castOnlineVotingTestBallot,
  verifyOnlineVotingTestReceipt,
} from './election-api';

const props = defineProps<{ electionId: number }>();
const shareholderId = ref(1);
const selections = ref('11,14');
const credential = ref('');
const receipt = ref('');
const notice = ref('');
const error = ref('');
const busy = ref(false);

async function issue(): Promise<void> {
  busy.value = true; error.value = ''; notice.value = '';
  try {
    const result = await issueOnlineVotingTestCredential(props.electionId, shareholderId.value);
    credential.value = result.credential;
    notice.value = result.warning;
  } catch {
    error.value = 'Credential issuance is unavailable. Confirm the isolated test API is enabled.';
  } finally { busy.value = false; }
}

async function cast(): Promise<void> {
  busy.value = true; error.value = ''; notice.value = '';
  try {
    const choices = selections.value.split(',').map((value) => Number(value.trim()));
    if (!choices.length || choices.some((value) => !Number.isSafeInteger(value) || value < 1)) throw new Error('Invalid choices');
    const result = await castOnlineVotingTestBallot(
      props.electionId, credential.value, choices, `browser-e2e-${crypto.randomUUID()}`,
    );
    receipt.value = result.receipt;
    credential.value = '';
    notice.value = 'Synthetic ballot submitted. Save the receipt for verification.';
  } catch {
    error.value = 'Ballot submission failed or the credential has already been used.';
  } finally { busy.value = false; }
}

async function verify(): Promise<void> {
  busy.value = true; error.value = ''; notice.value = '';
  try {
    const result = await verifyOnlineVotingTestReceipt(props.electionId, receipt.value);
    notice.value = result.valid ? 'Receipt verified.' : 'Receipt could not be verified.';
  } catch { error.value = 'Receipt verification failed.'; }
  finally { busy.value = false; }
}
</script>

<template>
  <section class="online-voting-test-panel" aria-labelledby="online-voting-test-title">
    <h3 id="online-voting-test-title">Isolated online-voting test harness</h3>
    <p role="note">Synthetic test data only. The API rejects these operations unless APP_ENV=testing and ARNA_ONLINE_VOTING_TEST_ENABLED=true. This panel does not enable production voting.</p>
    <label> Synthetic shareholder ID
      <input v-model.number="shareholderId" type="number" min="1" required>
    </label>
    <button type="button" :disabled="busy || !Number.isSafeInteger(shareholderId) || shareholderId < 1" @click="issue">Issue test credential</button>
    <label>One-time credential
      <input v-model="credential" type="password" autocomplete="off" aria-label="One-time credential">
    </label>
    <label>Candidate IDs (comma separated)
      <input v-model="selections" autocomplete="off">
    </label>
    <button type="button" :disabled="busy || !credential" @click="cast">Cast synthetic ballot</button>
    <label>Ballot receipt
      <input v-model="receipt" autocomplete="off">
    </label>
    <button type="button" :disabled="busy || !receipt" @click="verify">Verify receipt</button>
    <p v-if="notice" role="status">{{ notice }}</p>
    <p v-if="error" role="alert">{{ error }}</p>
  </section>
</template>

<style scoped>
.online-voting-test-panel { display: grid; gap: .65rem; padding: 1rem; border: 1px dashed var(--color-border, #9aa4b2); border-radius: .7rem; }
.online-voting-test-panel label { display: grid; gap: .3rem; }
.online-voting-test-panel input { max-width: 34rem; padding: .5rem; border: 1px solid var(--color-border, #cbd2dd); border-radius: .4rem; background: var(--color-surface, white); color: inherit; }
.online-voting-test-panel button { justify-self: start; border: 1px solid var(--color-border, #cbd2dd); border-radius: .5rem; padding: .55rem .8rem; background: transparent; color: inherit; }
</style>
