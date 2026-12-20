<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useLocaleStore } from '@/stores/locale';
import PageHeader from '@/components/patterns/PageHeader';
import Card from '@/components/patterns/Card';
import { legalContentApi, type LegalContentDocument, type LegalContentDocumentDetail } from '@/features/legal-compliance/api';

type Section = 'dashboard' | 'library' | 'editor' | 'review' | 'approval' | 'publication' | 'evidence' | 'archive' | 'configuration';
const localeStore = useLocaleStore();
const isAmharic = computed(() => localeStore.locale === 'am');
const documents = ref<readonly LegalContentDocument[]>([]);
const selectedId = ref<number | null>(null);
const detail = ref<LegalContentDocumentDetail | null>(null);
const lifecycleEvents = ref<readonly Record<string, unknown>[]>([]);
const activeSection = ref<Section>('library');
const loading = ref(true);
const saving = ref(false);
const errorMessage = ref('');
const successMessage = ref('');

const draft = ref({ document_key: '', document_class: 'policy', slug: '' });
const version = ref({
  change_summary: '',
  materiality: 'minor' as 'minor' | 'moderate' | 'major',
  am: { title: '', summary: '', body: '' },
  en: { title: '', summary: '', body: '' },
});
const review = ref({
  locale: 'am' as 'am' | 'en',
  review_dimension: 'content',
  disposition: 'pass' as 'pass' | 'issue' | 'not_applicable',
  reviewer_capacity: 'legal_reviewer',
  reasoned_finding: '',
  issue_severity: 'medium' as 'low' | 'medium' | 'high' | 'critical',
});
const decisionReason = ref('');
const evidence = ref({
  file_id: '',
  file_version: '',
  immutable_file_version_id: '',
  evidence_kind: 'supporting_instrument',
  description: '',
});

const labels = computed(() => isAmharic.value ? {
  title: 'ሕግና ተገዢነት',
  description: 'የሕጋዊ ይዘት ረቂቆችን፣ ስሪቶችን፣ ግምገማዎችንና የማይለወጡ ማስረጃዎችን ያስተዳድሩ።',
  sections: [
    ['dashboard', 'የሕግ ዳሽቦርድ'], ['library', 'የይዘት መዝገብ'], ['editor', 'የስሪት አርታዒ'],
    ['review', 'የግምገማ ቦታ'], ['approval', 'የማጽደቅ ቦታ'], ['publication', 'የህትመት አስተዳደር'],
    ['evidence', 'የማስረጃ መዝገብ'], ['archive', 'ስሪትና ማህደር'], ['configuration', 'ውቅር'],
  ] as [Section, string][],
  library: 'የሕጋዊ ይዘት መዝገብ', create: 'አዲስ ረቂቅ ፍጠር', key: 'መለያ', type: 'ዓይነት',
  state: 'ሁኔታ', sequence: 'የክስተት ቁጥር', action: 'እርምጃ', empty: 'ምንም ሰነድ አልተገኘም።',
  loading: 'በመጫን ላይ…', failed: 'መረጃውን መጫን አልተቻለም።', save: 'አስቀምጥ',
  select: 'ሰነድ ይምረጡ', authority: 'የድርጅት ማጽደቅና ህትመት ሥልጣን እስኪረጋገጥ ድረስ ተዘግቷል።',
  blocked: 'ይህ ተግባር በዚህ ደረጃ አልተነቃም። የሥልጣን ማረጋገጫና የተለየ ፈቃድ ያስፈልጋል።',
  version: 'ሁለት ቋንቋ ስሪት ፍጠር', submit: 'ለግምገማ አስገባ', review: 'ግምገማ መዝግብ',
  return: 'ለማሻሻያ መልስ', reject: 'ውድቅ አድርግ', evidence: 'የማይለወጥ ማስረጃ አገናኝ',
  events: 'የሕይወት ዑደት ክስተቶች', versions: 'የተመዘገቡ ስሪቶች', noSelection: 'ለመቀጠል ሰነድ ይምረጡ።',
  choose: 'ምረጥ', reason: 'ዝርዝር ምክንያት', success: 'ተሳክቷል።',
} : {
  title: 'Legal & Compliance',
  description: 'Manage legal-content drafts, bilingual versions, reviews and immutable evidence references.',
  sections: [
    ['dashboard', 'Legal Dashboard'], ['library', 'Legal Content Library'], ['editor', 'Version Editor'],
    ['review', 'Review Workspace'], ['approval', 'Approval Workspace'], ['publication', 'Publication Manager'],
    ['evidence', 'Evidence Register'], ['archive', 'Version and Archive Manager'], ['configuration', 'Configuration'],
  ] as [Section, string][],
  library: 'Legal Content Library', create: 'Create draft', key: 'Document key', type: 'Class',
  state: 'Lifecycle state', sequence: 'Event sequence', action: 'Actions', empty: 'No legal-content documents were found.',
  loading: 'Loading…', failed: 'Legal-content records could not be loaded.', save: 'Save',
  select: 'Select a document', authority: 'Corporate approval and publication remain unavailable until authority is verified.',
  blocked: 'This capability is not enabled in this implementation stage. Verified corporate authority and a separate permission are required.',
  version: 'Create bilingual version', submit: 'Submit for review', review: 'Record review',
  return: 'Return for revision', reject: 'Reject', evidence: 'Link immutable evidence',
  events: 'Lifecycle events', versions: 'Recorded versions', noSelection: 'Select a document to continue.',
  choose: 'Open', reason: 'Reasoned finding / decision reason', success: 'Saved successfully.',
});

