<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import {
  createDocumentWorkflow,
  createDocumentTemplate,
  publishDocumentTemplate,
  getDocumentPreview,
  listDocumentCategories,
  listDocumentIssuers,
  listDocumentTemplates,
  listDocumentWorkflows,
  submitDocumentWorkflow,
  updateDocumentContent,
  uploadDocumentRendition,
  type DocumentBlock,
  type DocumentCategory,
  type DocumentIssuer,
  type DocumentPreview,
  type DocumentTemplate,
  type DocumentWorkflow,
} from './api';
import { documentsWorkspaceLabels as labels } from './labels';
import { useAuthStore } from '@/stores/auth';

const auth = useAuthStore();
const canManageTemplates = computed(() => auth.hasPermission('documents.templates.manage'));
const showTemplateManager = ref(false);
const templateKey = ref('');
const templateNameAm = ref('');
const templateNameEn = ref('');
const categories = ref<readonly DocumentCategory[]>([]);
const entities = ref<readonly DocumentIssuer[]>([]);
const units = ref<readonly DocumentIssuer[]>([]);
const templates = ref<readonly DocumentTemplate[]>([]);
const workflows = ref<readonly DocumentWorkflow[]>([]);
const active = ref<DocumentWorkflow | null>(null);
const blocks = ref<DocumentBlock[]>([{ type: 'paragraph', text: '' }]);
const preview = ref<DocumentPreview | null>(null);
const previewOpen = ref(false);
const previewConfirmed = ref(false);
const loading = ref(false);
const saving = ref(false);
const error = ref('');
const legalEntityId = ref('');
const organizationUnitId = ref('');
const typeNumber = ref('');
const templateId = ref('');
const title = ref('');
const currentContentRevision = ref(0);
const lastSavedSnapshot = ref('');
const paperSize = ref<'A4' | 'A3' | 'A5' | 'A6' | 'Letter'>('A4');
const pageOrientation = ref<'portrait' | 'landscape'>('portrait');

const availableUnits = computed(() => units.value.filter((unit) => String(unit.legal_entity_id) === legalEntityId.value));
const previewBlocks = computed(() => preview.value?.content ?? blocks.value);

watch([blocks, title, () => active.value?.title], () => {
  previewConfirmed.value = false;
}, { deep: true });

async function loadWorkspace() {
  loading.value = true;
  error.value = '';
  try {
    const [categoryRows, issuerData, workflowPage] = await Promise.all([
      listDocumentCategories(),
      listDocumentIssuers(),
      listDocumentWorkflows(),
    ]);
    categories.value = categoryRows;
    entities.value = issuerData.legal_entities;
    units.value = issuerData.organization_units;
    workflows.value = workflowPage.data;
    if (!typeNumber.value && categoryRows.length) typeNumber.value = categoryRows[0].numeric_code;
  } catch {
    error.value = labels.error;
  } finally {
    loading.value = false;
  }
}

async function loadTemplates() {
  if (!typeNumber.value) return;
  try {
    const result = await listDocumentTemplates(typeNumber.value, legalEntityId.value ? Number(legalEntityId.value) : undefined);
    templates.value = result.data;
  } catch {
    templates.value = [];
  }
}

watch(legalEntityId, () => { organizationUnitId.value = ''; void loadTemplates(); });
watch(typeNumber, () => { templateId.value = ''; void loadTemplates(); });
watch(templateId, () => {
  const selected = templates.value.find((item) => String(item.id) === templateId.value);
  const size = selected?.layout?.page_size;
  const orientation = selected?.layout?.orientation;
  if (['A4', 'A3', 'A5', 'A6', 'Letter'].includes(String(size))) paperSize.value = size as typeof paperSize.value;
  if (orientation === 'portrait' || orientation === 'landscape') pageOrientation.value = orientation;
});

function selectedTemplateContent(): DocumentBlock[] {
  const selected = templates.value.find((item) => String(item.id) === templateId.value);
  const candidate = selected?.layout?.default_content;
  if (Array.isArray(candidate) && candidate.length > 0) return candidate as DocumentBlock[];
  return [{ type: 'paragraph', text: '' }];
}

