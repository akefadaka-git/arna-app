<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useAuthStore } from '@/stores/auth';
import { useLocaleStore } from '@/stores/locale';
import {
  PROJECT_PERMISSION_OPTIONS, activateDepartment, addProjectMember, assignDepartmentRole, assignExecutiveScope, endProjectMember, getProject,
  createDepartment, createProject, listDepartmentCatalogue, listDepartments, listEmployeeAssignments, listProjects,
  transferEmployee, type DepartmentCatalogueEntry, type OrganizationDepartment, type OrganizationEmployeeAssignment, type OrganizationProject,
} from './api';

const auth = useAuthStore();
const locale = useLocaleStore();
const isAm = computed(() => locale.locale === 'am');
const loading = ref(false);
const saving = ref(false);
const error = ref('');
const notice = ref('');
const catalogue = ref<readonly DepartmentCatalogueEntry[]>([]);
const departments = ref<readonly OrganizationDepartment[]>([]);
const projects = ref<readonly OrganizationProject[]>([]);
const employeeAssignments = ref<readonly OrganizationEmployeeAssignment[]>([]);
const projectDetail = ref<OrganizationProject | null>(null);
const teamEndReason = ref('');
const hasExecutiveProfile = computed(() => auth.hasRole('ceo') || auth.hasRole('coo'));
const canAssignExecutiveScope = computed(() => auth.hasPermission('organization.assignment.manage'));
const canCreateDepartment = computed(() => auth.hasPermission('organization.department.create') || hasExecutiveProfile.value);
const canActivateDepartment = computed(() => auth.hasPermission('organization.department.activate') || hasExecutiveProfile.value);
const canAssignLeadership = computed(() => auth.hasPermission('organization.department.leadership.manage') || hasExecutiveProfile.value);
const canTransfer = computed(() => auth.hasPermission('organization.employee.transfer') || hasExecutiveProfile.value);
const canCreateProject = computed(() => auth.hasPermission('organization.project.create') || hasExecutiveProfile.value);
const canAssignProjectTeam = computed(() => auth.hasPermission('organization.project.member.assign') || hasExecutiveProfile.value);

const executiveDraft = ref({ person_id: '', executive_role: 'coo' as 'ceo' | 'coo', organization_unit_id: '', starts_on: new Date().toISOString().slice(0, 10), ends_on: '', reason: '' });
const departmentDraft = ref({ catalogue_code: '01', parent_id: '', legal_entity_id: '', reason: '' });
const activationDraft = ref({ department_id: '', legal_entity_id: '', evidence_reference: '', reason: '' });
const leadershipDraft = ref({ department_id: '', person_id: '', assignment_type: 'department_head' as 'department_head' | 'department_coordinator', starts_on: new Date().toISOString().slice(0, 10), ends_on: '', reason: '' });
const transferDraft = ref({ source_assignment_id: '', destination_department_id: '', effective_on: new Date().toISOString().slice(0, 10), reason: '' });
const projectDraft = ref({ owning_department_id: '', code: '', title: '', purpose: '', manager_person_id: '', coordinator_person_id: '', starts_on: new Date().toISOString().slice(0, 10), ends_on: '', budget_amount: '', currency_code: 'ETB', reason: '' });
const teamDraft = ref({ project_id: '', person_id: '', member_role: 'member' as 'coordinator' | 'member' | 'observer', permission_slugs: ['project.view'] as string[], starts_on: new Date().toISOString().slice(0, 10), ends_on: '', reason: '' });

const departmentOptions = computed(() => departments.value.filter((item) => item.status === 'active'));

