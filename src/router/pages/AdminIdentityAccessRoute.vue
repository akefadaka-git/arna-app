<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { api } from '@/core/api/client';
import PageHeader from '@/components/patterns/PageHeader';
import Card from '@/components/patterns/Card';

type DirectoryTab = 'users' | 'tenants' | 'roles' | 'permissions';
type StatusFilter = 'all' | 'active' | 'inactive';

interface DirectoryPage<T> {
  readonly data: T[];
  readonly current_page: number;
  readonly last_page: number;
  readonly total: number;
}
interface UserRow {
  readonly id: number;
  readonly first_name_am: string | null;
  readonly first_name_en: string | null;
  readonly father_name_am: string | null;
  readonly father_name_en: string | null;
  readonly grandfather_name_am: string | null;
  readonly grandfather_name_en: string | null;
  readonly username: string | null;
  readonly email: string;
  readonly is_active: boolean;
  readonly membership_count: number;
  readonly active_memberships_count: number;
  readonly role_count: number;
}
interface TenantRow {
  readonly id: number;
  readonly name_am: string | null;
  readonly name_en: string | null;
  readonly slug: string;
  readonly domain: string | null;
  readonly is_active: boolean;
  readonly membership_count: number;
  readonly active_memberships_count: number;
}
interface RoleRow {
  readonly id: number;
  readonly slug: string;
  readonly name_am: string | null;
  readonly name_en: string;
  readonly scope: string;
  readonly tenant_id: number | null;
  readonly application_id: number | null;
  readonly is_active: boolean;
  readonly permissions_count: number;
  readonly users_count: number;
}
interface PermissionRow {
  readonly id: number;
  readonly slug: string;
  readonly name_am: string | null;
  readonly name_en: string;
  readonly category: string | null;
  readonly scope: string;
  readonly tenant_id: number | null;
  readonly is_system: boolean;
}

const tabs: ReadonlyArray<{ id: DirectoryTab; label: string; english: string; endpoint: string }> = [
  { id: 'users', label: 'ተጠቃሚዎች', english: 'Identity directory', endpoint: '/api/admin/platform/users' },
  { id: 'tenants', label: 'ቴናንቶች', english: 'Tenant directory', endpoint: '/api/admin/platform/tenants' },
  { id: 'roles', label: 'ሚናዎች', english: 'Platform roles', endpoint: '/api/admin/platform/roles' },
  { id: 'permissions', label: 'ፈቃዶች', english: 'Permission catalogue', endpoint: '/api/admin/platform/permissions' },
];

const labels = {
  title: 'የማንነት፣ የመዳረሻና የቴናንት ማዕከል',
  description: 'የመድረክ ተጠቃሚዎችን፣ ቴናንቶችን፣ ሚናዎችንና ፈቃዶችን በአንድ የተቀናጀ የአስተዳደር ቦታ ይመልከቱ።',
  search: 'በስም፣ በslug ወይም በኢሜይል ፈልግ',
  status: 'ሁኔታ',
  all: 'ሁሉም',
  active: 'ንቁ',
  inactive: 'የቦዘነ',
  refresh: 'አድስ',
  loading: 'መረጃ በመጫን ላይ…',
  empty: 'ከዚህ ማጣሪያ ጋር የሚዛመድ መዝገብ አልተገኘም።',
  error: 'መረጃውን ማምጣት አልተቻለም። የማየት ፈቃድዎንና የAPI ግንኙነቱን ያረጋግጡ።',
  readOnly: 'ይህ የመጀመሪያ ደረጃ ማውጫ ብቻ ነው። የሚና ማሻሻያ፣ የተጠቃሚ ምደባ፣ የቴናንት መፍጠር ወይም ማገድ በዚህ ደረጃ አይፈጸምም።',
  name: 'ስም',
  identifier: 'መለያ',
  email: 'ኢሜይል',
  memberships: 'አባልነቶች',
  roles: 'ሚናዎች',
  domain: 'ዶሜይን',
  state: 'ሁኔታ',
  scope: 'ወሰን',
  permissions: 'ፈቃዶች',
  assignedUsers: 'ተጠቃሚዎች',
  category: 'ምድብ',
  system: 'የሲስተም',
  previous: 'ቀዳሚ',
  next: 'ቀጣይ',
} as const;

const activeTab = ref<DirectoryTab>('users');
const search = ref('');
const status = ref<StatusFilter>('all');
const rows = ref<Array<UserRow | TenantRow | RoleRow | PermissionRow>>([]);
const page = ref(1);
const lastPage = ref(1);
const total = ref(0);
const loading = ref(false);
const error = ref('');
const userRows = computed(() => rows.value as UserRow[]);
const tenantRows = computed(() => rows.value as TenantRow[]);
const roleRows = computed(() => rows.value as RoleRow[]);
const permissionRows = computed(() => rows.value as PermissionRow[]);

