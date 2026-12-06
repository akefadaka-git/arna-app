<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { completeOnboardingProfile, fetchOnboardingProfile } from './service';
import type { OnboardingProfile, OnboardingProfileUpdate } from './api';

const router = useRouter();
const loading = ref(true);
const saving = ref(false);
const error = ref('');
const profile = reactive<OnboardingProfile>({
  first_name_am: null, father_name_am: null, grandfather_name_am: null,
  first_name_en: null, father_name_en: null, grandfather_name_en: null, address: null,
});
const draft = reactive<Record<keyof OnboardingProfile, string>>({
  first_name_am: '', father_name_am: '', grandfather_name_am: '',
  first_name_en: '', father_name_en: '', grandfather_name_en: '', address: '',
});
const fields: ReadonlyArray<{ key: keyof OnboardingProfile; label: string }> = [
  { key: 'first_name_am', label: 'ስም (አማርኛ)' },
  { key: 'father_name_am', label: 'የአባት ስም (አማርኛ)' },
  { key: 'grandfather_name_am', label: 'የአያት ስም (አማርኛ)' },
  { key: 'first_name_en', label: 'First name (English)' },
  { key: 'father_name_en', label: 'Father name (English)' },
  { key: 'grandfather_name_en', label: 'Grandfather name (English)' },
  { key: 'address', label: 'Address' },
];

onMounted(async () => {
  try {
    const result = await fetchOnboardingProfile();
    Object.assign(profile, result);
    for (const field of fields) draft[field.key] = result[field.key] ?? '';
  } catch {
    error.value = 'Could not load your profile. Please sign in again or contact an administrator.';
  } finally {
    loading.value = false;
  }
});

async function submit(): Promise<void> {
  if (saving.value) return;
  const first = draft.first_name_am.trim() || draft.first_name_en.trim();
  const father = draft.father_name_am.trim() || draft.father_name_en.trim();
  if (!first || !father) {
    error.value = 'Enter at least one first-name value and one father-name value in Amharic or English.';
    return;
  }
  const payload: OnboardingProfileUpdate = {};
  for (const field of fields) {
    if (!profile[field.key]?.trim() && draft[field.key].trim()) {
      Object.assign(payload, { [field.key]: draft[field.key].trim() });
    }
  }
  saving.value = true;
  error.value = '';
  try {
    await completeOnboardingProfile(payload);
    await router.replace('/launcher');
  } catch {
    error.value = 'The profile could not be saved. Check the required name fields and try again.';
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <main class="onboarding-page">
    <section class="onboarding-card">
      <p class="eyebrow">ARNA · FIRST SIGN-IN</p>
      <h1>Complete your profile</h1>
      <p class="intro">For account security, complete the missing required profile information before opening your ARNA workspace. Existing information is protected and cannot be overwritten here.</p>

      <p v-if="loading" role="status">Loading your profile…</p>
      <form v-else @submit.prevent="submit">
        <div class="field-grid">
          <label v-for="field in fields" :key="field.key" class="field">
            <span>{{ field.label }}</span>
            <input
              v-model="draft[field.key]"
              :readonly="Boolean(profile[field.key]?.trim())"
              :aria-readonly="Boolean(profile[field.key]?.trim())"
              :placeholder="profile[field.key] ? 'Already on file' : 'Enter missing information'"
              autocomplete="off"
            />
            <small v-if="profile[field.key]?.trim()">Already on file · protected</small>
          </label>
        </div>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <button type="submit" :disabled="saving">{{ saving ? 'Saving…' : 'Save profile and continue' }}</button>
      </form>
    </section>
  </main>
</template>

<style scoped>
.onboarding-page{min-height:100vh;display:grid;place-items:center;padding:2rem;background:var(--surface,#f5f6f8);color:var(--text,#172033)}
.onboarding-card{width:min(760px,100%);padding:2rem;border:1px solid var(--border,#d9dee7);border-radius:18px;background:var(--surface-raised,#fff);box-shadow:0 12px 36px #17203312}
.eyebrow{font-size:.75rem;font-weight:700;letter-spacing:.12em;color:var(--text-muted,#687386)}
h1{margin:.4rem 0 1rem;font-size:1.8rem}.intro{line-height:1.6;color:var(--text-muted,#687386)}
.field-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem;margin:1.5rem 0}
.field{display:grid;gap:.4rem;font-weight:600}.field input{width:100%;box-sizing:border-box;padding:.75rem;border:1px solid var(--border,#cbd2dd);border-radius:8px;background:var(--surface,#fff);color:inherit}
.field input[readonly]{background:var(--surface-muted,#eef1f5)}.field small{font-size:.75rem;color:var(--text-muted,#687386)}
button{padding:.8rem 1.2rem;border:0;border-radius:8px;background:var(--primary,#1d4ed8);color:#fff;font-weight:700;cursor:pointer}button:disabled{opacity:.6;cursor:wait}.error{color:#b42318}
@media(max-width:600px){.field-grid{grid-template-columns:1fr}.onboarding-card{padding:1.25rem}}
</style>
