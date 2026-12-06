<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { completeAdministratorRecovery } from './service';

const router = useRouter();
const email = ref('');
const token = ref('');
const password = ref('');
const passwordConfirmation = ref('');
const saving = ref(false);
const error = ref('');

async function submit(): Promise<void> {
  if (saving.value) return;
  if (password.value.length < 12 || password.value !== passwordConfirmation.value) {
    error.value = 'Use a password of at least 12 characters and confirm it exactly.';
    return;
  }
  saving.value = true;
  error.value = '';
  try {
    await completeAdministratorRecovery({
      email: email.value.trim(),
      token: token.value.trim(),
      password: password.value,
      password_confirmation: passwordConfirmation.value,
    });
    token.value = '';
    password.value = '';
    passwordConfirmation.value = '';
    await router.replace({ path: '/login', query: { recovery: 'complete' } });
  } catch {
    error.value = 'The recovery token is invalid, expired, already used, or the details do not match. Contact the administrator who issued it.';
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <main class="recovery-page">
    <section class="recovery-card">
      <p class="eyebrow">ARNA · ACCOUNT RECOVERY</p>
      <h1>Set your private password</h1>
      <p>Your administrator has provided a one-time recovery token. Use it to set a password known only to you. The token expires and can be used once.</p>
      <form @submit.prevent="submit">
        <label for="email">Account email</label>
        <input id="email" v-model="email" type="email" autocomplete="username" required />
        <label for="token">One-time recovery token</label>
        <input id="token" v-model="token" type="password" autocomplete="off" required />
        <label for="password">New password</label>
        <input id="password" v-model="password" type="password" autocomplete="new-password" minlength="12" required />
        <label for="confirmation">Confirm new password</label>
        <input id="confirmation" v-model="passwordConfirmation" type="password" autocomplete="new-password" minlength="12" required />
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <button type="submit" :disabled="saving">{{ saving ? 'Setting password…' : 'Set password securely' }}</button>
      </form>
    </section>
  </main>
</template>

<style scoped>
.recovery-page{min-height:100vh;display:grid;place-items:center;padding:2rem;background:var(--surface,#f5f6f8);color:var(--text,#172033)}
.recovery-card{width:min(520px,100%);padding:2rem;border:1px solid var(--border,#d9dee7);border-radius:18px;background:var(--surface-raised,#fff)}
.eyebrow{font-size:.75rem;font-weight:700;letter-spacing:.12em;color:var(--text-muted,#687386)}
h1{font-size:1.7rem}.recovery-card p{line-height:1.6;color:var(--text-muted,#687386)}
label{display:block;margin:1rem 0 .35rem;font-weight:600}
input{width:100%;box-sizing:border-box;padding:.75rem;border:1px solid var(--border,#cbd2dd);border-radius:8px;background:var(--surface,#fff);color:inherit}
button{margin-top:1.25rem;padding:.8rem 1.2rem;border:0;border-radius:8px;background:var(--primary,#1d4ed8);color:#fff;font-weight:700}
button:disabled{opacity:.6}.error{color:#b42318}
</style>
