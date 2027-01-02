<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { api } from '@/core/api/client';
import { useLocaleStore } from '@/stores/locale';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/patterns/PageHeader';
import Card from '@/components/patterns/Card';

interface Page<T> {
  readonly data: T[];
  readonly current_page: number;
  readonly last_page: number;
  readonly total: number;
}
interface MembershipRow {
  readonly id: number;
  readonly first_name_am: string | null;
  readonly first_name_en: string | null;
  readonly father_name_am: string | null;
  readonly father_name_en: string | null;
  readonly grandfather_name_am: string | null;
  readonly grandfather_name_en: string | null;
  readonly username: string | null;
  readonly email: string;
  readonly membership_status: 'active' | 'suspended' | 'revoked';
}
interface RoleRow {
  readonly id: number;
  readonly slug: string;
  readonly name_am: string | null;
  readonly name_en: string;
  readonly description_am?: string | null;
  readonly description_en?: string | null;
}
interface PermissionRow {
  readonly id: number;
  readonly slug: string;
  readonly name_am: string | null;
  readonly name_en: string;
  readonly category: string | null;
}
interface RoleDetail extends RoleRow {
  readonly permissions: PermissionRow[];
}
interface EffectiveAccess {
  readonly user: { readonly id: number; readonly name: string; readonly email: string };
  readonly membership_status: string;
  readonly role_assignments: Array<{ readonly source_type: string; readonly assignment_id?: number; readonly role: RoleRow }>;
  readonly effective_permissions: Array<PermissionRow & { readonly sources: Array<{ readonly source_type: string; readonly assignment_id?: number; readonly role_id?: number }> }>;
  readonly groups: Array<{ readonly id: number; readonly slug: string }>;
  readonly evaluated_at: string;
  readonly scope: { readonly type: 'tenant'; readonly tenant_id: number };
}

const locale = useLocaleStore();
const auth = useAuthStore();
const canManageAssignments = computed(() => auth.hasPermission('platform.access.assignments.manage'));
const canManageOverrides = computed(() => auth.hasPermission('platform.access.overrides.manage'));
const isAmharic = computed(() => locale.locale === 'am');
const label = (am: string, en: string) => isAmharic.value ? am : en;

const memberships = ref<MembershipRow[]>([]);
const roles = ref<RoleRow[]>([]);
const permissions = ref<PermissionRow[]>([]);
const selectedMemberId = ref<number | null>(null);
const selectedRoleId = ref<number | null>(null);
const effectiveAccess = ref<EffectiveAccess | null>(null);
const roleDetail = ref<RoleDetail | null>(null);
const selectedPermissionIds = ref<number[]>([]);
const membershipReason = ref('');
const assignmentReason = ref('');
const roleReason = ref('');
const roleNameEn = ref('');
const roleNameAm = ref('');
const roleSlug = ref('');
const roleDescriptionEn = ref('');
const roleDescriptionAm = ref('');
const roleMetadataReason = ref('');
const selectedRoleToAssign = ref<number | null>(null);
const selectedPermissionToAssign = ref<number | null>(null);
const membershipFilter = ref<'all' | 'active' | 'suspended' | 'revoked'>('all');
const membershipSearch = ref('');
const membershipPage = ref(1);
const membershipLastPage = ref(1);
const membershipTotal = ref(0);
const loading = ref(false);
const saving = ref(false);
const error = ref('');
const notice = ref('');

const selectedMember = computed(() => memberships.value.find((row) => row.id === selectedMemberId.value) ?? null);
const memberName = (row: MembershipRow) => {
  const am = [row.first_name_am, row.father_name_am, row.grandfather_name_am].filter(Boolean).join(' ');
  const en = [row.first_name_en, row.father_name_en, row.grandfather_name_en].filter(Boolean).join(' ');
  return am || en || row.username || row.email;
};

async function loadAllPages<T>(endpoint: string): Promise<T[]> {
  const first = await api.get<Page<T>>(endpoint, { params: { page: 1 } });
  const rows = [...first.data];
  for (let page = 2; page <= first.last_page; page += 1) {
    const next = await api.get<Page<T>>(endpoint, { params: { page } });
    rows.push(...next.data);
  }
  return rows;
}