async function loadDocuments(): Promise<void> {
  loading.value = true;
  errorMessage.value = '';
  try {
    documents.value = await legalContentApi.list();
    if (selectedId.value && !documents.value.some((item) => item.id === selectedId.value)) selectedId.value = null;
    if (selectedId.value) await loadDetail(selectedId.value);
  } catch {
    errorMessage.value = labels.value.failed;
  } finally {
    loading.value = false;
  }
}

async function loadDetail(id: number): Promise<void> {
  selectedId.value = id;
  const [documentDetail, events] = await Promise.all([legalContentApi.get(id), legalContentApi.events(id)]);
  detail.value = documentDetail;
  lifecycleEvents.value = events;
}

async function runAction(action: () => Promise<unknown>, refresh = true): Promise<void> {
  saving.value = true;
  errorMessage.value = '';
  successMessage.value = '';
  try {
    await action();
    successMessage.value = labels.value.success;
    if (refresh) await loadDocuments();
    if (selectedId.value) await loadDetail(selectedId.value);
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : labels.value.failed;
  } finally {
    saving.value = false;
  }
}

async function createDraft(): Promise<void> {
  await runAction(async () => {
    const result = await legalContentApi.createDraft({
      document_key: draft.value.document_key.trim(),
      document_class: draft.value.document_class.trim(),
      slug: draft.value.slug.trim() || null,
    }) as { id?: number };
    if (result.id) selectedId.value = result.id;
    draft.value = { document_key: '', document_class: 'policy', slug: '' };
  });
}

async function createVersion(): Promise<void> {
  if (!selectedId.value) return;
  await runAction(() => legalContentApi.createVersion(selectedId.value!, {
    change_summary: version.value.change_summary,
    materiality: version.value.materiality,
    locales: {
      am: { ...version.value.am },
      en: { ...version.value.en },
    },
  }));
}

async function recordReview(): Promise<void> {
  if (!selectedId.value) return;
  await runAction(() => legalContentApi.recordReview(selectedId.value!, {
    ...review.value,
    issue_severity: review.value.disposition === 'issue' ? review.value.issue_severity : null,
  }));
}

async function decideReview(kind: 'return' | 'reject'): Promise<void> {
  if (!selectedId.value) return;
  await runAction(() => kind === 'return'
    ? legalContentApi.returnForRevision(selectedId.value!, decisionReason.value)
    : legalContentApi.reject(selectedId.value!, decisionReason.value));
  decisionReason.value = '';
}

async function linkEvidence(): Promise<void> {
  if (!selectedId.value) return;
  await runAction(() => legalContentApi.linkEvidence(selectedId.value!, {
    file_id: Number(evidence.value.file_id),
    file_version: Number(evidence.value.file_version),
    immutable_file_version_id: Number(evidence.value.immutable_file_version_id),
    evidence_kind: evidence.value.evidence_kind,
    description: evidence.value.description,
  }));
}

onMounted(loadDocuments);
</script>

