<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { api } from '@/core/api/client';
import PageHeader from '@/components/patterns/PageHeader';
import Card from '@/components/patterns/Card';

type Lifecycle = 'draft' | 'active' | 'suspended' | 'retired';
type DeliveryStatus = 'pending' | 'processing' | 'retry_queued' | 'delivered' | 'failed' | 'dead_letter';
interface RegistryItem {
  readonly id: number;
  readonly integration_key: string;
  readonly name: string;
  readonly provider_key: string;
  readonly lifecycle_state: Lifecycle;
}
interface Page<T> {
  readonly data: T[];
  readonly current_page: number;
  readonly last_page: number;
  readonly total: number;
}
interface TenantConnection {
  readonly id: number;
  readonly integration_id: number;
  readonly integration_key: string;
  readonly integration_name: string;
  readonly provider_key: string;
  readonly connection_key: string;
  readonly display_name: string;
  readonly environment: string;
  readonly endpoint_url: string | null;
  readonly credential_reference_present: boolean;
  readonly lifecycle_state: Lifecycle;
  readonly created_at: string;
  readonly updated_at: string;
}
interface TenantWebhook {
  readonly id: number;
  readonly connection_id: number;
  readonly connection_key: string;
  readonly connection_name: string;
  readonly webhook_key: string;
  readonly event_type: string;
  readonly endpoint_path: string;
  readonly signature_algorithm: string;
  readonly signing_secret_reference_present: boolean;
  readonly lifecycle_state: Lifecycle;
  readonly approved_at: string | null;
}
interface TenantDelivery {
  readonly id: number;
  readonly connection_id: number;
  readonly connection_key: string;
  readonly connection_name: string;
  readonly webhook_id: number | null;
  readonly delivery_key: string;
  readonly event_type: string;
  readonly direction: 'inbound' | 'outbound';
  readonly status: DeliveryStatus;
  readonly attempt_count: number;
  readonly max_attempts: number;
  readonly payload_sha256: string;
  readonly last_http_status: number | null;
  readonly last_error_code: string | null;
  readonly next_attempt_at: string | null;
  readonly completed_at: string | null;
  readonly created_at: string;
}
interface DeliveryAttempt {
  readonly id: number;
  readonly attempt_number: number;
  readonly outcome: string;
  readonly http_status: number | null;
  readonly latency_ms: number | null;
  readonly error_code: string | null;
  readonly evidence_sha256: string | null;
  readonly attempted_at: string;
}
interface DeliveryDetail {
  readonly delivery: TenantDelivery;
  readonly attempts: DeliveryAttempt[];
  readonly retry_requests: Array<{ readonly id: number; readonly state: string; readonly requested_at: string }>;
}

const activeTab = ref<'connections' | 'webhooks' | 'deliveries'>('connections');
const registry = ref<RegistryItem[]>([]);
const connections = ref<TenantConnection[]>([]);
const webhooks = ref<TenantWebhook[]>([]);
const deliveries = ref<TenantDelivery[]>([]);
const selectedDelivery = ref<DeliveryDetail | null>(null);
const loadingConnections = ref(false);
const loadingWebhooks = ref(false);
const loadingDeliveries = ref(false);
const loadingRegistry = ref(false);
const loading = computed(() => loadingConnections.value || loadingWebhooks.value || loadingDeliveries.value || loadingRegistry.value);
const connectionError = ref('');
const webhookError = ref('');
const deliveryError = ref('');
const registryError = ref('');
const saving = ref(false);
const error = ref('');
const notice = ref('');
const connectionForm = ref({ integration_id: '', connection_key: '', display_name: '', environment: 'production', endpoint_url: '', credential_reference: '' });
const webhookForm = ref({ connection_id: '', webhook_key: '', event_type: '', endpoint_path: '/hooks/', signing_secret_reference: '' });
const suspensionReason = ref('');

const activeIntegrations = computed(() => registry.value.filter(item => item.lifecycle_state === 'active'));
const activeConnections = computed(() => connections.value.filter(item => item.lifecycle_state === 'active'));

