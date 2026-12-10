<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { fetchCurrentUser } from '@/features/auth/api';
import { logout } from '@/features/auth/service';
import {
  fetchAccountPreferences,
  fetchAccountProfile,
  fetchAccountSessions,
  revokeAccountSession,
  updateAccountPassword,
  updateAccountPreferences,
  updateAccountProfile,
} from '@/features/account/api';
import type {
  AccountPreferences,
  AccountProfile,
  AccountSession,
} from '@/features/account/api';
import { useAuthStore } from '@/stores/auth';
import { useLocaleStore } from '@/stores/locale';

type AccountTab = 'profile' | 'preferences' | 'security';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const locale = useLocaleStore();
const isAm = computed(() => locale.locale === 'am');
const tab = ref<AccountTab>('profile');
const loading = ref(true);
const saving = ref(false);
const error = ref('');
const notice = ref('');
const profile = ref<AccountProfile | null>(null);
const sessions = ref<readonly AccountSession[]>([]);
const preferences = reactive<AccountPreferences>({
  theme: 'system',
  density: 'comfortable',
  notifications: { email: true, push: true },
  dashboard: { default_view: 'overview' },
});
const password = reactive({ current_password: '', password: '', password_confirmation: '' });

const copy = computed(() => isAm.value ? {
  title: 'መለያ ማዕከል',
  subtitle: 'የግል መረጃዎን፣ ምርጫዎችዎን እና የደህንነት ቅንብሮችዎን ያስተዳድሩ።',
  profile: 'የግል መረጃ',
  preferences: 'የግል ምርጫዎች',
  security: 'ደህንነት',
  firstAm: 'ስም (አማርኛ)',
  firstEn: 'ስም (English)',
  fatherAm: 'የአባት ስም (አማርኛ)',
  fatherEn: 'የአባት ስም (English)',
  grandfatherAm: 'የአያት ስም (አማርኛ)',
  grandfatherEn: 'የአያት ስም (English)',
  address: 'አድራሻ',
  email: 'ኢሜይል',
  save: 'ለውጦችን አስቀምጥ',
  theme: 'የመልክ ገጽታ',
  light: 'ብርሃን',
  dark: 'ጨለማ',
  system: 'የመሣሪያ ምርጫ',
  density: 'የይዘት ክፍተት',
  comfortable: 'ሰፊ',
  compact: 'ጠባብ',
  emailNotifications: 'የኢሜይል ማሳወቂያዎች',
  pushNotifications: 'የመሣሪያ ማሳወቂያዎች',
  dashboard: 'ነባሪ መነሻ ገጽ',
  overview: 'አጠቃላይ እይታ',
  calendar: 'ቀን መቁጠሪያ',
  currentPassword: 'የአሁኑ የይለፍ ቃል',
  newPassword: 'አዲስ የይለፍ ቃል',
  confirmPassword: 'አዲሱን የይለፍ ቃል ያረጋግጡ',
  changePassword: 'የይለፍ ቃል ቀይር',
  sessions: 'የተገናኙ መሣሪያዎች',
  current: 'ይህ መሣሪያ',
  revoke: 'ክፍለ ጊዜውን ዝጋ',
  noSessions: 'የተመዘገቡ የመሣሪያ ክፍለ ጊዜዎች የሉም።',
  loading: 'በመጫን ላይ…',
} : {
  title: 'Account center',
  subtitle: 'Manage your personal information, preferences and security settings.',
  profile: 'Profile',
  preferences: 'Preferences',
  security: 'Security',
  firstAm: 'First name (Amharic)',
  firstEn: 'First name (English)',
  fatherAm: 'Father name (Amharic)',
  fatherEn: 'Father name (English)',
  grandfatherAm: 'Grandfather name (Amharic)',
  grandfatherEn: 'Grandfather name (English)',
  address: 'Address',
  email: 'Email',
  save: 'Save changes',
  theme: 'Appearance',
  light: 'Light',
  dark: 'Dark',
  system: 'System',
  density: 'Content density',
  comfortable: 'Comfortable',
  compact: 'Compact',
  emailNotifications: 'Email notifications',
  pushNotifications: 'Device notifications',
  dashboard: 'Default landing page',
  overview: 'Overview',
  calendar: 'Calendar',
  currentPassword: 'Current password',
  newPassword: 'New password',
  confirmPassword: 'Confirm new password',
  changePassword: 'Change password',
  sessions: 'Connected devices',
  current: 'This device',
  revoke: 'Revoke session',
  noSessions: 'No recognized device sessions.',
  loading: 'Loading…',
});

function setTab(value: AccountTab): void {
  tab.value = value;
  void router.replace({ query: { ...route.query, tab: value } });
}