<template>
  <main class="legal-compliance-route" data-testid="legal-compliance-route-root">
    <PageHeader :title="labels.title" :description="labels.description" />
    <Card class="legal-compliance-route__authority" data-testid="legal-compliance-authority-block">
      <p>{{ labels.authority }}</p>
    </Card>
    <nav class="legal-compliance-route__tabs" :aria-label="labels.title" data-testid="legal-compliance-section-navigation">
      <button v-for="[key, label] in labels.sections" :key="key" type="button"
        :aria-current="activeSection === key ? 'page' : undefined"
        :class="{ 'is-active': activeSection === key }" @click="activeSection = key">{{ label }}</button>
    </nav>

    <p v-if="errorMessage" role="alert" class="legal-compliance-route__message is-error">{{ errorMessage }}</p>
    <p v-if="successMessage" role="status" class="legal-compliance-route__message is-success">{{ successMessage }}</p>
    <p v-if="loading" role="status">{{ labels.loading }}</p>

    <template v-else>
      <section v-if="activeSection === 'dashboard'" class="legal-compliance-route__grid" data-testid="legal-compliance-dashboard">
        <Card><h2>{{ labels.library }}</h2><strong>{{ documents.length }}</strong><p>{{ isAmharic ? 'የተመዘገቡ ሕጋዊ ይዘቶች' : 'Registered legal-content records' }}</p></Card>
        <Card><h2>{{ labels.versions }}</h2><strong>{{ detail?.versions.length ?? '—' }}</strong><p>{{ isAmharic ? 'በተመረጠው ሰነድ' : 'For the selected document' }}</p></Card>
        <Card><h2>{{ labels.events }}</h2><strong>{{ detail?.head.last_event_sequence ?? '—' }}</strong><p>{{ isAmharic ? 'የቅርብ ጊዜ ክስተት ቁጥር' : 'Latest recorded event sequence' }}</p></Card>
      </section>

      <section v-else-if="activeSection === 'library'" data-testid="legal-compliance-library">
        <Card>
          <template #header><h2>{{ labels.create }}</h2></template>
          <form class="legal-compliance-route__form" @submit.prevent="createDraft">
            <label>{{ labels.key }}<input v-model="draft.document_key" maxlength="80" required /></label>
            <label>{{ labels.type }}<select v-model="draft.document_class"><option value="policy">Policy</option><option value="terms">Terms</option><option value="notice">Notice</option><option value="procedure">Procedure</option><option value="charter">Charter</option></select></label>
            <label>Slug<input v-model="draft.slug" maxlength="160" /></label>
            <button type="submit" :disabled="saving">{{ labels.create }}</button>
          </form>
        </Card>
        <Card>
          <template #header><h2>{{ labels.library }}</h2></template>
          <p v-if="documents.length === 0">{{ labels.empty }}</p>
          <div v-else class="legal-compliance-route__table-wrap">
            <table><thead><tr><th>{{ labels.key }}</th><th>{{ labels.type }}</th><th>{{ labels.state }}</th><th>{{ labels.sequence }}</th><th scope="col">{{ labels.action }}</th></tr></thead>
              <tbody><tr v-for="document in documents" :key="document.id" :data-testid="'legal-content-row-' + document.id">
                <td>{{ document.document_key }}</td><td>{{ document.document_class }}</td><td>{{ document.lifecycle_state }}</td><td>{{ document.last_event_sequence }}</td>
                <td><button type="button" @click="loadDetail(document.id); activeSection = 'editor'">{{ labels.choose }}</button></td>
              </tr></tbody>
            </table>
          </div>
        </Card>
      </section>

      <section v-else-if="activeSection === 'editor'" data-testid="legal-compliance-version-editor">
        <Card>
          <template #header><h2>{{ labels.version }}</h2></template>
          <p v-if="!detail">{{ labels.noSelection }}</p>
          <template v-else>
            <p><strong>{{ detail.document.document_key }}</strong> · {{ detail.head.lifecycle_state }}</p>
            <form class="legal-compliance-route__form" @submit.prevent="createVersion">
              <label>Change summary<textarea v-model="version.change_summary" required maxlength="5000" /></label>
              <label>Materiality<select v-model="version.materiality"><option value="minor">Minor</option><option value="moderate">Moderate</option><option value="major">Major</option></select></label>
              <fieldset><legend>አማርኛ · Amharic</legend>
                <label>Title<input v-model="version.am.title" required maxlength="255" /></label>
                <label>Summary<textarea v-model="version.am.summary" /></label>
                <label>Body<textarea v-model="version.am.body" required rows="8" /></label>
              </fieldset>
              <fieldset><legend>English</legend>
                <label>Title<input v-model="version.en.title" required maxlength="255" /></label>
                <label>Summary<textarea v-model="version.en.summary" /></label>
                <label>Body<textarea v-model="version.en.body" required rows="8" /></label>
              </fieldset>
              <button type="submit" :disabled="saving || !selectedId">{{ labels.save }}</button>
            </form>
            <button type="button" :disabled="saving || !detail.head.draft_version_set_id || !['draft','returned'].includes(detail.head.lifecycle_state)" @click="runAction(() => legalContentApi.submit(selectedId!))">{{ labels.submit }}</button>
          </template>
        </Card>
      </section>

      <section v-else-if="activeSection === 'review'" data-testid="legal-compliance-review-workspace">
        <Card>
          <template #header><h2>{{ labels.review }}</h2></template>
          <p v-if="!detail">{{ labels.noSelection }}</p>
          <template v-else>
            <p><strong>{{ detail.document.document_key }}</strong> · {{ detail.head.lifecycle_state }}</p>
            <form class="legal-compliance-route__form" @submit.prevent="recordReview">
              <label>Locale<select v-model="review.locale"><option value="am">አማርኛ</option><option value="en">English</option></select></label>
              <label>Review dimension<input v-model="review.review_dimension" maxlength="24" required /></label>
              <label>Disposition<select v-model="review.disposition"><option value="pass">Pass</option><option value="issue">Issue</option><option value="not_applicable">Not applicable</option></select></label>
              <label>Reviewer capacity<input v-model="review.reviewer_capacity" maxlength="64" required /></label>
              <label>{{ labels.reason }}<textarea v-model="review.reasoned_finding" maxlength="10000" required /></label>
              <label v-if="review.disposition === 'issue'">Issue severity<select v-model="review.issue_severity"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option></select></label>
              <button type="submit" :disabled="saving || detail.head.lifecycle_state !== 'submitted'">{{ labels.review }}</button>
            </form>
            <label>{{ labels.reason }}<textarea v-model="decisionReason" maxlength="10000" /></label>
            <div class="legal-compliance-route__actions">
              <button type="button" :disabled="saving || detail.head.lifecycle_state !== 'submitted' || !decisionReason.trim()" @click="decideReview('return')">{{ labels.return }}</button>
              <button type="button" class="is-danger" :disabled="saving || detail.head.lifecycle_state !== 'submitted' || !decisionReason.trim()" @click="decideReview('reject')">{{ labels.reject }}</button>
            </div>
          </template>
        </Card>
      </section>

      <section v-else-if="activeSection === 'approval'" data-testid="legal-compliance-approval-workspace">
        <Card><h2>{{ labels.sections.find(([key]) => key === 'approval')?.[1] }}</h2><p>{{ labels.blocked }}</p></Card>
      </section>
      <section v-else-if="activeSection === 'publication'" data-testid="legal-compliance-publication-manager">
        <Card><h2>{{ labels.sections.find(([key]) => key === 'publication')?.[1] }}</h2><p>{{ labels.blocked }}</p></Card>
      </section>

      <section v-else-if="activeSection === 'evidence'" data-testid="legal-compliance-evidence-register">
        <Card>
          <template #header><h2>{{ labels.evidence }}</h2></template>
          <p v-if="!detail">{{ labels.noSelection }}</p>
          <template v-else>
            <ul><li v-for="item in detail.evidence_links" :key="item.id">{{ item.evidence_kind }} — {{ item.description }} · file {{ item.file_id }} / version {{ item.file_version }} · SHA-256 {{ item.sha256 }}</li></ul>
            <form class="legal-compliance-route__form" @submit.prevent="linkEvidence">
              <label>File ID<input v-model="evidence.file_id" inputmode="numeric" required /></label>
              <label>Captured file version<input v-model="evidence.file_version" inputmode="numeric" required /></label>
              <label>Immutable evidence version ID<input v-model="evidence.immutable_file_version_id" inputmode="numeric" required /></label>
              <label>Evidence kind<input v-model="evidence.evidence_kind" maxlength="32" required /></label>
              <label>Description<input v-model="evidence.description" maxlength="500" required /></label>
              <button type="submit" :disabled="saving || !['draft','returned'].includes(detail.head.lifecycle_state)">{{ labels.evidence }}</button>
            </form>
            <p>{{ isAmharic ? 'የፋይል መብቶችና የማይለወጥ የስሪት ማረጋገጫ በAPI ይተገበራሉ።' : 'File Management permissions and immutable-version identity are enforced by the API.' }}</p>
          </template>
        </Card>
      </section>

      <section v-else-if="activeSection === 'archive'" data-testid="legal-compliance-version-archive">
        <Card>
          <template #header><h2>{{ labels.versions }}</h2></template>
          <p v-if="!detail">{{ labels.noSelection }}</p>
          <table v-else><thead><tr><th>Revision</th><th>Materiality</th><th>Manifest SHA-256</th><th>Created</th></tr></thead>
            <tbody><tr v-for="item in detail.versions" :key="String(item.id)"><td>{{ item.revision }}</td><td>{{ item.materiality }}</td><td class="legal-compliance-route__hash">{{ item.manifest_sha256 }}</td><td>{{ item.created_at }}</td></tr></tbody>
          </table>
        </Card>
        <Card><template #header><h2>{{ labels.events }}</h2></template>
          <ol v-if="detail"><li v-for="event in lifecycleEvents" :key="String(event.id)">{{ event.sequence }} · {{ event.event_type }} · {{ event.from_state ?? '—' }} → {{ event.to_state ?? '—' }} · {{ event.occurred_at }}</li></ol>
          <p v-else>{{ labels.noSelection }}</p>
        </Card>
      </section>

      <section v-else-if="activeSection === 'configuration'" data-testid="legal-compliance-configuration">
        <Card><h2>{{ labels.sections.find(([key]) => key === 'configuration')?.[1] }}</h2><p>{{ labels.blocked }}</p><p>{{ labels.authority }}</p></Card>
      </section>
    </template>
  </main>
