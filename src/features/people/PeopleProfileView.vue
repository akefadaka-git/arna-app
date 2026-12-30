<script setup lang="ts">
import { formatCalendarDate } from '@/core/dates/calendar';
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useLocaleStore } from '@/stores/locale';
import { useAuthStore } from '@/stores/auth';
import { getPerson, getPersonRelationships, getPersonRelationshipOptions, listPersonDocuments, linkPersonDocument, linkPersonRelationship, unlinkPersonDocument, unlinkPersonRelationship, updatePerson, type PersonDocument, type PersonNamePayload, type PersonProfile, type PersonRelationshipDomain, type PersonRelationshipOptions, type PersonRelationshipSummary } from './api';

const route = useRoute();
const auth = useAuthStore();
const canManage = computed(() => auth.hasPermission('people.manage'));
const canViewDocuments = computed(() => auth.hasPermission('file.view'));
const canManageDocuments = computed(() => canManage.value && canViewDocuments.value);
const locale = useLocaleStore();
const tx = (am: string, en: string): string => locale.locale === 'en' ? en : am;
const router = useRouter();
const person = ref<PersonProfile | null>(null);
const relationships = ref<PersonRelationshipSummary | null>(null);
const relationshipsLoading = ref(false);
const relationshipDomains = computed<ReadonlyArray<{ key: PersonRelationshipDomain; label: string }>>(() => [
  { key: 'employees', label: tx('የሠራተኛ መዝገቦች', 'Employment records') },
  { key: 'shareholders', label: tx('የባለአክሲዮን መዝገቦች', 'Individual shareholder records') },
  { key: 'governance-memberships', label: tx('የአስተዳደር አባልነቶች', 'Governance memberships') },
]);
const relationshipOptions = ref<Record<PersonRelationshipDomain, PersonRelationshipOptions | null>>({
  employees: null, shareholders: null, 'governance-memberships': null,
});
const relationshipSearch = reactive<Record<PersonRelationshipDomain, string>>({
  employees: '', shareholders: '', 'governance-memberships': '',
});
const selectedRelationship = reactive<Record<PersonRelationshipDomain, string>>({
  employees: '', shareholders: '', 'governance-memberships': '',
});
const relationshipOptionsLoading = ref(false);
const relationshipSaving = ref(false);
const relationshipError = ref('');
const relationshipSuccess = ref('');
const relationshipReason = ref('');
const documents = ref<readonly PersonDocument[]>([]);
const documentsLoading = ref(false);
const documentSaving = ref(false);
const documentError = ref('');
const documentSuccess = ref('');
const fileIdDraft = ref('');
const documentReason = ref('');
const loading = ref(false);
const saving = ref(false);
const editing = ref(false);
const error = ref('');
const success = ref('');
const reason = ref('');
const draft = reactive<PersonNamePayload>({
  first_name_am: '', father_name_am: '', grandfather_name_am: '',
  first_name_en: '', father_name_en: '', grandfather_name_en: '',
});

const fields = computed<ReadonlyArray<{ key: keyof PersonNamePayload; label: string }>>(() => [
  { key: 'first_name_am', label: tx('ስም (አማርኛ)', 'First name (Amharic)') },
  { key: 'father_name_am', label: tx('የአባት ስም (አማርኛ)', 'Father name (Amharic)') },
  { key: 'grandfather_name_am', label: tx('የአያት ስም (አማርኛ)', 'Grandfather name (Amharic)') },
  { key: 'first_name_en', label: tx('ስም (እንግሊዝኛ)', 'First name (English)') },
  { key: 'father_name_en', label: tx('የአባት ስም (እንግሊዝኛ)', 'Father name (English)') },
  { key: 'grandfather_name_en', label: tx('የአያት ስም (እንግሊዝኛ)', 'Grandfather name (English)') },
]);