async function loadDirectories(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const [memberPage, roleRowsResult, permissionRowsResult] = await Promise.all([
      api.get<Page<MembershipRow>>('/api/admin/tenant-access/memberships', {
        params: {
          status: membershipFilter.value,
          search: membershipSearch.value.trim() || undefined,
          page: membershipPage.value,
        },
      }),
      loadAllPages<RoleRow>('/api/admin/tenant-access/roles'),
      loadAllPages<PermissionRow>('/api/admin/tenant-access/permissions'),
    ]);
    memberships.value = memberPage.data;
    membershipPage.value = memberPage.current_page;
    membershipLastPage.value = memberPage.last_page;
    membershipTotal.value = memberPage.total;
    roles.value = roleRowsResult;
    permissions.value = permissionRowsResult;
    if (selectedMemberId.value !== null && !memberships.value.some((row) => row.id === selectedMemberId.value)) {
      selectedMemberId.value = null;
      effectiveAccess.value = null;
    }
  } catch {
    error.value = label('የቴናንት መዳረሻ መረጃ መጫን አልተቻለም። ፈቃድና የAPI ግንኙነት ያረጋግጡ።', 'Unable to load tenant access data. Check your permission and API connection.');
  } finally {
    loading.value = false;
  }
}

async function inspectMember(id: number): Promise<void> {
  selectedMemberId.value = id;
  effectiveAccess.value = null;
  error.value = '';
  try {
    effectiveAccess.value = await api.get<EffectiveAccess>(`/api/admin/tenant-access/users/${id}/effective-access`);
  } catch {
    error.value = label('የውጤታማ ፈቃድ መረጃን ማየት አልተቻለም።', 'Could not inspect effective access for this membership.');
  }
}

async function transitionMembership(action: 'suspend' | 'reactivate' | 'revoke'): Promise<void> {
  if (!selectedMemberId.value || membershipReason.value.trim().length < 3 || saving.value) return;
  saving.value = true;
  error.value = '';
  notice.value = '';
  try {
    await api.post(`/api/admin/tenant-access/users/${selectedMemberId.value}/membership/${action}`, {
      reason: membershipReason.value.trim(),
    });
    notice.value = label('የአባልነት ሁኔታ ተዘምኗል።', 'Membership status updated.');
    membershipReason.value = '';
    await loadDirectories();
    if (selectedMemberId.value !== null) await inspectMember(selectedMemberId.value);
  } catch {
    error.value = label('የአባልነት ሁኔታን ማዘመን አልተቻለም። የሕጋዊ ሽግግርና ፈቃድ ያረጋግጡ።', 'Membership transition failed. Check the lifecycle state and your permission.');
  } finally {
    saving.value = false;
  }
}

async function assignRole(): Promise<void> {
  if (!selectedMemberId.value || !selectedRoleToAssign.value || assignmentReason.value.trim().length < 3 || saving.value) return;
  saving.value = true;
  try {
    await api.post(`/api/admin/tenant-access/users/${selectedMemberId.value}/roles`, {
      role_id: selectedRoleToAssign.value,
      reason: assignmentReason.value.trim(),
    });
    assignmentReason.value = '';
    notice.value = label('ሚናው ተመድቧል።', 'Role assigned.');
    await inspectMember(selectedMemberId.value);
  } catch {
    error.value = label('ሚናውን መመደብ አልተቻለም።', 'Role assignment failed.');
  } finally {
    saving.value = false;
  }
}

async function assignPermission(): Promise<void> {
  if (!selectedMemberId.value || !selectedPermissionToAssign.value || assignmentReason.value.trim().length < 3 || saving.value) return;
  saving.value = true;
  try {
    await api.post(`/api/admin/tenant-access/users/${selectedMemberId.value}/permissions`, {
      permission_id: selectedPermissionToAssign.value,
      scope_type: 'tenant',
      reason: assignmentReason.value.trim(),
    });
    assignmentReason.value = '';
    notice.value = label('ቀጥተኛ ፈቃዱ ተመድቧል።', 'Direct permission assigned.');
    await inspectMember(selectedMemberId.value);
  } catch {
    error.value = label('ቀጥተኛ ፈቃዱን መመደብ አልተቻለም።', 'Direct permission assignment failed.');
  } finally {
    saving.value = false;
  }
}

