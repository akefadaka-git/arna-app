<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useAuthStore } from '@/stores/auth';
import {
  createFinanceDimension,
  createFinanceDimensionValue,
  listFinanceDimensions,
  listFinanceDimensionValues,
  listFinanceDocumentLinks,
  type FinanceDimension,
  type FinanceDimensionType,
  type FinanceDimensionValue,
  type FinanceDocumentLink,
} from './api';

const props = defineProps<{ legalEntityId: number }>();
const emit = defineEmits<{ (event: 'dimensions-refreshed'): void }>();
const auth = useAuthStore();

const dimensions = ref<readonly FinanceDimension[]>([]);
const values = ref<readonly FinanceDimensionValue[]>([]);
const documents = ref<readonly FinanceDocumentLink[]>([]);
const selectedDimensionId = ref<number | null>(null);
const loadingDimensions = ref(false);
const loadingDocuments = ref(false);
const loadingValues = ref(false);
const savingDimension = ref(false);
const savingValue = ref(false);
const dimensionError = ref('');
const documentError = ref('');
const valueError = ref('');
const notice = ref('');

const canViewDimensions = computed(() => auth.permissions.includes('finance.dimension.view'));
const canManageDimensions = computed(() => auth.permissions.includes('finance.dimension.manage'));
const canViewDocuments = computed(() => auth.permissions.includes('finance.document.view'));
const selectedDimension = computed(() => dimensions.value.find((item) => item.id === selectedDimensionId.value) ?? null);

const dimensionTypes: readonly FinanceDimensionType[] = [
  'department', 'branch', 'project', 'cost_center', 'contract', 'fund', 'region',
];
const dimensionDraft = ref({
  code: '',
  dimension_type: 'department' as FinanceDimensionType,
  name_en: '',
  name_am: '',
  is_required_for_post: false,
});
const valueDraft = ref({
  code: '',
  name_en: '',
  name_am: '',
  parent_id: null as number | null,
  effective_from: '',
  effective_to: '',
});

async function load(): Promise<void> {
  notice.value = '';
  if (canViewDimensions.value) {
    loadingDimensions.value = true;
    dimensionError.value = '';
    try {
      const result = await listFinanceDimensions(props.legalEntityId);
      dimensions.value = result.data;
      if (!dimensions.value.some((item) => item.id === selectedDimensionId.value)) {
        selectedDimensionId.value = dimensions.value[0]?.id ?? null;
      }
    } catch {
      dimensions.value = [];
      selectedDimensionId.value = null;
      dimensionError.value = 'Unable to load dimensions. Finance dimension-view permission is required.';
    } finally {
      loadingDimensions.value = false;
    }
  } else {
    dimensions.value = [];
    selectedDimensionId.value = null;
  }

  if (canViewDocuments.value) {
    loadingDocuments.value = true;
    documentError.value = '';
    try {
      const result = await listFinanceDocumentLinks(props.legalEntityId);
      documents.value = result.data;
    } catch {
      documents.value = [];
      documentError.value = 'Unable to load linked documents. Finance document-view permission is required.';
    } finally {
      loadingDocuments.value = false;
    }
  } else {
    documents.value = [];
  }
  emit('dimensions-refreshed');
}

async function loadValues(): Promise<void> {
  if (!canViewDimensions.value || selectedDimensionId.value === null) {
    values.value = [];
    return;
  }
  loadingValues.value = true;
  valueError.value = '';
  try {
    const result = await listFinanceDimensionValues(props.legalEntityId, selectedDimensionId.value);
    values.value = result.data;
  } catch {
    values.value = [];
    valueError.value = 'Unable to load dimension values.';
  } finally {
    loadingValues.value = false;
  }
}

async function saveDimension(): Promise<void> {
  if (!canManageDimensions.value) return;
  savingDimension.value = true;
  dimensionError.value = '';
  notice.value = '';
  try {
    const created = await createFinanceDimension({
      legal_entity_id: props.legalEntityId,
      code: dimensionDraft.value.code.trim(),
      dimension_type: dimensionDraft.value.dimension_type,
      name_en: dimensionDraft.value.name_en.trim(),
      name_am: dimensionDraft.value.name_am.trim() || null,
      is_required_for_post: dimensionDraft.value.is_required_for_post,
    });
    dimensionDraft.value = {
      code: '', dimension_type: 'department', name_en: '', name_am: '', is_required_for_post: false,
    };
    await load();
    selectedDimensionId.value = created.id;
    notice.value = 'Dimension created and audited.';
  } catch {
    dimensionError.value = 'Dimension was not created. Check the code and Finance dimension-manage permission.';
  } finally {
    savingDimension.value = false;
  }
}

