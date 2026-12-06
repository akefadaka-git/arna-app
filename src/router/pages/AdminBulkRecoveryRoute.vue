<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import { issueRecoveryBatch, previewAllActiveRecoveryBatch, previewRecoveryBatch, requestRecoveryStepUpChallenge, verifyRecoveryStepUpChallenge } from '@/features/auth/service';
import type { RecoveryBatchItem, RecoveryPreview } from '@/features/auth/api';

const userIdsText = ref('');
const preview = ref<RecoveryPreview | null>(null);
const items = ref<readonly RecoveryBatchItem[]>([]);
const expiresIn = ref(0);
const deliveryNotice = ref('');
const approvalCode = ref('');
const challengeToken = ref('');
const challengeDestination = ref('');
const channel = ref<'email' | 'sms'>('email');
const currentPassword = ref('');
const loadingPreview = ref(false);
const issuing = ref(false);
const error = ref('');
const copied = ref(false);

const userIds = computed(() => {
  const raw = userIdsText.value.split(/[\s,;]+/).map((part) => part.trim()).filter(Boolean);
  const parsed = raw.map(Number);
  if (parsed.some((value) => !Number.isSafeInteger(value) || value < 1)) return [];
  return [...new Set(parsed)].sort((a, b) => a - b);
});

async function loadPreview(): Promise<void> {
  if (!userIds.value.length || userIds.value.length > 250) {
    error.value = 'Enter 1–250 distinct positive user IDs.';
    return;
  }
  loadingPreview.value = true;
  error.value = '';
  items.value = [];
  preview.value = null;
  challengeToken.value = '';
  approvalCode.value = '';
  currentPassword.value = '';
  try {
    preview.value = await previewRecoveryBatch(userIds.value);
  } catch {
    error.value = 'The account preview failed. Confirm your super-administrator role and tenant context.';
  } finally {
    loadingPreview.value = false;
  }
}

async function loadAllActivePreview(): Promise<void> {
  loadingPreview.value = true;
  error.value = '';
  items.value = [];
  preview.value = null;
  challengeToken.value = '';
  approvalCode.value = '';
  try {
    preview.value = await previewAllActiveRecoveryBatch();
    userIdsText.value = preview.value.eligible.map((user) => String(user.id)).join(', ');
  } catch {
    error.value = 'The all-active account preview failed or exceeds the safe batch limit.';
  } finally {
    loadingPreview.value = false;
  }
}

async function requestApprovalCode(): Promise<void> {
  if (!preview.value || preview.value.eligible_count < 1) return;
  error.value = '';
  try {
    const ids = preview.value.eligible.map((user) => user.id);
    const challenge = await requestRecoveryStepUpChallenge(ids, channel.value);
    challengeToken.value = challenge.challenge_token;
    challengeDestination.value = challenge.destination;
  } catch {
    error.value = 'The security code could not be sent. Confirm that your administrator contact channel is verified.';
  }
}

async function issueTokens(): Promise<void> {
  if (!preview.value || preview.value.eligible_count < 1 || issuing.value) return;
  if (!challengeToken.value || !/^\\d{6}$/.test(approvalCode.value.trim()) || !currentPassword.value) {
    error.value = 'Request a security code, then enter it with your current administrator password.';
    return;
  }
  issuing.value = true;
  error.value = '';
  copied.value = false;
  try {
    const ids = preview.value.eligible.map((user) => user.id);
    const grant = await verifyRecoveryStepUpChallenge({
      user_ids: ids,
      challenge_token: challengeToken.value,
      code: approvalCode.value.trim(),
      knowledge_proof: currentPassword.value,
    });
    const result = await issueRecoveryBatch({
      user_ids: ids,
      step_up_token: grant.step_up_token,
    });
    items.value = result.items;
    expiresIn.value = result.expires_in_minutes;
    deliveryNotice.value = result.delivery_notice;
    approvalCode.value = '';
    challengeToken.value = '';
    currentPassword.value = '';
  } catch {
    challengeToken.value = '';
    approvalCode.value = '';
    currentPassword.value = '';
    error.value = 'Approval or issuance failed. Request a fresh security code and retry after checking the password and target set.';
  } finally {
    issuing.value = false;
  }
}

async function copyManifest(): Promise<void> {
  if (!items.value.length) return;
  const text = items.value.map((item) => `${item.email}\t${item.recovery_token}`).join('\n');
  try {
    await navigator.clipboard.writeText(text);
    copied.value = true;
  } catch {
    error.value = 'Clipboard access was denied. Copy the displayed tokens manually from this screen.';
  }
}

onBeforeUnmount(() => {
  // One-time credentials are deliberately kept only in component memory.
  items.value = [];
  challengeToken.value = '';
  approvalCode.value = '';
  currentPassword.value = '';
});
</script>