async function loadRoleDetail(roleId: number): Promise<void> {
  selectedRoleId.value = roleId;
  roleDetail.value = null;
  try {
    roleDetail.value = await api.get<RoleDetail>(`/api/admin/tenant-access/roles/${roleId}`);
    roleNameEn.value = roleDetail.value.name_en;
    roleNameAm.value = roleDetail.value.name_am || '';
    roleSlug.value = roleDetail.value.slug;
    roleDescriptionEn.value = roleDetail.value.description_en || '';
    roleDescriptionAm.value = roleDetail.value.description_am || '';
    selectedPermissionIds.value = roleDetail.value.permissions.map((permission) => permission.id);
  } catch {
    error.value = label('የሚናውን ፈቃዶች መጫን አልተቻለም።', 'Could not load role permissions.');
  }
}

async function saveRolePermissions(): Promise<void> {
  if (!selectedRoleId.value || roleReason.value.trim().length < 3 || saving.value) return;
  saving.value = true;
  try {
    roleDetail.value = await api.put<RoleDetail>(`/api/admin/tenant-access/roles/${selectedRoleId.value}/permissions`, {
      permission_ids: selectedPermissionIds.value,
      reason: roleReason.value.trim(),
    });
    selectedPermissionIds.value = roleDetail.value.permissions.map((permission) => permission.id);
    roleReason.value = '';
    notice.value = label('የሚና ፈቃዶች ተዘምነዋል።', 'Role permissions updated.');
    if (selectedMemberId.value !== null) await inspectMember(selectedMemberId.value);
  } catch {
    error.value = label('የሚና ፈቃዶችን ማዘመን አልተቻለም።', 'Role permission update failed.');
  } finally {
    saving.value = false;
  }
}

function startNewRole(): void {
  selectedRoleId.value = null;
  roleDetail.value = null;
  roleNameEn.value = '';
  roleNameAm.value = '';
  roleSlug.value = '';
  roleDescriptionEn.value = '';
  roleDescriptionAm.value = '';
  roleMetadataReason.value = '';
  selectedPermissionIds.value = [];
}

async function saveRoleMetadata(): Promise<void> {
  if (!roleNameEn.value.trim() || !roleSlug.value.trim() || roleMetadataReason.value.trim().length < 3 || saving.value) return;
  saving.value = true;
  error.value = '';
  try {
    const payload = {
      name_en: roleNameEn.value.trim(),
      name_am: roleNameAm.value.trim() || null,
      slug: roleSlug.value.trim(),
      description_en: roleDescriptionEn.value.trim() || null,
      description_am: roleDescriptionAm.value.trim() || null,
      reason: roleMetadataReason.value.trim(),
    };
    if (selectedRoleId.value === null) {
      const created = await api.post<RoleDetail>('/api/admin/tenant-access/roles', payload);
      notice.value = label('አዲስ ሚና ተፈጥሯል።', 'Tenant role created.');
      roleMetadataReason.value = '';
      await loadDirectories();
      await loadRoleDetail(created.id);
    } else {
      const updated = await api.patch<RoleDetail>(`/api/admin/tenant-access/roles/${selectedRoleId.value}`, {
        name_en: payload.name_en,
        name_am: payload.name_am,
        description_en: payload.description_en,
        description_am: payload.description_am,
        reason: payload.reason,
      });
      roleDetail.value = updated;
      roleMetadataReason.value = '';
      notice.value = label('የሚና መረጃ ተዘምኗል።', 'Role metadata updated.');
      await loadDirectories();
    }
  } catch {
    error.value = label('የሚና መረጃን ማስቀመጥ አልተቻለም።', 'Could not save role metadata.');
  } finally {
    saving.value = false;
  }
}

async function revokeRoleAssignment(assignmentId: number): Promise<void> {
  if (!selectedMemberId.value || assignmentReason.value.trim().length < 3 || saving.value) return;
  saving.value = true;
  error.value = '';
  try {
    await api.delete(`/api/admin/tenant-access/users/${selectedMemberId.value}/role-assignments/${assignmentId}`, {
      data: { reason: assignmentReason.value.trim() },
    });
    assignmentReason.value = '';
    notice.value = label('ቀጥተኛ የሚና ፈቃድ ተሰርዟል።', 'Direct role assignment revoked.');
    await inspectMember(selectedMemberId.value);
  } catch {
    error.value = label('ቀጥተኛ የሚና ፈቃድን መሰረዝ አልተቻለም።', 'Could not revoke the direct role assignment.');
  } finally {
    saving.value = false;
  }
}

