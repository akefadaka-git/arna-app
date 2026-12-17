import { api } from '@/core/api/client';

export interface LocalizedWelcomeText {
  readonly am?: string;
  readonly en?: string;
}

export interface WelcomeNotification {
  readonly id: string;
  readonly event_key?: string;
  readonly title: LocalizedWelcomeText;
  readonly body: LocalizedWelcomeText | string | null;
  readonly category: string;
  readonly priority: 'low' | 'normal' | 'high';
  readonly is_read: boolean;
  readonly created_at: string;
  readonly action: { readonly route_name: string; readonly resource_ref: unknown } | null;
}

export interface WelcomeUpdate {
  readonly id: string;
  readonly reference: string | null;
  readonly title: LocalizedWelcomeText;
  readonly content: string;
  readonly content_locale: 'am' | 'en';
  readonly priority: string;
  readonly published_at: string | null;
  readonly expires_at: string | null;
  readonly requires_acknowledgement: boolean;
  readonly read_at: string | null;
  readonly acknowledged_at: string | null;
  readonly action: { readonly route_name: string; readonly resource_ref: unknown };
}

export interface WelcomeSnapshot {
  readonly user: { readonly id: string; readonly display_name: string };
  readonly tenant: { readonly id: string };
  readonly notifications: {
    readonly items: readonly WelcomeNotification[];
    readonly unread_count: number;
  };
  readonly updates: readonly WelcomeUpdate[];
  readonly synced_at: string;
}

export async function fetchWelcomeSnapshot(): Promise<WelcomeSnapshot> {
  const result = await api.get<WelcomeSnapshot>('/api/welcome');

  if (
    !result.user || typeof result.user.id !== 'string' ||
    typeof result.user.display_name !== 'string' ||
    !result.tenant || typeof result.tenant.id !== 'string' ||
    !result.notifications || !Array.isArray(result.notifications.items) ||
    !Number.isInteger(result.notifications.unread_count) ||
    !Array.isArray(result.updates) || typeof result.synced_at !== 'string'
  ) {
    throw new Error('The Welcome service returned an invalid response.');
  }

  return result;
}
