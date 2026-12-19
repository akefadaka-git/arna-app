import { api } from '@/core/api/client';

export interface DepartmentCatalogueEntry {
  readonly code: string;
  readonly name_am: string;
  readonly name_en: string;
  readonly owner_approved: boolean;
}

export interface OrganizationDepartment {
  readonly id: number;
  readonly code: string;
  readonly catalogue_code: string | null;
  readonly unit_type: 'department';
  readonly name_am: string | null;
  readonly name_en: string | null;
  readonly status: 'pending_activation' | 'active' | 'inactive' | string;
  readonly legal_entity_id: number | null;
  readonly parent_id: number | null;
}

export interface OrganizationEmployeeAssignment {
  readonly id: number;
  readonly person_id: number;
  readonly assignment_type: string;
  readonly starts_on: string;
  readonly ends_on: string | null;
  readonly status: string;
  readonly unit: { readonly id: number; readonly name_am: string | null; readonly name_en: string | null; readonly catalogue_code: string | null };
}

export interface OrganizationProject {
  readonly id: number;
  readonly code: string;
  readonly title: string;
  readonly purpose: string | null;
  readonly owning_department_id: number;
  readonly manager_person_id: number;
  readonly coordinator_person_id: number | null;
  readonly starts_on: string;
  readonly ends_on: string | null;
  readonly status: string;
  readonly budget_amount: string | null;
  readonly currency_code: string | null;
  readonly members?: readonly ProjectTeamMember[];
}

export interface ProjectTeamMember {
  readonly id: number;
  readonly person_id: number;
  readonly member_role: string;
  readonly permission_slugs: readonly string[];
  readonly starts_on: string;
  readonly ends_on: string | null;
  readonly status: string;
}

interface Page<T> {
  readonly data: readonly T[];
  readonly current_page: number;
  readonly last_page: number;
  readonly total: number;
}

export function listDepartmentCatalogue(): Promise<readonly DepartmentCatalogueEntry[]> {
  return api.get<readonly DepartmentCatalogueEntry[]>('/organization/management/department-catalogue');
}

export async function listDepartments(): Promise<readonly OrganizationDepartment[]> {
  const page = await api.get<Page<OrganizationDepartment>>('/organization/management/departments');
  return page.data;
}

export async function listEmployeeAssignments(): Promise<readonly OrganizationEmployeeAssignment[]> {
  const page = await api.get<Page<OrganizationEmployeeAssignment>>('/organization/management/employee-assignments');
  return page.data;
}

export async function listProjects(): Promise<readonly OrganizationProject[]> {
  const page = await api.get<Page<OrganizationProject>>('/organization/management/projects');
  return page.data;
}

export function createDepartment(payload: {
  catalogue_code: string; parent_id: number; legal_entity_id: number; reason: string;
}): Promise<OrganizationDepartment> {
  return api.post<OrganizationDepartment>('/organization/management/departments', payload);
}

export function activateDepartment(id: number, payload: {
  legal_entity_id: number; evidence_reference: string; reason: string;
}): Promise<OrganizationDepartment> {
  return api.post<OrganizationDepartment>(`/organization/management/departments/${id}/activate`, payload);
}

export function assignExecutiveScope(payload: {
  person_id: number; executive_role: 'ceo' | 'coo'; organization_unit_id: number;
  starts_on: string; ends_on?: string | null; reason: string;
}): Promise<unknown> {
  return api.post('/organization/management/executive-scopes', payload);
}

export function assignDepartmentRole(id: number, payload: {
  person_id: number; assignment_type: 'department_head' | 'department_coordinator';
  starts_on: string; ends_on?: string | null; title_am?: string; title_en?: string; reason: string;
}): Promise<unknown> {
  return api.post(`/organization/management/departments/${id}/leadership`, payload);
}

export function transferEmployee(payload: {
  source_assignment_id: number; destination_department_id: number; effective_on: string; reason: string;
}): Promise<unknown> {
  return api.post('/organization/management/employee-transfers', payload);
}

export function getProject(id: number): Promise<OrganizationProject> {
  return api.get<OrganizationProject>(`/organization/management/projects/${id}`);
}

export function endProjectMember(projectId: number, memberId: number, reason: string): Promise<unknown> {
  return api.post(`/organization/management/projects/${projectId}/members/${memberId}/end`, { reason });
}

export function createProject(payload: {
  owning_department_id: number; code: string; title: string; purpose?: string;
  sponsor_person_id?: number | null; manager_person_id: number; coordinator_person_id?: number | null;
  starts_on: string; ends_on?: string | null; budget_amount?: number | null;
  currency_code?: string | null; reason: string;
}): Promise<OrganizationProject> {
  return api.post<OrganizationProject>('/organization/management/projects', payload);
}

export const PROJECT_PERMISSION_OPTIONS = [
  'project.view', 'project.team.view', 'project.member.assign', 'project.task.view', 'project.task.create', 'project.task.update',
  'project.task.assign', 'project.milestone.view', 'project.milestone.manage',
  'project.document.view', 'project.document.upload', 'project.risk.view',
  'project.risk.manage', 'project.budget.view', 'project.cost.record',
] as const;

export function addProjectMember(id: number, payload: {
  person_id: number; member_role: 'coordinator' | 'member' | 'observer';
  permission_slugs: readonly string[]; starts_on: string; ends_on?: string | null; reason: string;
}): Promise<unknown> {
  return api.post(`/organization/management/projects/${id}/members`, payload);
}
