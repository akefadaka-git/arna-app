<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { useLocaleStore } from '@/stores/locale';
import { createPerson, listPeople, type PersonNamePayload, type PersonProfile } from './api';

const router = useRouter();
const auth = useAuthStore();
const locale = useLocaleStore();
const canManage = computed(() => auth.hasPermission('people.manage'));
const am = computed(() => locale.locale === 'am');
const t = (amText: string, enText: string) => am.value ? amText : enText;
const fields = computed(() => [
  { key: 'first_name_am', label: t('ስም (አማርኛ)', 'First name (Amharic)') },
  { key: 'father_name_am', label: t('የአባት ስም (አማርኛ)', 'Father name (Amharic)') },
  { key: 'grandfather_name_am', label: t('የአያት ስም (አማርኛ)', 'Grandfather name (Amharic)') },
  { key: 'first_name_en', label: t('ስም (እንግሊዝኛ)', 'First name (English)') },
  { key: 'father_name_en', label: t('የአባት ስም (እንግሊዝኛ)', 'Father name (English)') },
  { key: 'grandfather_name_en', label: t('የአያት ስም (እንግሊዝኛ)', 'Grandfather name (English)') },
]);
const people = ref<readonly PersonProfile[]>([]);
const loading = ref(false);
const creating = ref(false);
const error = ref('');
const search = ref('');
const page = ref(1);
const lastPage = ref(1);
const total = ref(0);
const showCreate = ref(false);
const draft = ref<PersonNamePayload>({
  first_name_am: '', father_name_am: '', grandfather_name_am: '',
  first_name_en: '', father_name_en: '', grandfather_name_en: '',
});
const filteredPeople = computed(() => {
  const query = search.value.trim().toLocaleLowerCase();
  if (!query) return people.value;
  return people.value.filter(person => [
    person.first_name_am, person.father_name_am, person.grandfather_name_am,
    person.first_name_en, person.father_name_en, person.grandfather_name_en,
  ].some(part => part?.toLocaleLowerCase().includes(query)));
});
function displayName(person: PersonProfile): string {
  const amName = [person.first_name_am, person.father_name_am, person.grandfather_name_am].filter(Boolean).join(' ');
  const enName = [person.first_name_en, person.father_name_en, person.grandfather_name_en].filter(Boolean).join(' ');
  return (am.value ? amName || enName : enName || amName) || t('ስም አልተገለጸም', 'Name not provided');
}
function resetDraft(): void {
  draft.value = { first_name_am: '', father_name_am: '', grandfather_name_am: '', first_name_en: '', father_name_en: '', grandfather_name_en: '' };
}
async function load(): Promise<void> {
  loading.value = true; error.value = '';
  try {
    const result = await listPeople(page.value);
    people.value = result.data; lastPage.value = result.meta.last_page; total.value = result.meta.total;
  } catch {
    error.value = t('የሰዎች ዝርዝር መጫን አልተቻለም። የፈቃድ ወይም የግንኙነት ስህተት ሊሆን ይችላል።', 'Could not load the people directory. Check access and connectivity.');
  } finally { loading.value = false; }
}
async function submitCreate(): Promise<void> {
  if (!canManage.value) return;
  const hasName = Object.values(draft.value).some(value => value?.trim());
  if (!hasName) { error.value = t('ቢያንስ አንድ የአማርኛ ወይም የእንግሊዝኛ ስም ያስገቡ።', 'Enter at least one Amharic or English name.'); return; }
  creating.value = true; error.value = '';
  try {
    const person = await createPerson(draft.value);
    showCreate.value = false; resetDraft(); await load();
    await router.push({ name: 'people-profile', params: { publicId: person.public_id } });
  } catch {
    error.value = t('መዝገቡን ማስቀመጥ አልተቻለም። መረጃውን እና የመዳረሻ ፈቃድዎን ያረጋግጡ።', 'Could not save the record. Check the data and your access permission.');
  } finally { creating.value = false; }
}
onMounted(load);
</script>