async function saveValue(): Promise<void> {
  if (!canManageDimensions.value || selectedDimensionId.value === null) return;
  savingValue.value = true;
  valueError.value = '';
  try {
    await createFinanceDimensionValue(selectedDimensionId.value, {
      legal_entity_id: props.legalEntityId,
      code: valueDraft.value.code.trim(),
      name_en: valueDraft.value.name_en.trim(),
      name_am: valueDraft.value.name_am.trim() || null,
      parent_id: valueDraft.value.parent_id,
      effective_from: valueDraft.value.effective_from || null,
      effective_to: valueDraft.value.effective_to || null,
    });
    valueDraft.value = {
      code: '', name_en: '', name_am: '', parent_id: null, effective_from: '', effective_to: '',
    };
    await loadValues();
    emit('dimensions-refreshed');
    notice.value = 'Dimension value created and audited.';
  } catch {
    valueError.value = 'Value was not created. Check unique code, effective dates and permission.';
  } finally {
    savingValue.value = false;
  }
}

watch(() => props.legalEntityId, () => {
  selectedDimensionId.value = null;
  values.value = [];
  void load();
}, { immediate: true });
watch(selectedDimensionId, () => void loadValues());
</script>

<template>
  <section class="finance-documents-dimensions" data-testid="finance-documents-dimensions">
    <header>
      <div>
        <h2>ሰነዶች እና የሂሳብ መለኪያዎች / Documents &amp; dimensions</h2>
        <p>Canonical Documents references and entity-scoped accounting dimensions.</p>
      </div>
      <button type="button" class="secondary" @click="load">Refresh</button>
    </header>

    <p v-if="notice" role="status" class="notice">{{ notice }}</p>

    <section v-if="canViewDimensions" class="panel" aria-labelledby="finance-dimensions-heading">
      <h3 id="finance-dimensions-heading">የሂሳብ መለኪያዎች / Accounting dimensions</h3>
      <p v-if="dimensionError" role="alert" class="error">{{ dimensionError }}</p>
      <p v-else-if="loadingDimensions" role="status">Loading dimensions…</p>
      <p v-else-if="dimensions.length === 0">No dimensions configured for this legal entity.</p>
      <ul v-else class="records">
        <li v-for="dimension in dimensions" :key="dimension.id">
          <button type="button" class="record" :aria-pressed="selectedDimensionId === dimension.id" @click="selectedDimensionId = dimension.id">
            <span><strong>{{ dimension.name_am || dimension.name_en }}</strong><small>{{ dimension.dimension_type }} · {{ dimension.code }}</small></span>
            <small>{{ dimension.is_required_for_post ? 'Required for posting' : 'Optional' }}</small>
          </button>
        </li>
      </ul>

      <form v-if="canManageDimensions" class="editor" @submit.prevent="saveDimension">
        <h4>Add dimension</h4>
        <div class="fields">
          <label>Type<select v-model="dimensionDraft.dimension_type"><option v-for="type in dimensionTypes" :key="type" :value="type">{{ type }}</option></select></label>
          <label>Code<input v-model.trim="dimensionDraft.code" maxlength="48" required></label>
          <label>English name<input v-model.trim="dimensionDraft.name_en" maxlength="160" required></label>
          <label>Amharic name<input v-model.trim="dimensionDraft.name_am" maxlength="160"></label>
        </div>
        <label class="check"><input v-model="dimensionDraft.is_required_for_post" type="checkbox"> Require on every journal line before posting</label>
        <button type="submit" :disabled="savingDimension || !dimensionDraft.code || !dimensionDraft.name_en">{{ savingDimension ? 'Saving…' : 'Create dimension' }}</button>
      </form>

      <div v-if="selectedDimension" class="values">
        <h4>Values · {{ selectedDimension.code }}</h4>
        <p v-if="loadingValues" role="status">Loading values…</p>
        <p v-else-if="values.length === 0">No values configured.</p>
        <ul v-else class="records">
          <li v-for="value in values" :key="value.id">
            <span><strong>{{ value.name_am || value.name_en }}</strong><small>{{ value.code }} · {{ value.status }}</small></span>
            <small>{{ value.effective_from || '—' }} → {{ value.effective_to || 'Open' }}</small>
          </li>
        </ul>
        <p v-if="valueError" role="alert" class="error">{{ valueError }}</p>
        <form v-if="canManageDimensions" class="editor" @submit.prevent="saveValue">
          <h4>Add dimension value</h4>
          <div class="fields">
            <label>Code<input v-model.trim="valueDraft.code" maxlength="64" required></label>
            <label>English name<input v-model.trim="valueDraft.name_en" maxlength="180" required></label>
            <label>Amharic name<input v-model.trim="valueDraft.name_am" maxlength="180"></label>
            <label>Parent<select v-model.number="valueDraft.parent_id"><option :value="null">No parent</option><option v-for="parent in values" :key="parent.id" :value="parent.id">{{ parent.code }}</option></select></label>
            <label>Effective from<input v-model="valueDraft.effective_from" type="date"></label>
            <label>Effective to<input v-model="valueDraft.effective_to" type="date"></label>
          </div>
          <button type="submit" :disabled="savingValue || !valueDraft.code || !valueDraft.name_en">{{ savingValue ? 'Saving…' : 'Create value' }}</button>
        </form>
      </div>
    </section>
    <p v-else class="notice">Dimension visibility requires Finance dimension-view permission.</p>

    <section v-if="canViewDocuments" class="panel" aria-labelledby="finance-documents-heading">
      <h3 id="finance-documents-heading">የሰነድ ማስረጃዎች / Linked document evidence</h3>
      <p v-if="documentError" role="alert" class="error">{{ documentError }}</p>
      <p v-else-if="loadingDocuments" role="status">Loading linked documents…</p>
      <p v-else-if="documents.length === 0">No linked Finance documents are visible.</p>
      <ul v-else class="records">
        <li v-for="link in documents" :key="link.id">
          <span><strong>{{ link.document?.canonical_number || ('Document #' + link.document_id) }}</strong><small>{{ link.document?.title || link.source_type }} · {{ link.source_domain }} · {{ link.purpose }}</small></span>
          <small>{{ link.document?.status || 'Reference only' }}</small>
        </li>
      </ul>
    </section>
    <p v-else class="notice">Document visibility requires Finance document-view permission.</p>
  </section>
