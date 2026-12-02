<script setup lang="ts">
import { ref } from 'vue';
import { submitCorporateInquiry, type CorporateLocale } from '@/features/public-site/api';

defineProps<{ locale: CorporateLocale }>();
const draft = ref({ inquiry_type: 'general' as const, name: '', email: '', phone: '', subject: '', message: '', consent: false, website: '' });
const status = ref('');
const submitting = ref(false);
async function submit(): Promise<void> {
  submitting.value = true;
  status.value = '';
  try {
    const result = await submitCorporateInquiry(draft.value);
    status.value = draftLocale() === 'am' ? `ጥያቄዎ ተቀብሏል። ማጣቀሻ: ${result.reference}` : `Your inquiry was received. Reference: ${result.reference}`;
    draft.value = { inquiry_type: 'general', name: '', email: '', phone: '', subject: '', message: '', consent: false, website: '' };
  } catch {
    status.value = draftLocale() === 'am' ? 'ጥያቄው አልተላከም። እባክዎ ያረጋግጡና ይድገሙ።' : 'The inquiry could not be sent. Please check the form and try again.';
  } finally { submitting.value = false; }
}
let currentLocale: CorporateLocale = 'am';
function draftLocale(): CorporateLocale { return currentLocale; }
</script>

<template>
  <form class="public-form" @submit.prevent="submit">
    <label>{{ locale === 'am' ? 'የጥያቄ አይነት' : 'Inquiry type' }}
      <select v-model="draft.inquiry_type"><option value="general">{{ locale === 'am' ? 'አጠቃላይ' : 'General' }}</option><option value="investor">{{ locale === 'am' ? 'ባለአክሲዮን / ኢንቨስተር' : 'Shareholder / investor' }}</option><option value="partnership">{{ locale === 'am' ? 'አጋርነት' : 'Partnership' }}</option><option value="media">{{ locale === 'am' ? 'ሚዲያ' : 'Media' }}</option></select>
    </label>
    <label>{{ locale === 'am' ? 'ሙሉ ስም' : 'Full name' }}<input v-model="draft.name" required maxlength="160"></label>
    <label>Email<input v-model="draft.email" type="email" required maxlength="190"></label>
    <label>{{ locale === 'am' ? 'ስልክ' : 'Phone' }}<input v-model="draft.phone" maxlength="50"></label>
    <label>{{ locale === 'am' ? 'ርዕስ' : 'Subject' }}<input v-model="draft.subject" required maxlength="200"></label>
    <label>{{ locale === 'am' ? 'መልዕክት' : 'Message' }}<textarea v-model="draft.message" required maxlength="10000" rows="5"></textarea></label>
    <label class="consent"><input v-model="draft.consent" type="checkbox" required> {{ locale === 'am' ? 'መረጃዬ ለዚህ ጥያቄ እንዲጠቀም እስማማለሁ።' : 'I consent to the use of my information to respond to this inquiry.' }}</label>
    <label class="honeypot" aria-hidden="true">Website<input v-model="draft.website" tabindex="-1" autocomplete="off"></label>
    <button type="submit" :disabled="submitting">{{ locale === 'am' ? 'መልዕክት ላክ' : 'Send inquiry' }}</button>
    <p v-if="status" role="status" aria-live="polite">{{ status }}</p>
  </form>
</template>

<style scoped>
.public-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem;max-width:850px}
.public-form label{display:grid;gap:.4rem;font-weight:600}
.public-form input,.public-form select,.public-form textarea{width:100%;min-width:0;padding:.8rem;border:1px solid var(--arna-public-border-subtle);border-radius:.5rem;background:var(--arna-public-surface);color:inherit;font:inherit}
.public-form button{justify-self:start;border:0;border-radius:999px;padding:.8rem 1.4rem;background:var(--arna-public-action);color:white;font:inherit;cursor:pointer}
.public-form button:disabled{opacity:.55;cursor:wait}
.public-form .consent,.public-form p{grid-column:1/-1}
.public-form .consent{display:flex;align-items:center}
.public-form .consent input{width:auto}
.honeypot{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}
@media(max-width:760px){.public-form{grid-template-columns:1fr}}
</style>