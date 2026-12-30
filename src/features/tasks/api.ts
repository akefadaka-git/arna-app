import { api } from '@/core/api/client';

export type TaskScope = 'personal' | 'corporate';
export type TaskStatus = 'todo' | 'in_progress' | 'blocked' | 'completed' | 'cancelled';
export type TaskPriority = 'low' | 'normal' | 'high' | 'urgent';

export interface TaskEthiopianDate {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly iso: string;
  readonly formatted_am: string;
  readonly formatted_en: string;
}

export interface TaskDependency { readonly id: string; readonly title: string; readonly status: TaskStatus; }

export interface TaskRecord {
  readonly id: string;
  readonly task_scope: TaskScope;
  readonly title: string;
  readonly description: string | null;
  readonly status: TaskStatus;
  readonly priority: TaskPriority;
  readonly due_on: string | null;
  readonly due_on_ec: TaskEthiopianDate | null;
  readonly progress_percent: number;
  readonly created_by: number;
  readonly assigned_to_user_id: number | null;
  readonly updated_by: number | null;
  readonly completed_at: string | null;
  readonly version: number;
  readonly created_at: string;
  readonly updated_at: string;
  readonly dependencies?: readonly TaskDependency[];
}

export interface TaskPage {
  readonly data: readonly TaskRecord[];
  readonly current_page: number;
  readonly last_page: number;
  readonly per_page: number;
  readonly total: number;
}

export interface TaskListFilters {
  readonly status?: TaskStatus;
  readonly task_scope?: TaskScope;
  readonly page?: number;
}

export interface CreateTaskPayload {
  readonly task_scope: TaskScope;
  readonly title: string;
  readonly description?: string | null;
  readonly priority: TaskPriority;
  readonly assigned_to_user_id: number;
  readonly due_on_ec?: { readonly year: number; readonly month: number; readonly day: number };
}

export interface UpdateTaskPayload {
  readonly version: number;
  readonly status?: TaskStatus;
  readonly progress_percent?: number;
}

export async function listTasks(filters: TaskListFilters = {}): Promise<TaskPage> {
  const params: Record<string, string | number | boolean | undefined> = {};
  if (filters.status) params.status = filters.status;
  if (filters.task_scope) params.task_scope = filters.task_scope;
  if (filters.page) params.page = filters.page;
  const response = await api.getWithMeta<TaskPage>('/api/tasks', { params });
  return response.data;
}

export function createTask(payload: CreateTaskPayload): Promise<TaskRecord> {
  return api.post<TaskRecord>('/api/tasks', payload);
}

export function updateTask(id: string, payload: UpdateTaskPayload): Promise<TaskRecord> {
  return api.patch<TaskRecord>(`/api/tasks/${encodeURIComponent(id)}`, payload);
}

export function getTask(id: string): Promise<TaskRecord> { return api.get<TaskRecord>(`/api/tasks/${encodeURIComponent(id)}`); }
export function assignTask(id: string, payload: { version: number; assigned_to_user_id: number }): Promise<TaskRecord> { return api.post<TaskRecord>(`/api/tasks/${encodeURIComponent(id)}/assign`, payload); }
export function addTaskDependency(id: string, payload: { version: number; depends_on_task_id: string }): Promise<TaskRecord> { return api.post<TaskRecord>(`/api/tasks/${encodeURIComponent(id)}/dependencies`, payload); }
export function removeTaskDependency(id: string, dependsOnId: string, version: number): Promise<TaskRecord> { return api.delete<TaskRecord>(`/api/tasks/${encodeURIComponent(id)}/dependencies/${encodeURIComponent(dependsOnId)}`, { params: { version } }); }
