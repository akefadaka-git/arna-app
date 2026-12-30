<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { api } from '@/core/api/client';
import PageHeader from '@/components/patterns/PageHeader';
import Card from '@/components/patterns/Card';

type Category = 'all' | 'internal_service' | 'external_provider' | 'webhook';
type State = 'all' | 'not_configured' | 'configured' | 'unknown';
interface IntegrationItem {
  readonly key: string;
  readonly name_en: string;
  readonly name_am: string;
  readonly category: string;
  readonly direction: 'internal' | 'inbound' | 'outbound' | 'bidirectional';
  readonly capabilities: string[];
  readonly implementation: string;
  readonly connection_state: string;
  readonly health_state: string;
  readonly credential_state: string;
  readonly evidence_state: string;
  readonly mutations_enabled: boolean;
}
interface IntegrationInventory {
  readonly items: IntegrationItem[];
  readonly pagination: { readonly page: number; readonly per_page: number; readonly total: number; readonly last_page: number };
  readonly capabilities: {
    readonly source: 'code_owned_catalogue';
    readonly live_health_probes_enabled: false;
    readonly credential_values_exposed: false;
    readonly provider_mutations_enabled: false;
    readonly webhook_delivery_monitoring_available: false;
    readonly configuration_writes_enabled: false;
  };
}

interface Registration {
  readonly id: number;
  readonly integration_key: string;
  readonly provider_key: string;
  readonly name: string;
  readonly category: string;
  readonly environment: string;
  readonly endpoint_url: string | null;
  readonly credential_reference_present: boolean;
  readonly lifecycle_state: 'draft' | 'active' | 'suspended' | 'retired';
  readonly health_state: string;
  readonly evidence_state: string;
  readonly approved_by: number | null;
}
interface RegistryPage {
  readonly data: Registration[];
  readonly current_page: number;
  readonly last_page: number;
  readonly total: number;
}

const rows = ref<IntegrationItem[]>([]);
const search = ref('');
const category = ref<Category>('all');
const state = ref<State>('all');
const page = ref(1);
const lastPage = ref(1);
const total = ref(0);
const loading = ref(false);
const error = ref('');
const registrations = ref<Registration[]>([]);
const registryError = ref('');
const registryLoading = ref(false);
const form = ref({ integration_key: '', provider_key: '', name: '', category: 'external_provider', environment: 'production', endpoint_url: '', credential_reference: '' });
const suspensionReason = ref('');

const labels = {
  title: 'የመድረክ ውህደት ማዕከል',
  description: 'የተመዘገቡ የውህደት ኮድ መገናኛዎችን፣ አቅሞችንና የማስረጃ ሁኔታን ይመልከቱ።',
  search: 'በስም፣ በቁልፍ ወይም በimplementation ፈልግ',
  category: 'ምድብ',
  state: 'የግንኙነት ሁኔታ',
  all: 'ሁሉም',
  internal: 'ውስጣዊ አገልግሎት',
  external: 'ውጫዊ አቅራቢ',
  webhook: 'Webhook',
  key: 'መለያ',
  integration: 'ውህደት',
  direction: 'አቅጣጫ',
  connection: 'ግንኙነት',
  health: 'ጤና',
  evidence: 'የማስረጃ ሁኔታ',
  capabilities: 'አቅሞች',
  internalDirection: 'ውስጣዊ',
  inbound: 'ወደ ውስጥ',
  outbound: 'ወደ ውጭ',
  bidirectional: 'ሁለት አቅጣጫ',
  notConfigured: 'አልተዋቀረም',
  configured: 'ተዋቅሯል',
  unknown: 'ያልታወቀ',
  notObserved: 'አልተመረመረም',
  refresh: 'አድስ',
  previous: 'ቀዳሚ',
  next: 'ቀጣይ',
  loading: 'የውህደት መዝገብ በመጫን ላይ…',
  empty: 'በዚህ ማጣሪያ የተመዘገበ ውህደት አልተገኘም።',
  error: 'የውህደት መዝገቡን ማምጣት አልተቻለም። የplatform.integrations.read ፈቃድና የAPI ግንኙነት ያረጋግጡ።',
  notice: 'ይህ የኮድ መዝገብ እይታ ብቻ ነው። ቀጥታ የአቅራቢ ጤና ምርመራ፣ ምስጢራዊ ቁልፎች ማሳያ፣ webhook ክትትል ወይም የውጭ ለውጥ አያከናውንም።',
} as const;