function label(am: string, en: string): string { return isAm.value ? am : en; }
function parseOptionalNumber(value: string): number | null { return value.trim() ? Number(value) : null; }

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const [catalogueResult, departmentResult, assignmentResult, projectResult] = await Promise.all([
      listDepartmentCatalogue(), listDepartments(), listEmployeeAssignments(), listProjects(),
    ]);
    catalogue.value = catalogueResult;
    departments.value = departmentResult;
    employeeAssignments.value = assignmentResult;
    projects.value = projectResult;
  } catch {
    error.value = label('የድርጅት መረጃዎችን መጫን አልተቻለም። ፈቃድና የቴናንት ግንኙነት ያረጋግጡ።', 'Could not load Organization Management data. Check tenant access and permissions.');
  } finally {
    loading.value = false;
  }
}

async function run(action: () => Promise<unknown>, successMessage: string): Promise<void> {
  saving.value = true; error.value = ''; notice.value = '';
  try { await action(); notice.value = successMessage; await load(); }
  catch { error.value = label('ለውጡን ማስቀመጥ አልተቻለም። የግዴታ መስኮችን፣ የሥልጣን ወሰንንና የማጽደቅ ሁኔታን ያረጋግጡ።', 'The change was rejected. Check required fields, authority scope and lifecycle state.'); }
  finally { saving.value = false; }
}

function submitExecutiveScope(): Promise<void> {
  return run(() => assignExecutiveScope({ person_id: Number(executiveDraft.value.person_id), executive_role: executiveDraft.value.executive_role, organization_unit_id: Number(executiveDraft.value.organization_unit_id), starts_on: executiveDraft.value.starts_on, ends_on: executiveDraft.value.ends_on || null, reason: executiveDraft.value.reason }), label('የCEO/COO የሥልጣን ወሰን ተመዝግቧል።', 'Executive scope appointment recorded.'));
}

function submitDepartment(): Promise<void> {
  return run(() => createDepartment({ catalogue_code: departmentDraft.value.catalogue_code, parent_id: Number(departmentDraft.value.parent_id), legal_entity_id: Number(departmentDraft.value.legal_entity_id), reason: departmentDraft.value.reason }), label('ክፍሉ በጊዜያዊ ሁኔታ ተፈጥሯል። ሕጋዊ ድርጅት እስኪገናኝ አይሰራም።', 'Department created pending legal-entity activation.'));
}
function submitActivation(): Promise<void> {
  return run(() => activateDepartment(Number(activationDraft.value.department_id), { legal_entity_id: Number(activationDraft.value.legal_entity_id), evidence_reference: activationDraft.value.evidence_reference, reason: activationDraft.value.reason }), label('ክፍሉ ከማስረጃ ጋር ተነቃቅቷል።', 'Department activated with evidence reference.'));
}
function submitLeadership(): Promise<void> {
  return run(() => assignDepartmentRole(Number(leadershipDraft.value.department_id), { person_id: Number(leadershipDraft.value.person_id), assignment_type: leadershipDraft.value.assignment_type, starts_on: leadershipDraft.value.starts_on, ends_on: leadershipDraft.value.ends_on || null, reason: leadershipDraft.value.reason }), label('የኃላፊነት ምደባው ተመዝግቧል።', 'Department appointment recorded.'));
}
function submitTransfer(): Promise<void> {
  return run(() => transferEmployee({ source_assignment_id: Number(transferDraft.value.source_assignment_id), destination_department_id: Number(transferDraft.value.destination_department_id), effective_on: transferDraft.value.effective_on, reason: transferDraft.value.reason }), label('የሠራተኛ ዝውውሩ ተመዝግቧል።', 'Employee transfer recorded.'));
}
function submitProject(): Promise<void> {
  return run(() => createProject({
    owning_department_id: Number(projectDraft.value.owning_department_id), code: projectDraft.value.code,
    title: projectDraft.value.title, purpose: projectDraft.value.purpose || undefined,
    manager_person_id: Number(projectDraft.value.manager_person_id),
    coordinator_person_id: parseOptionalNumber(projectDraft.value.coordinator_person_id),
    starts_on: projectDraft.value.starts_on, ends_on: projectDraft.value.ends_on || null,
    budget_amount: parseOptionalNumber(projectDraft.value.budget_amount), currency_code: projectDraft.value.currency_code || null,
    reason: projectDraft.value.reason,
  }), label('ፕሮጀክቱ በረቂቅ ሁኔታ ተፈጥሯል።', 'Project created in draft status.'));
}
async function endTeamMember(memberId: number): Promise<void> {
  if (!teamDraft.value.project_id || !teamEndReason.value.trim()) return;
  await run(() => endProjectMember(Number(teamDraft.value.project_id), memberId, teamEndReason.value), label('የቡድን አባልነቱ ተጠናቋል።', 'Project team membership ended.'));
  teamEndReason.value = '';
  if (teamDraft.value.project_id) projectDetail.value = await getProject(Number(teamDraft.value.project_id)).catch(() => null);
}