const selectedTab = () => tabs.find((tab) => tab.id === activeTab.value)!;

function userName(row: UserRow): string {
  const amharic = [row.first_name_am, row.father_name_am, row.grandfather_name_am].filter(Boolean).join(' ');
  const english = [row.first_name_en, row.father_name_en, row.grandfather_name_en].filter(Boolean).join(' ');
  return amharic || english || row.username || row.email;
}

async function load(): Promise<void> {
  if (loading.value) return;
  loading.value = true;
  error.value = '';
  try {
    const tab = selectedTab();
    const params: Record<string, string | number | undefined> = {
      search: search.value.trim() || undefined,
      per_page: 25,
      page: page.value,
    };
    if (activeTab.value === 'users' || activeTab.value === 'tenants') {
      params.status = status.value;
    }
    const result = await api.get<DirectoryPage<UserRow | TenantRow | RoleRow | PermissionRow>>(tab.endpoint, { params });
    rows.value = result.data;
    page.value = result.current_page;
    lastPage.value = result.last_page;
    total.value = result.total;
  } catch {
    rows.value = [];
    total.value = 0;
    error.value = labels.error;
  } finally {
    loading.value = false;
  }
}

function selectTab(tab: DirectoryTab): void {
  if (activeTab.value === tab || loading.value) return;
  activeTab.value = tab;
  page.value = 1;
  search.value = '';
  status.value = 'all';
  void load();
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
  <main class="admin-identity-access-page" :aria-busy="loading">
    <PageHeader :title="labels.title" :description="labels.description" />

    <nav class="directory-tabs" aria-label="Identity and access sections">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        type="button"
        :aria-current="activeTab === tab.id ? 'page' : undefined"
        :disabled="loading"
        @click="selectTab(tab.id)"
      >
        <strong>{{ tab.label }}</strong>
        <small>{{ tab.english }}</small>
      </button>
    </nav>

    <Card>
      <div class="directory-heading">
        <div>
          <h2>{{ selectedTab().label }}</h2>
          <p>{{ selectedTab().english }}</p>
        </div>
        <span class="read-only-label">READ ONLY</span>
      </div>

      <p class="directory-note">{{ labels.readOnly }}</p>

      <form class="directory-filters" @submit.prevent="applyFilters">
        <label class="directory-search">
          <span>{{ labels.search }}</span>
          <input v-model="search" type="search" autocomplete="off" />
        </label>
        <label v-if="activeTab === 'users' || activeTab === 'tenants'">
          <span>{{ labels.status }}</span>
          <select v-model="status">
            <option value="all">{{ labels.all }}</option>
            <option value="active">{{ labels.active }}</option>
            <option value="inactive">{{ labels.inactive }}</option>
          </select>
        </label>
        <button type="submit" :disabled="loading">{{ loading ? '…' : labels.refresh }}</button>
      </form>

      <p v-if="error" role="alert" class="directory-error">{{ error }}</p>
      <p v-else-if="loading && rows.length === 0" role="status">{{ labels.loading }}</p>
      <p v-else-if="rows.length === 0" class="directory-empty">{{ labels.empty }}</p>

      <div v-else class="directory-table-wrap">
        <table v-if="activeTab === 'users'">
          <thead><tr><th>{{ labels.name }}</th><th>{{ labels.email }}</th><th>{{ labels.identifier }}</th><th>{{ labels.memberships }}</th><th>{{ labels.roles }}</th><th>{{ labels.state }}</th></tr></thead>
          <tbody>
            <tr v-for="row in userRows" :key="row.id">
              <td>{{ userName(row) }}</td>
              <td>{{ row.email }}</td>
              <td>{{ row.username || '—' }}</td>
              <td>{{ row.active_memberships_count }} / {{ row.membership_count }}</td>
              <td>{{ row.role_count }}</td>
              <td><span :class="row.is_active ? 'state-active' : 'state-inactive'">{{ row.is_active ? labels.active : labels.inactive }}</span></td>
            </tr>
          </tbody>
        </table>

        <table v-else-if="activeTab === 'tenants'">
          <thead><tr><th>{{ labels.name }}</th><th>{{ labels.identifier }}</th><th>{{ labels.domain }}</th><th>{{ labels.memberships }}</th><th>{{ labels.state }}</th></tr></thead>
          <tbody>
            <tr v-for="row in tenantRows" :key="row.id">
              <td>{{ row.name_am || row.name_en || row.slug }}</td>
              <td>{{ row.slug }}</td>
              <td>{{ row.domain || '—' }}</td>
              <td>{{ row.active_memberships_count }} / {{ row.membership_count }}</td>
              <td><span :class="row.is_active ? 'state-active' : 'state-inactive'">{{ row.is_active ? labels.active : labels.inactive }}</span></td>
            </tr>
          </tbody>
        </table>

        <table v-else-if="activeTab === 'roles'">
          <thead><tr><th>{{ labels.name }}</th><th>{{ labels.identifier }}</th><th>{{ labels.scope }}</th><th>{{ labels.permissions }}</th><th>{{ labels.assignedUsers }}</th><th>{{ labels.state }}</th></tr></thead>
          <tbody>
            <tr v-for="row in roleRows" :key="row.id">
              <td>{{ row.name_am || row.name_en }}</td>
              <td>{{ row.slug }}</td>
              <td>{{ row.scope }}</td>
              <td>{{ row.permissions_count }}</td>
              <td>{{ row.users_count }}</td>
              <td>{{ row.is_active ? labels.active : labels.inactive }}</td>
            </tr>
          </tbody>
        </table>

        <table v-else>
          <thead><tr><th>{{ labels.name }}</th><th>{{ labels.identifier }}</th><th>{{ labels.category }}</th><th>{{ labels.scope }}</th><th>{{ labels.system }}</th></tr></thead>
          <tbody>
            <tr v-for="row in permissionRows" :key="row.id">
              <td>{{ row.name_am || row.name_en }}</td>
              <td>{{ row.slug }}</td>
              <td>{{ row.category || '—' }}</td>
              <td>{{ row.scope }}</td>
              <td>{{ row.is_system ? 'Yes' : 'No' }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="directory-pagination" aria-label="Pagination">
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
.admin-identity-access-page { display: grid; gap: 1.25rem; min-width: 0; }
.directory-tabs { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 11rem), 1fr)); gap: .6rem; }
.directory-tabs button { display: grid; gap: .2rem; min-width: 0; min-height: 3.6rem; padding: .65rem .8rem; border: 1px solid var(--arna-color-border-default); border-radius: .6rem; background: var(--arna-color-surface-raised); color: var(--arna-color-text-primary); text-align: start; cursor: pointer; }
.directory-tabs button[aria-current="page"] { border-color: var(--arna-color-action-primary); background: var(--arna-color-surface-info); }
.directory-tabs button small { color: var(--arna-color-text-secondary); }
.directory-tabs button:disabled { opacity: .6; cursor: wait; }
.directory-heading { display: flex; align-items: center; justify-content: space-between; gap: .75rem; }
.directory-heading h2 { margin: 0; color: var(--arna-color-text-primary); font-size: 1.1rem; }
.directory-heading p { margin: .2rem 0 0; color: var(--arna-color-text-secondary); font-size: .85rem; }
.read-only-label { padding: .25rem .5rem; border-radius: .3rem; background: var(--arna-color-surface-info); color: var(--arna-color-text-secondary); font-size: .7rem; font-weight: 700; letter-spacing: .04em; }
.directory-note { margin: .9rem 0; padding: .75rem; border-inline-start: 3px solid var(--arna-color-border-info); background: var(--arna-color-surface-info); color: var(--arna-color-text-secondary); border-radius: .25rem; }
.directory-filters { display: flex; flex-wrap: wrap; align-items: end; gap: .75rem; margin: 1rem 0; }
.directory-filters label { display: grid; flex: 0 1 13rem; gap: .3rem; color: var(--arna-color-text-secondary); font-size: .875rem; }
.directory-filters .directory-search { flex: 1 1 18rem; }
.directory-filters input, .directory-filters select { min-width: 0; min-height: 44px; padding: .45rem .65rem; border: 1px solid var(--arna-color-border-default); border-radius: .5rem; background: var(--arna-color-surface-raised); color: var(--arna-color-text-primary); }
.directory-filters button, .directory-pagination button { min-height: 44px; padding: .45rem .9rem; border: 1px solid var(--arna-color-border-default); border-radius: .5rem; background: var(--arna-color-surface-raised); color: var(--arna-color-text-primary); cursor: pointer; }
.directory-filters button:disabled, .directory-pagination button:disabled { cursor: not-allowed; opacity: .55; }
.directory-error { color: var(--arna-color-text-danger); }
.directory-empty { padding: 1.5rem 0; color: var(--arna-color-text-secondary); text-align: center; }
.directory-table-wrap { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; text-align: start; }
th, td { padding: .75rem .65rem; border-bottom: 1px solid var(--arna-color-border-subtle); vertical-align: top; }
th { color: var(--arna-color-text-secondary); font-size: .8rem; font-weight: 600; white-space: nowrap; }
td { color: var(--arna-color-text-primary); overflow-wrap: anywhere; }
.state-active, .state-inactive { display: inline-block; padding: .15rem .45rem; border-radius: .3rem; font-size: .8rem; }
.state-active { background: var(--arna-color-surface-success); color: var(--arna-color-text-success); }
.state-inactive { background: var(--arna-color-surface-subtle); color: var(--arna-color-text-secondary); }
.directory-pagination { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .75rem; padding-top: .75rem; color: var(--arna-color-text-secondary); font-size: .875rem; }
.directory-pagination > div { display: flex; gap: .5rem; }
</style>