async function revokePermissionAssignment(assignmentId: number): Promise<void> {
  if (!selectedMemberId.value || assignmentReason.value.trim().length < 3 || saving.value) return;
  saving.value = true;
  error.value = '';
  try {
    await api.delete(`/api/admin/tenant-access/users/${selectedMemberId.value}/permission-assignments/${assignmentId}`, {
      data: { reason: assignmentReason.value.trim() },
    });
    assignmentReason.value = '';
    notice.value = label('ቀጥተኛ ፈቃድ ተሰርዟል።', 'Direct permission assignment revoked.');
    await inspectMember(selectedMemberId.value);
  } catch {
    error.value = label('ቀጥተኛ ፈቃድን መሰረዝ አልተቻለም።', 'Could not revoke the direct permission assignment.');
  } finally {
    saving.value = false;
  }
}

onMounted(() => { void loadDirectories(); });
</script>

<template>
  <main class="tenant-access-page" :aria-busy="loading || saving">
    <PageHeader
      :title="label('የቴናንት አባልነትና ፈቃድ አስተዳደር', 'Tenant Membership & Access Administration')"
      :description="label('የአባልነት ሕይወት ዑደት፣ የተገደቡ ሚናዎችና ውጤታማ ፈቃዶችን በአንድ ቦታ ያስተዳድሩ።', 'Manage tenant membership lifecycle, scoped role assignments and explainable effective access.')"
    />

    <p v-if="error" class="feedback feedback--error" role="alert">{{ error }}</p>
    <p v-if="notice" class="feedback feedback--notice" role="status">{{ notice }}</p>

    <section class="access-grid">
      <Card>
        <div class="section-heading">
          <h2>{{ label('የቴናንት አባላት', 'Tenant memberships') }}</h2>
          <button type="button" :disabled="loading" @click="loadDirectories">{{ label('አድስ', 'Refresh') }}</button>
        </div>
        <form class="membership-filters" @submit.prevent="membershipPage = 1; loadDirectories()">
          <label class="field">
            <span>{{ label('በስም ወይም ኢሜይል ፈልግ', 'Search name or email') }}</span>
            <input v-model="membershipSearch" type="search" autocomplete="off" />
          </label>
          <label class="field">
            <span>{{ label('የአባልነት ሁኔታ', 'Membership status') }}</span>
            <select v-model="membershipFilter" @change="membershipPage = 1; loadDirectories()">
              <option value="all">{{ label('ሁሉም', 'All') }}</option>
              <option value="active">{{ label('ንቁ', 'Active') }}</option>
              <option value="suspended">{{ label('የታገደ', 'Suspended') }}</option>
              <option value="revoked">{{ label('የተሰረዘ', 'Revoked') }}</option>
            </select>
          </label>
          <button type="submit" :disabled="loading">{{ label('ፈልግ', 'Search') }}</button>
        </form>
        <div class="member-list" role="list">
          <button
            v-for="member in memberships"
            :key="member.id"
            type="button"
            class="member-row"
            :aria-pressed="selectedMemberId === member.id"
            @click="inspectMember(member.id)"
          >
            <span><strong>{{ memberName(member) }}</strong><small>{{ member.email }}</small></span>
            <span class="status" :data-status="member.membership_status">{{ member.membership_status }}</span>
          </button>
          <p v-if="!loading && memberships.length === 0" class="empty">{{ label('አባል አልተገኘም።', 'No memberships found.') }}</p>
        </div>
        <div class="membership-pagination">
          <span>{{ membershipTotal.toLocaleString() }} · {{ membershipPage }} / {{ membershipLastPage }}</span>
          <div>
            <button type="button" :disabled="loading || membershipPage <= 1" @click="membershipPage -= 1; loadDirectories()">{{ label('ቀዳሚ', 'Previous') }}</button>
            <button type="button" :disabled="loading || membershipPage >= membershipLastPage" @click="membershipPage += 1; loadDirectories()">{{ label('ቀጣይ', 'Next') }}</button>
          </div>
        </div>
      </Card>

      <Card>
        <h2>{{ label('ውጤታማ መዳረሻ', 'Effective access inspection') }}</h2>
        <p v-if="!selectedMember" class="empty">{{ label('የአባልነት መዝገብ ይምረጡ።', 'Select a membership to inspect its access.') }}</p>
        <template v-else-if="effectiveAccess">
          <p class="member-summary"><strong>{{ effectiveAccess.user.name }}</strong><span>{{ effectiveAccess.membership_status }}</span></p>
          <p class="scope-note">{{ label('የቴናንት ወሰን', 'Tenant scope') }} · {{ effectiveAccess.scope.tenant_id }} · {{ effectiveAccess.evaluated_at }}</p>
          <h3>{{ label('የተመደቡ ሚናዎች', 'Assigned roles') }}</h3>
          <ul><li v-for="(assignment, index) in effectiveAccess.role_assignments" :key="index">
            {{ assignment.role.name_am || assignment.role.name_en }} <small>({{ assignment.source_type }})</small>
            <button v-if="canManageOverrides && assignment.source_type === 'user' && assignment.assignment_id" type="button" :disabled="saving || assignmentReason.trim().length < 3" @click="revokeRoleAssignment(assignment.assignment_id)">{{ label('ቀጥተኛ ሚና ሰርዝ', 'Revoke direct role') }}</button>
          </li></ul>
          <h3>{{ label('ውጤታማ ፈቃዶች', 'Effective permissions') }}</h3>
          <ul><li v-for="permission in effectiveAccess.effective_permissions" :key="permission.id">
            <strong>{{ permission.slug }}</strong>
            <small>· {{ permission.sources.map((source) => source.source_type).join(', ') }}</small>
            <span v-for="source in permission.sources" :key="permission.id + '-' + source.source_type + '-' + (source.assignment_id || source.role_id || 0)">
              <button v-if="canManageOverrides && source.source_type === 'user' && source.assignment_id" type="button" :disabled="saving || assignmentReason.trim().length < 3" @click="revokePermissionAssignment(source.assignment_id)">{{ label('ቀጥተኛ ፈቃድ ሰርዝ', 'Revoke direct permission') }}</button>
            </span>
          </li></ul>
          <p v-if="effectiveAccess.effective_permissions.length === 0" class="empty">{{ label('ይህ አባልነት በአሁኑ ጊዜ ውጤታማ ፈቃድ የለውም።', 'This membership currently has no effective tenant permissions.') }}</p>
        </template>
      </Card>
    </section>

    <section class="access-grid">
      <Card v-if="canManageAssignments">
        <h2>{{ label('የአባልነት ሕይወት ዑደት', 'Membership lifecycle') }}</h2>
        <p>{{ label('እያንዳንዱ ለውጥ ምክንያትና የደህንነት ኦዲት ይፈልጋል። የተሰረዘ አባልነት እንደገና አይነቃም።', 'Each transition requires a reason and a durable security audit. Revoked memberships cannot be reactivated.') }}</p>
        <label class="field"><span>{{ label('ምክንያት', 'Reason') }}</span><textarea v-model="membershipReason" rows="2" minlength="3" maxlength="2000" /></label>
        <div class="actions">
          <button type="button" :disabled="saving || !selectedMember || selectedMember.membership_status !== 'active' || membershipReason.trim().length < 3" @click="transitionMembership('suspend')">{{ label('አግድ', 'Suspend') }}</button>
          <button type="button" :disabled="saving || !selectedMember || selectedMember.membership_status !== 'suspended' || membershipReason.trim().length < 3" @click="transitionMembership('reactivate')">{{ label('እንደገና አንቃ', 'Reactivate') }}</button>
          <button type="button" class="danger" :disabled="saving || !selectedMember || selectedMember.membership_status === 'revoked' || membershipReason.trim().length < 3" @click="transitionMembership('revoke')">{{ label('ሰርዝ', 'Revoke') }}</button>
        </div>
      </Card>

      <Card v-if="canManageOverrides">
        <h2>{{ label('ለአባል ሚናና ፈቃድ መመደብ', 'Assign a role or direct permission') }}</h2>
        <label class="field"><span>{{ label('ሚና', 'Role') }}</span>
          <select v-model.number="selectedRoleToAssign"><option :value="null">{{ label('ሚና ይምረጡ', 'Select role') }}</option><option v-for="role in roles" :key="role.id" :value="role.id">{{ role.name_am || role.name_en }}</option></select>
        </label>
        <label class="field"><span>{{ label('ቀጥተኛ ፈቃድ', 'Direct permission') }}</span>
          <select v-model.number="selectedPermissionToAssign"><option :value="null">{{ label('ፈቃድ ይምረጡ', 'Select permission') }}</option><option v-for="permission in permissions" :key="permission.id" :value="permission.id">{{ permission.slug }}</option></select>
        </label>
        <label class="field"><span>{{ label('ምክንያት', 'Reason') }}</span><textarea v-model="assignmentReason" rows="2" minlength="3" maxlength="2000" /></label>
        <div class="actions">
          <button type="button" :disabled="saving || !selectedMember || selectedMember.membership_status !== 'active' || !selectedRoleToAssign || assignmentReason.trim().length < 3" @click="assignRole">{{ label('ሚና መድብ', 'Assign role') }}</button>
          <button type="button" :disabled="saving || !selectedMember || selectedMember.membership_status !== 'active' || !selectedPermissionToAssign || assignmentReason.trim().length < 3" @click="assignPermission">{{ label('ፈቃድ መድብ', 'Assign permission') }}</button>
        </div>
      </Card>
    </section>

    <Card v-if="canManageAssignments">
      <div class="section-heading">
        <h2>{{ label('የሚና አስተዳደር', 'Role administration') }}</h2>
        <button type="button" :disabled="saving" @click="startNewRole">{{ label('አዲስ ሚና', 'New role') }}</button>
      </div>
      <label class="field"><span>{{ label('የሚና መረጃ ይምረጡ', 'Select role metadata to edit') }}</span>
        <select :value="selectedRoleId ?? ''" @change="($event.target as HTMLSelectElement).value ? loadRoleDetail(Number(($event.target as HTMLSelectElement).value)) : startNewRole()"><option value="">{{ label('አዲስ ሚና ይፍጠሩ', 'Create a new role') }}</option><option v-for="role in roles" :key="role.id" :value="role.id">{{ role.name_am || role.name_en }}</option></select>
      </label>
      <div class="role-metadata-grid">
        <label class="field"><span>{{ label('የሚና ስም (English)', 'Role name (English)') }}</span><input v-model="roleNameEn" maxlength="150" /></label>
        <label class="field"><span>{{ label('የሚና ስም (Amharic)', 'Role name (Amharic)') }}</span><input v-model="roleNameAm" maxlength="150" /></label>
        <label class="field"><span>{{ label('የሚና መለያ', 'Role slug') }}</span><input v-model="roleSlug" maxlength="100" :disabled="selectedRoleId !== null" /></label>
        <label class="field"><span>{{ label('መግለጫ (English)', 'Description (English)') }}</span><textarea v-model="roleDescriptionEn" rows="2" maxlength="2000" /></label>
        <label class="field"><span>{{ label('መግለጫ (Amharic)', 'Description (Amharic)') }}</span><textarea v-model="roleDescriptionAm" rows="2" maxlength="2000" /></label>
        <label class="field"><span>{{ label('የለውጥ ምክንያት', 'Metadata change reason') }}</span><textarea v-model="roleMetadataReason" rows="2" minlength="3" maxlength="2000" /></label>
      </div>
      <button type="button" :disabled="saving || !roleNameEn.trim() || !roleSlug.trim() || roleMetadataReason.trim().length < 3" @click="saveRoleMetadata">{{ selectedRoleId === null ? label('ሚና ፍጠር', 'Create role') : label('የሚና መረጃ አዘምን', 'Update role metadata') }}</button>
      <h3>{{ label('የሚና ፈቃዶች', 'Role permissions') }}</h3>
      <template v-if="roleDetail">
        <p>{{ roleDetail.slug }}</p>
        <div class="permission-grid">
          <label v-for="permission in permissions" :key="permission.id" class="permission-option">
            <input v-model="selectedPermissionIds" type="checkbox" :value="permission.id" />
            <span><strong>{{ permission.slug }}</strong><small>{{ permission.name_am || permission.name_en }}</small></span>
          </label>
        </div>
        <label class="field"><span>{{ label('የለውጥ ምክንያት', 'Change reason') }}</span><textarea v-model="roleReason" rows="2" minlength="3" maxlength="2000" /></label>
        <button type="button" :disabled="saving || roleReason.trim().length < 3" @click="saveRolePermissions">{{ label('የሚና ፈቃዶችን አስቀምጥ', 'Save role permissions') }}</button>
      </template>
    </Card>
  </main>