async function createAndPublishTemplate() {
  if (!typeNumber.value || !templateKey.value.trim() || !templateNameAm.value.trim() || !templateNameEn.value.trim()) return;
  saving.value = true;
  error.value = '';
  try {
    const created = await createDocumentTemplate({
      document_type_number: typeNumber.value,
      template_key: templateKey.value.trim().toLowerCase(),
      name_am: templateNameAm.value.trim(),
      name_en: templateNameEn.value.trim(),
      field_schema: [],
      layout: {
        page_size: paperSize.value,
        orientation: pageOrientation.value,
        default_content: [{ type: 'heading', level: 1, text: templateNameAm.value.trim() }, { type: 'paragraph', text: '' }],
      },
    });
    await publishDocumentTemplate(created.id);
    await loadTemplates();
    templateId.value = String(created.id);
    showTemplateManager.value = false;
    templateKey.value = '';
    templateNameAm.value = '';
    templateNameEn.value = '';
  } catch {
    error.value = labels.error;
  } finally {
    saving.value = false;
  }
}

async function createDraft() {
  if (!legalEntityId.value || !organizationUnitId.value || !typeNumber.value || !title.value.trim()) return;
  saving.value = true;
  error.value = '';
  try {
    const initialContent = selectedTemplateContent();
    const created = await createDocumentWorkflow({
      legal_entity_id: Number(legalEntityId.value),
      organization_unit_id: Number(organizationUnitId.value),
      document_type_number: typeNumber.value,
      title: title.value.trim(),
      ...(templateId.value ? { template_id: Number(templateId.value) } : {}),
      content: initialContent,
    });
    title.value = '';
    templateId.value = '';
    active.value = created;
    blocks.value = initialContent;
    currentContentRevision.value = created.content_revision;
    lastSavedSnapshot.value = JSON.stringify({ title: created.title, content: blocks.value });
    preview.value = null;
    previewOpen.value = false;
    previewConfirmed.value = false;
    await refreshWorkflows();
  } catch {
    error.value = labels.error;
  } finally {
    saving.value = false;
  }
}

async function refreshWorkflows() {
  const result = await listDocumentWorkflows();
  workflows.value = result.data;
}

async function openWorkflow(workflow: DocumentWorkflow) {
  loading.value = true;
  error.value = '';
  try {
    active.value = workflow;
    const result = await getDocumentPreview(workflow.id);
    blocks.value = result.content.map((block) => ({ ...block })) as DocumentBlock[];
    currentContentRevision.value = result.content_revision;
    lastSavedSnapshot.value = JSON.stringify({ title: workflow.title, content: blocks.value });
    preview.value = null;
    previewOpen.value = false;
    previewConfirmed.value = false;
  } catch {
    error.value = labels.error;
  } finally {
    loading.value = false;
  }
}

function addParagraph() { blocks.value.push({ type: 'paragraph', text: '' }); }
function addHeading() { blocks.value.push({ type: 'heading', level: 2, text: '' }); }
function addList() { blocks.value.push({ type: 'list', items: [''] }); }
function addTable() { blocks.value.push({ type: 'table', rows: [['', ''], ['', '']] }); }
function addPageBreak() { blocks.value.push({ type: 'page_break' }); }

function updateListItem(block: Extract<DocumentBlock, { type: 'list' }>, index: number, value: string) {
  const items = [...block.items];
  items[index] = value;
  blocks.value = blocks.value.map((item) => item === block ? { type: 'list', items } : item);
}

function updateTableCell(block: Extract<DocumentBlock, { type: 'table' }>, rowIndex: number, cellIndex: number, value: string) {
  const rows = block.rows.map((row) => [...row]);
  rows[rowIndex][cellIndex] = value;
  blocks.value = blocks.value.map((item) => item === block ? { type: 'table', rows } : item);
}

async function saveDraft() {
  if (!active.value || active.value.status !== 'draft') return;
  const currentSnapshot = JSON.stringify({ title: active.value.title, content: blocks.value });
  if (currentSnapshot === lastSavedSnapshot.value) return;
  saving.value = true;
  error.value = '';
  try {
    const result = await updateDocumentContent(active.value.id, {
      expected_content_revision: currentContentRevision.value,
      title: active.value.title,
      content: blocks.value,
    });
    active.value = result;
    currentContentRevision.value = result.content_revision;
    lastSavedSnapshot.value = JSON.stringify({ title: result.title, content: blocks.value });
    preview.value = null;
    previewOpen.value = false;
    previewConfirmed.value = false;
    await refreshWorkflows();
  } catch {
    error.value = 'የሰነዱ ሌላ አዲስ ስሪት ተፈጥሯል። እባክዎ ዳግም ይክፈቱ።';
  } finally {
    saving.value = false;
  }
}