watch(() => route.query.tab, (value) => {
  if (value === 'profile' || value === 'preferences' || value === 'security') tab.value = value;
}, { immediate: true });

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const [nextProfile, nextPreferences, nextSessions] = await Promise.all([
      fetchAccountProfile(),
      fetchAccountPreferences(),
      fetchAccountSessions(),
    ]);
    profile.value = nextProfile;
    Object.assign(preferences, nextPreferences);
    sessions.value = nextSessions.filter((session) => session.revoked_at === null);
  } catch {
    error.value = isAm.value
      ? 'የመለያ መረጃን ማግኘት አልተቻለም። እባክዎ እንደገና ይሞክሩ።'
      : 'Account information could not be loaded. Please try again.';
  } finally {
    loading.value = false;
  }
}

async function saveProfile(): Promise<void> {
  if (!profile.value || saving.value) return;
  saving.value = true;
  error.value = '';
  notice.value = '';
  try {
    await updateAccountProfile({
      first_name_am: profile.value.first_name_am,
      first_name_en: profile.value.first_name_en,
      father_name_am: profile.value.father_name_am,
      father_name_en: profile.value.father_name_en,
      grandfather_name_am: profile.value.grandfather_name_am,
      grandfather_name_en: profile.value.grandfather_name_en,
      address: profile.value.address,
    });
    auth.setUser(await fetchCurrentUser());
    notice.value = isAm.value ? 'የግል መረጃዎ ተቀምጧል።' : 'Profile changes saved.';
    profile.value = await fetchAccountProfile();
  } catch {
    error.value = isAm.value ? 'መረጃውን ማስቀመጥ አልተቻለም።' : 'Profile changes could not be saved.';
  } finally {
    saving.value = false;
  }
}

async function savePreferences(): Promise<void> {
  if (saving.value) return;
  saving.value = true;
  error.value = '';
  notice.value = '';
  try {
    const saved = await updateAccountPreferences({
      theme: preferences.theme,
      density: preferences.density,
      notifications: { ...preferences.notifications },
      dashboard: { ...preferences.dashboard },
    });
    Object.assign(preferences, saved);
    notice.value = isAm.value ? 'ምርጫዎችዎ ተቀምጠዋል።' : 'Preferences saved.';
  } catch {
    error.value = isAm.value ? 'ምርጫዎችን ማስቀመጥ አልተቻለም።' : 'Preferences could not be saved.';
  } finally {
    saving.value = false;
  }
}

async function changePassword(): Promise<void> {
  if (saving.value) return;
  saving.value = true;
  error.value = '';
  notice.value = '';
  try {
    const result = await updateAccountPassword({ ...password });
    if (result.login_required) {
      auth.clearSession();
      await router.push('/login');
    }
  } catch {
    error.value = isAm.value
      ? 'የይለፍ ቃሉን መቀየር አልተቻለም። የአሁኑን የይለፍ ቃል እና ማረጋገጫውን ያረጋግጡ።'
      : 'Password change failed. Check your current password and confirmation.';
  } finally {
    saving.value = false;
  }
}

async function revokeSession(sessionId: string): Promise<void> {
  if (saving.value) return;
  saving.value = true;
  error.value = '';
  try {
    await revokeAccountSession(sessionId);
    sessions.value = sessions.value.filter((session) => session.session_id !== sessionId);
    notice.value = isAm.value ? 'የመሣሪያ ክፍለ ጊዜው ተዘግቷል።' : 'Device session revoked.';
  } catch {
    error.value = isAm.value ? 'ክፍለ ጊዜውን መዝጋት አልተቻለም።' : 'The session could not be revoked.';
  } finally {
    saving.value = false;
  }
}

onMounted(load);
</script>