function nameAm(value: PersonProfile): string {
  return [value.first_name_am, value.father_name_am, value.grandfather_name_am].filter(Boolean).join(' ') || '—';
}
function nameEn(value: PersonProfile): string {
  return [value.first_name_en, value.father_name_en, value.grandfather_name_en].filter(Boolean).join(' ') || '—';
}
function syncDraft(value: PersonProfile): void {
  for (const field of fields.value) draft[field.key] = value[field.key] ?? '';
}
async function load(): Promise<void> {
  const publicId = String(route.params.publicId || '');
  if (!publicId) { error.value = tx('የመዝገብ መለያው ትክክል አይደለም።', 'The record identifier is invalid.'); return; }
  loading.value = true; error.value = ''; success.value = '';
  try {
    person.value = await getPerson(publicId);
    syncDraft(person.value);
    relationshipsLoading.value = true;
    try {
      relationships.value = await getPersonRelationships(publicId);
    } catch {
      // Relationship existence is restricted to People managers; the profile itself remains readable.
      relationships.value = null;
    } finally {
      relationshipsLoading.value = false;
    }
    if (relationships.value) {
      relationshipOptionsLoading.value = true;
      relationshipError.value = '';
      try {
        await Promise.all(relationshipDomains.value.map((domain) => loadRelationshipOptions(domain.key)));
      } finally {
        relationshipOptionsLoading.value = false;
      }
    }
    documentsLoading.value = true;
    documentError.value = '';
    try {
      documents.value = await listPersonDocuments(publicId);
    } catch {
      documents.value = [];
      documentError.value = tx('የሰነዶችን ዝርዝር ማየት አልተቻለም። ፈቃድዎን ያረጋግጡ።', 'Unable to view the document list. Check your permissions.');
    } finally {
      documentsLoading.value = false;
    }
  } catch {
    error.value = tx('ይህን መዝገብ ማየት አልተቻለም። መዝገቡ ላይገኝ ወይም ፈቃድ ላይኖርዎት ይችላል።', 'Unable to view this record. It may not exist or you may not have permission.');
  } finally { loading.value = false; }
}
function cancelEdit(): void {
  if (person.value) syncDraft(person.value);
  reason.value = '';
  editing.value = false;
  error.value = '';
}
async function saveProfile(): Promise<void> {
  if (!canManage.value) return;
  const publicId = String(route.params.publicId || '');
  if (!person.value || !publicId || saving.value) return;
  if (!Object.values(draft).some((value) => value?.trim())) {
    error.value = tx('ቢያንስ አንድ የአማርኛ ወይም የእንግሊዝኛ ስም ያስገቡ።', 'Enter at least one Amharic or English name.');
    return;
  }
  if (reason.value.trim().length < 8) {
    error.value = tx('ለለውጡ ቢያንስ 8 ቁምፊ ያለው ምክንያት ያስገቡ።', 'Enter a reason of at least 8 characters for this change.');
    return;
  }
  saving.value = true; error.value = ''; success.value = '';
  try {
    person.value = await updatePerson(publicId, {
      ...draft,
      first_name_am: draft.first_name_am?.trim() || null,
      father_name_am: draft.father_name_am?.trim() || null,
      grandfather_name_am: draft.grandfather_name_am?.trim() || null,
      first_name_en: draft.first_name_en?.trim() || null,
      father_name_en: draft.father_name_en?.trim() || null,
      grandfather_name_en: draft.grandfather_name_en?.trim() || null,
      reason: reason.value.trim(),
    });
    syncDraft(person.value);
    editing.value = false;
    reason.value = '';
    success.value = tx('የሰው መዝገቡ በተሳካ ሁኔታ ተዘምኗል።', 'Person record updated successfully.');
  } catch {
    error.value = tx('ለውጡን ማስቀመጥ አልተቻለም። የመዳረሻ ፈቃድ፣ የስም መረጃ እና ምክንያቱን ያረጋግጡ።', 'Unable to save changes. Check access permissions, name fields and the reason.');
  } finally { saving.value = false; }
}
async function loadRelationshipOptions(domain: PersonRelationshipDomain): Promise<void> {
  const publicId = String(route.params.publicId || '');
  if (!publicId) return;
  try {
    relationshipOptions.value[domain] = await getPersonRelationshipOptions(publicId, domain, relationshipSearch[domain]);
  } catch {
    relationshipError.value = tx('የግንኙነት መዝገቦችን ማግኘት አልተቻለም። ፈቃድዎን እና የተከራይ አውዱን ያረጋግጡ።', 'Unable to load relationship records. Check permissions and tenant context.');
  }
}
async function linkRelationship(domain: PersonRelationshipDomain): Promise<void> {
  if (!canManage.value) return;
  const publicId = String(route.params.publicId || '');
  const recordId = Number(selectedRelationship[domain]);
  if (!publicId || !Number.isSafeInteger(recordId) || recordId < 1) {
    relationshipError.value = tx('ከዝርዝሩ አንድ መዝገብ ይምረጡ።', 'Select a record from the list.');
    return;
  }
  if (relationshipReason.value.trim().length < 8) {
    relationshipError.value = tx('ለግንኙነቱ ቢያንስ 8 ቁምፊ ያለው ምክንያት ያስገቡ።', 'Enter a relationship reason of at least 8 characters.');
    return;
  }
  relationshipSaving.value = true;
  relationshipError.value = '';
  relationshipSuccess.value = '';
  try {
    await linkPersonRelationship(publicId, domain, recordId, relationshipReason.value.trim());
    selectedRelationship[domain] = '';
    relationshipReason.value = '';
    relationshipOptions.value[domain] = await getPersonRelationshipOptions(publicId, domain, relationshipSearch[domain]);
    relationships.value = await getPersonRelationships(publicId);
    relationshipSuccess.value = tx('የግንኙነት መዝገቡ በምክንያት እና በኦዲት ተመዝግቦ ተገናኝቷል።', 'Relationship linked with a recorded reason and audit trail.');
  } catch {
    relationshipError.value = tx('መዝገቡን ማገናኘት አልተቻለም። የተከራይ ፈቃድ፣ የተጠቃሚ ማንነት ወጥነት እና የምክንያቱን መረጃ ያረጋግጡ።', 'Unable to link the record. Check tenant permissions, user identity consistency and the reason.');
  } finally {
    relationshipSaving.value = false;
  }
}
async function unlinkRelationship(domain: PersonRelationshipDomain, recordId: number): Promise<void> {
  if (!canManage.value) return;
  const publicId = String(route.params.publicId || '');
  if (!publicId || relationshipReason.value.trim().length < 8) {
    relationshipError.value = tx('ለማላቀቅ ቢያንስ 8 ቁምፊ ያለው ምክንያት ያስገቡ።', 'Enter a reason of at least 8 characters to unlink this record.');
    return;
  }
  relationshipSaving.value = true;
  relationshipError.value = '';
  relationshipSuccess.value = '';
  try {
    await unlinkPersonRelationship(publicId, domain, recordId, relationshipReason.value.trim());
    relationshipReason.value = '';
    relationshipOptions.value[domain] = await getPersonRelationshipOptions(publicId, domain, relationshipSearch[domain]);
    relationships.value = await getPersonRelationships(publicId);
    relationshipSuccess.value = tx('የግንኙነት መዝገቡ በኦዲት ምክንያት ተመዝግቦ ተለይቷል።', 'Relationship unlinked with an audited reason.');
  } catch {
    relationshipError.value = tx('መዝገቡን ማላቀቅ አልተቻለም። ፈቃድዎን እና ምክንያቱን ያረጋግጡ።', 'Unable to unlink the record. Check your permissions and reason.');
  } finally {
    relationshipSaving.value = false;
  }
}
async function attachDocument(): Promise<void> {
  if (!canManageDocuments.value) return;
  const publicId = String(route.params.publicId || '');
  const parsedFileId = Number(fileIdDraft.value);
  if (!publicId || !Number.isSafeInteger(parsedFileId) || parsedFileId < 1) {
    documentError.value = tx('ትክክለኛ የፋይል መለያ ያስገቡ።', 'Enter a valid file ID.');
    return;
  }
  if (documentReason.value.trim().length < 8) {
    documentError.value = tx('ለሰነዱ ግንኙነት ቢያንስ 8 ቁምፊ ያለው ምክንያት ያስገቡ።', 'Enter a reason of at least 8 characters to link this document.');
    return;
  }
  documentSaving.value = true;
  documentError.value = '';
  documentSuccess.value = '';
  try {
    await linkPersonDocument(publicId, { file_id: parsedFileId, reason: documentReason.value.trim() });
    documents.value = await listPersonDocuments(publicId);
    fileIdDraft.value = '';
    documentReason.value = '';
    documentSuccess.value = tx('ሰነዱ ከሰው መዝገቡ ጋር ተገናኝቷል።', 'Document linked to the person record.');
  } catch {
    documentError.value = tx('ሰነዱን ማገናኘት አልተቻለም። የፋይል መለያውን፣ የተከራይ አውዱን እና file.view ፈቃድን ያረጋግጡ።', 'Unable to link the document. Check the file ID, tenant context and file.view permission.');
  } finally {
    documentSaving.value = false;
  }
}
async function detachDocument(fileId: number): Promise<void> {
  if (!canManageDocuments.value) return;
  const publicId = String(route.params.publicId || '');
  if (!publicId || documentReason.value.trim().length < 8) {
    documentError.value = tx('ሰነዱን ለማላቀቅ ቢያንስ 8 ቁምፊ ያለው ምክንያት ያስገቡ።', 'Enter a reason of at least 8 characters to unlink this document.');
    return;
  }
  documentSaving.value = true;
  documentError.value = '';
  documentSuccess.value = '';
  try {
    await unlinkPersonDocument(publicId, fileId, documentReason.value.trim());
    documents.value = await listPersonDocuments(publicId);
    documentReason.value = '';
    documentSuccess.value = tx('ሰነዱ ከሰው መዝገቡ ተለይቷል።', 'Document unlinked from the person record.');
  } catch {
    documentError.value = tx('ሰነዱን ማላቀቅ አልተቻለም። ፈቃድዎን እና ምክንያቱን ያረጋግጡ።', 'Unable to unlink the document. Check your permissions and reason.');
  } finally {
    documentSaving.value = false;
  }
}
function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
onMounted(load);
</script>