<template>
  <main class="people-page" aria-labelledby="people-title">
    <header class="people-page__header">
      <div><p class="people-page__eyebrow">ARNA · PEOPLE</p><h1 id="people-title">{{ t('የሰዎች መዝገብ', 'People directory') }}</h1><p class="people-page__subtitle">{{ t('የተፈጥሮ ሰው መለያ ከተገናኙ መለያዎችና የድርጅት ግንኙነቶች ተለይቶ ይቀመጣል።', 'Canonical person identities remain distinct from linked accounts and organization records.') }}</p></div>
      <button v-if="canManage" class="people-page__primary" type="button" @click="showCreate = !showCreate">{{ showCreate ? t('ዝጋ', 'Close') : t('አዲስ ሰው መዝግብ', 'Register person') }}</button>
    </header>
    <section v-if="showCreate && canManage" class="people-page__panel" aria-labelledby="people-create-title">
      <h2 id="people-create-title">{{ t('አዲስ የሰው መዝገብ', 'New person record') }}</h2>
      <form class="people-page__form" @submit.prevent="submitCreate">
        <label v-for="field in fields" :key="field.key"><span>{{ field.label }}</span><input v-model="draft[field.key as keyof PersonNamePayload]" :name="field.key" maxlength="120" autocomplete="off" /></label>
        <p class="people-page__hint">{{ t('ቢያንስ አንድ የስም ክፍል ያስፈልጋል።', 'At least one name component is required.') }}</p>
        <button class="people-page__primary" type="submit" :disabled="creating">{{ creating ? t('በማስቀመጥ ላይ…', 'Saving…') : t('አስቀምጥ', 'Save') }}</button>
      </form>
    </section>
    <div class="people-page__toolbar">
      <label class="people-page__search"><span>{{ t('የአሁኑን ገጽ ያጣሩ', 'Filter current page') }}</span><input v-model="search" type="search" autocomplete="off" :placeholder="t('ስም ያስገቡ…', 'Enter a name…')" /></label>
      <span class="people-page__count">{{ total }} {{ t('መዝገቦች', 'records') }}</span>
    </div>
    <p v-if="error" class="people-page__alert" role="alert">{{ error }} <button type="button" @click="load">{{ t('እንደገና ሞክር', 'Try again') }}</button></p>
    <div v-if="loading" class="people-page__state" role="status" aria-live="polite">{{ t('ዝርዝሩ በመጫን ላይ…', 'Loading directory…') }}</div>
    <div v-else-if="!error && filteredPeople.length === 0" class="people-page__state">{{ search ? t('ከፍለጋው ጋር የሚዛመድ ሰው አልተገኘም።', 'No people match this filter.') : t('በዚህ የድርጅት ክፍል የታዩ የሰው መዝገቦች የሉም።', 'No visible person records in this organization.') }}</div>
    <div v-else-if="!loading" class="people-page__list">
      <article v-for="person in filteredPeople" :key="person.public_id" class="people-page__person">
        <div class="people-page__avatar" aria-hidden="true">{{ displayName(person).slice(0, 1) }}</div>
        <div class="people-page__identity"><h2>{{ displayName(person) }}</h2><p>{{ [person.first_name_en, person.father_name_en, person.grandfather_name_en].filter(Boolean).join(' ') }}</p><span class="people-page__status">{{ person.status === 'active' ? t('ንቁ', 'Active') : person.status }}</span></div>
        <button class="people-page__secondary" type="button" @click="router.push({ name: 'people-profile', params: { publicId: person.public_id } })">{{ t('ዝርዝር ይመልከቱ', 'View details') }}</button>
      </article>
    </div>
    <nav v-if="lastPage > 1" class="people-page__pagination" :aria-label="t('የዝርዝር ገጾች', 'Directory pages')">
      <button type="button" :disabled="page <= 1 || loading" @click="page--; load()">{{ t('ቀዳሚ', 'Previous') }}</button>
      <span>{{ page }} / {{ lastPage }}</span>
      <button type="button" :disabled="page >= lastPage || loading" @click="page++; load()">{{ t('ቀጣይ', 'Next') }}</button>
    </nav>
  </main>