<template>
  <main class="account-center" :lang="isAm ? 'am' : 'en'">
    <header class="account-center__hero">
      <div class="account-center__eyebrow">{{ isAm ? 'ARNA · መለያ' : 'ARNA · ACCOUNT' }}</div>
      <h1>{{ copy.title }}</h1>
      <p>{{ copy.subtitle }}</p>
      <div class="account-center__identity" v-if="profile">
        <span class="account-center__avatar">{{ profile.name.slice(0, 1) }}</span>
        <span><strong>{{ profile.name }}</strong><small>{{ profile.email }}</small></span>
      </div>
    </header>

    <nav class="account-center__tabs" :aria-label="copy.title">
      <button type="button" :aria-current="tab === 'profile' ? 'page' : undefined" @click="setTab('profile')">{{ copy.profile }}</button>
      <button type="button" :aria-current="tab === 'preferences' ? 'page' : undefined" @click="setTab('preferences')">{{ copy.preferences }}</button>
      <button type="button" :aria-current="tab === 'security' ? 'page' : undefined" @click="setTab('security')">{{ copy.security }}</button>
    </nav>

    <p v-if="loading" class="account-center__message" role="status">{{ copy.loading }}</p>
    <p v-if="error" class="account-center__message account-center__message--error" role="alert">{{ error }}</p>
    <p v-if="notice" class="account-center__message account-center__message--success" role="status">{{ notice }}</p>

    <section v-if="!loading && tab === 'profile' && profile" class="account-center__panel">
      <div class="account-center__section-heading">
        <h2>{{ copy.profile }}</h2>
        <p>{{ isAm ? 'የስም መረጃዎ በሁለቱም ቋንቋዎች ሊታደስ ይችላል።' : 'Maintain your name in both supported languages.' }}</p>
      </div>
      <div class="account-center__fields">
        <label>{{ copy.firstAm }}<input v-model="profile.first_name_am" maxlength="100" /></label>
        <label>{{ copy.firstEn }}<input v-model="profile.first_name_en" maxlength="100" /></label>
        <label>{{ copy.fatherAm }}<input v-model="profile.father_name_am" maxlength="100" /></label>
        <label>{{ copy.fatherEn }}<input v-model="profile.father_name_en" maxlength="100" /></label>
        <label>{{ copy.grandfatherAm }}<input v-model="profile.grandfather_name_am" maxlength="100" /></label>
        <label>{{ copy.grandfatherEn }}<input v-model="profile.grandfather_name_en" maxlength="100" /></label>
        <label class="account-center__field--wide">{{ copy.address }}<input v-model="profile.address" maxlength="255" /></label>
        <label class="account-center__field--wide">{{ copy.email }}<input :value="profile.email" disabled /></label>
      </div>
      <button class="account-center__primary" type="button" :disabled="saving" @click="saveProfile">{{ copy.save }}</button>
    </section>

    <section v-if="!loading && tab === 'preferences'" class="account-center__panel">
      <div class="account-center__section-heading"><h2>{{ copy.preferences }}</h2></div>
      <div class="account-center__fields">
        <label>{{ copy.theme }}
          <select v-model="preferences.theme">
            <option value="light">{{ copy.light }}</option><option value="dark">{{ copy.dark }}</option><option value="system">{{ copy.system }}</option>
          </select>
        </label>
        <label>{{ copy.density }}
          <select v-model="preferences.density">
            <option value="comfortable">{{ copy.comfortable }}</option><option value="compact">{{ copy.compact }}</option>
          </select>
        </label>
        <label>{{ copy.dashboard }}
          <select v-model="preferences.dashboard.default_view">
            <option value="overview">{{ copy.overview }}</option><option value="calendar">{{ copy.calendar }}</option>
          </select>
        </label>
        <label class="account-center__toggle"><input v-model="preferences.notifications.email" type="checkbox" />{{ copy.emailNotifications }}</label>
        <label class="account-center__toggle"><input v-model="preferences.notifications.push" type="checkbox" />{{ copy.pushNotifications }}</label>
      </div>
      <button class="account-center__primary" type="button" :disabled="saving" @click="savePreferences">{{ copy.save }}</button>
    </section>

    <section v-if="!loading && tab === 'security'" class="account-center__panel">
      <div class="account-center__section-heading"><h2>{{ copy.security }}</h2></div>
      <form class="account-center__fields" @submit.prevent="changePassword">
        <label class="account-center__field--wide">{{ copy.currentPassword }}<input v-model="password.current_password" type="password" autocomplete="current-password" required /></label>
        <label>{{ copy.newPassword }}<input v-model="password.password" type="password" minlength="6" autocomplete="new-password" required /></label>
        <label>{{ copy.confirmPassword }}<input v-model="password.password_confirmation" type="password" minlength="6" autocomplete="new-password" required /></label>
        <div class="account-center__field--wide"><button class="account-center__primary" type="submit" :disabled="saving">{{ copy.changePassword }}</button></div>
      </form>

      <div class="account-center__sessions">
        <h3>{{ copy.sessions }}</h3>
        <p v-if="sessions.length === 0">{{ copy.noSessions }}</p>
        <article v-for="session in sessions" :key="session.session_id" class="account-center__session">
          <div><strong>{{ session.device_label || session.platform }}</strong><small>{{ session.last_seen_at || session.created_at || '—' }}</small></div>
          <span v-if="session.is_current" class="account-center__current">{{ copy.current }}</span>
          <button v-else type="button" :disabled="saving" @click="revokeSession(session.session_id)">{{ copy.revoke }}</button>
        </article>
      </div>
    </section>
  </main>
</template>

