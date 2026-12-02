<script setup lang="ts">
import { ref } from 'vue';
import { submitCorporateOpportunity, type CorporateLocale } from '@/features/public-site/api';

const props = defineProps<{ locale: CorporateLocale }>();
const draft = ref({ type: 'career' as 'career' | 'opportunity' | 'advertisement' | 'marketplace', name: '', email: '', title: '', description: '', organization: '' });
const status = ref('');
const submitting = ref(false);
async function submit(): Promise<void> {
  submitting.value = true;
  status.value = '';
  try {
    const { type, ...payload } = draft.value;
    const result = await submitCorporateOpportunity(type, { ...payload, locale: props.locale });
    status.value = props.locale === 'am' ? `ማቅረቢያዎ ተቀብሏል። ማጣቀሻ: ${result.reference}` : `Your submission was received. Reference: ${result.reference}`;
    draft.value = { type: 'career', name: '', email: '', title: '', description: '', organization: '' };
  } catch {
    status.value = props.locale === 'am' ? 'ማቅረቢያው አልተላከም። እባክዎ ያረጋግጡና ይድገሙ።' : 'The submission could not be sent. Please check the form and try again.';
  } finally { submitting.value = false; }
}
</script>

<template>
  <form class="public-form" @submit.prevent="submit">
    <label>{{ locale === 'am' ? 'የማቅረቢያ አይነት' : 'Submission type' }}
      <select v-model="draft.type"><option value="career">{{ locale === 'am' ? 'ሥራ' : 'Career' }}</option><option value="opportunity">{{ locale === 'am' ? 'እድል' : 'Opportunity' }}</option><option value="advertisement">{{ locale === 'am' ? 'ማስታወቂያ' : 'Advertisement' }}</option><option value="marketplace">{{ locale === 'am' ? 'ገበያ' : 'Marketplace' }}</option></select>
    </label>
    <label>{{ locale === 'am' ? 'ሙሉ ስም' : 'Full name' }}<input v-model="draft.name" required maxlength="160"></label>
    <label>Email<input v-model="draft.email" type="email" required maxlength="190"></label>
    <label>{{ locale === 'am' ? 'ድርጅት' : 'Organization' }}<input v-model="draft.organization" maxlength="180"></label>
    <label>{{ locale === 'am' ? 'ርዕስ' : 'Title' }}<input v-model="draft.title" required maxlength="180"></label>
    <label>{{ locale === 'am' ? 'መግለጫ' : 'Description' }}<textarea v-model="draft.description" required maxlength="12000" rows="4"></textarea></label>
    <button type="submit" :disabled="submitting">{{ locale === 'am' ? 'ላክ' : 'Submit' }}</button>
    <p v-if="status" role="status" aria-live="polite">{{ status }}</p>
  </form>
</template>

<style scoped>
.public-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem;max-width:850px}
.public-form label{display:grid;gap:.4rem;font-weight:600}
.public-form input,.public-form select,.public-form textarea{width:100%;min-width:0;padding:.8rem;border:1px solid var(--arna-public-border-subtle);border-radius:.5rem;background:var(--arna-public-surface);color:inherit;font:inherit}
.public-form button{justify-self:start;border:0;border-radius:999px;padding:.8rem 1.4rem;background:var(--arna-public-action);color:white;font:inherit;cursor:pointer}
.public-form button:disabled{opacity:.55;cursor:wait}
.public-form p{grid-column:1/-1}
@media(max-width:760px){.public-form{grid-template-columns:1fr}}
</style>