async function loadRegistry(): Promise<void> {
  loadingRegistry.value = true;
  registryError.value = '';
  try {
    const result = await api.get<Page<RegistryItem>>('/api/admin/platform/integrations/registry', { params: { state: 'active', per_page: 100 } });
    registry.value = result.data;
  } catch {
    registryError.value = 'Parent integration catalogue is unavailable; tenant connections remain independently readable.';
  } finally {
    loadingRegistry.value = false;
  }
}
async function loadConnections(): Promise<void> {
  loadingConnections.value = true;
  connectionError.value = '';
  try {
    const result = await api.get<Page<TenantConnection>>('/api/tenant/integrations/connections', { params: { per_page: 100 } });
    connections.value = result.data;
  } catch {
    connectionError.value = 'Connections are unavailable. Check tenant membership and integration.connection.view.';
  } finally {
    loadingConnections.value = false;
  }
}
async function loadWebhooks(): Promise<void> {
  loadingWebhooks.value = true;
  webhookError.value = '';
  try {
    const result = await api.get<Page<TenantWebhook>>('/api/tenant/integrations/webhooks', { params: { per_page: 100 } });
    webhooks.value = result.data;
  } catch {
    webhookError.value = 'Webhooks are unavailable. Check tenant membership and integration.webhook.view.';
  } finally {
    loadingWebhooks.value = false;
  }
}
async function loadDeliveries(): Promise<void> {
  loadingDeliveries.value = true;
  deliveryError.value = '';
  try {
    const result = await api.get<Page<TenantDelivery>>('/api/tenant/integrations/deliveries', { params: { per_page: 100 } });
    deliveries.value = result.data;
  } catch {
    deliveryError.value = 'Delivery history is unavailable. Check tenant membership and integration.delivery.view.';
  } finally {
    loadingDeliveries.value = false;
  }
}
async function loadAll(): Promise<void> {
  error.value = '';
  if (activeTab.value === 'connections') await Promise.all([loadRegistry(), loadConnections()]);
  else if (activeTab.value === 'webhooks') await Promise.all([loadConnections(), loadWebhooks()]);
  else await loadDeliveries();
}
async function selectTab(tab: 'connections' | 'webhooks' | 'deliveries'): Promise<void> {
  activeTab.value = tab;
  await loadAll();
}

async function createConnection(): Promise<void> {
  saving.value = true; error.value = ''; notice.value = '';
  try {
    await api.post<TenantConnection>('/api/tenant/integrations/connections', {
      ...connectionForm.value,
      integration_id: Number(connectionForm.value.integration_id),
      endpoint_url: connectionForm.value.endpoint_url || null,
      credential_reference: connectionForm.value.credential_reference || null,
    });
    connectionForm.value = { integration_id: '', connection_key: '', display_name: '', environment: 'production', endpoint_url: '', credential_reference: '' };
    notice.value = 'የtenant connection እንደ draft ተመዝግቧል።';
    await loadAll();
  } catch { error.value = 'Connection መፍጠር አልተሳካም። የintegration.connection.manage ፈቃድን እና የactive parent integration ሁኔታን ያረጋግጡ።'; }
  finally { saving.value = false; }
}
async function connectionAction(id: number, action: 'activate' | 'suspend'): Promise<void> {
  saving.value = true; error.value = ''; notice.value = '';
  try {
    await api.post<TenantConnection>(`/api/tenant/integrations/connections/${id}/${action}`,
      action === 'suspend' ? { reason: suspensionReason.value } : undefined);
    suspensionReason.value = '';
    notice.value = action === 'activate' ? 'Connection ነቅቷል።' : 'Connection ታግዷል።';
    await loadAll();
  } catch { error.value = 'የconnection lifecycle ለውጥ አልተሳካም። ፈቃድ፣ parent integration እና ምክንያት ያረጋግጡ።'; }
  finally { saving.value = false; }
}
async function createWebhook(): Promise<void> {
  saving.value = true; error.value = ''; notice.value = '';
  try {
    await api.post<TenantWebhook>('/api/tenant/integrations/webhooks', {
      ...webhookForm.value,
      connection_id: Number(webhookForm.value.connection_id),
      signing_secret_reference: webhookForm.value.signing_secret_reference || null,
    });
    webhookForm.value = { connection_id: '', webhook_key: '', event_type: '', endpoint_path: '/hooks/', signing_secret_reference: '' };
    notice.value = 'Webhook እንደ draft ተመዝግቧል።';
    await loadAll();
  } catch { error.value = 'Webhook መፍጠር አልተሳካም። የintegration.webhook.manage ፈቃድን እና active connection ያረጋግጡ።'; }
  finally { saving.value = false; }
}
async function webhookAction(id: number, action: 'approve' | 'suspend'): Promise<void> {
  saving.value = true; error.value = ''; notice.value = '';
  try {
    await api.post<TenantWebhook>(`/api/tenant/integrations/webhooks/${id}/${action}`,
      action === 'suspend' ? { reason: suspensionReason.value } : undefined);
    suspensionReason.value = '';
    notice.value = action === 'approve' ? 'Webhook ጸድቋል።' : 'Webhook ታግዷል።';
    await loadAll();
  } catch { error.value = 'የwebhook lifecycle ለውጥ አልተሳካም። ፈቃድ፣ parent integration እና secret reference ያረጋግጡ።'; }
  finally { saving.value = false; }
}
async function openDelivery(id: number): Promise<void> {
  error.value = ''; selectedDelivery.value = null;
  try { selectedDelivery.value = await api.get<DeliveryDetail>(`/api/tenant/integrations/deliveries/${id}`); }
  catch { error.value = 'የdelivery ዝርዝር ማምጣት አልተቻለም።'; }
}
async function retryDelivery(item: TenantDelivery): Promise<void> {
  if (!['failed', 'dead_letter'].includes(item.status)) return;
  saving.value = true; error.value = ''; notice.value = '';
  try {
    const key = `arna-tenant-delivery-retry:${item.id}:${item.attempt_count}`;
    await api.post<{ retry_request: { state: string }; delivery_id: number }>(
      `/api/tenant/integrations/deliveries/${item.id}/retry`, undefined,
      { headers: { 'Idempotency-Key': key } },
    );
    notice.value = 'Retry በqueue ውስጥ ተመዝግቧል፤ ይህ እርምጃ delivery አይፈጽምም።';
    await loadAll();
    await openDelivery(item.id);
  } catch { error.value = 'Retry ማስገባት አልተሳካም። የintegration.delivery.retry ፈቃድን እና delivery ሁኔታን ያረጋግጡ።'; }
  finally { saving.value = false; }
}
function stateLabel(value: string): string { return value.replaceAll('_', ' '); }
onMounted(() => { void selectTab('connections'); });
</script>

