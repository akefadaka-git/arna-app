import { api } from '@/core/api/client';
import type { CorporateLocale } from './api';

export type CorporatePageStatus = 'draft' | 'approved' | 'scheduled' | 'published' | 'unpublished' | 'rejected' | 'changes_requested' | 'archived';
export type CorporateLifecycleAction = 'enable' | 'disable' | 'archive' | 'restore' | 'delete';

export interface CorporatePageTranslation {
  readonly title: string;
  readonly summary?: string;
  readonly body?: string;
}

export interface CorporatePageDraft {
  readonly page_key: string;
  readonly slug_am?: string | null;
  readonly slug_en?: string | null;
  readonly translations: Partial<Record<CorporateLocale, CorporatePageTranslation>>;
  readonly sections?: readonly Record<string, unknown>[];
  readonly seo?: Partial<Record<CorporateLocale, Record<string, string>>>;
}

export interface CorporatePageRecord extends CorporatePageDraft {
  readonly id: number;
  readonly public_id: string;
  readonly status: CorporatePageStatus;
  readonly version: number;
  readonly published_at: string | null;
  readonly scheduled_at: string | null;
  readonly is_enabled: boolean;
  readonly archived_at: string | null;
  readonly deleted_at?: string | null;
}

export interface CorporateEntryRecord {
  readonly id: number;
  readonly public_id: string;
  readonly entry_type: string;
  readonly slug_am: string | null;
  readonly slug_en: string | null;
  readonly status: string;
  readonly version: number;
  readonly is_enabled: boolean;
  readonly archived_at: string | null;
  readonly deleted_at?: string | null;
  readonly translations: Partial<Record<CorporateLocale, { title?: string; summary?: string; body?: string }>>;
  readonly created_at: string;
  readonly moderation_note: string | null;
  readonly asset_mime?: string | null;
  readonly asset_size?: number | null;
  readonly payload?: Record<string, unknown> & { readonly scan_status?: string };
  readonly seo?: Record<string, Record<string, string>>;
}

export interface CorporateContentHistoryRecord {
  readonly id: number;
  readonly action: string;
  readonly actor_id: number | null;
  readonly actor_email: string | null;
  readonly created_at: string;
  readonly old_values: { readonly version?: number; readonly status?: string };
  readonly new_values: {
    readonly version?: number;
    readonly status?: string;
    readonly changed_fields?: readonly string[];
    readonly moderation_note?: string | null;
    readonly scan_status?: string;
  };
}

export interface CorporateInquiryRecord {
  readonly id: number;
  readonly public_id: string;
  readonly inquiry_type: string;
  readonly name: string;
  readonly email: string;
  readonly phone: string | null;
  readonly subject: string;
  readonly message: string;
  readonly status: string;
  readonly version: number;
  readonly created_at: string;
}

const base = '/api/admin/corporate-site';

export function listCorporatePages(includeDeleted = false, page = 1): Promise<{ data: CorporatePageRecord[]; current_page: number; last_page: number; total: number }> {
  return api.get('/api/admin/corporate-site/pages', {
    params: { ...(includeDeleted ? { include_deleted: 1 } : {}), page },
  });
}
export async function listAllCorporatePages(includeDeleted = false): Promise<CorporatePageRecord[]> {
  const firstPage = await listCorporatePages(includeDeleted);
  const pages = [...firstPage.data];
  for (let page = 2; page <= firstPage.last_page; page += 1) {
    const nextPage = await listCorporatePages(includeDeleted, page);
    pages.push(...nextPage.data);
  }
  return pages;
}
export function getCorporatePageHistory(page: CorporatePageRecord): Promise<{ data: CorporateContentHistoryRecord[]; current_page: number; last_page: number; total: number }> {
  return api.get(`/api/admin/corporate-site/pages/${page.id}/history`);
}
export function createCorporatePage(draft: CorporatePageDraft): Promise<CorporatePageRecord> {
  return api.post('/api/admin/corporate-site/pages', draft);
}
export function updateCorporatePage(page: CorporatePageRecord, draft: Partial<CorporatePageDraft>): Promise<CorporatePageRecord> {
  return api.put(`/api/admin/corporate-site/pages/${page.id}`, { ...draft, expected_version: page.version });
}
export function updateCorporatePageLifecycle(page: CorporatePageRecord, action: CorporateLifecycleAction): Promise<Pick<CorporatePageRecord, 'id' | 'public_id' | 'status' | 'version' | 'is_enabled' | 'archived_at'>> {
  return api.post(`/api/admin/corporate-site/pages/${page.id}/lifecycle`, {
    expected_version: page.version,
    action,
  });
}
export function reviewCorporatePage(page: CorporatePageRecord, decision: 'approve' | 'publish' | 'schedule' | 'unpublish' | 'reject' | 'request_changes', scheduledAt?: string, moderationNote?: string): Promise<CorporatePageRecord> {
  return api.post(`/api/admin/corporate-site/pages/${page.id}/${decision}`, {
    expected_version: page.version,
    ...(scheduledAt ? { scheduled_at: scheduledAt } : {}),
    ...(moderationNote ? { moderation_note: moderationNote } : {}),
  });
}
export interface CorporateEntryDraft {
  readonly entry_type?: string;
  readonly slug_am?: string;
  readonly slug_en?: string;
  readonly translations: Record<string, { title: string; summary?: string; body?: string }>;
  readonly payload?: Record<string, unknown>;
  readonly seo?: Record<string, Record<string, string>>;
}