<template>
  <main class="people-profile" aria-labelledby="people-profile-title">
    <button class="people-profile__back" type="button" @click="router.push({ name: 'people' })">← {{ tx('ወደ የሰዎች ዝርዝር', 'Back to people') }}</button>
    <p v-if="loading" class="people-profile__state" role="status" aria-live="polite">{{ tx('መዝገቡ በመጫን ላይ…', 'Loading record…') }}</p>
    <section v-else-if="error && !person" class="people-profile__state" role="alert">
      <p>{{ error }}</p><button type="button" @click="load">{{ tx('እንደገና ሞክር', 'Try again') }}</button>
    </section>
    <section v-else-if="person" class="people-profile__card">
      <p class="people-profile__eyebrow">ARNA · PEOPLE PROFILE</p>
      <header class="people-profile__header">
        <div>
          <h1 id="people-profile-title">{{ nameAm(person) }}</h1>
          <p class="people-profile__english">{{ nameEn(person) }}</p>
        </div>
        <button v-if="!editing && canManage" type="button" @click="editing = true; error = ''; success = ''">{{ tx('መዝገቡን አስተካክል', 'Edit record') }}</button>
      </header>
      <p v-if="error" class="people-profile__alert" role="alert">{{ error }}</p>
      <p v-if="success" class="people-profile__success" role="status">{{ success }}</p>
      <form v-if="editing && canManage" class="people-profile__form" @submit.prevent="saveProfile">
        <label v-for="field in fields" :key="field.key">
          <span>{{ field.label }}</span>
          <input v-model="draft[field.key]" :name="field.key" maxlength="120" autocomplete="off" />
        </label>
        <label class="people-profile__reason">
          <span>{{ tx('የለውጡ ምክንያት', 'Reason for change') }} (required)</span>
          <textarea v-model="reason" name="reason" minlength="8" maxlength="1000" required rows="3" />
        </label>
        <div class="people-profile__actions">
          <button type="submit" :disabled="saving">{{ saving ? tx('በማስቀመጥ ላይ…', 'Saving…') : tx('ለውጡን አስቀምጥ', 'Save changes') }}</button>
          <button type="button" :disabled="saving" @click="cancelEdit">{{ tx('ሰርዝ', 'Cancel') }}</button>
        </div>
      </form>
      <dl v-else>
        <div><dt>{{ tx('የስም መለያ', 'Name (Amharic)') }}</dt><dd>{{ nameAm(person) }}</dd></div>
        <div><dt>{{ tx('ስም (እንግሊዝኛ)', 'Name (English)') }}</dt><dd>{{ nameEn(person) }}</dd></div>
        <div><dt>{{ tx('ሁኔታ', 'Status') }}</dt><dd>{{ person.status === 'active' ? tx('ንቁ', 'Active') : person.status }}</dd></div>
        <div><dt>{{ tx('የመጀመሪያ መዝገብ ቀን', 'Record created') }}</dt><dd>{{ formatCalendarDate(person.created_at, { dateStyle: 'medium' }) }}</dd></div>
      </dl>
      <section v-if="relationships || relationshipsLoading" class="people-profile__relationships" aria-labelledby="people-relationships-title">
        <h2 id="people-relationships-title">{{ tx('የግንኙነት ማጠቃለያ', 'Relationship summary') }}</h2>
        <p v-if="relationshipsLoading" role="status">{{ tx('የግንኙነት መረጃ በመጫን ላይ…', 'Loading relationship data…') }}</p>
        <dl v-else-if="relationships">
          <div><dt>{{ tx('የተጠቃሚ መለያ', 'User account') }}</dt><dd>{{ relationships.account_linked ? tx('ተገናኝቷል', 'Linked') : tx('አልተገናኘም', 'Not linked') }}</dd></div>
          <div><dt>{{ tx('የሥራ ግንኙነቶች', 'Employment relationships') }}</dt><dd>{{ relationships.employment_count }}</dd></div>
          <div><dt>{{ tx('የባለአክሲዮን ግንኙነቶች', 'Shareholder relationships') }}</dt><dd>{{ relationships.shareholding_count }}</dd></div>
          <div><dt>{{ tx('የአስተዳደር አባልነቶች', 'Governance memberships') }}</dt><dd>{{ relationships.governance_membership_count }}</dd></div>
          <div><dt>{{ tx('የሰነድ ግንኙነት', 'Document links') }}</dt><dd>{{ relationships.document_count === null ? tx('አልተዋቀረም', 'Not configured') : relationships.document_count }}</dd></div>
        </dl>
      </section>
      <section v-if="canManage && (relationships || relationshipOptionsLoading)" class="people-profile__relationship-manager" aria-labelledby="people-relationship-manager-title">
        <h2 id="people-relationship-manager-title">{{ tx('የማንነት ግንኙነቶችን አስተዳድር', 'Manage identity links') }}</h2>
        <p>{{ tx('የተገናኙ መዝገቦች ንቁና ታሪካዊ ሁኔታዎችን ያሳያሉ፤ ለአዲስ ግንኙነት የሚመረጡ መዝገቦች ግን ንቁ እና ተስማሚ መሆን አለባቸው። የግንኙነት ለውጦች ምክንያት ይፈልጋሉ እና በኦዲት ይመዘገባሉ።', 'Linked records show current and historical relationships. New links must target active, eligible records. Every relationship change requires a reason and is recorded in the audit trail.') }}</p>
        <p v-if="relationshipOptionsLoading" role="status">{{ tx('የግንኙነት ምርጫዎች በመጫን ላይ…', 'Loading relationship options…') }}</p>
        <p v-if="relationshipError" class="people-profile__alert" role="alert">{{ relationshipError }}</p>
        <p v-if="relationshipSuccess" class="people-profile__success" role="status">{{ relationshipSuccess }}</p>
        <label class="people-profile__relationship-reason">
          <span>{{ tx('ለማገናኘት ወይም ለማላቀቅ ምክንያት', 'Reason to link or unlink') }} (required)</span>
          <textarea v-model="relationshipReason" minlength="8" maxlength="1000" rows="2" required />
        </label>
        <section v-for="domain in relationshipDomains" :key="domain.key" class="people-profile__relationship-domain">
          <h3>{{ domain.label }}</h3>
          <ul v-if="relationshipOptions[domain.key]?.linked.length" class="people-profile__relationship-list">
            <li v-for="record in relationshipOptions[domain.key]?.linked || []" :key="record.id">
              <div><strong>{{ record.label }}</strong><p>{{ record.detail }} · {{ record.status === 'active' ? tx('ንቁ', 'Active') : record.status === 'inactive' ? tx('የቀድሞ', 'Inactive') : record.status === 'suspended' ? tx('ታግዷል', 'Suspended') : record.status === 'ended' ? tx('ተጠናቋል', 'Ended') : record.status === 'resigned' ? tx('ለቋል', 'Resigned') : record.status === 'removed' ? tx('ተወግዷል', 'Removed') : record.status === 'expired' ? tx('ጊዜው አልፏል', 'Expired') : record.status }}</p></div>
              <button type="button" :disabled="relationshipSaving" @click="unlinkRelationship(domain.key, record.id)">{{ tx('ከመገለጫው ለይ', 'Unlink from profile') }}</button>
            </li>
          </ul>
          <p v-else-if="!relationshipOptionsLoading">{{ tx('ከዚህ መገለጫ ጋር የተገናኘ መዝገብ የለም።', 'No records are linked to this profile.') }}</p>
          <form class="people-profile__relationship-search" @submit.prevent="loadRelationshipOptions(domain.key)">
            <label>
              <span>{{ tx('የመዝገብ ፍለጋ', 'Search records') }}</span>
              <input v-model="relationshipSearch[domain.key]" maxlength="100" />
            </label>
            <button type="submit" :disabled="relationshipSaving || relationshipOptionsLoading">{{ tx('ፈልግ', 'Search') }}</button>
          </form>
          <form class="people-profile__relationship-link" @submit.prevent="linkRelationship(domain.key)">
            <label>
              <span>{{ tx('የሚገናኘውን መዝገብ ይምረጡ', 'Select a record to link') }}</span>
              <select v-model="selectedRelationship[domain.key]" required>
                <option value="">— {{ tx('መዝገብ ይምረጡ', 'Select record') }} —</option>
                <option v-for="record in relationshipOptions[domain.key]?.candidates || []" :key="record.id" :value="String(record.id)">{{ record.label }} · {{ record.detail }}</option>
              </select>
            </label>
            <button type="submit" :disabled="relationshipSaving || relationshipOptionsLoading || !(relationshipOptions[domain.key]?.candidates.length)">{{ tx('ከመገለጫው ጋር አገናኝ', 'Link to profile') }}</button>
            <p v-if="relationshipOptions[domain.key]?.candidates.length === 50" class="people-profile__hint">{{ tx('ከ50 በላይ ውጤቶች ሊኖሩ ይችላሉ፤ ዝርዝሩን ለማጥበብ ፍለጋ ይጠቀሙ።', 'More than 50 results may exist. Use search to narrow the list.') }}</p>
            <p v-else-if="!relationshipOptionsLoading && relationshipOptions[domain.key]?.candidates.length === 0" class="people-profile__hint">{{ tx('ለዚህ ግንኙነት የሚገኝ መዝገብ የለም።', 'No eligible records are available for this relationship.') }}</p>
          </form>
        </section>
      </section>
      <section v-if="canViewDocuments && (documentsLoading || documents.length || documentError)" class="people-profile__documents" aria-labelledby="people-documents-title">
        <h2 id="people-documents-title">{{ tx('ሰነዶች እና ፋይሎች', 'Documents and files') }}</h2>
        <p v-if="documentsLoading" role="status">{{ tx('ሰነዶች በመጫን ላይ…', 'Loading documents…') }}</p>
        <p v-if="documentError" class="people-profile__alert" role="alert">{{ documentError }}</p>
        <p v-if="documentSuccess" class="people-profile__success" role="status">{{ documentSuccess }}</p>
        <ul v-if="documents.length" class="people-profile__document-list">
          <li v-for="document in documents" :key="document.file_id">
            <div>
              <strong>{{ document.display_name_am || document.display_name_en || document.original_name }}</strong>
              <p>{{ document.display_name_en || document.original_name }} · {{ document.mime_type || '—' }} · {{ formatFileSize(document.size) }}</p>
            </div>
            <button v-if="canManageDocuments" type="button" :disabled="documentSaving" @click="detachDocument(document.file_id)">{{ tx('ከመዝገቡ ለይ', 'Unlink from record') }}</button>
          </li>
        </ul>
        <p v-else-if="!documentsLoading && !documentError">{{ tx('ከዚህ ሰው መዝገብ ጋር የተገናኙ ሰነዶች የሉም።', 'No documents are linked to this person record.') }}</p>
        <form v-if="canManageDocuments" class="people-profile__document-form" @submit.prevent="attachDocument">
          <label>
            <span>{{ tx('የነባር ፋይል መለያ', 'Existing file ID') }}</span>
            <input v-model="fileIdDraft" name="file_id" type="number" min="1" step="1" inputmode="numeric" required />
          </label>
          <label>
            <span>{{ tx('የሰነዱ ግንኙነት ወይም ማላቀቅ ምክንያት', 'Reason for linking or unlinking the document') }}</span>
            <textarea v-model="documentReason" name="document_reason" minlength="8" maxlength="1000" required rows="2" />
          </label>
          <button type="submit" :disabled="documentSaving">{{ documentSaving ? tx('በመፈጸም ላይ…', 'Working…') : tx('ነባር ፋይል አገናኝ', 'Link existing file') }}</button>
        </form>
      </section>
      <p class="people-profile__note">{{ tx('የተጠቃሚ መለያ፣ ሥራ፣ የባለአክሲዮን ወይም የአስተዳደር ግንኙነቶች ከዚህ የሰው መለያ ተለይተው ይቆጣጠራሉ። የመዳረሻ ፈቃድ በAPI ይወሰናል።', 'User accounts, employment, shareholder and governance relationships are managed separately from this person profile. Access permissions are enforced by the API.') }}</p>
    </section>
  </main>