<template>
  <main class="tenant-integrations-page" :aria-busy="loading">
    <PageHeader title="የtenant ውህደት አስተዳደር" description="Tenant connections፣ webhook catalogue እና delivery history በtenant-scoped ፈቃድ ያስተዳድሩ።" />
    <Card>
      <nav class="integration-tabs" aria-label="Tenant integration sections">
        <button type="button" :aria-pressed="activeTab === 'connections'" @click="selectTab('connections')">Connections</button>
        <button type="button" :aria-pressed="activeTab === 'webhooks'" @click="selectTab('webhooks')">Webhooks</button>
        <button type="button" :aria-pressed="activeTab === 'deliveries'" @click="selectTab('deliveries')">Deliveries</button>
        <button type="button" :disabled="loading" @click="loadAll">አድስ</button>
      </nav>
      <p v-if="error" class="integration-error" role="alert">{{ error }}</p>
      <p v-if="notice" class="integration-notice" role="status">{{ notice }}</p>
      <label class="suspension-reason"><span>Suspension reason (minimum 10 characters; used for connection/webhook suspension)</span><input v-model="suspensionReason" maxlength="1000" /></label>

      <section v-if="activeTab === 'connections'" class="integration-section">
        <h2>Tenant connections</h2>
        <p v-if="connectionError" class="integration-error" role="alert">{{ connectionError }}</p>
        <p v-if="registryError" class="integration-error" role="status">{{ registryError }}</p>
        <p class="integration-notice">Platform registry ዓለም አቀፍ ነው፤ connection ግን በአሁኑ tenant ብቻ ይመዘገባል። Credential values አይቀመጡም፤ secret-manager reference ብቻ ይመዘገባል።</p>
        <form class="integration-form" @submit.prevent="createConnection">
          <label><span>Parent integration</span><select v-model="connectionForm.integration_id" required><option value="" disabled>ይምረጡ</option><option v-for="item in activeIntegrations" :key="item.id" :value="String(item.id)">{{ item.name }} · {{ item.integration_key }}</option></select></label>
          <label><span>Connection key</span><input v-model="connectionForm.connection_key" required maxlength="120" pattern="[a-z0-9][a-z0-9._-]+" /></label>
          <label><span>Display name</span><input v-model="connectionForm.display_name" required maxlength="180" /></label>
          <label><span>Environment</span><select v-model="connectionForm.environment"><option value="development">Development</option><option value="staging">Staging</option><option value="production">Production</option></select></label>
          <label><span>Endpoint URL</span><input v-model="connectionForm.endpoint_url" type="url" maxlength="2048" /></label>
          <label><span>Vault credential reference</span><input v-model="connectionForm.credential_reference" maxlength="255" placeholder="vault://..." /></label>
          <button type="submit" :disabled="saving || activeIntegrations.length === 0">Draft connection መዝግብ</button>
        </form>
        <div class="integration-table-wrap"><table><thead><tr><th>Connection</th><th>Parent integration</th><th>Environment</th><th>Credential</th><th>Lifecycle</th><th>Actions</th></tr></thead>
          <tbody><tr v-for="item in connections" :key="item.id"><td><strong>{{ item.display_name }}</strong><small>{{ item.connection_key }}</small></td><td>{{ item.integration_name }}<small>{{ item.integration_key }}</small></td><td>{{ item.environment }}</td><td>{{ item.credential_reference_present ? 'Reference present' : 'Missing' }}</td><td>{{ stateLabel(item.lifecycle_state) }}</td><td class="actions"><button v-if="item.lifecycle_state === 'draft'" type="button" :disabled="saving" @click="connectionAction(item.id, 'activate')">Activate</button><button v-if="item.lifecycle_state === 'active'" type="button" :disabled="saving" @click="connectionAction(item.id, 'suspend')">Suspend</button></td></tr><tr v-if="connections.length === 0"><td colspan="6">No tenant connections.</td></tr></tbody>
        </table></div>
      </section>

      <section v-else-if="activeTab === 'webhooks'" class="integration-section">
        <h2>Webhook catalogue</h2>
        <p v-if="connectionError" class="integration-error" role="status">{{ connectionError }}</p>
        <p v-if="webhookError" class="integration-error" role="alert">{{ webhookError }}</p>
        <p class="integration-notice">Webhook approval requires an active tenant connection, active parent platform integration and secret-manager reference. This catalogue does not implement inbound signature verification.</p>
        <form class="integration-form" @submit.prevent="createWebhook">
          <label><span>Active connection</span><select v-model="webhookForm.connection_id" required><option value="" disabled>ይምረጡ</option><option v-for="item in activeConnections" :key="item.id" :value="String(item.id)">{{ item.display_name }} · {{ item.connection_key }}</option></select></label>
          <label><span>Webhook key</span><input v-model="webhookForm.webhook_key" required maxlength="120" pattern="[a-z0-9][a-z0-9._-]+" /></label>
          <label><span>Event type</span><input v-model="webhookForm.event_type" required maxlength="160" /></label>
          <label><span>Endpoint path</span><input v-model="webhookForm.endpoint_path" required maxlength="255" pattern="/[A-Za-z0-9._~/-]*" /></label>
          <label><span>Vault signing-secret reference</span><input v-model="webhookForm.signing_secret_reference" maxlength="255" placeholder="vault://..." /></label>
          <button type="submit" :disabled="saving || activeConnections.length === 0">Draft webhook መዝግብ</button>
        </form>
        <div class="integration-table-wrap"><table><thead><tr><th>Webhook</th><th>Connection</th><th>Event</th><th>Secret</th><th>Lifecycle</th><th>Actions</th></tr></thead>
          <tbody><tr v-for="item in webhooks" :key="item.id"><td><strong>{{ item.webhook_key }}</strong><small>{{ item.endpoint_path }}</small></td><td>{{ item.connection_name }}</td><td>{{ item.event_type }}</td><td>{{ item.signing_secret_reference_present ? 'Reference present' : 'Missing' }}</td><td>{{ stateLabel(item.lifecycle_state) }}</td><td class="actions"><button v-if="item.lifecycle_state === 'draft'" type="button" :disabled="saving" @click="webhookAction(item.id, 'approve')">Approve</button><button v-if="item.lifecycle_state === 'active'" type="button" :disabled="saving" @click="webhookAction(item.id, 'suspend')">Suspend</button></td></tr><tr v-if="webhooks.length === 0"><td colspan="6">No tenant webhooks.</td></tr></tbody>
        </table></div>
      </section>

      <section v-else class="integration-section">
        <h2>Delivery history</h2>
        <p v-if="deliveryError" class="integration-error" role="alert">{{ deliveryError }}</p>
        <p class="integration-notice">Delivery history contains sanitized status, digest and attempt evidence only. Retry only queues work; no dispatcher or outbound delivery is executed by this interface.</p>
        <div class="integration-table-wrap"><table><thead><tr><th>Delivery</th><th>Connection</th><th>Event</th><th>Direction</th><th>Status</th><th>Attempts</th><th>Actions</th></tr></thead>
          <tbody><tr v-for="item in deliveries" :key="item.id"><td><strong>{{ item.delivery_key }}</strong><small>SHA-256 {{ item.payload_sha256 }}</small></td><td>{{ item.connection_name }}</td><td>{{ item.event_type }}</td><td>{{ item.direction }}</td><td>{{ stateLabel(item.status) }}</td><td>{{ item.attempt_count }} / {{ item.max_attempts }}</td><td class="actions"><button type="button" @click="openDelivery(item.id)">Details</button><button v-if="item.status === 'failed' || item.status === 'dead_letter'" type="button" :disabled="saving" @click="retryDelivery(item)">Queue retry</button></td></tr><tr v-if="deliveries.length === 0"><td colspan="7">No tenant deliveries.</td></tr></tbody>
        </table></div>
        <section v-if="selectedDelivery" class="delivery-detail" aria-labelledby="delivery-detail-title">
          <h3 id="delivery-detail-title">Delivery #{{ selectedDelivery.delivery.id }}</h3>
          <p>Status: {{ stateLabel(selectedDelivery.delivery.status) }} · Attempts: {{ selectedDelivery.delivery.attempt_count }} / {{ selectedDelivery.delivery.max_attempts }}</p>
          <p>Payload SHA-256: <code>{{ selectedDelivery.delivery.payload_sha256 }}</code></p>
          <h4>Sanitized attempts</h4>
          <ul><li v-for="attempt in selectedDelivery.attempts" :key="attempt.id">#{{ attempt.attempt_number }} · {{ attempt.outcome }} · HTTP {{ attempt.http_status ?? '—' }} · {{ attempt.error_code ?? '—' }} · {{ attempt.latency_ms ?? '—' }} ms</li></ul>
          <h4>Retry requests</h4>
          <ul><li v-for="retry in selectedDelivery.retry_requests" :key="retry.id">#{{ retry.id }} · {{ retry.state }} · {{ retry.requested_at }}</li></ul>
        </section>
      </section>
    </Card>
  </main>