</template>

<style scoped>
.tenant-access-page { display: grid; gap: 1rem; min-width: 0; }
.access-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; align-items: start; }
.section-heading, .member-summary, .actions { display: flex; align-items: center; justify-content: space-between; gap: .6rem; }
.section-heading h2, .tenant-access-page h2 { margin: 0 0 .75rem; font-size: 1.05rem; color: var(--arna-color-text-primary); }
.field { display: grid; gap: .35rem; margin: .7rem 0; color: var(--arna-color-text-secondary); font-size: .88rem; }
.field input, .field select, .field textarea { width: 100%; min-width: 0; min-height: 44px; padding: .55rem .7rem; border: 1px solid var(--arna-color-border-default); border-radius: .5rem; background: var(--arna-color-surface-raised); color: var(--arna-color-text-primary); }
.member-list { display: grid; max-height: 28rem; overflow: auto; }
.membership-filters { display: flex; flex-wrap: wrap; align-items: end; gap: .5rem; }
.membership-filters .field { flex: 1 1 11rem; margin: .35rem 0; }
.membership-filters button, .membership-pagination button { min-height: 42px; padding: .4rem .7rem; border: 1px solid var(--arna-color-border-default); border-radius: .45rem; background: var(--arna-color-surface-raised); color: var(--arna-color-text-primary); }
.membership-pagination { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .5rem; margin-top: .7rem; color: var(--arna-color-text-secondary); font-size: .8rem; }
.membership-pagination > div { display: flex; gap: .4rem; }
.member-row { display: flex; justify-content: space-between; align-items: center; gap: .7rem; padding: .7rem .5rem; border: 0; border-bottom: 1px solid var(--arna-color-border-subtle); background: transparent; color: var(--arna-color-text-primary); text-align: start; cursor: pointer; }
.member-row[aria-pressed="true"] { background: var(--arna-color-surface-info); }
.member-row span:first-child { display: grid; min-width: 0; gap: .15rem; overflow-wrap: anywhere; }
.member-row small, .permission-option small, .scope-note { color: var(--arna-color-text-secondary); }
.status { padding: .2rem .4rem; border-radius: .35rem; background: var(--arna-color-surface-subtle); font-size: .75rem; white-space: nowrap; }
.status[data-status="active"] { color: var(--arna-color-text-success); }
.status[data-status="revoked"] { color: var(--arna-color-text-danger); }
.member-summary span { font-size: .8rem; color: var(--arna-color-text-secondary); }
.scope-note { font-size: .78rem; overflow-wrap: anywhere; }
.tenant-access-page h3 { margin: .8rem 0 .3rem; font-size: .9rem; }
.tenant-access-page ul { margin: .35rem 0; padding-inline-start: 1.25rem; }
.tenant-access-page li { margin: .25rem 0; overflow-wrap: anywhere; }
.actions { flex-wrap: wrap; justify-content: flex-start; }
.actions button, .section-heading button, .tenant-access-page > :deep(button) { min-height: 44px; padding: .45rem .8rem; border: 1px solid var(--arna-color-border-default); border-radius: .5rem; background: var(--arna-color-surface-raised); color: var(--arna-color-text-primary); cursor: pointer; }
.actions button:disabled { opacity: .5; cursor: not-allowed; }
.actions .danger { border-color: var(--arna-color-border-danger); color: var(--arna-color-text-danger); }
.role-metadata-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr)); gap: .5rem; }
.permission-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr)); gap: .4rem; max-height: 22rem; overflow: auto; padding: .5rem 0; }
.permission-option { display: flex; gap: .55rem; align-items: start; padding: .5rem; border: 1px solid var(--arna-color-border-subtle); border-radius: .4rem; }
.permission-option input { margin-top: .25rem; }
.permission-option span { display: grid; gap: .15rem; overflow-wrap: anywhere; }
.permission-option strong { font-size: .8rem; }
.permission-option small { font-size: .75rem; }
.empty { color: var(--arna-color-text-secondary); padding: .8rem 0; }
.feedback { padding: .65rem .8rem; border-radius: .45rem; }
.feedback--error { color: var(--arna-color-text-danger); background: var(--arna-color-surface-danger); }
.feedback--notice { color: var(--arna-color-text-success); background: var(--arna-color-surface-success); }
@media (max-width: 760px) { .access-grid { grid-template-columns: minmax(0, 1fr); } }
</style>
