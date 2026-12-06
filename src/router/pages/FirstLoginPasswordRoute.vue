<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import PublicSiteLayout from '@/layouts/PublicSiteLayout.vue';
import AuthLayout from '@/features/auth/AuthLayout';
import PageTitle from '@/layouts/AppShell/PageTitle';
import { changeFirstLoginPassword } from '@/features/auth/service';

const router = useRouter();
const currentPassword = ref('');
const password = ref('');
const confirmation = ref('');
const errorMessage = ref('');
const isSubmitting = ref(false);
const appName = import.meta.env.VITE_APP_NAME;

async function submit(): Promise<void> {
  if (isSubmitting.value) return;
  errorMessage.value = '';
  if (password.value.length < 12) {
    errorMessage.value = 'Choose a new password with at least 12 characters. / አዲሱ የይለፍ ቃል ቢያንስ 12 ፊደላት ይኑሩት።';
    return;
  }
  if (password.value !== confirmation.value) {
    errorMessage.value = 'The new passwords do not match. / አዲሶቹ የይለፍ ቃሎች አይዛመዱም።';
    return;
  }

  isSubmitting.value = true;
  try {
    await changeFirstLoginPassword(currentPassword.value, password.value, confirmation.value);
    await router.replace({ path: '/login', query: { password: 'changed' } });
  } catch (error) {
    const candidate = error as { message?: unknown };
    errorMessage.value = typeof candidate?.message === 'string'
      ? candidate.message
      : 'Password change failed. Check the temporary password and try again. / የይለፍ ቃል ለውጡ አልተሳካም።';
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <PublicSiteLayout>
    <PageTitle title="Change your password / የይለፍ ቃል ይቀይሩ" :suffix="appName" />
    <AuthLayout logoSrc="/logo.png">
      <template #brand>
        <h1 class="first-login-password__title">Change your temporary password</h1>
        <p class="first-login-password__subtitle">ጊዜያዊ የይለፍ ቃልዎን ይቀይሩ</p>
      </template>

      <form class="first-login-password" @submit.prevent="submit" novalidate>
        <p class="first-login-password__notice" role="status">
          For account security, choose a new personal password before continuing.
          <span lang="am">ለመለያዎ ደህንነት ከመቀጠልዎ በፊት የግል የይለፍ ቃል ይምረጡ።</span>
        </p>

        <label for="first-login-current">Temporary password / ጊዜያዊ የይለፍ ቃል</label>
        <input id="first-login-current" v-model="currentPassword" type="password" autocomplete="current-password" required />

        <label for="first-login-new">New password / አዲስ የይለፍ ቃል</label>
        <input id="first-login-new" v-model="password" type="password" autocomplete="new-password" minlength="12" required />

        <label for="first-login-confirm">Confirm new password / አዲሱን ያረጋግጡ</label>
        <input id="first-login-confirm" v-model="confirmation" type="password" autocomplete="new-password" minlength="12" required />

        <p v-if="errorMessage" class="first-login-password__error" role="alert">{{ errorMessage }}</p>

        <button type="submit" :disabled="isSubmitting">
          {{ isSubmitting ? 'Updating… / በመቀየር ላይ…' : 'Save new password / አዲሱን የይለፍ ቃል ያስቀምጡ' }}
        </button>
      </form>
    </AuthLayout>
  </PublicSiteLayout>
</template>

<style scoped>
.first-login-password { display: grid; gap: 0.75rem; width: 100%; }
.first-login-password label { color: var(--arna-color-text-primary, #141009); font-weight: 600; }
.first-login-password input { box-sizing: border-box; width: 100%; min-height: 2.75rem; padding: 0.7rem 0.8rem; border: 1px solid var(--arna-color-border, #b8b2a8); border-radius: 0.5rem; background: var(--arna-color-surface, #fff); color: var(--arna-color-text-primary, #141009); }
.first-login-password input:focus-visible, .first-login-password button:focus-visible { outline: 3px solid var(--arna-color-focus, #2563eb); outline-offset: 2px; }
.first-login-password__notice { margin: 0 0 0.5rem; line-height: 1.6; color: var(--arna-color-text-secondary, #514b43); }
.first-login-password__notice span { display: block; margin-top: 0.35rem; }
.first-login-password__title { margin: 0; text-align: center; color: var(--arna-color-text-primary, #141009); font-size: var(--arna-font-size-heading-4, 24px); line-height: 1.35; }
.first-login-password__subtitle { margin: 0.25rem 0 0; text-align: center; color: var(--arna-color-text-secondary, #514b43); }
.first-login-password__error { margin: 0; color: var(--arna-color-danger, #b42318); }
.first-login-password button { min-height: 2.75rem; border: 0; border-radius: 0.5rem; padding: 0.75rem 1rem; background: var(--arna-color-action-primary, #1d4ed8); color: white; font: inherit; font-weight: 600; cursor: pointer; }
.first-login-password button:disabled { opacity: 0.6; cursor: wait; }
</style>
