import { api } from '@/core/api/client';

export interface LegalContentDocument {
  readonly id: number;
  readonly uuid: string;
  readonly document_key: string;
  readonly document_class: string;
  readonly slug: string | null;
  readonly primary_locale: 'am' | 'en';
  readonly lifecycle_state: string;
  readonly last_event_sequence: number;
}

export interface LegalContentLocaleVersion {
  readonly id: number;
  readonly version_set_id: number;
  readonly locale: 'am' | 'en';
  readonly title: string;
  readonly summary: string | null;
  readonly body: string;
  readonly content_sha256: string;
}

export interface LegalContentDocumentDetail {
  readonly document: LegalContentDocument;
  readonly head: {
    readonly lifecycle_state: string;
    readonly draft_version_set_id: number | null;
    readonly last_event_sequence: number;
  };
  readonly versions: readonly Record<string, unknown>[];
  readonly locale_versions: readonly LegalContentLocaleVersion[];
  readonly evidence_links: readonly {
    readonly id: number;
    readonly evidence_kind: string;
    readonly description: string;
    readonly file_id: number;
    readonly file_version: number;
    readonly immutable_file_version_id: number;
    readonly sha256: string;
  }[];
  readonly reviews: readonly Record<string, unknown>[];
}

const root = '/api/admin/legal-content';

export const legalContentApi = {
  list: () => api.get<LegalContentDocument[]>(root),
  get: (documentId: number) => api.get<LegalContentDocumentDetail>(`${root}/${documentId}`),
  createDraft: (payload: { document_key: string; document_class: string; slug?: string | null }) =>
    api.post<Record<string, unknown>>(root, payload),
  updateMetadata: (documentId: number, payload: { slug: string | null }) =>
    api.patch<Record<string, unknown>>(`${root}/${documentId}/metadata`, payload),
  createVersion: (documentId: number, payload: {
    change_summary: string;
    materiality?: 'minor' | 'moderate' | 'major';
    locales: {
      am: { title: string; body: string; summary?: string | null };
      en: { title: string; body: string; summary?: string | null };
    };
  }) => api.post<Record<string, unknown>>(`${root}/${documentId}/versions`, payload),
  submit: (documentId: number) => api.post<Record<string, unknown>>(`${root}/${documentId}/submit`),
  recordReview: (documentId: number, payload: {
    locale: 'am' | 'en';
    review_dimension: string;
    disposition: 'pass' | 'issue' | 'not_applicable';
    reviewer_capacity: string;
    reasoned_finding: string;
    issue_severity?: 'low' | 'medium' | 'high' | 'critical' | null;
  }) => api.post<Record<string, unknown>>(`${root}/${documentId}/reviews`, payload),
  returnForRevision: (documentId: number, reason: string) =>
    api.post<Record<string, unknown>>(`${root}/${documentId}/return`, { reason }),
  reject: (documentId: number, reason: string) =>
    api.post<Record<string, unknown>>(`${root}/${documentId}/reject`, { reason }),
  linkEvidence: (documentId: number, payload: { file_id: number; file_version: number; immutable_file_version_id: number; evidence_kind: string; description: string }) =>
    api.post<Record<string, unknown>>(`${root}/${documentId}/evidence-links`, payload),
  events: (documentId: number) => api.get<Record<string, unknown>[]>(`${root}/${documentId}/events`),
};