</template>

<style scoped>
.people-page { display: grid; gap: var(--arna-space-5); color: var(--arna-color-text-primary); }
.people-page__header, .people-page__toolbar, .people-page__person { display: flex; align-items: center; justify-content: space-between; gap: var(--arna-space-4); }
.people-page__header { align-items: flex-start; flex-wrap: wrap; }
.people-page__eyebrow { margin: 0 0 var(--arna-space-1); color: var(--arna-color-text-secondary); font-size: var(--arna-font-size-body-sm); letter-spacing: .08em; }
.people-page h1 { margin: 0; font-size: var(--arna-font-size-heading-3); }
.people-page__subtitle, .people-page__hint { color: var(--arna-color-text-secondary); line-height: var(--arna-line-height-body); }
.people-page__primary, .people-page__secondary, .people-page__pagination button { min-height: 2.75rem; padding: var(--arna-space-2) var(--arna-space-4); border: 1px solid var(--arna-color-border-default); border-radius: var(--arna-radius-md); cursor: pointer; font: inherit; }
.people-page__primary { color: white; background: var(--arna-color-action-primary); border-color: var(--arna-color-action-primary); }
.people-page__secondary, .people-page__pagination button { color: var(--arna-color-text-primary); background: var(--arna-color-surface-page); }
.people-page__panel, .people-page__person, .people-page__state { padding: var(--arna-space-4); border: 1px solid var(--arna-color-border-subtle); border-radius: var(--arna-radius-lg); background: var(--arna-color-surface-page); }
.people-page__form { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr)); gap: var(--arna-space-3); }
.people-page__form label, .people-page__search { display: grid; gap: var(--arna-space-1); }
.people-page__form input, .people-page__search input { width: 100%; min-height: 2.75rem; padding: var(--arna-space-2) var(--arna-space-3); border: 1px solid var(--arna-color-border-default); border-radius: var(--arna-radius-md); background: var(--arna-color-surface-page); color: inherit; font: inherit; }
.people-page__form label span, .people-page__search span { color: var(--arna-color-text-secondary); font-size: var(--arna-font-size-body-sm); }
.people-page__hint { grid-column: 1 / -1; margin: 0; }
.people-page__toolbar { flex-wrap: wrap; }
.people-page__search { flex: 1 1 18rem; }
.people-page__count, .people-page__status { color: var(--arna-color-text-secondary); font-size: var(--arna-font-size-body-sm); }
.people-page__list { display: grid; gap: var(--arna-space-3); }
.people-page__person { flex-wrap: wrap; }
.people-page__avatar { display: grid; place-items: center; flex: 0 0 2.75rem; width: 2.75rem; height: 2.75rem; border-radius: 50%; background: var(--arna-color-surface-accent); color: var(--arna-color-text-brand); font-weight: var(--arna-font-weight-bold); }
.people-page__identity { flex: 1 1 12rem; min-width: 0; }
.people-page__identity h2 { margin: 0; font-size: var(--arna-font-size-heading-6); overflow-wrap: anywhere; }
.people-page__identity p { margin: var(--arna-space-1) 0; color: var(--arna-color-text-secondary); }
.people-page__alert { padding: var(--arna-space-3); border-inline-start: 3px solid var(--arna-color-border-danger); background: var(--arna-color-surface-subtle); }
.people-page__state { color: var(--arna-color-text-secondary); }
.people-page__pagination { display: flex; align-items: center; justify-content: center; gap: var(--arna-space-3); }
.people-page button:focus-visible, .people-page input:focus-visible { outline: var(--arna-focus-ring-width) solid var(--arna-focus-ring-color); outline-offset: var(--arna-focus-ring-offset); }
.people-page button:disabled { opacity: .55; cursor: not-allowed; }
@media (max-width: 40rem) { .people-page__person { align-items: flex-start; } .people-page__person button { width: 100%; } }
</style>
