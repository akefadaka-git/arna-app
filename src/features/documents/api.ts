import { api } from '@/core/api/client';
import { uploadFile, type FileResource } from '@/features/files/api';

export interface DocumentCategory {
  readonly numeric_code: string;
  readonly legacy_code: string;
  readonly category: string;
  readonly name_am: string;
  readonly name_en: string;
  readonly direction: string;
}

export interface DocumentIssuer {
  readonly id: number;
  readonly code: string;
  readonly name_am: string | null;
  readonly name_en: string | null;
  readonly legal_entity_id?: number;
  readonly unit_type?: string;
}

export interface DocumentIssuers {
  readonly legal_entities: readonly DocumentIssuer[];
  readonly organization_units: readonly DocumentIssuer[];
}

export interface DocumentTemplate {
  readonly id: number;
  readonly template_key: string;
  readonly version: number;
  readonly document_type_number: string;
  readonly name_am: string;
  readonly name_en: string;
  readonly field_schema: readonly Record<string, unknown>[];
  readonly layout: Record<string, unknown> | null;
  readonly status: string;
  readonly field_schema: readonly Record<string, unknown>[];
  readonly layout: Record<string, unknown> | null;
}

export type DocumentBlock =
  | { readonly type: 'paragraph'; readonly text: string }
  | { readonly type: 'heading'; readonly level: number; readonly text: string }
  | { readonly type: 'list'; readonly items: readonly string[] }
  | { readonly type: 'table'; readonly rows: readonly (readonly string[])[] }
  | { readonly type: 'page_break' };

export interface DocumentWorkflow {
  readonly id: number;
  readonly uuid: string;
  readonly title: string;
  readonly author_name?: string | null;
  readonly document_type_number: string;
  readonly status: string;
  readonly workflow_revision: number;
  readonly content_revision: number;
  readonly updated_at: string;
  readonly submitted_file_id: number | null;
  readonly submitted_file_version: number | null;
}

export interface DocumentPage<T> {
  readonly data: readonly T[];
  readonly current_page: number;
  readonly last_page: number;
  readonly total: number;
}

export interface DocumentPreview {
  readonly workflow_id: number;
  readonly workflow_status: string;
  readonly content_revision: number;
  readonly content_sha256: string;
  readonly content: readonly DocumentBlock[];
  readonly immutable: boolean;
  readonly preview_stage: 'draft' | 'submitted';
  readonly submitted_file_id: number | null;
  readonly submitted_file_version: number | null;
}

export interface CreateDocumentInput {
  readonly legal_entity_id: number;
  readonly organization_unit_id: number;
  readonly document_type_number: string;
  readonly title: string;
  readonly template_id?: number;
  readonly content: readonly DocumentBlock[];
}

export async function listDocumentCategories(): Promise<readonly DocumentCategory[]> {
  return api.get<readonly DocumentCategory[]>('/api/documents/categories');
}

export async function listDocumentIssuers(): Promise<DocumentIssuers> {
  return api.get<DocumentIssuers>('/api/documents/issuers');
}

export async function createDocumentTemplate(input: {
  readonly document_type_number: string;
  readonly template_key: string;
  readonly name_am: string;
  readonly name_en: string;
  readonly field_schema: readonly Record<string, unknown>[];
  readonly layout: Record<string, unknown>;
}): Promise<DocumentTemplate> {
  return api.post<DocumentTemplate>('/api/documents/templates', input);
}

export async function publishDocumentTemplate(id: number): Promise<DocumentTemplate> {
  return api.post<DocumentTemplate>(`/api/documents/templates/${id}/publish`, {});
}

export async function listDocumentTemplates(documentTypeNumber?: string, legalEntityId?: number): Promise<DocumentPage<DocumentTemplate>> {
  return api.get<DocumentPage<DocumentTemplate>>('/api/documents/templates', {
    params: {
      ...(documentTypeNumber ? { document_type_number: documentTypeNumber } : {}),
      ...(legalEntityId ? { legal_entity_id: legalEntityId } : {}),
    },
  });
}

export async function listDocumentWorkflows(): Promise<DocumentPage<DocumentWorkflow>> {
  return api.get<DocumentPage<DocumentWorkflow>>('/api/documents/workflows');
}

export async function createDocumentWorkflow(input: CreateDocumentInput): Promise<DocumentWorkflow> {
  return api.post<DocumentWorkflow>('/api/documents/workflows', input);
}

export async function updateDocumentContent(
  id: number,
  input: { readonly expected_content_revision: number; readonly title: string; readonly content: readonly DocumentBlock[] },
): Promise<DocumentWorkflow> {
  return api.put<DocumentWorkflow>(`/api/documents/workflows/${id}/content`, input);
}

export async function getDocumentPreview(id: number): Promise<DocumentPreview> {
  return api.get<DocumentPreview>(`/api/documents/workflows/${id}/preview`);
}

export async function submitDocumentWorkflow(
  id: number,
  input: { readonly expected_workflow_revision: number; readonly expected_content_revision: number; readonly file_id: number; readonly file_version: number },
): Promise<DocumentWorkflow> {
  return api.post<DocumentWorkflow>(`/api/documents/workflows/${id}/submit`, input);
}

export async function uploadDocumentRendition(file: File): Promise<FileResource> {
  return uploadFile({ file });
}