<style scoped>
.account-center{max-width:1120px;margin:0 auto;padding:clamp(1rem,3vw,2.5rem);color:var(--color-text,#182333)}
.account-center__hero{position:relative;overflow:hidden;border:1px solid rgba(100,125,155,.2);border-radius:24px;padding:clamp(1.5rem,4vw,3rem);background:radial-gradient(ellipse at 88% 8%,rgba(30,132,170,.2),transparent 42%),linear-gradient(135deg,#f8fbff,#edf3f8 70%,#e6eef5)}
.account-center__hero:after{content:"";position:absolute;width:240px;height:240px;border:1px solid rgba(36,117,154,.18);border-radius:50%;right:-90px;bottom:-150px;box-shadow:0 0 0 28px rgba(36,117,154,.035),0 0 0 58px rgba(36,117,154,.025)}
.account-center__eyebrow{font-size:.72rem;font-weight:800;letter-spacing:.14em;color:#26728c}
.account-center h1{font-size:clamp(1.8rem,4vw,2.7rem);margin:.6rem 0 .35rem;letter-spacing:-.035em}
.account-center__hero p{margin:0;color:#526579;max-width:52rem}
.account-center__identity{display:flex;align-items:center;gap:.8rem;margin-top:1.6rem}
.account-center__avatar{display:grid;place-items:center;width:46px;height:46px;border-radius:15px;background:#173e58;color:white;font-weight:800;font-size:1.2rem}
.account-center__identity strong,.account-center__identity small{display:block}
.account-center__identity small{color:#607487;margin-top:.15rem}
.account-center__tabs{display:flex;gap:.5rem;flex-wrap:wrap;margin:1.2rem 0}
.account-center__tabs button,.account-center__session button{border:1px solid #d4dee8;background:#fff;color:#284257;border-radius:12px;padding:.7rem 1rem;font:inherit;font-weight:700;cursor:pointer}
.account-center__tabs button[aria-current="page"]{background:#173e58;color:#fff;border-color:#173e58}
.account-center__panel{border:1px solid #dce5ed;border-radius:20px;background:#fff;padding:clamp(1rem,3vw,2rem);box-shadow:0 12px 34px rgba(25,55,80,.06)}
.account-center__section-heading{margin-bottom:1.25rem}
.account-center__section-heading h2{margin:0 0 .35rem;font-size:1.3rem}
.account-center__section-heading p{margin:0;color:#687c8d}
.account-center__fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem}
.account-center__fields label{display:flex;flex-direction:column;gap:.45rem;font-size:.9rem;font-weight:700;color:#344b60}
.account-center__fields input,.account-center__fields select{width:100%;box-sizing:border-box;border:1px solid #d1dce6;border-radius:11px;padding:.78rem .85rem;background:#fbfdff;color:#182b3d;font:inherit;font-weight:500;min-height:44px}
.account-center__fields input:focus,.account-center__fields select:focus{outline:3px solid rgba(36,125,158,.18);border-color:#287d9e}
.account-center__fields input:disabled{background:#eef2f6;color:#6b7d8d}
.account-center__field--wide{grid-column:1/-1}
.account-center__toggle{flex-direction:row!important;align-items:center;gap:.7rem!important;min-height:44px}
.account-center__toggle input{width:18px;height:18px;min-height:0;accent-color:#1f6e8c}
.account-center__primary{margin-top:1.2rem;border:0;border-radius:12px;background:linear-gradient(120deg,#173e58,#247d9e);color:#fff;padding:.82rem 1.2rem;font:inherit;font-weight:800;cursor:pointer;box-shadow:0 8px 18px rgba(23,62,88,.16)}
.account-center__primary:disabled,.account-center__session button:disabled{opacity:.55;cursor:wait}
.account-center__message{padding:.85rem 1rem;border-radius:12px;background:#edf5f8;color:#244b61}
.account-center__message--error{background:#fff0ed;color:#8c3328}
.account-center__message--success{background:#edf8f1;color:#24613c}
.account-center__sessions{margin-top:2rem;border-top:1px solid #e3eaf0;padding-top:1.4rem}
.account-center__sessions h3{margin:0 0 .8rem}
.account-center__session{display:flex;align-items:center;justify-content:space-between;gap:1rem;padding:.9rem 0;border-top:1px solid #edf1f5}
.account-center__session strong,.account-center__session small{display:block}
.account-center__session small{color:#728394;margin-top:.2rem}
.account-center__current{font-size:.8rem;font-weight:800;color:#27734d}
@media(max-width:640px){.account-center__fields{grid-template-columns:1fr}.account-center__field--wide{grid-column:auto}.account-center__session{align-items:flex-start;flex-direction:column}}
</style>
