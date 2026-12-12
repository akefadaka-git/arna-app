<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { api } from '@/core/api/client';
import PageHeader from '@/components/patterns/PageHeader';
import Card from '@/components/patterns/Card';

type DomainSource = 'all' | 'application' | 'tenant';
interface DomainItem {
  readonly id: string;
  readonly source: 'application' | 'tenant';
  readonly source_id: number;
  readonly slug: string;
  readonly fqdn: string;
  readonly name_am: string;
  readonly name_en: string;
  readonly is_active: boolean;
  readonly frontend_ready: boolean | null;
  readonly ownership_state: 'not_verified';
  readonly dns_state: 'not_observed';
  readonly tls_state: 'not_observed';
  readonly hosting_state: 'not_observed';
}
interface DomainInventory {
  readonly items: DomainItem[];
  readonly pagination: {
    readonly page: number;
    readonly per_page: number;
    readonly total: number;
    readonly last_page: number;
  };
  readonly capabilities: {
    readonly source: 'application_and_tenant_registry';
    readonly persistent_domain_registry: false;
    readonly ownership_verification_available: false;
    readonly dns_provider_connected: false;
    readonly tls_provider_connected: false;
    readonly hosting_provider_connected: false;
    readonly live_provider_mutations_enabled: false;
  };
}

const rows = ref<DomainItem[]>([]);
const search = ref('');
const source = ref<DomainSource>('all');
const page = ref(1);
const lastPage = ref(1);
const total = ref(0);
const loading = ref(false);
const error = ref('');

const labels = {
  title: 'የመድረክ ዶሜይን መዝገብ',
  description: 'ከመተግበሪያና ከቴናንት መዝገቦች የተሰበሰቡ ዋና ዶሜይኖችን ይመልከቱ።',
  search: 'በዶሜይን፣ ስም ወይም slug ፈልግ',
  source: 'የመዝገብ ምንጭ',
  all: 'ሁሉም',
  application: 'መተግበሪያ',
  tenant: 'ቴናንት',
  domain: 'ዶሜይን',
  owner: 'ባለቤት / ምንጭ',
  status: 'ሁኔታ',
  frontend: 'የፊት-ገጽ ዝግጁነት',
  ownership: 'ባለቤትነት',
  observations: 'የአገልጋይ ምልከታ',
  active: 'ንቁ',
  inactive: 'የቦዘነ',
  ready: 'ዝግጁ',
  notReady: 'ዝግጁ አይደለም',
  notApplicable: 'አይመለከትም',
  notVerified: 'አልተረጋገጠም',
  notObserved: 'አልተመረመረም',
  refresh: 'አድስ',
  previous: 'ቀዳሚ',
  next: 'ቀጣይ',
  empty: 'በዚህ ማጣሪያ የተመዘገበ ዶሜይን አልተገኘም።',
  loading: 'የዶሜይን መዝገብ በመጫን ላይ…',
  error: 'የዶሜይን መዝገቡን ማምጣት አልተቻለም። የplatform.domains.read ፈቃድና የAPI ግንኙነት ያረጋግጡ።',
  notice: 'ይህ የመዝገብ እይታ ብቻ ነው። DNS፣ TLS፣ hosting ወይም የዶሜይን ባለቤትነት በቀጥታ አይፈትሽም።',
} as const;