</template>

<style scoped>
.legal-compliance-route { display: grid; gap: var(--arna-space-6); min-width: 0; }
.legal-compliance-route__authority p, .legal-compliance-route__message { margin: 0; overflow-wrap: anywhere; }
.legal-compliance-route__authority p { color: var(--arna-color-text-secondary); }
.legal-compliance-route__tabs, .legal-compliance-route__actions { display: flex; flex-wrap: wrap; gap: var(--arna-space-2); }
.legal-compliance-route__tabs button[aria-current="page"] { border-color: var(--arna-color-border-strong); background: var(--arna-color-surface-subtle); }
.legal-compliance-route__grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: var(--arna-space-4); }
.legal-compliance-route__form { display: grid; gap: var(--arna-space-3); margin-block: var(--arna-space-3); }
.legal-compliance-route__form label, .legal-compliance-route > section label { display: grid; gap: var(--arna-space-1); min-width: 0; }
.legal-compliance-route input, .legal-compliance-route select, .legal-compliance-route textarea { width: 100%; min-width: 0; padding: var(--arna-space-2); border: 1px solid var(--arna-color-border-subtle); border-radius: var(--arna-radius-sm); background: var(--arna-color-surface); color: var(--arna-color-text); }
.legal-compliance-route fieldset { display: grid; gap: var(--arna-space-3); min-width: 0; border: 1px solid var(--arna-color-border-subtle); border-radius: var(--arna-radius-md); padding: var(--arna-space-3); }
.legal-compliance-route button { min-height: 40px; padding: var(--arna-space-2) var(--arna-space-3); border: 1px solid var(--arna-color-border-subtle); border-radius: var(--arna-radius-sm); cursor: pointer; }
.legal-compliance-route button:disabled { cursor: not-allowed; opacity: .55; }
.legal-compliance-route .is-danger { border-color: var(--arna-color-danger, #a33); }
.legal-compliance-route__table-wrap { max-width: 100%; overflow-x: auto; }
.legal-compliance-route table { width: 100%; border-collapse: collapse; text-align: start; }
.legal-compliance-route th, .legal-compliance-route td { padding: var(--arna-space-3); border-bottom: 1px solid var(--arna-color-border-subtle); overflow-wrap: anywhere; }
.legal-compliance-route th { color: var(--arna-color-text-secondary); font-weight: var(--arna-font-weight-semibold); }
.legal-compliance-route__hash { overflow-wrap: anywhere; font-family: var(--arna-font-mono, monospace); }
.is-error { color: var(--arna-color-danger); }
.is-success { color: var(--arna-color-success); }
@media (max-width: 640px) { .legal-compliance-route__tabs { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); } }
</style>