async function load(): Promise<void> {
  if (loading.value) return;
  loading.value = true;
  error.value = '';
  try {
    const result = await api.get<IntegrationInventory>('/api/admin/platform/integrations', {
      params: {
        search: search.value.trim() || undefined,
        category: category.value,
        state: state.value,
        per_page: 25,
        page: page.value,
      },
    });
    rows.value = result.items;
    page.value = result.pagination.page;
    lastPage.value = result.pagination.last_page;
    total.value = result.pagination.total;
  } catch {
    error.value = labels.error;
  } finally {
    loading.value = false;
  }
}

async function loadRegistry(): Promise<void> {
  registryLoading.value = true;
  registryError.value = '';
  try {
    const result = await api.get<RegistryPage>('/api/admin/platform/integrations/registry', { params: { per_page: 50 } });
    registrations.value = result.data;
  } catch {
    registryError.value = 'የተመዘገቡ ውህደቶችን ማምጣት አልተቻለም።';
  } finally {
    registryLoading.value = false;
  }
}
async function registerIntegration(): Promise<void> {
  registryError.value = '';
  try {
    await api.post<Registration>('/api/admin/platform/integrations/registry', {
      ...form.value,
      endpoint_url: form.value.endpoint_url || null,
      credential_reference: form.value.credential_reference || null,
    });
    form.value = { integration_key: '', provider_key: '', name: '', category: 'external_provider', environment: 'production', endpoint_url: '', credential_reference: '' };
    await loadRegistry();
  } catch {
    registryError.value = 'ውህደቱን መመዝገብ አልተቻለም። የplatform.integrations.manage ፈቃድን ያረጋግጡ።';
  }
}
async function approveIntegration(id: number): Promise<void> {
  try {
    await api.post<Registration>(`/api/admin/platform/integrations/registry/${id}/approve`);
    await loadRegistry();
  } catch {
    registryError.value = 'ውህደቱን ማጽደቅ አልተቻለም። የplatform.integrations.approve ፈቃድን ያረጋግጡ።';
  }
}
async function retireIntegration(id: number): Promise<void> {
  if (suspensionReason.value.trim().length < 10) {
    registryError.value = 'ለማቋረጥ ቢያንስ 10 ቁምፊ ያለው ምክንያት ያስገቡ።';
    return;
  }
  try {
    await api.post<Registration>(`/api/admin/platform/integrations/registry/${id}/retire`, { reason: suspensionReason.value });
    suspensionReason.value = '';
    await loadRegistry();
  } catch {
    registryError.value = 'ውህደቱን ማቋረጥ አልተቻለም።';
  }
}
async function suspendIntegration(id: number): Promise<void> {
  if (suspensionReason.value.trim().length < 10) {
    registryError.value = 'ለማገድ ቢያንስ 10 ቁምፊ ያለው ምክንያት ያስገቡ።';
    return;
  }
  try {
    await api.post<Registration>(`/api/admin/platform/integrations/registry/${id}/suspend`, { reason: suspensionReason.value });
    suspensionReason.value = '';
    await loadRegistry();
  } catch {
    registryError.value = 'ውህደቱን ማገድ አልተቻለም።';
  }
}

function applyFilters(): void { page.value = 1; void load(); }
function previousPage(): void { if (page.value > 1 && !loading.value) { page.value -= 1; void load(); } }
function nextPage(): void { if (page.value < lastPage.value && !loading.value) { page.value += 1; void load(); } }
function categoryLabel(value: string): string {
  if (value === 'internal_service') return labels.internal;
  if (value === 'external_provider') return labels.external;
  if (value === 'webhook') return labels.webhook;
  return value;
}
function directionLabel(value: string): string {
  if (value === 'internal') return labels.internalDirection;
  if (value === 'inbound') return labels.inbound;
  if (value === 'outbound') return labels.outbound;
  if (value === 'bidirectional') return labels.bidirectional;
  return value;
}
onMounted(() => { void load(); void loadRegistry(); });
</script>