async function load(): Promise<void> {
  if (loading.value) return;
  loading.value = true;
  error.value = '';
  try {
    const result = await api.get<DomainInventory>('/api/admin/platform/domains', {
      params: {
        search: search.value.trim() || undefined,
        source: source.value,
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

function applyFilters(): void {
  page.value = 1;
  void load();
}
function previousPage(): void {
  if (page.value <= 1 || loading.value) return;
  page.value -= 1;
  void load();
}
function nextPage(): void {
  if (page.value >= lastPage.value || loading.value) return;
  page.value += 1;
  void load();
}

onMounted(() => { void load(); });
</script>

<template>
  <main class="admin-domains-page" :aria-busy="loading">
    <PageHeader :title="labels.title" :description="labels.description" />
    <Card>
      <form class="domain-filters" @submit.prevent="applyFilters">
        <label class="domain-search">
          <span>{{ labels.search }}</span>
          <input v-model="search" type="search" autocomplete="off" />
        </label>
        <label>
          <span>{{ labels.source }}</span>
          <select v-model="source">
            <option value="all">{{ labels.all }}</option>
            <option value="application">{{ labels.application }}</option>
            <option value="tenant">{{ labels.tenant }}</option>
          </select>
        </label>
        <button type="submit" :disabled="loading">{{ loading ? '…' : labels.refresh }}</button>
      </form>
      <p class="domain-notice">{{ labels.notice }}</p>
      <p v-if="error" role="alert" class="domain-error">{{ error }}</p>
      <p v-else-if="loading && rows.length === 0" role="status">{{ labels.loading }}</p>
      <p v-else-if="rows.length === 0" class="domain-empty">{{ labels.empty }}</p>
      <div v-else class="domain-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">{{ labels.domain }}</th>
              <th scope="col">{{ labels.owner }}</th>
              <th scope="col">{{ labels.status }}</th>
              <th scope="col">{{ labels.frontend }}</th>
              <th scope="col">{{ labels.ownership }}</th>
              <th scope="col">{{ labels.observations }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="domain in rows" :key="domain.id">
              <td>
                <strong>{{ domain.fqdn }}</strong>
                <small>{{ domain.slug }}</small>
              </td>
              <td>
                {{ domain.source === 'application' ? labels.application : labels.tenant }}
                <small>{{ domain.name_am || domain.name_en }}</small>
              </td>
              <td>{{ domain.is_active ? labels.active : labels.inactive }}</td>
              <td>
                {{ domain.frontend_ready === null ? labels.notApplicable : (domain.frontend_ready ? labels.ready : labels.notReady) }}
              </td>
              <td>{{ labels.notVerified }}</td>
              <td>{{ labels.notObserved }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="domain-pagination" aria-label="Pagination">
        <span>{{ total.toLocaleString() }} · {{ page }} / {{ lastPage }}</span>
        <div>
          <button type="button" :disabled="loading || page <= 1" @click="previousPage">{{ labels.previous }}</button>
          <button type="button" :disabled="loading || page >= lastPage" @click="nextPage">{{ labels.next }}</button>
        </div>
      </div>
    </Card>
  </main>
</template>

<style scoped>
.admin-domains-page { display: grid; gap: 1.25rem; min-width: 0; }
.domain-filters { display: flex; flex-wrap: wrap; align-items: end; gap: .75rem; }
.domain-filters label { display: grid; flex: 0 1 13rem; gap: .3rem; color: var(--arna-color-text-secondary); font-size: .875rem; }
.domain-filters .domain-search { flex: 1 1 18rem; }
.domain-filters input, .domain-filters select { min-width: 0; min-height: 44px; padding: .45rem .65rem; border: 1px solid var(--arna-color-border-default); border-radius: .5rem; background: var(--arna-color-surface-raised); color: var(--arna-color-text-primary); }
.domain-filters button, .domain-pagination button { min-height: 44px; padding: .45rem .9rem; border: 1px solid var(--arna-color-border-default); border-radius: .5rem; background: var(--arna-color-surface-raised); color: var(--arna-color-text-primary); cursor: pointer; }
.domain-filters button:disabled, .domain-pagination button:disabled { cursor: not-allowed; opacity: .55; }
.domain-notice { margin: 1rem 0; padding: .75rem; border-inline-start: 3px solid var(--arna-color-border-info); background: var(--arna-color-surface-info); color: var(--arna-color-text-secondary); border-radius: .25rem; }
.domain-error { color: var(--arna-color-text-danger); }
.domain-empty { padding: 1.5rem 0; text-align: center; color: var(--arna-color-text-secondary); }
.domain-table-wrap { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; text-align: start; }
th, td { padding: .75rem .65rem; border-bottom: 1px solid var(--arna-color-border-subtle); vertical-align: top; }
th { color: var(--arna-color-text-secondary); font-size: .8rem; font-weight: 600; }
td { color: var(--arna-color-text-primary); }
td small { display: block; margin-top: .2rem; color: var(--arna-color-text-tertiary); overflow-wrap: anywhere; }
.domain-pagination { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .75rem; padding-top: .75rem; color: var(--arna-color-text-secondary); font-size: .875rem; }
.domain-pagination > div { display: flex; gap: .5rem; }
</style>
