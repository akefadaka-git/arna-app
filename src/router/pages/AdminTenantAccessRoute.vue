<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { api } from '@/core/api/client';
import { useAuthStore } from '@/stores/auth';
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
interface MembershipDetail extends MembershipRow {
  readonly updated_at: string | null;
}
interface AuditRow {
  readonly id: number;
  readonly event_type: string;
  readonly user_id: number | null;
  readonly created_at: string | null;
  readonly description: string | null;
  readonly event_data: Record<string, unknown> | null;
}
interface RoleOption {
  readonly id: number;
  readonly name_en: string;
  readonly name_am: string | null;
  readonly slug: string;
  readonly permissions_count: number;
}
interface PermissionOption {
  readonly id: number;
  readonly name_en: string;
  readonly name_am: string | null;
  readonly slug: string;
}
interface Assignment {
  readonly source_type: string;
  readonly role_id?: number;
  readonly permission_id?: number;
  readonly group_id?: number;
}
interface AssignmentResponse {
  readonly groups: Array<{ readonly id: number; readonly slug: string }>;
  readonly roles: Assignment[];
  readonly permissions: Assignment[];
}

const auth = useAuthStore();
const canReadAssignments = computed(() => auth.hasPermission('platform.access.assignments.read'));
const canManageAssignments = computed(() => canReadAssignments.value && auth.hasPermission('platform.access.overrides.manage'));
const canManageMemberships = computed(() => auth.hasPermission('platform.access.memberships.manage'));
const canReadAudit = computed(() => auth.hasPermission('platform.access.audit.read'));

const sections: ReadonlyArray<{ id: Section; label: string; english: string; endpoint: string }> = [
  { id: 'groups', label: 'የመዳረሻ ቡድኖች', english: 'Access groups', endpoint: '/api/admin/tenant-access/groups' },
  { id: 'memberships', label: 'የቴናንት አባልነቶች', english: 'Tenant memberships', endpoint: '/api/admin/tenant-access/memberships' },
  { id: 'audit', label: 'የመዳረሻ ኦዲት', english: 'Access audit trail', endpoint: '/api/admin/tenant-access/audit' },
];

