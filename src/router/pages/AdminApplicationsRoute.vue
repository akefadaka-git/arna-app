<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { api } from '@/core/api/client';
import PageHeader from '@/components/patterns/PageHeader';
import Card from '@/components/patterns/Card';

type RegistryStatus = 'all' | 'active' | 'inactive';
interface PlatformApplication {
  readonly id: number;
  readonly slug: string;
  readonly name_am: string;
  readonly name_en: string;
  readonly domain: string | null;
  readonly category: string | null;
  readonly is_active: boolean;
  readonly frontend_ready: boolean;
  readonly icon_key: string | null;
  readonly display_order: number;
}
interface Page<T> {
  readonly data: T[];
  readonly current_page: number;
  readonly last_page: number;
  readonly total: number;
}

const rows = ref<PlatformApplication[]>([]);
const search = ref('');
const status = ref<RegistryStatus>('all');
const page = ref(1);
const lastPage = ref(1);
const total = ref(0);
const loading = ref(false);
const error = ref('');

const labels = {
  title: 'የመድረክ መተግበሪያዎች',
  description: 'በARNA ውስጥ የተመዘገቡ መተግበሪያዎችን፣ የመዳረሻ መረጃቸውንና የፊት-ገጽ ዝግጁነታቸውን ይመልከቱ።',
  search: 'በስም፣ slug ወይም domain ፈልግ',
  all: 'ሁሉም',
  active: 'ንቁ',
  inactive: 'የቦዘነ',
  status: 'ሁኔታ',
  name: 'መተግበሪያ',
  domain: 'ዶሜይን',
  category: 'ምድብ',
  enabled: 'ንቁ',
  disabled: 'የቦዘነ',
  ready: 'የፊት-ገጽ ዝግጁ',
  notReady: 'የፊት-ገጽ ዝግጁ አይደለም',
  refresh: 'አድስ',
  previous: 'ቀዳሚ',
  next: 'ቀጣይ',
  empty: 'በዚህ ማጣሪያ የተመዘገበ መተግበሪያ አልተገኘም።',
  loadError: 'የመተግበሪያ መዝገቡን ማምጣት አልተቻለም። የplatform.applications.read ፈቃድና የAPI ግንኙነት ያረጋግጡ።',
  note: 'ይህ ገጽ የመዝገብና የፊት-ገጽ ዝግጁነት መረጃን ብቻ ያሳያል፤ DNS፣ TLS ወይም hosting ጤናን አያረጋግጥም።',
} as const;

async function load(): Promise<void> {
  if (loading.value) return;
  loading.value = true;
  error.value = '';
  try {
    const result = await api.get<Page<PlatformApplication>>('/api/admin/platform/applications', {
      params: {
        search: search.value.trim() || undefined,
        status: status.value,
        per_page: 25,
        page: page.value,
      },
    });
    rows.value = result.data;
    page.value = result.current_page;
    lastPage.value = result.last_page;
    total.value = result.total;
  } catch {
    error.value = labels.loadError;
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
  <main class="platform-applications-page" :aria-busy="loading">
    <PageHeader :title="labels.title" :description="labels.description" />
    <Card>
      <form class="registry-filters" @submit.prevent="applyFilters">
        <label class="registry-search">
          <span>{{ labels.search }}</span>
          <input v-model="search" type="search" autocomplete="off" />
        </label>
        <label>
          <span>{{ labels.status }}</span>
          <select v-model="status">
            <option value="all">{{ labels.all }}</option>
            <option value="active">{{ labels.active }}</option>
            <option value="inactive">{{ labels.inactive }}</option>
          </select>
        </label>
        <button type="submit" :disabled="loading">{{ loading ? '…' : labels.refresh }}</button>
      </form>
      <p class="registry-note">{{ labels.note }}</p>
      <p v-if="error" role="alert" class="registry-error">{{ error }}</p>
      <p v-else-if="loading && rows.length === 0" role="status">መረጃ በመጫን ላይ…</p>
      <p v-else-if="rows.length === 0" class="registry-empty">{{ labels.empty }}</p>
      <div v-else class="registry-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">{{ labels.name }}</th>
              <th scope="col">{{ labels.domain }}</th>
              <th scope="col">{{ labels.category }}</th>
              <th scope="col">{{ labels.status }}</th>
              <th scope="col">{{ labels.ready }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="application in rows" :key="application.id">
              <td>
                <strong>{{ application.name_am || application.name_en }}</strong>
                <small>{{ application.name_en }} · {{ application.slug }}</small>
              </td>
              <td>{{ application.domain ?? '—' }}</td>
              <td>{{ application.category ?? '—' }}</td>
              <td>{{ application.is_active ? labels.enabled : labels.disabled }}</td>
              <td>{{ application.frontend_ready ? labels.ready : labels.notReady }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="registry-pagination" aria-label="Pagination">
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
.platform-applications-page { display: grid; gap: 1.25rem; min-width: 0; }
.registry-filters { display: flex; flex-wrap: wrap; align-items: end; gap: .75rem; }
.registry-filters label { display: grid; flex: 0 1 13rem; gap: .3rem; color: var(--arna-color-text-secondary); font-size: .875rem; }
.registry-filters .registry-search { flex: 1 1 18rem; }
.registry-filters input, .registry-filters select { min-width: 0; min-height: 44px; padding: .45rem .65rem; border: 1px solid var(--arna-color-border-default); border-radius: .5rem; background: var(--arna-color-surface-raised); color: var(--arna-color-text-primary); }
.registry-filters button, .registry-pagination button { min-height: 44px; padding: .45rem .9rem; border: 1px solid var(--arna-color-border-default); border-radius: .5rem; background: var(--arna-color-surface-raised); color: var(--arna-color-text-primary); cursor: pointer; }
.registry-filters button:disabled, .registry-pagination button:disabled { cursor: not-allowed; opacity: .55; }
.registry-note { margin: 1rem 0; padding: .75rem; border-inline-start: 3px solid var(--arna-color-border-info); background: var(--arna-color-surface-info); color: var(--arna-color-text-secondary); border-radius: .25rem; }
.registry-error { color: var(--arna-color-text-danger); }
.registry-empty { padding: 1.5rem 0; text-align: center; color: var(--arna-color-text-secondary); }
.registry-table-wrap { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; text-align: start; }
th, td { padding: .75rem .65rem; border-bottom: 1px solid var(--arna-color-border-subtle); vertical-align: top; }
th { color: var(--arna-color-text-secondary); font-size: .8rem; font-weight: 600; }
td { color: var(--arna-color-text-primary); }
td small { display: block; margin-top: .2rem; color: var(--arna-color-text-tertiary); overflow-wrap: anywhere; }
.registry-pagination { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .75rem; padding-top: .75rem; color: var(--arna-color-text-secondary); font-size: .875rem; }
.registry-pagination > div { display: flex; gap: .5rem; }
</style>