export function getCorporateEntryHistory(entry: CorporateEntryRecord): Promise<{ data: CorporateContentHistoryRecord[]; current_page: number; last_page: number; total: number }> {
  return api.get(`${base}/entries/${entry.id}/history`);
}
export async function createCorporateEntry(draft: CorporateEntryDraft & { entry_type: string }): Promise<CorporateEntryRecord> {
  return api.post(`${base}/entries`, draft);
}
export function updateCorporateEntry(entry: CorporateEntryRecord, draft: CorporateEntryDraft): Promise<CorporateEntryRecord> {
  return api.put(`${base}/entries/${entry.id}`, { ...draft, expected_version: entry.version });
}
export async function listCorporateEntries(includeDeleted = false, page = 1, type?: string): Promise<{ data: CorporateEntryRecord[]; current_page: number; last_page: number; total: number }> {
  return api.get(`${base}/entries`, {
    params: { ...(includeDeleted ? { include_deleted: 1 } : {}), ...(type ? { type } : {}), page },
  });
}
export async function listAllCorporateMedia(): Promise<CorporateEntryRecord[]> {
  const firstPage = await listCorporateEntries(false, 1, 'media');
  const media = [...firstPage.data];
  for (let page = 2; page <= firstPage.last_page; page += 1) {
    const nextPage = await listCorporateEntries(false, page, 'media');
    media.push(...nextPage.data);
  }
  return media;
}
export async function listAllCorporateEntries(includeDeleted = false): Promise<CorporateEntryRecord[]> {
  const firstPage = await listCorporateEntries(includeDeleted);
  const entries = [...firstPage.data];
  for (let page = 2; page <= firstPage.last_page; page += 1) {
    const nextPage = await listCorporateEntries(includeDeleted, page);
    entries.push(...nextPage.data);
  }
  return entries;
}
export function scanCorporateMedia(entry: CorporateEntryRecord): Promise<{ public_id: string; scan_status: string; version: number }> {
  return api.post(`${base}/entries/${entry.id}/scan`, { expected_version: entry.version });
}
export function updateCorporateEntryLifecycle(entry: CorporateEntryRecord, action: CorporateLifecycleAction): Promise<{ id: number; public_id: string; status: string; version: number; is_enabled: boolean; archived_at: string | null; deleted_at: string | null }> {
  return api.post(`${base}/entries/${entry.id}/lifecycle`, {
    expected_version: entry.version,
    action,
  });
}
export function reviewCorporateEntry(entry: CorporateEntryRecord, decision: 'approve' | 'publish' | 'reject' | 'unpublish', note?: string): Promise<CorporateEntryRecord> {
  return api.post(`${base}/entries/${entry.id}/${decision}`, {
    expected_version: entry.version,
    moderation_note: note,
  });
}
export async function listCorporateInquiries(page = 1): Promise<{ data: CorporateInquiryRecord[]; current_page: number; last_page: number; total: number }> {
  return api.get(`${base}/inquiries`, { params: { page } });
}
export async function listAllCorporateInquiries(): Promise<CorporateInquiryRecord[]> {
  const firstPage = await listCorporateInquiries();
  const inquiries = [...firstPage.data];
  for (let page = 2; page <= firstPage.last_page; page += 1) {
    const nextPage = await listCorporateInquiries(page);
    inquiries.push(...nextPage.data);
  }
  return inquiries;
}
export function updateCorporateInquiry(inquiry: CorporateInquiryRecord, status: string): Promise<CorporateInquiryRecord> {
  return api.put(`${base}/inquiries/${inquiry.id}`, { status, expected_version: inquiry.version });
}

export async function uploadCorporateMedia(title: string, description: string, file: File, locale: CorporateLocale = 'am'): Promise<{ reference: string; status: string; message: string }> {
  const form = new FormData();
  form.append('title', title);
  form.append('description', description);
  form.append('locale', locale);
  form.append('file', file);
  return api.post(`${base}/media`, form);
}


export interface PublicLayoutAdminRecord {
  readonly site_key: 'public';
  readonly draft_config: import('./api').PublicLayoutConfig;
  readonly published_config: import('./api').PublicLayoutConfig | null;
  readonly version: number;
  readonly approved_version: number | null;
  readonly published_version: number | null;
  readonly status: 'draft' | 'approved' | 'published';
  readonly published_at: string | null;
  readonly updated_by: number | null;
}
export async function getPublicLayoutDraft(): Promise<PublicLayoutAdminRecord> {
  return api.get<PublicLayoutAdminRecord>(`${base}/layout`);
}
export async function savePublicLayoutDraft(config: import('./api').PublicLayoutConfig, expectedVersion: number): Promise<PublicLayoutAdminRecord> {
  return api.put<PublicLayoutAdminRecord>(`${base}/layout`, { config, expected_version: expectedVersion });
}
export async function approvePublicLayout(expectedVersion: number): Promise<PublicLayoutAdminRecord> {
  return api.post<PublicLayoutAdminRecord>(`${base}/layout/approve`, { expected_version: expectedVersion });
}
export async function publishPublicLayout(expectedVersion: number): Promise<PublicLayoutAdminRecord> {
  return api.post<PublicLayoutAdminRecord>(`${base}/layout/publish`, { expected_version: expectedVersion });
}


export async function previewPublicLayoutDraft(): Promise<{ config: import('./api').PublicLayoutConfig; version: number; status: string }> {
  return api.get(`${base}/layout/preview`);
}


export interface PublicLayoutRevision {
  readonly id: number;
  readonly version: number;
  readonly published_by: number | null;
  readonly published_at: string;
}
export async function getPublicLayoutHistory(): Promise<PublicLayoutRevision[]> {
  return api.get<PublicLayoutRevision[]>(`${base}/layout/history`);
}
export async function restorePublicLayoutRevision(revisionId: number, expectedVersion: number): Promise<PublicLayoutAdminRecord> {
  return api.post<PublicLayoutAdminRecord>(`${base}/layout/restore`, {
    revision_id: revisionId,
    expected_version: expectedVersion,
  });
}