async function openPreview() {
  if (!active.value) return;
  if (active.value.status === 'draft') await saveDraft();
  try {
    preview.value = await getDocumentPreview(active.value.id);
    previewOpen.value = true;
    previewConfirmed.value = true;
  } catch {
    error.value = labels.error;
  }
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character] ?? character);
}

function renderRendition(documentTitle: string, content: readonly DocumentBlock[], authorName: string | null | undefined): string {
  const body = content.map((block) => {
    if (block.type === 'heading') return `<h${Math.min(Math.max(block.level, 1), 3)}>${escapeHtml(block.text)}</h${Math.min(Math.max(block.level, 1), 3)}>`;
    if (block.type === 'paragraph') return `<p>${escapeHtml(block.text).replace(/\n/g, '<br>')}</p>`;
    if (block.type === 'list') return `<ul>${block.items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`;
    if (block.type === 'table') return `<table>${block.rows.map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`).join('')}</table>`;
    return '<div class="page-break"></div>';
  }).join('');
  const allowedSizes = ['A4', 'A3', 'A5', 'A6', 'Letter'] as const;
  const safeSize = allowedSizes.includes(paperSize.value) ? paperSize.value : 'A4';
  const safeOrientation = pageOrientation.value === 'landscape' ? 'landscape' : 'portrait';
  return `<!doctype html><html lang="am"><head><meta charset="utf-8"><title>${escapeHtml(documentTitle)}</title><style>@page{size:${safeSize} ${safeOrientation};margin:20mm}body{font-family:'Noto Sans Ethiopic','Nyala',sans-serif;line-height:1.7;color:#111}main{box-sizing:border-box}h1{text-align:center}table{border-collapse:collapse;width:100%}td{border:1px solid #555;padding:8px}.page-break{break-after:page}footer{margin-top:24mm;border-top:1px solid #888;padding-top:4mm}</style></head><body><main><h1>${escapeHtml(documentTitle)}</h1>${body}<footer>ያዘጋጀው: ${escapeHtml(authorName || '—')}</footer></main></body></html>`;
}

async function submitDraft() {
  if (!active.value || active.value.status !== 'draft') return;
  if (!previewOpen.value || !previewConfirmed.value || !preview.value) {
    error.value = labels.previewRequired;
    return;
  }
  saving.value = true;
  error.value = '';
  try {
    const html = renderRendition(active.value.title, preview.value.content, active.value.author_name);
    const safeName = active.value.title.replace(/[^\p{L}\p{N}-]+/gu, '-').slice(0, 70) || 'document';
    const file = new File([html], `${safeName}.html`, { type: 'text/html;charset=utf-8' });
    const uploaded = await uploadDocumentRendition(file);
    const result = await submitDocumentWorkflow(active.value.id, {
      expected_workflow_revision: active.value.workflow_revision,
      expected_content_revision: preview.value.content_revision,
      file_id: uploaded.id,
      file_version: uploaded.version ?? 1,
    });
    active.value = result;
    await refreshWorkflows();
    preview.value = await getDocumentPreview(result.id);
    previewConfirmed.value = true;
  } catch {
    error.value = labels.error;
  } finally {
    saving.value = false;
  }
}

async function printPreview() {
  await openPreview();
  await nextTick();
  if (previewOpen.value) window.print();
}

onMounted(() => { void loadWorkspace(); });
</script>

<template>
  <main class="documents-workspace" lang="am">
    <header class="workspace-header">
      <div>
        <h1>{{ labels.title }}</h1>
        <p>{{ labels.subtitle }}</p>
      </div>
      <span v-if="active" class="status-pill">{{ active.status === 'draft' ? labels.draft : labels.submitted }}</span>
    </header>

    <p v-if="error" class="error-message" role="alert">{{ error }}</p>
    <p v-if="loading" class="muted" aria-live="polite">{{ labels.loading }}</p>

    <section v-if="!active && auth.hasPermission('documents.create')" class="create-panel">
      <h2>{{ labels.create }}</h2>
      <div class="form-grid">
        <label>{{ labels.category }}
          <select v-model="typeNumber" data-testid="document-category">
            <option value="">{{ labels.selectCategory }}</option>
            <option v-for="category in categories" :key="category.numeric_code" :value="category.numeric_code">
              {{ category.name_am }} — {{ category.name_en }}
            </option>
          </select>
        </label>
        <label>{{ labels.legalEntity }}
          <select v-model="legalEntityId" data-testid="document-entity">
            <option value="">{{ labels.selectEntity }}</option>
            <option v-for="entity in entities" :key="entity.id" :value="String(entity.id)">
              {{ entity.name_am || entity.name_en }} · {{ entity.code }}
            </option>
          </select>
        </label>
        <label>{{ labels.department }}
          <select v-model="organizationUnitId" data-testid="document-unit">
            <option value="">{{ labels.selectDepartment }}</option>
            <option v-for="unit in availableUnits" :key="unit.id" :value="String(unit.id)">
              {{ unit.name_am || unit.name_en }} · {{ unit.code }}
            </option>
          </select>
        </label>
        <label>{{ labels.template }}
          <select v-model="templateId" data-testid="document-template">
            <option value="">{{ labels.noTemplate }}</option>
            <option v-for="template in templates" :key="template.id" :value="String(template.id)">
              {{ template.name_am }} · v{{ template.version }}
            </option>
          </select>
        </label>
        <label class="wide">{{ labels.documentTitle }}
          <input v-model="title" maxlength="255" data-testid="document-title" />
        </label>
      </div>
      <button type="button" :disabled="saving || !title.trim() || !legalEntityId || !organizationUnitId || !typeNumber" data-testid="document-create" @click="createDraft">
        {{ saving ? labels.loading : labels.create }}
      </button>
      <section v-if="canManageTemplates" class="template-manager">
        <button type="button" @click="showTemplateManager = !showTemplateManager">የአብነት ማስተዳደር</button>
        <form v-if="showTemplateManager" class="template-form" @submit.prevent="createAndPublishTemplate">
          <label>የአብነት መለያ<input v-model="templateKey" maxlength="80" placeholder="official-letter" required /></label>
          <label>ስም በአማርኛ<input v-model="templateNameAm" maxlength="180" required /></label>
          <label>English name<input v-model="templateNameEn" maxlength="180" required /></label>
          <button type="submit" :disabled="saving">{{ saving ? labels.loading : 'አብነት ፍጠር እና አትም' }}</button>
        </form>
      </section>
    </section>

    <section v-if="!active" class="workflow-list-panel">
      <h2>የእኔ ሰነዶች</h2>
      <p v-if="workflows.length === 0" class="muted">{{ labels.empty }}</p>
      <button v-for="workflow in workflows" :key="workflow.id" type="button" class="workflow-item" @click="openWorkflow(workflow)">
        <strong>{{ workflow.title }}</strong>
        <small>{{ workflow.status }} · {{ workflow.updated_at }}</small>
      </button>
    </section>

    <section v-else class="editor-layout">
      <aside class="documents-sidebar">
        <button type="button" class="back-button" @click="active = null; void refreshWorkflows()">← {{ labels.drafts }}</button>
        <h2>{{ labels.drafts }}</h2>
        <button v-for="workflow in workflows" :key="workflow.id" type="button" class="workflow-item" :aria-current="workflow.id === active.id ? 'page' : undefined" @click="openWorkflow(workflow)">
          <strong>{{ workflow.title }}</strong>
          <small>{{ workflow.status }} · {{ workflow.updated_at }}</small>
        </button>
      </aside>

      <section class="editor-panel">
        <div class="editor-toolbar">
          <h2>{{ labels.editor }}</h2>
          <div class="toolbar-actions">
            <button v-if="active.status === 'draft' && auth.hasPermission('documents.update')" type="button" @click="addHeading">{{ labels.addHeading }}</button>
            <button v-if="active.status === 'draft' && auth.hasPermission('documents.update')" type="button" @click="addParagraph">{{ labels.addParagraph }}</button>
            <button v-if="active.status === 'draft' && auth.hasPermission('documents.update')" type="button" @click="addList">{{ labels.addList }}</button>
            <button v-if="active.status === 'draft' && auth.hasPermission('documents.update')" type="button" @click="addTable">{{ labels.addTable }}</button>
            <button v-if="active.status === 'draft' && auth.hasPermission('documents.update')" type="button" @click="addPageBreak">{{ labels.pageBreak }}</button>
          </div>
        </div>
        <div class="page-format-controls">
          <label>የወረቀት መጠን<select v-model="paperSize"><option>A4</option><option>A3</option><option>A5</option><option>A6</option><option>Letter</option></select></label>
          <label>አቀማመጥ<select v-model="pageOrientation"><option value="portrait">ቁም</option><option value="landscape">አግድም</option></select></label>
        </div>
        <label class="title-field">{{ labels.documentTitle }}
          <input v-model="active.title" :readonly="active.status !== 'draft' || !auth.hasPermission('documents.update')" maxlength="255" data-testid="document-editor-title" />
        </label>

        <div v-if="active.status === 'draft'" class="content-editor" data-testid="document-content-editor">
          <template v-for="(block, index) in blocks" :key="index">
            <label v-if="block.type === 'paragraph'" class="block-editor">አንቀጽ
              <textarea v-model="block.text" :readonly="!auth.hasPermission('documents.update')" rows="4" />
            </label>
            <label v-else-if="block.type === 'heading'" class="block-editor">ርዕስ
              <input v-model="block.text" :readonly="!auth.hasPermission('documents.update')" />
            </label>
            <div v-else-if="block.type === 'list'" class="block-editor">
              <label>ዝርዝር</label>
              <input v-for="(item, itemIndex) in block.items" :key="itemIndex" :value="item" :readonly="!auth.hasPermission('documents.update')" @input="updateListItem(block, itemIndex, ($event.target as HTMLInputElement).value)" />
            </div>
            <div v-else-if="block.type === 'table'" class="block-editor">
              <label>ሰንጠረዥ</label>
              <div v-for="(row, rowIndex) in block.rows" :key="rowIndex" class="table-input-row">
                <input v-for="(cell, cellIndex) in row" :key="cellIndex" :value="cell" :readonly="!auth.hasPermission('documents.update')" @input="updateTableCell(block, rowIndex, cellIndex, ($event.target as HTMLInputElement).value)" />
              </div>
            </div>
            <p v-else class="page-break-marker">— የገጽ መቋረጫ —</p>
          </template>
        </div>

        <div class="document-actions">
          <button v-if="active.status === 'draft' && auth.hasPermission('documents.update')" type="button" :disabled="saving" data-testid="document-save" @click="saveDraft">{{ labels.save }}</button>
          <button type="button" :disabled="saving" data-testid="document-preview" @click="openPreview">{{ labels.preview }}</button>
          <button v-if="active.status === 'draft'" type="button" :disabled="saving || !previewConfirmed || !previewOpen || !auth.hasPermission('documents.submit') || !auth.hasPermission('file.upload')" data-testid="document-submit" @click="submitDraft">{{ labels.submit }}</button>
          <button type="button" :disabled="saving" data-testid="document-print" @click="printPreview">{{ labels.print }}</button>
        </div>

        <section v-if="previewOpen && preview" class="preview-area" data-testid="document-preview-area">
          <div class="preview-heading">
            <h3>{{ labels.preview }} · {{ preview.preview_stage === 'submitted' ? labels.submitted : labels.draft }}</h3>
            <button type="button" @click="previewOpen = false">{{ labels.closePreview }}</button>
          </div>
          <article :class="['preview-sheet', 'paper-' + paperSize.toLowerCase(), 'orientation-' + pageOrientation]">
            <header class="preview-header">MAALE ARNA</header>
            <h1>{{ active.title }}</h1>
            <template v-for="(block, index) in previewBlocks" :key="index">
              <h2 v-if="block.type === 'heading'">{{ block.text }}</h2>
              <p v-else-if="block.type === 'paragraph'">{{ block.text }}</p>
              <ul v-else-if="block.type === 'list'"><li v-for="(item, itemIndex) in block.items" :key="itemIndex">{{ item }}</li></ul>
              <table v-else-if="block.type === 'table'"><tbody><tr v-for="(row, rowIndex) in block.rows" :key="rowIndex"><td v-for="(cell, cellIndex) in row" :key="cellIndex">{{ cell }}</td></tr></tbody></table>
              <div v-else class="preview-page-break">— የገጽ መቋረጫ —</div>
            </template>
            <footer class="preview-footer">
              <span>{{ labels.preparedBy }}: {{ active.author_name || '—' }}</span>
              <span>{{ labels.page }} 1</span>
            </footer>
          </article>
          <p v-if="preview.immutable" class="muted">ይህ ቅድመ እይታ የቀረበውን የሰነድ ስሪት ያሳያል።</p>
        </section>
      </section>
    </section>
  </main>
</template>

<style scoped>
.documents-workspace{display:grid;gap:1.25rem;color:var(--color-text,inherit)}.workspace-header{display:flex;justify-content:space-between;align-items:flex-start;gap:1rem}.workspace-header h1{margin:0}.workspace-header p,.muted{color:var(--color-text-muted,#64748b)}.create-panel,.editor-panel,.documents-sidebar,.template-manager,.workflow-list-panel{border:1px solid var(--color-border,#d7dce2);border-radius:1rem;padding:1rem;background:var(--color-surface,#fff)}.form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem;margin:1rem 0}.form-grid label,.title-field,.block-editor{display:grid;gap:.4rem;font-weight:600}.form-grid .wide{grid-column:1/-1}.template-form{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1rem;margin-top:1rem}.template-form label{display:grid;gap:.35rem}input,select,textarea{width:100%;box-sizing:border-box;border:1px solid var(--color-border,#cbd5e1);border-radius:.5rem;padding:.7rem;font:inherit;background:var(--color-input,#fff);color:inherit}button{border:1px solid var(--color-border,#cbd5e1);border-radius:.55rem;padding:.6rem .85rem;background:var(--color-surface,#fff);color:inherit;cursor:pointer}button:disabled{opacity:.5;cursor:not-allowed}.editor-layout{display:grid;grid-template-columns:minmax(220px,280px) minmax(0,1fr);gap:1rem}.documents-sidebar{align-self:start}.workflow-item{display:grid;text-align:left;width:100%;margin:.5rem 0;gap:.25rem}.workflow-item small{color:var(--color-text-muted,#64748b)}.workflow-item[aria-current=page]{border-color:var(--color-primary,#2563eb)}.back-button{margin-bottom:1rem}.editor-toolbar,.toolbar-actions,.document-actions,.preview-heading{display:flex;align-items:center;justify-content:space-between;gap:.5rem;flex-wrap:wrap}.toolbar-actions{justify-content:flex-start}.content-editor{display:grid;gap:1rem;margin:1rem 0}.page-format-controls{display:flex;gap:1rem;margin:1rem 0}.page-format-controls label{display:grid;gap:.35rem}.block-editor{padding:.75rem;border:1px solid var(--color-border,#e2e8f0);border-radius:.75rem}.table-input-row{display:flex;gap:.5rem;margin:.35rem 0}.document-actions{justify-content:flex-start;margin:1rem 0}.preview-area{margin-top:1.5rem}.preview-sheet{width:min(210mm,100%);min-height:297mm;margin:1rem auto;padding:20mm;box-sizing:border-box;background:#fff;color:#111;box-shadow:0 4px 24px #0002;line-height:1.75;font-family:Arial,sans-serif}.preview-sheet.paper-a3{width:min(297mm,100%);min-height:420mm}.preview-sheet.paper-a5{width:min(148mm,100%);min-height:210mm}.preview-sheet.paper-a6{width:min(105mm,100%);min-height:148mm}.preview-sheet.paper-letter{width:min(216mm,100%);min-height:279mm}.preview-sheet.orientation-landscape{min-height:210mm}.preview-sheet.orientation-landscape.paper-a4{width:min(297mm,100%)}.preview-sheet.orientation-landscape.paper-a3{width:min(420mm,100%)}.preview-sheet h1{text-align:center;margin:2rem 0}.preview-sheet table{border-collapse:collapse;width:100%}.preview-sheet td{border:1px solid #555;padding:.5rem}.preview-header,.preview-footer{display:flex;justify-content:space-between;border-bottom:1px solid #aaa;padding-bottom:.5rem}.preview-footer{border-top:1px solid #aaa;border-bottom:0;margin-top:3rem;padding-top:.5rem}.preview-page-break{border-top:2px dashed #aaa;margin:2rem 0}.status-pill{border-radius:99px;padding:.3rem .75rem;background:#e2e8f0;color:#334155}.error-message{color:#b91c1c;background:#fee2e2;padding:.75rem;border-radius:.5rem}@media(max-width:800px){.editor-layout{grid-template-columns:1fr}.form-grid,.template-form{grid-template-columns:1fr}}@media print{.workspace-header,.documents-sidebar,.editor-toolbar,.title-field,.page-format-controls,.content-editor,.document-actions,.preview-heading,.create-panel,.error-message,.muted{display:none!important}.documents-workspace,.editor-layout,.editor-panel,.preview-area{display:block!important;border:0!important;padding:0!important;margin:0!important}.preview-sheet{width:auto;min-height:0;box-shadow:none;margin:0;padding:15mm;break-after:page}}
</style>
