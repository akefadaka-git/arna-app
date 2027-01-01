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
  readonly roles?: Array<{ readonly id: number; readonly slug: string; readonly name_en: string }>;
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
  readonly description_en?: string | null;
  readonly description_am?: string | null;
}
interface MatrixPermission {
  readonly id: number;
  readonly slug: string;
  readonly name_en: string;
  readonly name_am: string | null;
  readonly category: string | null;
  readonly scope: string;
  readonly data_scope: string;
  readonly is_system: boolean;
}
interface MatrixRoleDetail {
  readonly role: RoleRow;
  readonly permissions: MatrixPermission[];
  readonly protected: boolean;
}
interface MatrixChangeSet {
  readonly id: number;
  readonly version: number;
  readonly status: string;
  readonly reason: string;
  readonly role_slug: string;
  readonly role_name: string | null;
  readonly proposer_email: string;
  readonly approver_email: string | null;
  readonly publisher_email: string | null;
  readonly created_at: string;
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
  readonly data_scope?: string;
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
const matrixRole = ref<MatrixRoleDetail | null>(null);
const matrixPermissions = ref<MatrixPermission[]>([]);
const selectedPermissionIds = ref<number[]>([]);
const matrixChangeSets = ref<MatrixChangeSet[]>([]);
const matrixReason = ref('');
const approvalReason = ref('');
const matrixBusy = ref(false);
const matrixError = ref('');
const matrixSuccess = ref('');
const assignmentRoles = ref<RoleRow[]>([]);
const userRoleSelection = ref<Record<number, number>>({});
const userRoleReason = ref('');
const assignmentBusy = ref(false);
const newRoleSlug = ref('custom_');
const newRoleNameEn = ref('');
const newRoleNameAm = ref('');
const newRoleReason = ref('');
const roleMetadataNameEn = ref('');
const roleMetadataNameAm = ref('');
const roleMetadataDescriptionEn = ref('');
const roleMetadataDescriptionAm = ref('');
const roleMetadataActive = ref(true);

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
    if (activeTab.value === 'users') {
      const rolePage = await api.get<DirectoryPage<RoleRow>>('/api/admin/platform/roles', { params: { per_page: 100, page: 1 } });
      assignmentRoles.value = rolePage.data.filter((role) => role.scope === 'platform' && role.is_active && role.tenant_id === null && role.application_id === null);
    }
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

async function createCustomRole(): Promise<void> {
  if (newRoleNameEn.value.trim() === '' || newRoleSlug.value.trim().length < 9 || newRoleReason.value.trim().length < 8 || matrixBusy.value) return;
  matrixBusy.value = true;
  error.value = '';
  try {
    await api.post('/api/admin/platform/roles', {
      slug: newRoleSlug.value.trim(),
      name_en: newRoleNameEn.value.trim(),
      name_am: newRoleNameAm.value.trim() || null,
      reason: newRoleReason.value.trim(),
    });
    newRoleSlug.value = 'custom_';
    newRoleNameEn.value = '';
    newRoleNameAm.value = '';
    newRoleReason.value = '';
    await load();
  } catch {
    error.value = 'Custom role creation failed. Use a unique custom_ slug and a valid reason.';
  } finally {
    matrixBusy.value = false;
  }
}

async function saveRoleMetadata(): Promise<void> {
  if (!matrixRole.value || !matrixRole.value.role.slug.startsWith('custom_') || matrixReason.value.trim().length < 8 || matrixBusy.value) return;
  matrixBusy.value = true;
  matrixError.value = '';
  try {
    await api.patch('/api/admin/platform/roles/' + matrixRole.value.role.id, {
      name_en: roleMetadataNameEn.value,
      name_am: roleMetadataNameAm.value || null,
      description_en: roleMetadataDescriptionEn.value || null,
      description_am: roleMetadataDescriptionAm.value || null,
      is_active: roleMetadataActive.value,
      reason: matrixReason.value.trim(),
    });
    matrixSuccess.value = 'Custom role metadata saved and audited.';
    await load();
    await openRoleMatrix(matrixRole.value.role);
  } catch {
    matrixError.value = 'Role metadata update failed or this is a protected canonical role.';
  } finally {
    matrixBusy.value = false;
  }
}

async function assignRoleToUser(user: UserRow): Promise<void> {
  const roleId = userRoleSelection.value[user.id];
  if (!roleId || userRoleReason.value.trim().length < 8 || assignmentBusy.value) return;
  assignmentBusy.value = true;
  error.value = '';
  try {
    await api.post('/api/admin/platform/users/' + user.id + '/roles', {
      role_id: roleId,
      reason: userRoleReason.value.trim(),
    });
    userRoleReason.value = '';
    await load();
  } catch {
    error.value = 'Role assignment was denied. Check delegation rights and avoid assigning protected roles to yourself.';
  } finally {
    assignmentBusy.value = false;
  }
}

async function revokeRoleFromUser(user: UserRow, role: { readonly id: number; readonly slug: string }): Promise<void> {
  if (userRoleReason.value.trim().length < 8 || assignmentBusy.value) return;
  assignmentBusy.value = true;
  error.value = '';
  try {
    await api.post('/api/admin/platform/users/' + user.id + '/roles/' + role.id + '/revoke', {
      reason: userRoleReason.value.trim(),
    });
    userRoleReason.value = '';
    await load();
  } catch {
    error.value = 'Role revocation was denied or the role is protected.';
  } finally {
    assignmentBusy.value = false;
  }
}

async function openRoleMatrix(role: RoleRow): Promise<void> {
  matrixBusy.value = true;
  matrixError.value = '';
  matrixSuccess.value = '';
  try {
    const [detail, permissionPage, changeSets] = await Promise.all([
      api.get<MatrixRoleDetail>('/api/admin/platform/roles/' + role.id),
      api.get<DirectoryPage<MatrixPermission>>('/api/admin/platform/permissions', { params: { per_page: 100, page: 1 } }),
      api.get<MatrixChangeSet[]>('/api/admin/platform/authorization-matrix/change-sets'),
    ]);
    const remainingPages = await Promise.all(
      Array.from({ length: Math.max(0, permissionPage.last_page - 1) }, (_, index) =>
        api.get<DirectoryPage<MatrixPermission>>('/api/admin/platform/permissions', {
          params: { per_page: 100, page: index + 2 },
        }),
      ),
    );
    matrixRole.value = detail;
    roleMetadataNameEn.value = detail.role.name_en || '';
    roleMetadataNameAm.value = detail.role.name_am || '';
    roleMetadataDescriptionEn.value = detail.role.description_en || '';
    roleMetadataDescriptionAm.value = detail.role.description_am || '';
    roleMetadataActive.value = detail.role.is_active;
    matrixPermissions.value = [...permissionPage.data, ...remainingPages.flatMap((result) => result.data)];
    selectedPermissionIds.value = detail.permissions.map((permission) => permission.id);
    matrixChangeSets.value = changeSets.filter((change) => change.role_slug === role.slug);
    matrixReason.value = '';
    approvalReason.value = '';
  } catch {
    matrixError.value = 'Could not load the selected role matrix.';
  } finally {
    matrixBusy.value = false;
  }
}

function toggleMatrixPermission(permissionId: number, checked: boolean): void {
  selectedPermissionIds.value = checked
    ? [...new Set([...selectedPermissionIds.value, permissionId])]
    : selectedPermissionIds.value.filter((id) => id !== permissionId);
}

async function submitMatrixProposal(): Promise<void> {
  if (!matrixRole.value || matrixReason.value.trim().length < 8 || matrixBusy.value) return;
  matrixBusy.value = true;
  matrixError.value = '';
  matrixSuccess.value = '';
  try {
    await api.post('/api/admin/platform/authorization-matrix/proposals', {
      role_id: matrixRole.value.role.id,
      permission_ids: selectedPermissionIds.value,
      reason: matrixReason.value.trim(),
    });
    matrixSuccess.value = 'Change proposal submitted. A different authorized administrator must approve it before publishing.';
    const changes = await api.get<MatrixChangeSet[]>('/api/admin/platform/authorization-matrix/change-sets');
    matrixChangeSets.value = changes.filter((change) => change.role_slug === matrixRole.value?.role.slug);
    matrixReason.value = '';
  } catch {
    matrixError.value = 'The change proposal was rejected. Check delegation rights, protected permissions and the audit response.';
  } finally {
    matrixBusy.value = false;
  }
}

async function approveMatrixChange(change: MatrixChangeSet): Promise<void> {
  if (approvalReason.value.trim().length < 8 || matrixBusy.value) return;
  matrixBusy.value = true;
  matrixError.value = '';
  try {
    await api.post('/api/admin/platform/authorization-matrix/proposals/' + change.id + '/approve', {
      reason: approvalReason.value.trim(),
    });
    matrixSuccess.value = 'Version ' + change.version + ' approved. It is ready for publishing.';
    approvalReason.value = '';
    await refreshMatrixChanges();
  } catch {
    matrixError.value = 'Approval failed. The proposer cannot approve their own change.';
  } finally {
    matrixBusy.value = false;
  }
}

async function publishMatrixChange(change: MatrixChangeSet): Promise<void> {
  if (matrixBusy.value) return;
  matrixBusy.value = true;
  matrixError.value = '';
  try {
    await api.post('/api/admin/platform/authorization-matrix/proposals/' + change.id + '/publish', {});
    matrixSuccess.value = 'Version ' + change.version + ' published successfully.';
    await refreshMatrixChanges();
    if (matrixRole.value) await openRoleMatrix(matrixRole.value.role);
  } catch {
    matrixError.value = 'Publishing failed. The role may have changed since the proposal was created.';
  } finally {
    matrixBusy.value = false;
  }
}

async function refreshMatrixChanges(): Promise<void> {
  if (!matrixRole.value) return;
  const changes = await api.get<MatrixChangeSet[]>('/api/admin/platform/authorization-matrix/change-sets');
  matrixChangeSets.value = changes.filter((change) => change.role_slug === matrixRole.value?.role.slug);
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
        <span v-if="activeTab === 'users' || activeTab === 'tenants'" class="read-only-label">DIRECTORY</span>
        <span v-else class="read-only-label">CONFIGURABLE MATRIX</span>
      </div>

      <p v-if="activeTab === 'users' || activeTab === 'tenants'" class="directory-note">{{ labels.readOnly }}</p>
      <p v-else class="directory-note">Permission changes are versioned proposals. A different authorized administrator must approve before publication. System permissions and the super administrator role are protected; data scopes are displayed from API policy metadata.</p>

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

      <form v-if="activeTab === 'roles'" class="directory-filters" @submit.prevent="createCustomRole">
        <label><span>New custom role slug</span><input v-model="newRoleSlug" pattern="custom_[a-z0-9_]{2,90}" required /></label>
        <label><span>English name</span><input v-model="newRoleNameEn" maxlength="150" required /></label>
        <label><span>Amharic name</span><input v-model="newRoleNameAm" maxlength="150" /></label>
        <label><span>Creation reason</span><input v-model="newRoleReason" minlength="8" maxlength="1000" required /></label>
        <button type="submit" :disabled="matrixBusy || newRoleNameEn.trim() === '' || newRoleReason.trim().length < 8">Create custom role</button>
      </form>
      <p v-if="error" role="alert" class="directory-error">{{ error }}</p>
      <p v-else-if="loading && rows.length === 0" role="status">{{ labels.loading }}</p>
      <p v-else-if="rows.length === 0" class="directory-empty">{{ labels.empty }}</p>

      <div v-else class="directory-table-wrap">
        <table v-if="activeTab === 'users'">
          <thead><tr><th>{{ labels.name }}</th><th>{{ labels.email }}</th><th>{{ labels.identifier }}</th><th>{{ labels.memberships }}</th><th>{{ labels.roles }}</th><th>Assign role</th><th>{{ labels.state }}</th></tr></thead>
          <tbody>
            <tr v-for="row in userRows" :key="row.id">
              <td>{{ userName(row) }}</td>
              <td>{{ row.email }}</td>
              <td>{{ row.username || '—' }}</td>
              <td>{{ row.active_memberships_count }} / {{ row.membership_count }}</td>
              <td>
                <div v-for="assigned in row.roles || []" :key="assigned.id" class="assigned-role">
                  <span>{{ assigned.name_en || assigned.slug }}</span>
                  <button type="button" :disabled="assignmentBusy || assigned.slug === 'super_admin'" @click="revokeRoleFromUser(row, assigned)">Remove</button>
                </div>
              </td>
              <td>
                <select v-model.number="userRoleSelection[row.id]" aria-label="Select role">
                  <option :value="undefined">Choose role</option>
                  <option v-for="role in assignmentRoles.filter((candidate) => candidate.slug !== 'super_admin')" :key="role.id" :value="role.id">{{ role.name_en }}</option>
                </select>
                <button type="button" :disabled="assignmentBusy || !userRoleSelection[row.id] || userRoleReason.trim().length < 8" @click="assignRoleToUser(row)">Assign</button>
              </td>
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
          <thead><tr><th>{{ labels.name }}</th><th>{{ labels.identifier }}</th><th>{{ labels.scope }}</th><th>{{ labels.permissions }}</th><th>{{ labels.assignedUsers }}</th><th>{{ labels.state }}</th><th>Matrix</th></tr></thead>
          <tbody>
            <tr v-for="row in roleRows" :key="row.id">
              <td>{{ row.name_am || row.name_en }}</td>
              <td>{{ row.slug }}</td>
              <td>{{ row.scope }}</td>
              <td>{{ row.permissions_count }}</td>
              <td>{{ row.users_count }}</td>
              <td>{{ row.is_active ? labels.active : labels.inactive }}</td>
              <td><button type="button" :disabled="matrixBusy" @click="openRoleMatrix(row)">Configure</button></td>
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
              <td>{{ row.is_system ? 'Yes — protected' : 'No' }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <p v-if="activeTab === 'users'" class="directory-note">Only active platform-scoped roles are assignable here. Tenant- and application-scoped roles must be assigned through their own scoped authorization workflows.</p>
      <label v-if="activeTab === 'users'" class="approval-reason">
        <span>Reason for user role assignment or removal (minimum 8 characters)</span>
        <input v-model="userRoleReason" minlength="8" maxlength="1000" />
      </label>

      <div class="directory-pagination" aria-label="Pagination">
        <span>{{ total.toLocaleString() }} · {{ page }} / {{ lastPage }}</span>
        <div>
          <button type="button" :disabled="loading || page <= 1" @click="previousPage">{{ labels.previous }}</button>
          <button type="button" :disabled="loading || page >= lastPage" @click="nextPage">{{ labels.next }}</button>
        </div>
      </div>
    </Card>
    <Card v-if="matrixRole">
      <div class="directory-heading">
        <div>
          <h2>Role permission matrix · {{ matrixRole.role.name_en }}</h2>
          <p>{{ matrixRole.role.slug }} · {{ matrixRole.role.scope }} scope</p>
        </div>
        <button type="button" @click="matrixRole = null">Close</button>
      </div>
      <form v-if="matrixRole.role.slug.startsWith('custom_')" class="directory-filters" @submit.prevent="saveRoleMetadata">
        <label><span>Role name (English)</span><input v-model="roleMetadataNameEn" required maxlength="150" /></label>
        <label><span>Role name (Amharic)</span><input v-model="roleMetadataNameAm" maxlength="150" /></label>
        <label><span>Description (English)</span><input v-model="roleMetadataDescriptionEn" maxlength="255" /></label>
        <label><span>Description (Amharic)</span><input v-model="roleMetadataDescriptionAm" maxlength="255" /></label>
        <label><span>Active</span><input v-model="roleMetadataActive" type="checkbox" /></label>
        <button type="submit" :disabled="matrixBusy || matrixReason.trim().length < 8">Save role metadata (reason required below)</button>
      </form>
      <p class="directory-note">Select only permissions you are authorized to delegate. Permission data scopes are enforced by API policies and cannot be broadened by this editor. The super administrator role and system permissions cannot be changed here.</p>
      <p v-if="matrixError" role="alert" class="directory-error">{{ matrixError }}</p>
      <p v-if="matrixSuccess" role="status">{{ matrixSuccess }}</p>
      <div class="directory-table-wrap">
        <table>
          <thead><tr><th>Grant</th><th>Permission</th><th>Category</th><th>Catalogue scope</th><th>Data scope</th></tr></thead>
          <tbody>
            <tr v-for="permission in matrixPermissions" :key="permission.id">
              <td><input type="checkbox" :checked="selectedPermissionIds.includes(permission.id)" :disabled="permission.is_system || matrixRole.protected || matrixBusy" @change="toggleMatrixPermission(permission.id, ($event.target as HTMLInputElement).checked)" /></td>
              <td><strong>{{ permission.name_am || permission.name_en }}</strong><br /><small>{{ permission.slug }}<span v-if="permission.is_system"> · protected</span></small></td>
              <td>{{ permission.category || '—' }}</td>
              <td>{{ permission.scope }}</td>
              <td>{{ permission.data_scope }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <form class="directory-filters" @submit.prevent="submitMatrixProposal">
        <label class="directory-search">
          <span>Reason for this matrix change (minimum 8 characters)</span>
          <input v-model="matrixReason" minlength="8" maxlength="1000" required />
        </label>
        <button type="submit" :disabled="matrixBusy || matrixRole.protected || matrixReason.trim().length < 8">Submit versioned proposal</button>
      </form>
      <h3>Change history and approvals</h3>
      <p v-if="matrixChangeSets.length === 0" class="directory-empty">No change proposals recorded for this role.</p>
      <div v-for="change in matrixChangeSets" :key="change.id" class="matrix-change-row">
        <div><strong>Version {{ change.version }} · {{ change.status }}</strong><p>{{ change.reason }}</p><small>Proposed by {{ change.proposer_email }} · {{ change.created_at }}</small></div>
        <div class="matrix-change-actions">
          <button v-if="change.status === 'pending_approval'" type="button" :disabled="matrixBusy || approvalReason.trim().length < 8" @click="approveMatrixChange(change)">Approve</button>
          <button v-if="change.status === 'approved'" type="button" :disabled="matrixBusy" @click="publishMatrixChange(change)">Publish</button>
        </div>
      </div>
      <label class="approval-reason">
        <span>Independent approval reason (minimum 8 characters)</span>
        <input v-model="approvalReason" minlength="8" maxlength="1000" />
      </label>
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
.assigned-role { display: flex; align-items: center; gap: .35rem; margin-bottom: .25rem; }
.assigned-role button { min-height: 30px; padding: .15rem .4rem; border: 1px solid var(--arna-color-border-default); border-radius: .35rem; background: var(--arna-color-surface-raised); color: var(--arna-color-text-secondary); }
.matrix-change-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .75rem; padding: .75rem 0; border-bottom: 1px solid var(--arna-color-border-subtle); }
.matrix-change-row p { margin: .25rem 0; }
.matrix-change-row small { color: var(--arna-color-text-secondary); }
.matrix-change-actions { display: flex; gap: .5rem; }
.matrix-change-actions button, .matrix-change-row button, .directory-heading > button { min-height: 40px; padding: .4rem .75rem; border: 1px solid var(--arna-color-border-default); border-radius: .5rem; background: var(--arna-color-surface-raised); color: var(--arna-color-text-primary); }
.approval-reason { display: grid; max-width: 32rem; gap: .35rem; margin-top: .8rem; color: var(--arna-color-text-secondary); }
.approval-reason input { min-height: 42px; padding: .45rem .65rem; border: 1px solid var(--arna-color-border-default); border-radius: .5rem; background: var(--arna-color-surface-raised); color: var(--arna-color-text-primary); }
</style>
