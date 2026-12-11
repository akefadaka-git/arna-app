import { api } from '@/core/api/client';

export type CorporateLocale = 'am' | 'en';

const corporateApiBaseUrl = import.meta.env.VITE_API_BASE_URL.endsWith('/') ? import.meta.env.VITE_API_BASE_URL.slice(0, -1) : import.meta.env.VITE_API_BASE_URL;

export function resolveCorporateMediaUrl(value: unknown): string {
  if (typeof value !== 'string') return '';
  const candidate = value.trim();
  if (candidate.startsWith('/api/public/site/media/')) return `${corporateApiBaseUrl}${candidate}`;
  if (candidate.startsWith('/') && !candidate.startsWith('//')) return candidate;
  if (candidate.toLowerCase().startsWith('https://')) return candidate;
  return '';
}

export function corporateMediaAssetUrl(publicId: string): string {
  return resolveCorporateMediaUrl(`/api/public/site/media/${encodeURIComponent(publicId)}/asset`);
}

export interface CorporateSiteSection {
  readonly id?: string;
  readonly type: string;
  readonly content: Readonly<Record<string, unknown>>;
}

export interface CorporateSitePage {
  readonly public_id: string;
  readonly page_key: string;
  readonly locale: CorporateLocale;
  readonly slug: string | null;
  readonly alternate_slug: string | null;
  readonly title: string;
  readonly summary: string;
  readonly body: string;
  readonly sections: readonly CorporateSiteSection[];
  readonly seo: {
    readonly title?: string;
    readonly description?: string;
    readonly canonical_url?: string;
    readonly robots?: string;
    readonly og_image?: string;
  } | null;
  readonly published_at: string | null;
}

export async function fetchCorporateHome(locale: CorporateLocale = 'am'): Promise<CorporateSitePage | null> {
  return api.get<CorporateSitePage | null>('/api/public/site/home', {
    params: { locale },
  });
}

export async function fetchCorporatePage(locale: CorporateLocale, slug: string): Promise<CorporateSitePage> {
  return api.get<CorporateSitePage>(
    `/api/public/site/pages/${locale}/${encodeURIComponent(slug)}`,
  );
}

export interface CorporatePublicEntry {
  readonly public_id: string;
  readonly type: string;
  readonly slug: string | null;
  readonly alternate_slug: string | null;
  readonly title: string;
  readonly summary: string;
  readonly body: string;
  readonly asset_url: string | null;
  readonly asset_mime?: string | null;
  readonly asset_size?: number | null;
  readonly seo?: { readonly title?: string; readonly description?: string; readonly canonical_url?: string; readonly robots?: string; readonly og_image?: string } | null;
  readonly published_at: string | null;
}

export async function fetchCorporateEntries(type: string, locale: CorporateLocale = 'am', perPage = 12): Promise<CorporatePublicEntry[]> {
  const result = await api.get<{ items: CorporatePublicEntry[] }>(`/api/public/site/content/${encodeURIComponent(type)}`, {
    params: { locale, per_page: Math.min(Math.max(perPage, 1), 50) },
  });
  return result.items;
}

export interface CorporateInquiryDraft {
  readonly inquiry_type: 'general' | 'investor' | 'partnership' | 'media' | 'career' | 'advertising' | 'marketplace';
  readonly name: string;
  readonly email: string;
  readonly phone?: string;
  readonly subject: string;
  readonly message: string;
  readonly consent: boolean;
  readonly website?: string;
}

export async function submitCorporateInquiry(draft: CorporateInquiryDraft): Promise<{ reference: string; status: string }> {
  return api.post('/api/public/site/inquiries', draft);
}

export async function submitCorporateOpportunity(type: 'career' | 'opportunity' | 'advertisement' | 'marketplace' | 'business' | 'service', draft: {
  name: string; email: string; phone?: string; title: string; description: string; organization?: string; locale: CorporateLocale;
}): Promise<{ reference: string; status: string }> {
  return api.post(`/api/public/site/submissions/${type}`, draft);
}

export async function fetchCorporateEntry(type: string, locale: CorporateLocale, slug: string): Promise<CorporatePublicEntry> {
  return api.get<CorporatePublicEntry>(
    `/api/public/site/content/${encodeURIComponent(type)}/${encodeURIComponent(slug)}`,
    { params: { locale } },
  );
}

export async function fetchCorporatePages(locale: CorporateLocale = 'am'): Promise<CorporateSitePage[]> {
  return api.get<CorporateSitePage[]>('/api/public/site/pages', { params: { locale } });
}


export interface PublicLayoutLink {
  readonly id: string;
  readonly label: Partial<Record<CorporateLocale, string>>;
  readonly href: string;
  readonly visible?: boolean;
}
export interface PublicLayoutConfig {
  readonly schema_version: 1;
  readonly header: {
    readonly sticky: boolean;
    readonly show_brand: boolean;
    readonly show_locale_switcher: boolean;
    readonly show_search: boolean;
    readonly navigation: readonly PublicLayoutLink[];
  };
  readonly sidebar: {
    readonly enabled: boolean;
    readonly position: 'start' | 'end';
    readonly width: 'narrow' | 'normal' | 'wide';
    readonly groups: readonly { readonly id: string; readonly title?: Partial<Record<CorporateLocale, string>>; readonly links: readonly PublicLayoutLink[] }[];
  };
  readonly footer: {
    readonly columns: readonly { readonly id: string; readonly title?: Partial<Record<CorporateLocale, string>>; readonly links: readonly PublicLayoutLink[] }[];
    readonly show_contact: boolean;
    readonly show_social: boolean;
    readonly social_links?: readonly PublicLayoutLink[];
    readonly copyright: Partial<Record<CorporateLocale, string>>;
  };
  readonly theme: {
    readonly content_width: 'narrow' | 'wide' | 'full';
    readonly density: 'compact' | 'comfortable' | 'spacious';
    readonly radius: 'small' | 'medium' | 'large';
  };
  readonly components: readonly { readonly id: string; readonly type: string; readonly visible?: boolean; readonly content?: Record<string, unknown> }[];
  readonly page_templates: Readonly<Record<string, readonly string[]>>;
  readonly template_library?: Readonly<Record<string, readonly string[]>>;
  readonly page_template_assignments?: Readonly<Record<string, string>>;
}
export interface PublishedPublicLayout {
  readonly schema_version: 1;
  readonly locale: CorporateLocale;
  readonly config: PublicLayoutConfig;
  readonly version: number;
  readonly published_at: string | null;
}
export async function fetchPublishedPublicLayout(locale: CorporateLocale = 'am'): Promise<PublishedPublicLayout | null> {
  return api.get<PublishedPublicLayout | null>('/api/public/site/layout', { params: { locale } });
}