<template>
  <main class="recovery-page">
    <header>
      <p class="eyebrow">ARNA · SECURITY ADMINISTRATION</p>
      <h1>Bulk account recovery</h1>
      <p>Issue unique, expiring, single-use recovery tokens. You must independently verify each account holder and deliver the token through a secure channel.</p>
    </header>

    <section class="panel">
      <h2>1. Select accounts</h2>
      <label for="user-ids">User IDs (comma, space or newline separated)</label>
      <textarea id="user-ids" v-model="userIdsText" rows="4" placeholder="26, 27, 28" :disabled="items.length > 0"></textarea>
      <button type="button" @click="loadPreview" :disabled="loadingPreview || items.length > 0">
        {{ loadingPreview ? 'Checking accounts…' : 'Preview eligible accounts' }}
      </button>
      <button type="button" class="secondary" @click="loadAllActivePreview" :disabled="loadingPreview || items.length > 0">
        Preview all active accounts
      </button>
      <div v-if="preview" class="preview">
        <div class="counts">
          <span><strong>{{ preview.eligible_count }}</strong> eligible</span>
          <span><strong>{{ preview.pending_count }}</strong> already pending</span>
          <span><strong>{{ preview.excluded_count }}</strong> excluded</span>
        </div>
        <ul>
          <li v-for="user in preview.eligible" :key="user.id">#{{ user.id }} · {{ user.name }} · {{ user.email }}</li>
        </ul>
      </div>
    </section>

    <section v-if="preview && preview.eligible_count > 0 && !items.length" class="panel">
      <h2>2. Approve exact target set</h2>
      <p>Approval requires a one-time code sent to your verified administrator contact and your current administrator password. The approval is bound to this exact user-ID set.</p>
      <label for="channel">Verified delivery channel</label>
      <select id="channel" v-model="channel">
        <option value="email">Verified email</option>
        <option value="sms">Verified SMS</option>
      </select>
      <button type="button" @click="requestApprovalCode">Send administrator security code</button>
      <p v-if="challengeDestination" role="status">Code sent to {{ challengeDestination }}. It expires shortly.</p>
      <label for="approval-code">Security code</label>
      <input id="approval-code" v-model="approvalCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" />
      <label for="current-password">Current administrator password</label>
      <input id="current-password" v-model="currentPassword" type="password" autocomplete="current-password" />
      <button type="button" @click="issueTokens" :disabled="issuing || !challengeToken">
        {{ issuing ? 'Issuing one-time tokens…' : 'Verify and issue tokens' }}
      </button>
    </section>

    <section v-if="items.length" class="panel issued">
      <h2>3. One-time distribution manifest</h2>
      <p><strong>Expires in {{ expiresIn }} minutes.</strong> These tokens are shown only in this screen and are never stored in plaintext or emailed automatically.</p>
      <p>{{ deliveryNotice }}</p>
      <button type="button" @click="copyManifest">{{ copied ? 'Copied' : 'Copy email and token list' }}</button>
      <div class="token-list">
        <article v-for="item in items" :key="item.user_id">
          <strong>{{ item.email }}</strong>
          <code>{{ item.recovery_token }}</code>
        </article>
      </div>
      <p class="warning">After distributing these credentials, close this page. Do not send a token to an unverified recipient or place it in a group message, ticket, shared document or public channel.</p>
    </section>

    <p v-if="error" class="error" role="alert">{{ error }}</p>
  </main>
</template>

<style scoped>
.recovery-page{max-width:920px;margin:0 auto;padding:2rem;color:var(--text,#172033)}
header{margin-bottom:1.5rem}header p{line-height:1.6;color:var(--text-muted,#687386)}
.eyebrow{font-size:.75rem;font-weight:700;letter-spacing:.12em}
.panel{padding:1.5rem;margin:1rem 0;border:1px solid var(--border,#d9dee7);border-radius:14px;background:var(--surface-raised,#fff)}
h1{font-size:1.8rem}h2{font-size:1.15rem;margin:0 0 1rem}
label{display:block;margin:.8rem 0 .35rem;font-weight:600}
textarea,input{width:100%;box-sizing:border-box;padding:.75rem;border:1px solid var(--border,#cbd2dd);border-radius:8px;background:var(--surface,#fff);color:inherit}
button{margin-top:1rem;padding:.75rem 1rem;border:0;border-radius:8px;background:var(--primary,#1d4ed8);color:#fff;font-weight:700;cursor:pointer}
button:disabled{opacity:.55;cursor:wait}
.counts{display:flex;gap:1.5rem;flex-wrap:wrap;margin:1rem 0}
ul{padding-left:1.25rem;line-height:1.8}
.token-list{margin-top:1rem;display:grid;gap:.75rem}.token-list article{padding:.85rem;border:1px solid var(--border,#d9dee7);border-radius:8px;display:grid;gap:.5rem}
code{overflow-wrap:anywhere;font-size:.85rem}.warning{color:#9a3412}.error{color:#b42318}
</style>
