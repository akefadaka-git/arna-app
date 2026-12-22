<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { api } from '@/core/api/client';
import PageHeader from '@/components/patterns/PageHeader';
import Card from '@/components/patterns/Card';

type Section = 'groups' | 'memberships' | 'audit';
type MembershipStatus = 'all' | 'active' | 'suspended' | 'revoked';

interface PageResult<T> {
  readonly data: T[];
  readonly current_page: number;
  readonly last_page: number;
  readonly total: number;
}
interface GroupRow {
  readonly id: number;
  readonly name: string;
  readonly slug: string;
  readonly description: string | null;
  readonly is_active: boolean;
  readonly active_memberships_count: number;
  readonly created_at: string | null;
}
interface MembershipRow {
  readonly tenant_id: number;
  readonly user_id: number;
  readonly status: string;
  readonly joined_at: string | null;
  readonly created_at: string | null;
  readonly email: string;
  readonly first_name_am: string | null;
  readonly father_name_am: string | null;
  readonly grandfather_name_am: string | null;
  readonly first_name_en: string | null;
  readonly father_name_en: string | null;
  readonly grandfather_name_en: string | null;
  readonly account_is_active: boolean;
}
interface AuditRow {
  readonly id: number;
  readonly event_type: string;
  readonly user_id: number | null;
  readonly created_at: string | null;
  readonly description: string | null;
  readonly event_data: unknown;
}

const sections: ReadonlyArray<{ id: Section; label: string; english: string; endpoint: string }> = [
  { id: 'groups', label: 'የመዳረሻ ቡድኖች', english: 'Access groups', endpoint: '/api/admin/tenant-access/groups' },
  { id: 'memberships', label: 'የቴናንት አባልነቶች', english: 'Tenant memberships', endpoint: '/api/admin/tenant-access/memberships' },
  { id: 'audit', label: 'የመዳረሻ ኦዲት', english: 'Access audit trail', endpoint: '/api/admin/tenant-access/audit' },
];

const labels = {
  title: 'የቴናንት መዳረሻ አስተዳደር',
  description: 'በአሁኑ ቴናንት ወሰን ውስጥ የቡድን መዋቅርን፣ የአባልነት ሁኔታንና የመዳረሻ ለውጦችን ይመልከቱ።',
  search: 'በስም፣ በኢሜይል ወይም በተጠቃሚ ቁጥር ፈልግ',
  status: 'ሁኔታ',
  all: 'ሁሉም',
  active: 'ንቁ',
  inactive: 'የቦዘነ',
  suspended: 'የታገደ',
  revoked: 'የተሰረዘ',
  refresh: 'አድስ',
  loading: 'መረጃ በመጫን ላይ…',
  empty: 'ከዚህ ማጣሪያ ጋር የሚዛመድ መዝገብ አልተገኘም።',
  error: 'መረጃውን ማምጣት አልተቻለም። የቴናንት አውድዎንና የመዳረሻ ፈቃድዎን ያረጋግጡ።',
  readOnly: 'ይህ ክፍል ለአሁኑ የንባብ ብቻ ነው። የአባልነት ማገድ፣ ማንቃት፣ መሰረዝ ወይም የሚና ምደባ ከተለየ የማረጋገጫ ደረጃ በኋላ ይጨመራል።',
  name: 'ስም',
  slug: 'መለያ',
  members: 'ንቁ አባላት',
  state: 'ሁኔታ',
  user: 'ተጠቃሚ',
  email: 'ኢሜይል',
  joined: 'የተቀላቀለበት',
  event: 'የክስተት አይነት',
  actor: 'አስፈጻሚ',
  date: 'ቀን',
  previous: 'ቀዳሚ',
  next: 'ቀጣይ',
} as const;