</template>

<style scoped>
.finance-documents-dimensions { display: grid; gap: 1rem; min-width: 0; padding: 1rem; border: 1px solid var(--arna-color-border-subtle, #e5e0d2); border-radius: var(--arna-radius-lg, 12px); background: var(--arna-color-surface-raised, #fff); }
header { display: flex; align-items: flex-start; justify-content: space-between; gap: .75rem; }
h2, h3, h4, p { margin-top: 0; }
p, small { color: var(--arna-color-text-secondary, #514a3e); }
.panel { display: grid; gap: .75rem; min-width: 0; padding: 1rem; border: 1px solid var(--arna-color-border-subtle, #e5e0d2); border-radius: .65rem; }
.records { display: grid; gap: .4rem; margin: 0; padding: 0; list-style: none; }
.records li { min-width: 0; }
.record { display: flex; width: 100%; align-items: center; justify-content: space-between; gap: .75rem; padding: .7rem; border: 1px solid var(--arna-color-border-subtle, #e5e0d2); border-radius: .5rem; background: var(--arna-color-surface-page, #fff); color: inherit; text-align: left; }
.record[aria-pressed="true"] { border-color: var(--arna-color-border-brand, #2446a8); }
.record span, .record strong, .record small, .records li > span, .records li > small { display: block; }
.editor { display: grid; gap: .7rem; padding-top: .75rem; border-top: 1px solid var(--arna-color-border-subtle, #e5e0d2); }
.fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr)); gap: .6rem; }
label { display: grid; gap: .3rem; }
input:not([type="checkbox"]), select { min-height: 44px; min-width: 0; width: 100%; padding: .55rem; border: 1px solid var(--arna-color-border-strong, #b9b1a2); border-radius: .4rem; background: var(--arna-color-surface-page, #fff); color: inherit; font: inherit; }
.check { display: flex; align-items: center; gap: .5rem; }
button { min-height: 44px; padding: .55rem .85rem; border: 1px solid var(--arna-color-border-brand, #2446a8); border-radius: .45rem; background: var(--arna-color-action-primary, #2446a8); color: var(--arna-color-text-on-brand, #fff); font: inherit; }
button.secondary { background: var(--arna-color-surface-subtle, #f8f6f0); color: inherit; }
button:disabled { opacity: .55; }
.notice { padding: .7rem; border-radius: .45rem; background: var(--arna-color-surface-subtle, #f8f6f0); }
.error { color: var(--arna-color-state-danger, #b42318); }
@media (max-width: 640px) { header { flex-direction: column; } }
</style>