</template>

<style scoped>
.tenant-integrations-page { display: grid; gap: 1.25rem; min-width: 0; }
.integration-tabs { display: flex; flex-wrap: wrap; gap: .5rem; margin-bottom: 1rem; }
.integration-tabs button, .integration-form button, .actions button { min-height: 42px; padding: .45rem .85rem; border: 1px solid var(--arna-color-border-default); border-radius: .5rem; background: var(--arna-color-surface-raised); color: var(--arna-color-text-primary); cursor: pointer; }
.integration-tabs button[aria-pressed="true"] { border-color: var(--arna-color-border-info); background: var(--arna-color-surface-info); }
.integration-tabs button:disabled, button:disabled { cursor: not-allowed; opacity: .55; }
.integration-section { display: grid; gap: 1rem; min-width: 0; }
.integration-section h2, .delivery-detail h3 { margin: 0; font-size: 1.05rem; }
.integration-form { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr)); gap: .75rem; }
.integration-form label { display: grid; gap: .3rem; color: var(--arna-color-text-secondary); font-size: .875rem; }
.integration-form input, .integration-form select { min-width: 0; min-height: 42px; padding: .45rem .65rem; border: 1px solid var(--arna-color-border-default); border-radius: .5rem; background: var(--arna-color-surface-raised); color: var(--arna-color-text-primary); }
.integration-table-wrap { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; text-align: start; }
th, td { padding: .7rem .6rem; border-bottom: 1px solid var(--arna-color-border-subtle); vertical-align: top; }
th { color: var(--arna-color-text-secondary); font-size: .8rem; }
td { color: var(--arna-color-text-primary); }
td small { display: block; margin-top: .2rem; color: var(--arna-color-text-tertiary); overflow-wrap: anywhere; }
.actions { display: flex; flex-wrap: wrap; gap: .35rem; }
.integration-notice { padding: .7rem; background: var(--arna-color-surface-info); color: var(--arna-color-text-secondary); border-inline-start: 3px solid var(--arna-color-border-info); }
.integration-error { color: var(--arna-color-text-danger); }
.suspension-reason { display: grid; gap: .3rem; max-width: 40rem; color: var(--arna-color-text-secondary); font-size: .875rem; }
.suspension-reason input { min-height: 42px; padding: .45rem .65rem; border: 1px solid var(--arna-color-border-default); border-radius: .5rem; background: var(--arna-color-surface-raised); color: var(--arna-color-text-primary); }
.delivery-detail { padding: 1rem; border: 1px solid var(--arna-color-border-subtle); border-radius: .65rem; }
.delivery-detail code { overflow-wrap: anywhere; }
</style>