const activeSection = ref<Section>('groups');
const search = ref('');
const status = ref<MembershipStatus>('all');
const rows = ref<Array<GroupRow | MembershipRow | AuditRow>>([]);
const page = ref(1);
const lastPage = ref(1);
const total = ref(0);
const loading = ref(false);
const error = ref('');
const groupRows = computed(() => rows.value as GroupRow[]);
const membershipRows = computed(() => rows.value as MembershipRow[]);
const auditRows = computed(() => rows.value as AuditRow[]);
const selectedSection = () => sections.find((section) => section.id === activeSection.value)!;

function personName(row: MembershipRow): string {
  const amharic = [row.first_name_am, row.father_name_am, row.grandfather_name_am].filter(Boolean).join(' ');
  const english = [row.first_name_en, row.father_name_en, row.grandfather_name_en].filter(Boolean).join(' ');
  return amharic || english || row.email || String(row.user_id);
}

function displayDate(value: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

async function load(): Promise<void> {
  if (loading.value) return;
  loading.value = true;
  error.value = '';
  try {
    const params: Record<string, string | number | undefined> = { page: page.value, per_page: 25 };
    if (activeSection.value === 'memberships') {
      if (search.value.trim()) params.search = search.value.trim();
      if (status.value !== 'all') params.status = status.value;
    }
    const result = await api.get<PageResult<GroupRow | MembershipRow | AuditRow>>(selectedSection().endpoint, { params });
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

function selectSection(section: Section): void {
  if (activeSection.value === section || loading.value) return;
  activeSection.value = section;
  search.value = '';
  status.value = 'all';
  page.value = 1;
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
  <main class="tenant-access-page" :aria-busy="loading">
    <PageHeader :title="labels.title" :description="labels.description" />

    <nav class="access-tabs" aria-label="Tenant access sections">
      <button
        v-for="section in sections"
        :key="section.id"
        type="button"
        :aria-current="activeSection === section.id ? 'page' : undefined"
        :disabled="loading"
        @click="selectSection(section.id)"
      >
        <strong>{{ section.label }}</strong>
        <small>{{ section.english }}</small>
      </button>
    </nav>

    <Card>
      <div class="section-heading">
        <div>
          <h2>{{ selectedSection().label }}</h2>
          <p>{{ selectedSection().english }}</p>
        </div>
        <span class="read-only-label">READ ONLY</span>
      </div>
      <p class="section-note">{{ labels.readOnly }}</p>

      <form v-if="activeSection === 'memberships'" class="access-filters" @submit.prevent="applyFilters">
        <label class="access-search">
          <span>{{ labels.search }}</span>
          <input v-model="search" type="search" autocomplete="off" />
        </label>
        <label>
          <span>{{ labels.status }}</span>
          <select v-model="status">
            <option value="all">{{ labels.all }}</option>
            <option value="active">{{ labels.active }}</option>
            <option value="suspended">{{ labels.suspended }}</option>
            <option value="revoked">{{ labels.revoked }}</option>
          </select>
        </label>
        <button type="submit" :disabled="loading">{{ loading ? '…' : labels.refresh }}</button>
      </form>
      <div v-else class="access-toolbar">
        <span>{{ total.toLocaleString() }} {{ selectedSection().english.toLowerCase() }}</span>
        <button type="button" :disabled="loading" @click="load">{{ loading ? '…' : labels.refresh }}</button>
      </div>

      <p v-if="error" role="alert" class="access-error">{{ error }}</p>
      <p v-else-if="loading && rows.length === 0" role="status">{{ labels.loading }}</p>
      <p v-else-if="rows.length === 0" class="access-empty">{{ labels.empty }}</p>

      <div v-else class="access-table-wrap">
        <table v-if="activeSection === 'groups'">
          <thead><tr><th>{{ labels.name }}</th><th>{{ labels.slug }}</th><th>{{ labels.members }}</th><th>{{ labels.state }}</th><th>{{ labels.date }}</th></tr></thead>
          <tbody>
            <tr v-for="row in groupRows" :key="row.id">
              <td>{{ row.name }}</td>
              <td><code>{{ row.slug }}</code></td>
              <td>{{ row.active_memberships_count }}</td>
              <td>{{ row.is_active ? labels.active : labels.inactive }}</td>
              <td>{{ displayDate(row.created_at) }}</td>
            </tr>
          </tbody>
        </table>

        <table v-else-if="activeSection === 'memberships'">
          <thead><tr><th>{{ labels.user }}</th><th>{{ labels.email }}</th><th>ID</th><th>{{ labels.state }}</th><th>{{ labels.joined }}</th></tr></thead>
          <tbody>
            <tr v-for="row in membershipRows" :key="row.user_id">
              <td>{{ personName(row) }}</td>
              <td>{{ row.email }}</td>
              <td>{{ row.user_id }}</td>
              <td>{{ row.status }}</td>
              <td>{{ displayDate(row.joined_at || row.created_at) }}</td>
            </tr>
          </tbody>
        </table>

        <table v-else>
          <thead><tr><th>{{ labels.event }}</th><th>{{ labels.actor }}</th><th>{{ labels.date }}</th><th>Details</th></tr></thead>
          <tbody>
            <tr v-for="row in auditRows" :key="row.id">
              <td><code>{{ row.event_type }}</code></td>
              <td>{{ row.user_id ?? '—' }}</td>
              <td>{{ displayDate(row.created_at) }}</td>
              <td>{{ row.description || (row.event_data ? JSON.stringify(row.event_data) : '—') }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="access-pagination" aria-label="Pagination">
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
.tenant-access-page { display: grid; gap: 1.25rem; min-width: 0; }
.access-tabs { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr)); gap: .6rem; }
.access-tabs button { display: grid; gap: .2rem; min-width: 0; min-height: 3.5rem; padding: .75rem 1rem; text-align: start; border: 1px solid var(--border-subtle); border-radius: var(--radius-md); background: var(--surface-raised); color: var(--text-primary); cursor: pointer; }
.access-tabs button[aria-current="page"] { border-color: var(--border-strong); background: var(--surface-secondary); }
.access-tabs small, .section-heading p { color: var(--text-muted); }
.section-heading, .access-toolbar, .access-pagination { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
.section-heading h2 { margin: 0; }
.section-heading p { margin: .2rem 0 0; }
.read-only-label { border: 1px solid var(--border-subtle); border-radius: 999px; padding: .25rem .6rem; font-size: .72rem; letter-spacing: .04em; }
.section-note { margin: 1rem 0; color: var(--text-muted); }
.access-filters { display: flex; flex-wrap: wrap; align-items: end; gap: .75rem; margin: 1rem 0; }
.access-filters label { display: grid; gap: .3rem; min-width: 10rem; }
.access-filters label span { font-size: .82rem; color: var(--text-muted); }
.access-search { flex: 1 1 18rem; }
.access-filters input, .access-filters select { min-height: 2.5rem; padding: .45rem .65rem; border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); background: var(--surface-base); color: var(--text-primary); }
.access-filters button, .access-toolbar button, .access-pagination button { min-height: 2.35rem; padding: .4rem .8rem; border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); background: var(--surface-raised); color: var(--text-primary); cursor: pointer; }
button:disabled { opacity: .55; cursor: not-allowed; }
.access-table-wrap { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; text-align: start; }
th, td { padding: .75rem .65rem; border-bottom: 1px solid var(--border-subtle); text-align: start; vertical-align: top; }
th { color: var(--text-muted); font-size: .8rem; font-weight: 600; }
td { overflow-wrap: anywhere; }
td code { font-size: .82rem; }
.access-error { color: var(--status-danger, #b42318); }
.access-empty { padding: 1.5rem 0; color: var(--text-muted); }
.access-pagination { margin-top: 1rem; color: var(--text-muted); font-size: .85rem; }
.access-pagination div { display: flex; gap: .5rem; }
@media (max-width: 640px) {
  .section-heading, .access-toolbar, .access-pagination { align-items: flex-start; flex-direction: column; }
  .access-filters { align-items: stretch; flex-direction: column; }
  .access-filters label, .access-filters button { width: 100%; }
}
</style>