</template>

<style scoped>
.people-profile { display: grid; gap: var(--arna-space-4); color: var(--arna-color-text-primary); }
.people-profile__header, .people-profile__actions { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: var(--arna-space-3); }
.people-profile__back, .people-profile button { justify-self: start; min-height: 2.75rem; padding: var(--arna-space-2) var(--arna-space-4); border: 1px solid var(--arna-color-border-default); border-radius: var(--arna-radius-md); color: inherit; background: var(--arna-color-surface-page); font: inherit; cursor: pointer; }
.people-profile__card, .people-profile__state, .people-profile__relationships, .people-profile__documents { padding: var(--arna-space-5); border: 1px solid var(--arna-color-border-subtle); border-radius: var(--arna-radius-lg); background: var(--arna-color-surface-page); }
.people-profile__eyebrow { color: var(--arna-color-text-secondary); font-size: var(--arna-font-size-body-sm); letter-spacing: .08em; }
.people-profile h1 { margin-block: var(--arna-space-2); font-size: var(--arna-font-size-heading-3); overflow-wrap: anywhere; }
.people-profile__english { color: var(--arna-color-text-secondary); }
.people-profile dl, .people-profile__form, .people-profile__relationships dl, .people-profile__document-form { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr)); gap: var(--arna-space-4); margin-block: var(--arna-space-5); }
.people-profile dl div, .people-profile__form label, .people-profile__relationships dl div, .people-profile__document-form label { min-width: 0; display: grid; gap: var(--arna-space-1); }
.people-profile dt, .people-profile__form label span { color: var(--arna-color-text-secondary); font-size: var(--arna-font-size-body-sm); }
.people-profile dd { margin: var(--arna-space-1) 0 0; overflow-wrap: anywhere; }
.people-profile__form input, .people-profile__form textarea, .people-profile__document-form input, .people-profile__document-form textarea { width: 100%; min-height: 2.75rem; padding: var(--arna-space-2) var(--arna-space-3); border: 1px solid var(--arna-color-border-default); border-radius: var(--arna-radius-md); background: var(--arna-color-surface-page); color: inherit; font: inherit; }
.people-profile__reason, .people-profile__actions { grid-column: 1 / -1; }
.people-profile__relationship-manager { display: grid; gap: var(--arna-space-4); padding: var(--arna-space-5); border: 1px solid var(--arna-color-border-subtle); border-radius: var(--arna-radius-lg); background: var(--arna-color-surface-page); }
.people-profile__relationship-domain { display: grid; gap: var(--arna-space-3); padding-block: var(--arna-space-3); border-top: 1px solid var(--arna-color-border-subtle); }
.people-profile__relationship-reason, .people-profile__relationship-search, .people-profile__relationship-link { display: grid; gap: var(--arna-space-2); }
.people-profile__relationship-reason span, .people-profile__relationship-search span, .people-profile__relationship-link span { color: var(--arna-color-text-secondary); font-size: var(--arna-font-size-body-sm); }
.people-profile__relationship-reason textarea, .people-profile__relationship-search input, .people-profile__relationship-link select { width: 100%; min-height: 2.75rem; padding: var(--arna-space-2) var(--arna-space-3); border: 1px solid var(--arna-color-border-default); border-radius: var(--arna-radius-md); background: var(--arna-color-surface-page); color: inherit; font: inherit; }
.people-profile__relationship-search { grid-template-columns: minmax(0, 1fr) auto; align-items: end; }
.people-profile__relationship-list { display: grid; gap: var(--arna-space-2); padding: 0; list-style: none; }
.people-profile__relationship-list li { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: var(--arna-space-3); padding-block: var(--arna-space-2); border-bottom: 1px solid var(--arna-color-border-subtle); }
.people-profile__relationship-list p, .people-profile__hint { margin: var(--arna-space-1) 0 0; color: var(--arna-color-text-secondary); overflow-wrap: anywhere; }
.people-profile__document-list { display: grid; gap: var(--arna-space-3); padding: 0; list-style: none; }
.people-profile__document-list li { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: var(--arna-space-3); padding-block: var(--arna-space-3); border-bottom: 1px solid var(--arna-color-border-subtle); }
.people-profile__document-list p { margin: var(--arna-space-1) 0 0; color: var(--arna-color-text-secondary); overflow-wrap: anywhere; }
.people-profile__document-form { grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr)); align-items: end; margin-block: var(--arna-space-4); }
.people-profile__document-form button { justify-self: start; }

.people-profile__note, .people-profile__alert, .people-profile__success { padding: var(--arna-space-3); border-inline-start: 3px solid var(--arna-color-border-brand); background: var(--arna-color-surface-subtle); line-height: var(--arna-line-height-body); }
.people-profile__alert { border-color: var(--arna-color-border-danger); }
.people-profile__success { border-color: var(--arna-color-border-success); }
.people-profile button:focus-visible, .people-profile input:focus-visible, .people-profile textarea:focus-visible { outline: var(--arna-focus-ring-width) solid var(--arna-focus-ring-color); outline-offset: var(--arna-focus-ring-offset); }
.people-profile button:disabled { opacity: .55; cursor: not-allowed; }
@media (max-width: 40rem) { .people-profile__header > button, .people-profile__actions button { width: 100%; } }
</style>