function submitTeam(): Promise<void> {
  return run(() => addProjectMember(Number(teamDraft.value.project_id), {
    person_id: Number(teamDraft.value.person_id), member_role: teamDraft.value.member_role,
    permission_slugs: teamDraft.value.permission_slugs, starts_on: teamDraft.value.starts_on,
    ends_on: teamDraft.value.ends_on || null, reason: teamDraft.value.reason,
  }), label('የፕሮጀክት ቡድን አባልነት ተመዝግቧል።', 'Project team membership recorded.'));
}

watch(() => teamDraft.value.project_id, async (id) => {
  projectDetail.value = id ? await getProject(Number(id)).catch(() => null) : null;
});

onMounted(load);
</script>

<template>
  <main class="organization-page" aria-labelledby="organization-title">
    <header class="organization-page__header">
      <div>
        <p class="organization-page__eyebrow">ARNA · ORGANIZATION</p>
        <h1 id="organization-title">{{ label('የድርጅት አስተዳደር', 'Organization Management') }}</h1>
        <p>{{ label('ክፍሎች፣ ኃላፊዎች፣ አስተባባሪዎች፣ የሠራተኛ ዝውውርና ፕሮጀክቶች።', 'Departments, leadership, coordinators, employee transfers and projects.') }}</p>
      </div>
      <button type="button" class="organization-page__secondary" :disabled="loading" @click="load">{{ label('አድስ', 'Refresh') }}</button>
    </header>

    <p v-if="error" class="organization-page__alert organization-page__alert--error" role="alert">{{ error }}</p>
    <p v-if="notice" class="organization-page__alert organization-page__alert--success" role="status">{{ notice }}</p>

    <section class="organization-page__panel">
      <div class="organization-page__section-heading">
        <div><h2>{{ label('የተፈቀደው የክፍል ዝርዝር', 'Approved department catalogue') }}</h2><p>{{ label('12 የተግባር ክፍሎች፤ መፍጠር የሕጋዊ ድርጅት ማረጋገጫን አይተካም።', 'Twelve approved functions. Catalogue creation does not replace legal-entity verification.') }}</p></div>
        <span class="organization-page__count">{{ catalogue.length }} / 12</span>
      </div>
      <div class="organization-page__catalogue">
        <article v-for="item in catalogue" :key="item.code" class="organization-page__catalogue-item">
          <strong>{{ item.code }}</strong><span>{{ isAm ? item.name_am : item.name_en }}</span>
        </article>
      </div>
    </section>

    <section class="organization-page__grid">
      <article v-if="canAssignExecutiveScope" class="organization-page__panel">
        <h2>{{ label('የCEO / COO የሥልጣን ወሰን መመደብ', 'Assign CEO / COO executive scope') }}</h2>
        <p>{{ label('ይህን ምደባ የቴናንት አስተዳዳሪ ብቻ ያደርጋል፤ ሥልጣኑ በተመረጠው ድርጅታዊ ክፍልና በቀን ወሰን ብቻ ይሰራል።', 'Only a tenant administrator can issue this appointment. Authority is limited to the selected organization unit and dates.') }}</p>
        <form class="organization-page__form" @submit.prevent="submitExecutiveScope">
          <label><span>{{ label('Person ID', 'Person ID') }}</span><input v-model="executiveDraft.person_id" type="number" min="1" required /></label>
          <label><span>{{ label('የሥራ መደብ', 'Executive profile') }}</span><select v-model="executiveDraft.executive_role"><option value="ceo">CEO</option><option value="coo">COO</option></select></label>
          <label><span>{{ label('የሥልጣን ወሰን ድርጅት ID', 'Organization scope unit ID') }}</span><input v-model="executiveDraft.organization_unit_id" type="number" min="1" required /></label>
          <label><span>{{ label('የሚጀምርበት ቀን', 'Start date') }}</span><input v-model="executiveDraft.starts_on" type="date" required /></label>
          <label><span>{{ label('የሚያበቃበት ቀን', 'End date') }}</span><input v-model="executiveDraft.ends_on" type="date" /></label>
          <label><span>{{ label('ምክንያት / የሹመት ማጣቀሻ', 'Reason / appointment reference') }}</span><textarea v-model="executiveDraft.reason" minlength="5" required /></label>
          <button class="organization-page__primary" type="submit" :disabled="saving">{{ label('የሥልጣን ወሰን መድብ', 'Assign executive scope') }}</button>
        </form>
      </article>

      <article v-if="canCreateDepartment" class="organization-page__panel">
        <h2>{{ label('አዲስ ክፍል መፍጠር', 'Create department') }}</h2>
        <form class="organization-page__form" @submit.prevent="submitDepartment">
          <label><span>{{ label('የክፍል ዝርዝር ኮድ', 'Catalogue entry') }}</span><select v-model="departmentDraft.catalogue_code" required><option v-for="item in catalogue" :key="item.code" :value="item.code">{{ item.code }} · {{ isAm ? item.name_am : item.name_en }}</option></select></label>
          <label><span>{{ label('የወላጅ ድርጅት ክፍል ID', 'Parent organization unit ID') }}</span><input v-model="departmentDraft.parent_id" type="number" min="1" required /></label>
          <label><span>{{ label('Legal Entity ID', 'Legal entity ID') }}</span><input v-model="departmentDraft.legal_entity_id" type="number" min="1" required /></label>
          <label><span>{{ label('ምክንያት', 'Reason') }}</span><textarea v-model="departmentDraft.reason" minlength="5" required /></label>
          <button class="organization-page__primary" type="submit" :disabled="saving">{{ label('በጊዜያዊነት ፍጠር', 'Create pending activation') }}</button>
        </form>
      </article>

      <article v-if="canActivateDepartment" class="organization-page__panel">
        <h2>{{ label('ክፍልን ማግበር', 'Activate department') }}</h2>
        <form class="organization-page__form" @submit.prevent="submitActivation">
          <label><span>{{ label('የሚጠብቅ ክፍል', 'Pending department') }}</span><select v-model="activationDraft.department_id" required><option value="" disabled>{{ label('ክፍል ይምረጡ', 'Select department') }}</option><option v-for="item in departments.filter((d) => d.status === 'pending_activation')" :key="item.id" :value="String(item.id)">{{ item.catalogue_code }} · {{ isAm ? item.name_am : item.name_en }}</option></select></label>
          <label><span>{{ label('Legal Entity ID', 'Legal entity ID') }}</span><input v-model="activationDraft.legal_entity_id" type="number" min="1" required /></label>
          <label><span>{{ label('የማስረጃ ማጣቀሻ', 'Evidence reference') }}</span><input v-model="activationDraft.evidence_reference" minlength="5" maxlength="255" required /></label>
          <label><span>{{ label('ምክንያት', 'Reason') }}</span><textarea v-model="activationDraft.reason" minlength="5" required /></label>
          <button class="organization-page__primary" type="submit" :disabled="saving">{{ label('አግብር', 'Activate') }}</button>
        </form>
      </article>

      <article v-if="canAssignLeadership" class="organization-page__panel">
        <h2>{{ label('ኃላፊ / አስተባባሪ መመደብ', 'Assign department head / coordinator') }}</h2>
        <form class="organization-page__form" @submit.prevent="submitLeadership">
          <label><span>{{ label('ክፍል', 'Department') }}</span><select v-model="leadershipDraft.department_id" required><option value="" disabled>{{ label('ክፍል ይምረጡ', 'Select department') }}</option><option v-for="item in departments" :key="item.id" :value="String(item.id)">{{ item.catalogue_code }} · {{ item.name_en || item.name_am }} · {{ item.status }}</option></select></label>
          <label><span>{{ label('Person ID', 'Person ID') }}</span><input v-model="leadershipDraft.person_id" type="number" min="1" required /></label>
          <label><span>{{ label('የምደባ አይነት', 'Appointment type') }}</span><select v-model="leadershipDraft.assignment_type"><option value="department_head">{{ label('የክፍል ኃላፊ', 'Department head') }}</option><option value="department_coordinator">{{ label('የክፍል አስተባባሪ', 'Department coordinator') }}</option></select></label>
          <label><span>{{ label('የሚጀምርበት ቀን', 'Start date') }}</span><input v-model="leadershipDraft.starts_on" type="date" required /></label>
          <label><span>{{ label('የሚያበቃበት ቀን', 'End date') }}</span><input v-model="leadershipDraft.ends_on" type="date" /></label>
          <label><span>{{ label('ምክንያት', 'Reason') }}</span><textarea v-model="leadershipDraft.reason" minlength="5" required /></label>
          <button class="organization-page__primary" type="submit" :disabled="saving">{{ label('መድብ', 'Assign') }}</button>
        </form>
      </article>

      <article v-if="canTransfer" class="organization-page__panel">
        <h2>{{ label('የሠራተኛ ዝውውር', 'Employee transfer') }}</h2>
        <form class="organization-page__form" @submit.prevent="submitTransfer">
          <label><span>{{ label('የአሁኑ የሠራተኛ ምደባ', 'Current employee assignment') }}</span><select v-model="transferDraft.source_assignment_id" required><option value="" disabled>{{ label('ምደባ ይምረጡ', 'Select assignment') }}</option><option v-for="assignment in employeeAssignments" :key="assignment.id" :value="String(assignment.id)">#{{ assignment.id }} · Person {{ assignment.person_id }} · {{ assignment.unit.catalogue_code }} {{ isAm ? assignment.unit.name_am : assignment.unit.name_en }}</option></select></label>
          <label><span>{{ label('መድረሻ ክፍል', 'Destination department') }}</span><select v-model="transferDraft.destination_department_id" required><option value="" disabled>{{ label('ክፍል ይምረጡ', 'Select department') }}</option><option v-for="item in departmentOptions" :key="item.id" :value="String(item.id)">{{ item.catalogue_code }} · {{ item.name_en || item.name_am }}</option></select></label>
          <label><span>{{ label('የዝውውር ቀን', 'Effective date') }}</span><input v-model="transferDraft.effective_on" type="date" required /></label>
          <label><span>{{ label('ምክንያት', 'Reason') }}</span><textarea v-model="transferDraft.reason" minlength="5" required /></label>
          <button class="organization-page__primary" type="submit" :disabled="saving">{{ label('ዝውውሩን መዝግብ', 'Record transfer') }}</button>
        </form>
      </article>

      <article v-if="canCreateProject" class="organization-page__panel">
        <h2>{{ label('ፕሮጀክት መፍጠር', 'Create project') }}</h2>
        <form class="organization-page__form" @submit.prevent="submitProject">
          <label><span>{{ label('ባለቤት ክፍል', 'Owning department') }}</span><select v-model="projectDraft.owning_department_id" required><option value="" disabled>{{ label('ክፍል ይምረጡ', 'Select department') }}</option><option v-for="item in departmentOptions" :key="item.id" :value="String(item.id)">{{ item.catalogue_code }} · {{ item.name_en || item.name_am }}</option></select></label>
          <label><span>{{ label('የፕሮጀክት ኮድ', 'Project code') }}</span><input v-model="projectDraft.code" maxlength="64" required /></label>
          <label><span>{{ label('ርዕስ', 'Title') }}</span><input v-model="projectDraft.title" maxlength="180" required /></label>
          <label><span>{{ label('ዓላማ', 'Purpose') }}</span><textarea v-model="projectDraft.purpose" /></label>
          <label><span>{{ label('Manager Person ID', 'Manager Person ID') }}</span><input v-model="projectDraft.manager_person_id" type="number" min="1" required /></label>
          <label><span>{{ label('Coordinator Person ID', 'Coordinator Person ID') }}</span><input v-model="projectDraft.coordinator_person_id" type="number" min="1" /></label>
          <label><span>{{ label('መጀመሪያ ቀን', 'Start date') }}</span><input v-model="projectDraft.starts_on" type="date" required /></label>
          <label><span>{{ label('መጨረሻ ቀን', 'End date') }}</span><input v-model="projectDraft.ends_on" type="date" /></label>
          <label><span>{{ label('የበጀት መረጃ (አማራጭ)', 'Budget metadata (optional)') }}</span><input v-model="projectDraft.budget_amount" type="number" min="0" step="0.01" /></label>
          <label><span>{{ label('የገንዘብ ኮድ', 'Currency code') }}</span><input v-model="projectDraft.currency_code" maxlength="3" /></label>
          <label><span>{{ label('ምክንያት', 'Reason') }}</span><textarea v-model="projectDraft.reason" minlength="5" required /></label>
          <button class="organization-page__primary" type="submit" :disabled="saving">{{ label('ፕሮጀክት ፍጠር', 'Create project') }}</button>
        </form>
      </article>

      <article v-if="canAssignProjectTeam" class="organization-page__panel">
        <h2>{{ label('የፕሮጀክት ቡድንና ፈቃዶች', 'Project team and scoped permissions') }}</h2>
        <form class="organization-page__form" @submit.prevent="submitTeam">
          <label><span>{{ label('ፕሮጀክት', 'Project') }}</span><select v-model="teamDraft.project_id" required><option value="" disabled>{{ label('ፕሮጀክት ይምረጡ', 'Select project') }}</option><option v-for="item in projects" :key="item.id" :value="String(item.id)">{{ item.code }} · {{ item.title }}</option></select></label>
          <label><span>{{ label('Person ID', 'Person ID') }}</span><input v-model="teamDraft.person_id" type="number" min="1" required /></label>
          <label><span>{{ label('የቡድን ሚና', 'Team role') }}</span><select v-model="teamDraft.member_role"><option value="coordinator">Coordinator</option><option value="member">Member</option><option value="observer">Observer</option></select></label>
          <fieldset class="organization-page__permissions"><legend>{{ label('በዚህ ፕሮጀክት ብቻ የሚሰሩ ፈቃዶች', 'Permissions limited to this project') }}</legend><label v-for="permission in PROJECT_PERMISSION_OPTIONS" :key="permission"><input v-model="teamDraft.permission_slugs" type="checkbox" :value="permission" />{{ permission }}</label></fieldset>
          <label><span>{{ label('የሚጀምርበት ቀን', 'Start date') }}</span><input v-model="teamDraft.starts_on" type="date" required /></label>
          <label><span>{{ label('የሚያበቃበት ቀን', 'End date') }}</span><input v-model="teamDraft.ends_on" type="date" /></label>
          <label><span>{{ label('ምክንያት', 'Reason') }}</span><textarea v-model="teamDraft.reason" minlength="5" required /></label>
          <button class="organization-page__primary" type="submit" :disabled="saving || teamDraft.permission_slugs.length === 0">{{ label('የቡድን አባል መድብ', 'Assign team member') }}</button>
        </form>
        <div v-if="projectDetail?.members" class="organization-page__team-list">
          <h3>{{ label('የአሁኑ የቡድን አባላት', 'Current project team') }}</h3>
          <label><span>{{ label('የምደባ ማቋረጫ ምክንያት', 'Membership end reason') }}</span><textarea v-model="teamEndReason" minlength="5" /></label>
          <div class="organization-page__table-wrap"><table><thead><tr><th>Person ID</th><th>{{ label('ሚና', 'Role') }}</th><th>{{ label('ፈቃዶች', 'Permissions') }}</th><th>{{ label('ሁኔታ', 'Status') }}</th><th></th></tr></thead><tbody>
            <tr v-for="member in projectDetail.members" :key="member.id"><td>{{ member.person_id }}</td><td>{{ member.member_role }}</td><td>{{ member.permission_slugs.join(', ') }}</td><td>{{ member.status }}</td><td><button type="button" class="organization-page__secondary" :disabled="saving || !teamEndReason.trim() || !['active','scheduled'].includes(member.status)" @click="endTeamMember(member.id)">{{ label('ምደባ አቁም', 'End assignment') }}</button></td></tr>
            <tr v-if="projectDetail.members.length === 0"><td colspan="5">{{ label('አባላት የሉም።', 'No team members yet.') }}</td></tr>
          </tbody></table></div>
        </div>
      </article>
    </section>

    <section class="organization-page__panel">
      <div class="organization-page__section-heading"><div><h2>{{ label('የድርጅት ክፍሎች', 'Departments') }}</h2><p>{{ label('ያልነቁ ክፍሎች እስኪገናኙ ድረስ በጊዜያዊነት ይቆያሉ።', 'Pending departments remain non-operational until legal-entity activation.') }}</p></div><span class="organization-page__count">{{ departments.length }}</span></div>
      <div class="organization-page__table-wrap"><table><thead><tr><th>{{ label('ኮድ', 'Code') }}</th><th>{{ label('ክፍል', 'Department') }}</th><th>{{ label('ሁኔታ', 'Status') }}</th><th>{{ label('Legal Entity', 'Legal Entity') }}</th></tr></thead><tbody><tr v-for="item in departments" :key="item.id"><td>{{ item.catalogue_code || item.code }}</td><td>{{ isAm ? item.name_am || item.name_en : item.name_en || item.name_am }}</td><td><span class="organization-page__status">{{ item.status }}</span></td><td>{{ item.legal_entity_id ?? '—' }}</td></tr><tr v-if="departments.length === 0"><td colspan="4">{{ label('ክፍሎች አልተገኙም።', 'No departments found.') }}</td></tr></tbody></table></div>
    </section>

    <section class="organization-page__panel">
      <div class="organization-page__section-heading"><div><h2>{{ label('ፕሮጀክቶች', 'Projects') }}</h2><p>{{ label('የፕሮጀክት ፈቃዶች በእያንዳንዱ ፕሮጀክት ወሰን ይገደባሉ።', 'Project permissions remain bounded to each project membership.') }}</p></div><span class="organization-page__count">{{ projects.length }}</span></div>
      <div class="organization-page__table-wrap"><table><thead><tr><th>{{ label('ኮድ', 'Code') }}</th><th>{{ label('ርዕስ', 'Title') }}</th><th>{{ label('ሁኔታ', 'Status') }}</th><th>{{ label('የሚጀምርበት', 'Start') }}</th></tr></thead><tbody><tr v-for="item in projects" :key="item.id"><td>{{ item.code }}</td><td>{{ item.title }}</td><td><span class="organization-page__status">{{ item.status }}</span></td><td>{{ item.starts_on }}</td></tr><tr v-if="projects.length === 0"><td colspan="4">{{ label('ፕሮጀክቶች አልተገኙም።', 'No projects found.') }}</td></tr></tbody></table></div>
    </section>
  </main>