const labels = {
  title: 'የቴናንት መዳረሻ አስተዳደር',
  description: 'በአሁኑ ቴናንት ወሰን ውስጥ የአባልነት፣ የሚና፣ የፈቃድና የኦዲት መዝገቦችን ያስተዳድሩ።',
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

const activeSection = ref<Section>('memberships');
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

const selectedMembership = ref<MembershipRow | null>(null);
const membershipDetail = ref<MembershipDetail | null>(null);
const assignments = ref<AssignmentResponse | null>(null);
const memberAudit = ref<AuditRow[]>([]);
const detailLoading = ref(false);
const detailError = ref('');
const actionError = ref('');
const actionSuccess = ref('');
const detailRequest = ref(0);
const roleOptions = ref<RoleOption[]>([]);
const permissionOptions = ref<PermissionOption[]>([]);
const selectedRoleId = ref('');
const selectedPermissionId = ref('');
const changeReason = ref('');
const startsAt = ref('');
const endsAt = ref('');
const mutationBusy = ref(false);

function personName(row: MembershipRow): string {
  const amharic = [row.first_name_am, row.father_name_am, row.grandfather_name_am].filter(Boolean).join(' ');
  const english = [row.first_name_en, row.father_name_en, row.grandfather_name_en].filter(Boolean).join(' ');
  return amharic || english || row.email || String(row.user_id);
}

function displayDate(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function selectedName(): string {
  return membershipDetail.value ? personName(membershipDetail.value) : '';
}

function roleName(id: number): string {
  const role = roleOptions.value.find((item) => Number(item.id) === Number(id));
  return role ? (role.name_am || role.name_en || role.slug) : `Role #${id}`;
}

function permissionName(id: number): string {
  const permission = permissionOptions.value.find((item) => Number(item.id) === Number(id));
  return permission ? (permission.name_am || permission.name_en || permission.slug) : `Permission #${id}`;
}

async function loadCatalogs(): Promise<void> {
  if (!canReadAssignments.value) return;
  try {
    const [roles, permissions] = await Promise.all([
      api.get<PageResult<RoleOption>>('/api/admin/tenant-access/roles', { params: { per_page: 50 } }),
      api.get<PageResult<PermissionOption>>('/api/admin/tenant-access/permissions', { params: { per_page: 50 } }),
    ]);
    roleOptions.value = roles.data;
    permissionOptions.value = permissions.data;
  } catch {
    roleOptions.value = [];
    permissionOptions.value = [];
  }
}

async function load(): Promise<void> {
  if (loading.value) return;
  loading.value = true;
  error.value = '';
  try {
    const params: Record<string, string | number | undefined> = { page: page.value, per_page: 50 };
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

async function openMembership(row: MembershipRow): Promise<void> {
  const requestId = ++detailRequest.value;
  selectedMembership.value = row;
  membershipDetail.value = null;
  assignments.value = null;
  memberAudit.value = [];
  detailError.value = '';
  actionError.value = '';
  actionSuccess.value = '';
  detailLoading.value = true;
  try {
    const detail = await api.get<MembershipDetail>(`/api/admin/tenant-access/memberships/${row.user_id}`);
    if (requestId !== detailRequest.value) return;
    membershipDetail.value = detail;

    if (canReadAssignments.value && detail.status === 'active' && detail.account_is_active) {
      try {
        const currentAssignments = await api.get<AssignmentResponse>(`/api/admin/tenant-access/users/${row.user_id}/assignments`);
        if (requestId !== detailRequest.value) return;
        assignments.value = currentAssignments;
      } catch {
        assignments.value = null;
      }
    }

    if (canReadAudit.value) {
      try {
        const audit = await api.get<PageResult<AuditRow>>('/api/admin/tenant-access/audit', { params: { user_id: row.user_id, per_page: 50 } });
        if (requestId !== detailRequest.value) return;
        memberAudit.value = audit.data;
      } catch {
        memberAudit.value = [];
      }
    }
  } catch {
    if (requestId === detailRequest.value) detailError.value = labels.error;
  } finally {
    if (requestId === detailRequest.value) detailLoading.value = false;
  }
}

function closeMembership(): void {
  detailRequest.value += 1;
  selectedMembership.value = null;
  membershipDetail.value = null;
  assignments.value = null;
  memberAudit.value = [];
  detailError.value = '';
  actionError.value = '';
  actionSuccess.value = '';
}

function selectedIsActive(): boolean {
  return membershipDetail.value?.status === 'active' && membershipDetail.value.account_is_active;
}

function confirmChange(message: string): boolean {
  return window.confirm(message);
}

function assignmentPayload(): { reason: string; starts_at?: string; ends_at?: string } {
  return {
    reason: changeReason.value.trim(),
    ...(startsAt.value ? { starts_at: new Date(startsAt.value).toISOString() } : {}),
    ...(endsAt.value ? { ends_at: new Date(endsAt.value).toISOString() } : {}),
  };
}

async function refreshSelected(): Promise<void> {
  const success = actionSuccess.value;
  if (selectedMembership.value) await openMembership(selectedMembership.value);
  actionSuccess.value = success;
  await load();
}

async function assignRole(): Promise<void> {
  if (!selectedMembership.value || !canManageAssignments.value || !selectedIsActive() || mutationBusy.value) return;
  if (!selectedRoleId.value || changeReason.value.trim().length < 3) {
    actionError.value = 'Select a role and provide a reason of at least 3 characters.';
    return;
  }
  const role = roleName(Number(selectedRoleId.value));
  if (!confirmChange(`Confirm assigning “${role}” to ${selectedName()}? This change will be recorded in the tenant audit trail.`)) return;
  mutationBusy.value = true;
  actionError.value = '';
  actionSuccess.value = '';
  try {
    await api.post(`/api/admin/tenant-access/users/${selectedMembership.value.user_id}/roles`, {
      role_id: Number(selectedRoleId.value),
      ...assignmentPayload(),
    });
    changeReason.value = '';
    startsAt.value = '';
    endsAt.value = '';
    actionSuccess.value = 'Role assignment saved and audited.';
    await refreshSelected();
  } catch {
    actionError.value = 'Role assignment was rejected. Verify your permission, tenant scope and role eligibility.';
  } finally {
    mutationBusy.value = false;
  }
}

async function assignPermission(): Promise<void> {
  if (!selectedMembership.value || !canManageAssignments.value || !selectedIsActive() || mutationBusy.value) return;
  if (!selectedPermissionId.value || changeReason.value.trim().length < 3) {
    actionError.value = 'Select a permission and provide a reason of at least 3 characters.';
    return;
  }
  const permission = permissionName(Number(selectedPermissionId.value));
  if (!confirmChange(`Confirm granting “${permission}” directly to ${selectedName()}? This override will be recorded in the tenant audit trail.`)) return;
  mutationBusy.value = true;
  actionError.value = '';
  actionSuccess.value = '';
  try {
    await api.post(`/api/admin/tenant-access/users/${selectedMembership.value.user_id}/permissions`, {
      permission_id: Number(selectedPermissionId.value),
      scope_type: 'tenant',
      ...assignmentPayload(),
    });
    changeReason.value = '';
    startsAt.value = '';
    endsAt.value = '';
    actionSuccess.value = 'Permission assignment saved and audited.';
    await refreshSelected();
  } catch {
    actionError.value = 'Permission assignment was rejected. Verify your permission, tenant scope and permission eligibility.';
  } finally {
    mutationBusy.value = false;
  }
}

async function revokeRole(roleId: number): Promise<void> {
  if (!selectedMembership.value || !canManageAssignments.value || mutationBusy.value) return;
  if (changeReason.value.trim().length < 3) {
    actionError.value = 'Provide a reason of at least 3 characters before revoking an assignment.';
    return;
  }
  const role = roleName(roleId);
  if (!confirmChange(`Confirm revoking the direct role “${role}” from ${selectedName()}? This will be recorded in the audit trail.`)) return;
  mutationBusy.value = true;
  actionError.value = '';
  actionSuccess.value = '';
  try {
    await api.delete(`/api/admin/tenant-access/users/${selectedMembership.value.user_id}/roles/${roleId}`, {
      params: { reason: changeReason.value.trim() },
    });
    changeReason.value = '';
    actionSuccess.value = 'Role assignment revoked and audited.';
    await refreshSelected();
  } catch {
    actionError.value = 'Role revocation was rejected. The assignment may have changed or your permission may be insufficient.';
  } finally {
    mutationBusy.value = false;
  }
}

async function revokePermission(permissionId: number): Promise<void> {
  if (!selectedMembership.value || !canManageAssignments.value || mutationBusy.value) return;
  if (changeReason.value.trim().length < 3) {
    actionError.value = 'Provide a reason of at least 3 characters before revoking an assignment.';
    return;
  }
  const permission = permissionName(permissionId);
  if (!confirmChange(`Confirm revoking the direct permission “${permission}” from ${selectedName()}? This will be recorded in the audit trail.`)) return;
  mutationBusy.value = true;
  actionError.value = '';
  actionSuccess.value = '';
  try {
    await api.delete(`/api/admin/tenant-access/users/${selectedMembership.value.user_id}/permissions/${permissionId}`, {
      params: { reason: changeReason.value.trim() },
    });
    changeReason.value = '';
    actionSuccess.value = 'Permission assignment revoked and audited.';
    await refreshSelected();
  } catch {
    actionError.value = 'Permission revocation was rejected. The assignment may have changed or your permission may be insufficient.';
  } finally {
    mutationBusy.value = false;
  }
}

async function changeMembershipStatus(action: 'suspend' | 'reactivate' | 'revoke'): Promise<void> {
  if (!selectedMembership.value || !canManageMemberships.value || mutationBusy.value) return;
  if (changeReason.value.trim().length < 3) {
    actionError.value = 'Provide a reason of at least 3 characters before changing membership status.';
    return;
  }
  const person = selectedName();
  const descriptions = {
    suspend: `Suspend ${person}’s membership in this tenant?`,
    reactivate: `Reactivate ${person}’s tenant membership?`,
    revoke: `Revoke ${person}’s tenant membership? This may remove their tenant access.`,
  };
  if (!confirmChange(`${descriptions[action]} This change will be recorded in the tenant audit trail.`)) return;
  mutationBusy.value = true;
  actionError.value = '';
  actionSuccess.value = '';
  try {
    await api.post(`/api/admin/tenant-access/memberships/${selectedMembership.value.user_id}/${action}`, {
      reason: changeReason.value.trim(),
    });
    changeReason.value = '';
    actionSuccess.value = 'Membership status updated and audited.';
    await refreshSelected();
  } catch {
    actionError.value = 'Membership status change was rejected. Check your permission, tenant scope and last-administrator safeguards.';
  } finally {
    mutationBusy.value = false;
  }
}

function selectSection(section: Section): void {
  if (activeSection.value === section || loading.value) return;
  closeMembership();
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

onMounted(() => {
  void load();
  void loadCatalogs();
});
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
        <span class="read-only-label">{{ activeSection === 'memberships' && canManageMemberships ? 'MEMBERSHIP CONTROLS ENABLED' : activeSection === 'memberships' && canManageAssignments ? 'ASSIGNMENT CONTROLS ENABLED' : 'PERMISSION-GATED' }}</span>
      </div>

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
          <thead><tr><th>{{ labels.user }}</th><th>{{ labels.email }}</th><th>ID</th><th>{{ labels.state }}</th><th>{{ labels.joined }}</th><th>Details</th></tr></thead>
          <tbody>
            <tr v-for="row in membershipRows" :key="row.user_id">
              <td>{{ personName(row) }}</td>
              <td>{{ row.email }}</td>
              <td>{{ row.user_id }}</td>
              <td>{{ row.status }}</td>
              <td>{{ displayDate(row.joined_at || row.created_at) }}</td>
              <td><button type="button" class="text-action" @click="openMembership(row)">Open membership</button></td>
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

    <Card v-if="selectedMembership" id="tenant-membership-detail">
      <div class="section-heading">
        <div>
          <h2>{{ membershipDetail ? selectedName() : 'Tenant membership detail' }}</h2>
          <p>Member #{{ selectedMembership.user_id }} · {{ selectedMembership.email }}</p>
        </div>
        <button type="button" class="text-action" @click="closeMembership">Close detail</button>
      </div>

      <p v-if="detailLoading" role="status">{{ labels.loading }}</p>
      <p v-else-if="detailError" role="alert" class="access-error">{{ detailError }}</p>

      <template v-else-if="membershipDetail">
        <dl class="membership-facts">
          <div><dt>Membership status</dt><dd>{{ membershipDetail.status }}</dd></div>
          <div><dt>Account status</dt><dd>{{ membershipDetail.account_is_active ? 'Active' : 'Disabled' }}</dd></div>
          <div><dt>Joined</dt><dd>{{ displayDate(membershipDetail.joined_at) }}</dd></div>
          <div><dt>Last updated</dt><dd>{{ displayDate(membershipDetail.updated_at) }}</dd></div>
          <div><dt>Tenant ID</dt><dd>{{ membershipDetail.tenant_id }}</dd></div>
          <div><dt>User ID</dt><dd>{{ membershipDetail.user_id }}</dd></div>
        </dl>

        <section v-if="canManageMemberships" class="workflow-section">
          <h3>Membership lifecycle</h3>
          <p class="section-note">Every status transition requires a reason, an explicit confirmation and server-side membership/last-administrator checks.</p>
          <div class="action-row">
            <button v-if="membershipDetail.status === 'active'" type="button" :disabled="mutationBusy" @click="changeMembershipStatus('suspend')">Suspend membership</button>
            <button v-if="membershipDetail.status === 'suspended'" type="button" :disabled="mutationBusy" @click="changeMembershipStatus('reactivate')">Reactivate membership</button>
            <button v-if="membershipDetail.status !== 'revoked'" type="button" class="danger-action" :disabled="mutationBusy" @click="changeMembershipStatus('revoke')">Revoke membership</button>
          </div>
        </section>

        <label v-if="canManageMemberships || canManageAssignments" class="reason-field action-reason">
          <span>Reason for the next change (required; at least 3 characters)</span>
          <textarea v-model="changeReason" rows="3" minlength="3" maxlength="2000" placeholder="Record the business justification…" />
        </label>

        <section v-if="canReadAssignments" class="workflow-section">
          <h3>Role and permission assignments</h3>
          <p v-if="!selectedIsActive()" class="section-note">Assignments are read-only while the tenant membership or account is inactive.</p>
          <p v-else-if="!assignments" class="section-note">Assignment details are unavailable. Check the assignment-read permission.</p>
          <template v-else>
            <h4>Effective roles</h4>
            <ul v-if="assignments.roles.length" class="assignment-list">
              <li v-for="(item, index) in assignments.roles" :key="`${item.source_type}-${item.role_id}-${index}`">
                <span><strong>{{ roleName(item.role_id ?? 0) }}</strong><small>{{ item.source_type }} assignment</small></span>
                <button v-if="item.source_type === 'user' && canManageAssignments && item.role_id" type="button" class="danger-action" :disabled="mutationBusy" @click="revokeRole(Number(item.role_id))">Revoke direct role</button>
              </li>
            </ul>
            <p v-else class="section-note">No effective roles were returned.</p>

            <h4>Effective permissions</h4>
            <ul v-if="assignments.permissions.length" class="assignment-list">
              <li v-for="(item, index) in assignments.permissions" :key="`${item.source_type}-${item.permission_id}-${index}`">
                <span><strong>{{ permissionName(item.permission_id ?? 0) }}</strong><small>{{ item.source_type }} permission</small></span>
                <button v-if="item.source_type === 'user' && canManageAssignments && item.permission_id" type="button" class="danger-action" :disabled="mutationBusy" @click="revokePermission(Number(item.permission_id))">Revoke direct permission</button>
              </li>
            </ul>
            <p v-else class="section-note">No effective permissions were returned.</p>

            <div v-if="canManageAssignments && selectedIsActive()" class="assignment-forms">
              <h4>Grant direct tenant access</h4>
              <p class="section-note">Only active tenant-scoped roles and permissions are selectable. Application/platform authority is not delegated here.</p>
              <label>
                <span>Tenant role</span>
                <select v-model="selectedRoleId">
                  <option value="">Select a role</option>
                  <option v-for="role in roleOptions" :key="role.id" :value="String(role.id)">{{ role.name_am || role.name_en }} · {{ role.slug }}</option>
                </select>
              </label>
              <button type="button" :disabled="mutationBusy || !selectedRoleId" @click="assignRole">Assign role</button>
              <label>
                <span>Tenant permission override</span>
                <select v-model="selectedPermissionId">
                  <option value="">Select a permission</option>
                  <option v-for="permission in permissionOptions" :key="permission.id" :value="String(permission.id)">{{ permission.name_am || permission.name_en }} · {{ permission.slug }}</option>
                </select>
              </label>
              <button type="button" :disabled="mutationBusy || !selectedPermissionId" @click="assignPermission">Grant permission</button>
              <div class="date-fields">
                <label><span>Starts at (optional)</span><input v-model="startsAt" type="datetime-local" /></label>
                <label><span>Ends at (optional)</span><input v-model="endsAt" type="datetime-local" /></label>
              </div>
            </div>
          </template>
        </section>

        <section v-if="canReadAudit" class="workflow-section">
          <h3>Member audit history</h3>
          <p class="section-note">Tenant-scoped events where this member is the actor or the affected subject.</p>
          <ul v-if="memberAudit.length" class="audit-list">
            <li v-for="event in memberAudit" :key="event.id">
              <div><strong>{{ event.event_type }}</strong><small>{{ displayDate(event.created_at) }} · Actor #{{ event.user_id ?? '—' }}</small></div>
              <p>{{ event.description || (event.event_data ? JSON.stringify(event.event_data) : '—') }}</p>
            </li>
          </ul>
          <p v-else class="section-note">No matching membership or access events were found.</p>
        </section>
      </template>

      <p v-if="actionError" role="alert" class="access-error">{{ actionError }}</p>
      <p v-if="actionSuccess" role="status" class="access-success">{{ actionSuccess }}</p>
    </Card>
  </main>
</template>

<style scoped>
.tenant-access-page { display: grid; gap: 1.25rem; min-width: 0; }
.access-tabs { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr)); gap: .6rem; }
.access-tabs button { display: grid; gap: .2rem; min-width: 0; min-height: 3.5rem; padding: .75rem 1rem; text-align: start; border: 1px solid var(--border-subtle); border-radius: var(--radius-md); background: var(--surface-raised); color: var(--text-primary); cursor: pointer; }
.access-tabs button[aria-current="page"] { border-color: var(--border-strong); background: var(--surface-secondary); }
.access-tabs small, .section-heading p, .section-note { color: var(--text-muted); }
.section-heading, .access-toolbar, .access-pagination { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
.section-heading h2 { margin: 0; }
.section-heading p { margin: .2rem 0 0; }
.read-only-label { border: 1px solid var(--border-subtle); border-radius: 999px; padding: .25rem .6rem; font-size: .72rem; letter-spacing: .04em; }
.section-note { margin: .65rem 0 1rem; }
.access-filters { display: flex; flex-wrap: wrap; align-items: end; gap: .75rem; margin: 1rem 0; }
.access-filters label, .assignment-forms label { display: grid; gap: .3rem; min-width: 10rem; }
.access-filters label span, .assignment-forms label span { font-size: .82rem; color: var(--text-muted); }
.access-search { flex: 1 1 18rem; }
.access-filters input, .access-filters select, .assignment-forms input, .assignment-forms select, .assignment-forms textarea { min-height: 2.5rem; padding: .45rem .65rem; border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); background: var(--surface-base); color: var(--text-primary); }
.access-filters button, .access-toolbar button, .access-pagination button, .action-row button, .assignment-forms > button, .assignment-list button, .text-action { min-height: 2.35rem; padding: .4rem .8rem; border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); background: var(--surface-raised); color: var(--text-primary); cursor: pointer; }
button:disabled { opacity: .55; cursor: not-allowed; }
.access-table-wrap { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; text-align: start; }
th, td { padding: .75rem .65rem; border-bottom: 1px solid var(--border-subtle); text-align: start; vertical-align: top; }
th { color: var(--text-muted); font-size: .8rem; font-weight: 600; }
td { overflow-wrap: anywhere; }
td code { font-size: .82rem; }
.text-action { color: var(--text-primary); }
.access-error { color: var(--status-danger, #b42318); }
.access-success { color: var(--status-success, #18794e); }
.access-empty { padding: 1.5rem 0; color: var(--text-muted); }
.access-pagination { margin-top: 1rem; color: var(--text-muted); font-size: .85rem; }
.access-pagination div, .action-row { display: flex; flex-wrap: wrap; gap: .5rem; }
.membership-facts { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr)); gap: .75rem; margin: 1rem 0; }
.membership-facts div { padding: .75rem; border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); }
.membership-facts dt { color: var(--text-muted); font-size: .8rem; }
.membership-facts dd { margin: .25rem 0 0; overflow-wrap: anywhere; }
.workflow-section { margin-top: 1.5rem; padding-top: 1rem; border-top: 1px solid var(--border-subtle); }
.workflow-section h3 { margin: 0 0 .4rem; }
.workflow-section h4 { margin: 1rem 0 .5rem; }
.assignment-list, .audit-list { display: grid; gap: .5rem; padding: 0; margin: .5rem 0 1rem; list-style: none; }
.assignment-list li, .audit-list li { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: .7rem; border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); }
.assignment-list li span, .audit-list li div { display: grid; gap: .2rem; min-width: 0; }
.assignment-list small, .audit-list small { color: var(--text-muted); }
.assignment-list strong, .audit-list strong { overflow-wrap: anywhere; }
.assignment-forms { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: end; gap: .75rem; margin-top: 1rem; }
.assignment-forms h4, .assignment-forms p, .date-fields { grid-column: 1 / -1; }
.action-reason { display: grid; gap: .35rem; margin-top: 1rem; }
.action-reason span { font-size: .82rem; color: var(--text-muted); }
.action-reason textarea { width: 100%; min-height: 5rem; padding: .45rem .65rem; border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); background: var(--surface-base); color: var(--text-primary); resize: vertical; }
.assignment-forms .reason-field textarea { width: 100%; resize: vertical; }
.date-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .75rem; }
.danger-action { border-color: var(--status-danger, #b42318) !important; color: var(--status-danger, #b42318) !important; }
.audit-list li { display: block; }
.audit-list p { margin: .5rem 0 0; overflow-wrap: anywhere; color: var(--text-muted); }
@media (max-width: 640px) {
  .section-heading, .access-toolbar, .access-pagination { align-items: flex-start; flex-direction: column; }
  .access-filters, .assignment-forms, .date-fields { align-items: stretch; grid-template-columns: 1fr; flex-direction: column; }
  .access-filters label, .access-filters button { width: 100%; }
  .assignment-forms h4, .assignment-forms p, .date-fields { grid-column: 1; }
  .assignment-list li { align-items: flex-start; flex-direction: column; }
}
</style>