<template>
  <main class="admin-integrations-page" :aria-busy="loading">
    <PageHeader :title="labels.title" :description="labels.description" />
    <Card>
      <form class="integration-filters" @submit.prevent="applyFilters">
        <label class="integration-search">
          <span>{{ labels.search }}</span>
          <input v-model="search" type="search" autocomplete="off" />
        </label>
        <label>
          <span>{{ labels.category }}</span>
          <select v-model="category">
            <option value="all">{{ labels.all }}</option>
            <option value="internal_service">{{ labels.internal }}</option>
            <option value="external_provider">{{ labels.external }}</option>
            <option value="webhook">{{ labels.webhook }}</option>
          </select>
        </label>
        <label>
          <span>{{ labels.state }}</span>
          <select v-model="state">
            <option value="all">{{ labels.all }}</option>
            <option value="not_configured">{{ labels.notConfigured }}</option>
            <option value="configured">{{ labels.configured }}</option>
            <option value="unknown">{{ labels.unknown }}</option>
          </select>
        </label>
        <button type="submit" :disabled="loading">{{ loading ? '…' : labels.refresh }}</button>
      </form>
      <p class="integration-notice">{{ labels.notice }}</p>
      <p v-if="error" role="alert" class="integration-error">{{ error }}</p>
      <p v-else-if="loading && rows.length === 0" role="status">{{ labels.loading }}</p>
      <p v-else-if="rows.length === 0" class="integration-empty">{{ labels.empty }}</p>
      <div v-else class="integration-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">{{ labels.integration }}</th>
              <th scope="col">{{ labels.direction }}</th>
              <th scope="col">{{ labels.connection }}</th>
              <th scope="col">{{ labels.health }}</th>
              <th scope="col">{{ labels.evidence }}</th>
              <th scope="col">{{ labels.capabilities }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in rows" :key="item.key">
              <td>
                <strong>{{ item.name_am || item.name_en }}</strong>
                <small>{{ item.key }}</small>
                <small>{{ categoryLabel(item.category) }}</small>
              </td>
              <td>{{ directionLabel(item.direction) }}</td>
              <td>{{ item.connection_state === 'not_configured' ? labels.notConfigured : item.connection_state }}</td>
              <td>{{ item.health_state === 'not_observed' ? labels.notObserved : item.health_state }}</td>
              <td>{{ item.evidence_state }}</td>
              <td>{{ item.capabilities.join(' · ') }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="integration-pagination" aria-label="Pagination">
        <span>{{ total.toLocaleString() }} · {{ page }} / {{ lastPage }}</span>
        <div>
          <button type="button" :disabled="loading || page <= 1" @click="previousPage">{{ labels.previous }}</button>
          <button type="button" :disabled="loading || page >= lastPage" @click="nextPage">{{ labels.next }}</button>
        </div>
      </div>

    <Card>
      <section class="integration-registry" aria-labelledby="integration-registry-title">
        <h2 id="integration-registry-title">የውህደት ምዝገባና የሕይወት ዑደት አስተዳደር</h2>
        <p class="integration-notice">አዲስ ምዝገባ እንደ draft ይጀምራል፤ ማጽደቅ የተለየ ፈቃድ ይፈልጋል። የcredential reference ቦታ ብቻ ይመዘገባል፤ ሚስጥራዊ እሴቶች አይላኩም።</p>
        <form class="integration-registration-form" @submit.prevent="registerIntegration">
          <label><span>የውህደት ቁልፍ</span><input v-model="form.integration_key" required maxlength="120" placeholder="payments.gateway.primary" /></label>
          <label><span>የአቅራቢ ቁልፍ</span><input v-model="form.provider_key" required maxlength="100" placeholder="payments.gateway" /></label>
          <label><span>ስም</span><input v-model="form.name" required maxlength="180" /></label>
          <label><span>ምድብ</span><select v-model="form.category"><option value="internal_service">ውስጣዊ አገልግሎት</option><option value="external_provider">ውጫዊ አቅራቢ</option><option value="webhook">Webhook</option></select></label>
          <label><span>አካባቢ</span><select v-model="form.environment"><option value="development">Development</option><option value="staging">Staging</option><option value="production">Production</option></select></label>
          <label><span>Endpoint URL</span><input v-model="form.endpoint_url" type="url" maxlength="2048" /></label>
          <label class="wide"><span>የVault Credential Reference (ሚስጥር አይደለም)</span><input v-model="form.credential_reference" maxlength="255" placeholder="vault://..." /></label>
          <button type="submit" :disabled="registryLoading">ውህደት መመዝገብ</button>
        </form>
        <p v-if="registryError" role="alert" class="integration-error">{{ registryError }}</p>
        <p v-if="registryLoading" role="status">የምዝገባ መዝገብ በመጫን ላይ…</p>
        <div v-else class="integration-table-wrap">
          <table>
            <thead><tr><th>ውህደት</th><th>አካባቢ</th><th>የሕይወት ዑደት</th><th>ጤና</th><th>Credential</th><th>ድርጊቶች</th></tr></thead>
            <tbody>
              <tr v-for="item in registrations" :key="item.id">
                <td><strong>{{ item.name }}</strong><small>{{ item.integration_key }} · {{ item.provider_key }}</small></td>
                <td>{{ item.environment }}</td>
                <td>{{ item.lifecycle_state }}</td>
                <td>{{ item.health_state }}</td>
                <td>{{ item.credential_reference_present ? 'Reference ተመዝግቧል' : 'የለም' }}</td>
                <td class="integration-actions">
                  <button v-if="item.lifecycle_state === 'draft'" type="button" @click="approveIntegration(item.id)">አጽድቅ</button>
                  <button v-if="item.lifecycle_state === 'active'" type="button" @click="suspendIntegration(item.id)">አግድ</button>
                  <button v-if="item.lifecycle_state === 'suspended'" type="button" @click="retireIntegration(item.id)">አቋርጥ</button>
                </td>
              </tr>
              <tr v-if="registrations.length === 0"><td colspan="6">ምንም የተመዘገበ ውህደት የለም።</td></tr>
            </tbody>
          </table>
        </div>
        <label class="integration-reason"><span>የማገድ ምክንያት (ቢያንስ 10 ቁምፊ)</span><input v-model="suspensionReason" maxlength="1000" /></label>
      </section>
    </Card>
    </Card>
  </main>
</template>

<style scoped>
.admin-integrations-page { display: grid; gap: 1.25rem; min-width: 0; }
.integration-filters { display: flex; flex-wrap: wrap; align-items: end; gap: .75rem; }
.integration-filters label { display: grid; flex: 0 1 13rem; gap: .3rem; color: var(--arna-color-text-secondary); font-size: .875rem; }
.integration-filters .integration-search { flex: 1 1 18rem; }
.integration-filters input, .integration-filters select { min-width: 0; min-height: 44px; padding: .45rem .65rem; border: 1px solid var(--arna-color-border-default); border-radius: .5rem; background: var(--arna-color-surface-raised); color: var(--arna-color-text-primary); }
.integration-filters button, .integration-pagination button { min-height: 44px; padding: .45rem .9rem; border: 1px solid var(--arna-color-border-default); border-radius: .5rem; background: var(--arna-color-surface-raised); color: var(--arna-color-text-primary); cursor: pointer; }
.integration-filters button:disabled, .integration-pagination button:disabled { cursor: not-allowed; opacity: .55; }
.integration-notice { margin: 1rem 0; padding: .75rem; border-inline-start: 3px solid var(--arna-color-border-info); background: var(--arna-color-surface-info); color: var(--arna-color-text-secondary); border-radius: .25rem; }
.integration-error { color: var(--arna-color-text-danger); }
.integration-empty { padding: 1.5rem 0; text-align: center; color: var(--arna-color-text-secondary); }
.integration-table-wrap { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; text-align: start; }
th, td { padding: .75rem .65rem; border-bottom: 1px solid var(--arna-color-border-subtle); vertical-align: top; }
th { color: var(--arna-color-text-secondary); font-size: .8rem; font-weight: 600; }
td { color: var(--arna-color-text-primary); }
td small { display: block; margin-top: .2rem; color: var(--arna-color-text-tertiary); overflow-wrap: anywhere; }
.integration-pagination { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .75rem; padding-top: .75rem; color: var(--arna-color-text-secondary); font-size: .875rem; }
.integration-pagination > div { display: flex; gap: .5rem; }
.integration-registry { display: grid; gap: 1rem; min-width: 0; }
.integration-registry h2 { margin: 0; font-size: 1.05rem; }
.integration-registration-form { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 13rem), 1fr)); gap: .75rem; }
.integration-registration-form label, .integration-reason { display: grid; gap: .3rem; color: var(--arna-color-text-secondary); font-size: .875rem; }
.integration-registration-form .wide { grid-column: 1 / -1; }
.integration-registration-form input, .integration-registration-form select, .integration-reason input { min-width: 0; min-height: 42px; padding: .45rem .65rem; border: 1px solid var(--arna-color-border-default); border-radius: .5rem; background: var(--arna-color-surface-raised); color: var(--arna-color-text-primary); }
.integration-registration-form button, .integration-actions button { min-height: 42px; padding: .4rem .8rem; border: 1px solid var(--arna-color-border-default); border-radius: .5rem; background: var(--arna-color-surface-raised); color: var(--arna-color-text-primary); cursor: pointer; }
.integration-actions { display: flex; flex-wrap: wrap; gap: .4rem; }
</style>
