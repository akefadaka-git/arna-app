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
  readonly adapter_id: number | null;
  readonly name: string;
  readonly category: string;
  readonly environment: string;
  readonly endpoint_url: string | null;
  readonly credential_reference_present: boolean;
  readonly lifecycle_state: 'draft' | 'active' | 'suspended' | 'retired';
  readonly health_state: string;
  readonly evidence_state: string;
  readonly approved_by: number | null;
  readonly monitoring_enabled: boolean;
  readonly monitoring_interval_minutes: number;
  readonly last_health_check_at: string | null;
  readonly next_health_check_at: string | null;
}
interface RegistryPage {
  readonly data: Registration[];
  readonly current_page: number;
  readonly last_page: number;
  readonly total: number;
}
interface ProviderAdapter {
  readonly id: number;
  readonly adapter_key: string;
  readonly name: string;
  readonly version: string;
  readonly transport: string;
  readonly health_check_path: string;
  readonly allowed_hosts: string[];
  readonly lifecycle_state: 'draft' | 'active' | 'suspended';
  readonly approved_by: number | null;
}
interface HealthStateTransition {
  readonly id: number;
  readonly from_state: string | null;
  readonly to_state: string;
  readonly source: string;
  readonly occurred_at: string;
}
interface HealthAlert {
  readonly id: number;
  readonly alert_key: string;
  readonly state: string;
  readonly severity: string;
  readonly occurrence_count: number;
  readonly first_seen_at: string;
  readonly last_seen_at: string;
  readonly resolved_at: string | null;
  readonly email_sent_count: number;
  readonly email_failed_count: number;
  readonly email_pending_count: number;
  readonly email_suppressed_count: number;
}
interface HealthCheck {
  readonly id: number;
  readonly integration_id: number;
  readonly adapter_id: number;
  readonly outcome: string;
  readonly http_status: number | null;
  readonly latency_ms: number | null;
  readonly error_code: string | null;
  readonly evidence_sha256: string | null;
  readonly checked_at: string;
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
const adapters = ref<ProviderAdapter[]>([]);
const adapterForm = ref({ adapter_key: '', name: '', version: '1.0.0', health_check_path: '/health', allowed_hosts: '' });
const selectedAdapters = ref<Record<number, number>>({});
const healthHistory = ref<Record<number, HealthCheck[]>>({});
const adapterError = ref('');
const adapterLoading = ref(false);
const healthBusy = ref<number | null>(null);
const monitoringDrafts = ref<Record<number, { enabled: boolean; interval_minutes: number }>>({});
const monitoringBusy = ref<number | null>(null);
const stateHistory = ref<Record<number, HealthStateTransition[]>>({});
const alertHistory = ref<Record<number, HealthAlert[]>>({});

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
    for (const item of result.data) {
      monitoringDrafts.value[item.id] = {
        enabled: item.monitoring_enabled,
        interval_minutes: item.monitoring_interval_minutes,
      };
    }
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


async function loadAdapters(): Promise<void> {
  adapterLoading.value = true;
  adapterError.value = '';
  try {
    adapters.value = await api.get<ProviderAdapter[]>('/api/admin/platform/integrations/adapters');
  } catch {
    adapterError.value = 'የProvider Adapter መዝገብን ማምጣት አልተቻለም።';
  } finally {
    adapterLoading.value = false;
  }
}
async function registerAdapter(): Promise<void> {
  adapterError.value = '';
  const allowedHosts = adapterForm.value.allowed_hosts.split(',').map(host => host.trim().toLowerCase()).filter(Boolean);
  try {
    await api.post<ProviderAdapter>('/api/admin/platform/integrations/adapters', {
      adapter_key: adapterForm.value.adapter_key,
      name: adapterForm.value.name,
      version: adapterForm.value.version,
      health_check_path: adapterForm.value.health_check_path,
      allowed_hosts: allowedHosts,
    });
    adapterForm.value = { adapter_key: '', name: '', version: '1.0.0', health_check_path: '/health', allowed_hosts: '' };
    await loadAdapters();
  } catch {
    adapterError.value = 'Provider Adapter መመዝገብ አልተቻለም። የhostname allowlist እና የmanage ፈቃድን ያረጋግጡ።';
  }
}
async function approveAdapter(id: number): Promise<void> {
  try {
    await api.post<ProviderAdapter>(`/api/admin/platform/integrations/adapters/${id}/approve`);
    await loadAdapters();
  } catch {
    adapterError.value = 'Provider Adapter ማጽደቅ አልተቻለም።';
  }
}
async function attachAdapter(integrationId: number): Promise<void> {
  const adapterId = selectedAdapters.value[integrationId];
  if (!adapterId) return;
  try {
    await api.post(`/api/admin/platform/integrations/registry/${integrationId}/adapter`, { adapter_id: adapterId });
    await loadRegistry();
  } catch {
    registryError.value = 'ንቁና የተፈቀደ Provider Adapter ማያያዝ አልተቻለም።';
  }
}
async function loadHealthHistory(integrationId: number): Promise<void> {
  try {
    healthHistory.value = {
      ...healthHistory.value,
      [integrationId]: await api.get<HealthCheck[]>(`/api/admin/platform/integrations/registry/${integrationId}/health-checks`),
    };
  } catch {
    registryError.value = 'የጤና ምርመራ ታሪክን ማምጣት አልተቻለም።';
  }
}
async function runHealthCheck(integrationId: number): Promise<void> {
  healthBusy.value = integrationId;
  try {
    await api.post(`/api/admin/platform/integrations/registry/${integrationId}/health-checks`);
    await Promise.all([loadRegistry(), loadHealthHistory(integrationId)]);
  } catch {
    registryError.value = 'የጤና ምርመራው አልተሳካም። ንቁ integration፣ adapter እና hostname allowlist ያረጋግጡ።';
  } finally {
    healthBusy.value = null;
  }
}
async function saveMonitoring(integrationId: number): Promise<void> {
  const config = monitoringDrafts.value[integrationId];
  if (!config) return;
  monitoringBusy.value = integrationId;
  registryError.value = '';
  try {
    await api.put(`/api/admin/platform/integrations/registry/${integrationId}/monitoring`, {
      enabled: config.enabled,
      interval_minutes: config.interval_minutes,
    });
    await loadRegistry();
  } catch {
    registryError.value = 'የታቀደ የጤና ክትትል ቅንብርን ማስቀመጥ አልተቻለም። ንቁ integration፣ የተፈቀደ adapter እና የmanage ፈቃድ ያረጋግጡ።';
  } finally {
    monitoringBusy.value = null;
  }
}
async function loadStateHistory(integrationId: number): Promise<void> {
  try {
    stateHistory.value = {
      ...stateHistory.value,
      [integrationId]: await api.get<HealthStateTransition[]>(`/api/admin/platform/integrations/registry/${integrationId}/health-state-history`),
    };
  } catch {
    registryError.value = 'የጤና ሁኔታ ለውጥ ታሪክን ማምጣት አልተቻለም።';
  }
}
async function loadAlertHistory(integrationId: number): Promise<void> {
  try {
    alertHistory.value = {
      ...alertHistory.value,
      [integrationId]: await api.get<HealthAlert[]>(`/api/admin/platform/integrations/registry/${integrationId}/health-alerts`),
    };
  } catch {
    registryError.value = 'የጤና ማስጠንቀቂያ ታሪክን ማምጣት አልተቻለም።';
  }
}
function formatMonitoringTime(value: string | null): string {
  return value ? new Date(value).toLocaleString() : '—';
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
onMounted(() => { void load(); void loadRegistry(); void loadAdapters(); });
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
        <label class="integration-reason"><span>የማገድ/ማቋረጥ ምክንያት (ቢያንስ 10 ቁምፊ)</span><input v-model="suspensionReason" maxlength="1000" /></label>
        <div class="provider-adapters" aria-labelledby="provider-adapters-title">
          <h3 id="provider-adapters-title">የProvider Adapter ምዝገባና ማጽደቅ</h3>
          <p class="integration-notice">Adapter በdraft ይመዘገባል፤ ከተለየ ማጽደቅ በኋላ ብቻ ከintegration ጋር ይያያዛል። Health check በእጅ ብቻ ይጀምራል፤ credential አይጠቀምም።</p>
          <form class="integration-registration-form" @submit.prevent="registerAdapter">
            <label><span>Adapter Key</span><input v-model="adapterForm.adapter_key" required maxlength="120" placeholder="payments.http.v1" /></label>
            <label><span>ስም</span><input v-model="adapterForm.name" required maxlength="180" /></label>
            <label><span>Version</span><input v-model="adapterForm.version" required maxlength="40" /></label>
            <label><span>Health path</span><input v-model="adapterForm.health_check_path" required maxlength="255" placeholder="/health" /></label>
            <label class="wide"><span>Allowed DNS hosts (comma-separated, exact)</span><input v-model="adapterForm.allowed_hosts" required placeholder="api.provider.example" /></label>
            <button type="submit" :disabled="adapterLoading">Adapter መመዝገብ</button>
          </form>
          <p v-if="adapterError" role="alert" class="integration-error">{{ adapterError }}</p>
          <div class="integration-table-wrap">
            <table>
              <thead><tr><th>Adapter</th><th>Version</th><th>Allowed hosts</th><th>Lifecycle</th><th>ድርጊቶች</th></tr></thead>
              <tbody>
                <tr v-for="adapter in adapters" :key="adapter.id">
                  <td><strong>{{ adapter.name }}</strong><small>{{ adapter.adapter_key }}</small></td>
                  <td>{{ adapter.version }}</td>
                  <td>{{ adapter.allowed_hosts.join(', ') }}</td>
                  <td>{{ adapter.lifecycle_state }}</td>
                  <td><button v-if="adapter.lifecycle_state === 'draft'" type="button" @click="approveAdapter(adapter.id)">Adapter አጽድቅ</button></td>
                </tr>
                <tr v-if="adapters.length === 0"><td colspan="5">የተመዘገበ Adapter የለም።</td></tr>
              </tbody>
            </table>
          </div>
        </div>
        <div class="integration-table-wrap">
          <table>
            <thead><tr><th>Integration</th><th>Adapter</th><th>Health evidence</th><th>Scheduled monitoring</th></tr></thead>
            <tbody>
              <tr v-for="item in registrations" :key="`adapter-${item.id}`">
                <td>{{ item.integration_key }}<small>{{ item.lifecycle_state }}</small></td>
                <td>
                  <span v-if="item.adapter_id">{{ adapters.find(adapter => adapter.id === item.adapter_id)?.adapter_key || ('#' + item.adapter_id) }}</span>
                  <template v-else-if="item.lifecycle_state === 'draft'">
                    <select v-model.number="selectedAdapters[item.id]" aria-label="Choose approved provider adapter">
                      <option :value="undefined">Adapter ምረጥ</option>
                      <option v-for="adapter in adapters.filter(entry => entry.lifecycle_state === 'active')" :key="adapter.id" :value="adapter.id">{{ adapter.adapter_key }}</option>
                    </select>
                    <button type="button" :disabled="!selectedAdapters[item.id]" @click="attachAdapter(item.id)">አያይዝ</button>
                  </template>
                  <span v-else>አልተያያዘም</span>
                </td>
                <td>
                  <button v-if="item.lifecycle_state === 'active' && item.adapter_id" type="button" :disabled="healthBusy === item.id" @click="runHealthCheck(item.id)"> {{ healthBusy === item.id ? 'በመፈተሽ ላይ…' : 'Health check አስኪድ' }} </button>
                  <button v-if="item.adapter_id" type="button" @click="loadHealthHistory(item.id)">ታሪክ አሳይ</button>
                  <ul v-if="healthHistory[item.id]?.length" class="health-history">
                    <li v-for="check in healthHistory[item.id]" :key="check.id">
                      {{ check.outcome }} · HTTP {{ check.http_status ?? '—' }} · {{ check.latency_ms ?? '—' }} ms · {{ check.checked_at }}
                      <small>Evidence SHA-256: {{ check.evidence_sha256 }}</small>
                    </li>
                  </ul>
                </td>
                <td class="monitoring-controls">
                  <template v-if="item.lifecycle_state === 'active' && item.adapter_id">
                    <label><input v-model="monitoringDrafts[item.id].enabled" type="checkbox" /> ክትትል አንቃ</label>
                    <label>Cadence
                      <select v-model.number="monitoringDrafts[item.id].interval_minutes">
                        <option :value="15">15 minutes</option><option :value="30">30 minutes</option>
                        <option :value="60">1 hour</option><option :value="360">6 hours</option>
                        <option :value="720">12 hours</option><option :value="1440">24 hours</option>
                      </select>
                    </label>
                    <button type="button" :disabled="monitoringBusy === item.id" @click="saveMonitoring(item.id)">
                      {{ monitoringBusy === item.id ? 'በማስቀመጥ ላይ…' : 'ቅንብር አስቀምጥ' }}
                    </button>
                    <dl>
                      <dt>Current state</dt><dd>{{ item.health_state }}</dd>
                      <dt>Last check</dt><dd>{{ formatMonitoringTime(item.last_health_check_at) }}</dd>
                      <dt>Next check</dt><dd>{{ formatMonitoringTime(item.next_health_check_at) }}</dd>
                      <dt>Status</dt><dd>{{ item.health_state === 'stale' ? 'STALE' : (item.monitoring_enabled ? 'Enabled' : 'Manual only') }}</dd>
                    </dl>
                    <button type="button" @click="loadStateHistory(item.id)">የሁኔታ ታሪክ</button>
                    <ul v-if="stateHistory[item.id]?.length" class="health-history">
                      <li v-for="entry in stateHistory[item.id]" :key="entry.id">
                        {{ entry.from_state || '—' }} → {{ entry.to_state }} · {{ entry.source }} · {{ formatMonitoringTime(entry.occurred_at) }}
                      </li>
                    </ul>
                    <button type="button" @click="loadAlertHistory(item.id)">የAlert ታሪክ</button>
                    <ul v-if="alertHistory[item.id]?.length" class="health-history">
                      <li v-for="alert in alertHistory[item.id]" :key="alert.id">
                        {{ alert.severity }} · {{ alert.state }} · {{ alert.occurrence_count }} occurrences
                        <small>Last: {{ formatMonitoringTime(alert.last_seen_at) }} · {{ alert.resolved_at ? 'Resolved' : 'Open' }}</small>
                        <small>Email delivery: {{ alert.email_sent_count }} sent · {{ alert.email_pending_count }} pending · {{ alert.email_failed_count }} failed · {{ alert.email_suppressed_count }} cooldown-suppressed</small>
                      </li>
                    </ul>
                  </template>
                  <span v-else>Active integration with approved adapter required</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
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
.provider-adapters { display: grid; gap: .75rem; padding-top: 1rem; border-top: 1px solid var(--arna-color-border-subtle); }
.provider-adapters h3 { margin: 0; font-size: 1rem; }
.provider-adapters select { min-height: 40px; max-width: 14rem; }
.health-history { margin: .5rem 0 0; padding-inline-start: 1.2rem; font-size: .8rem; }
.health-history small { display: block; overflow-wrap: anywhere; }
.monitoring-controls { min-width: 15rem; }
.monitoring-controls label { display: flex; align-items: center; gap: .45rem; margin: .35rem 0; color: var(--arna-color-text-secondary); font-size: .85rem; }
.monitoring-controls select { min-height: 36px; max-width: 10rem; }
.monitoring-controls button { min-height: 36px; margin: .25rem .25rem .25rem 0; padding: .35rem .6rem; border: 1px solid var(--arna-color-border-default); border-radius: .4rem; background: var(--arna-color-surface-raised); color: var(--arna-color-text-primary); }
.monitoring-controls dl { display: grid; grid-template-columns: auto 1fr; gap: .2rem .5rem; margin: .5rem 0; font-size: .8rem; }
.monitoring-controls dt { color: var(--arna-color-text-secondary); }
.monitoring-controls dd { margin: 0; overflow-wrap: anywhere; }
</style>