</template>

<style scoped>
.organization-page{display:grid;gap:1.25rem;max-width:1200px;margin:0 auto;padding:clamp(1rem,2vw,2rem);color:var(--text-primary,#17202a)}
.organization-page__header,.organization-page__section-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:1rem}
.organization-page__header h1{margin:.2rem 0;font-size:clamp(1.6rem,3vw,2.2rem)}
.organization-page__header p,.organization-page__section-heading p{margin:.35rem 0;color:var(--text-secondary,#64748b)}
.organization-page__eyebrow{font-size:.75rem;letter-spacing:.12em;color:var(--text-secondary,#64748b)}
.organization-page__panel{min-width:0;padding:1.1rem;border:1px solid var(--border-subtle,#dce2e8);border-radius:1rem;background:var(--surface-primary,#fff)}
.organization-page__panel h2{margin:0 0 .9rem;font-size:1.1rem}
.organization-page__grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1.1rem}
.organization-page__form{display:grid;gap:.8rem}
.organization-page__form label{display:grid;gap:.35rem;font-size:.9rem}
.organization-page__form input,.organization-page__form select,.organization-page__form textarea{width:100%;min-width:0;padding:.65rem .75rem;border:1px solid var(--border-subtle,#cbd5e1);border-radius:.55rem;background:var(--surface-secondary,#fff);color:inherit;font:inherit}
.organization-page__form textarea{min-height:4.5rem;resize:vertical}
.organization-page__primary,.organization-page__secondary{border:0;border-radius:.6rem;padding:.7rem 1rem;font:inherit;font-weight:650;cursor:pointer}
.organization-page__primary{background:var(--action-primary,#263b53);color:#fff}
.organization-page__secondary{background:var(--surface-secondary,#edf1f5);color:inherit}
.organization-page__primary:disabled,.organization-page__secondary:disabled{opacity:.55;cursor:not-allowed}
.organization-page__catalogue{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.5rem}
.organization-page__catalogue-item{display:flex;align-items:center;gap:.65rem;padding:.65rem;border-radius:.55rem;background:var(--surface-secondary,#f5f7f9);font-size:.88rem}
.organization-page__catalogue-item strong{font-variant-numeric:tabular-nums}
.organization-page__count{white-space:nowrap;padding:.3rem .6rem;border-radius:999px;background:var(--surface-secondary,#eef2f6);font-size:.85rem}
.organization-page__alert{padding:.75rem 1rem;border-radius:.6rem}.organization-page__alert--error{background:#fff1f0;color:#9b2c24}.organization-page__alert--success{background:#eff8f0;color:#236b36}
.organization-page__permissions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.45rem;border:1px solid var(--border-subtle,#dce2e8);border-radius:.65rem;padding:.75rem}
.organization-page__permissions label{display:flex;align-items:center;gap:.45rem;overflow-wrap:anywhere;font-size:.8rem}
.organization-page__table-wrap{overflow:auto}table{width:100%;border-collapse:collapse;font-size:.9rem}th,td{text-align:left;padding:.7rem;border-bottom:1px solid var(--border-subtle,#e2e8f0)}th{font-weight:650;color:var(--text-secondary,#64748b)}.organization-page__status{display:inline-block;padding:.2rem .5rem;border-radius:999px;background:var(--surface-secondary,#edf1f5);font-size:.78rem}
@media(max-width:800px){.organization-page__grid{grid-template-columns:1fr}.organization-page__catalogue{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:480px){.organization-page{padding:.75rem}.organization-page__header{align-items:flex-start}.organization-page__catalogue{grid-template-columns:1fr}.organization-page__permissions{grid-template-columns:1fr}.organization-page__section-heading{align-items:center}}
</style>
