import { api } from '@/core/api/client';

export interface AccountProfile {
  readonly id: number;
  readonly name: string;
  readonly first_name_am: string | null;
  readonly first_name_en: string | null;
  readonly father_name_am: string | null;
  readonly father_name_en: string | null;
  readonly grandfather_name_am: string | null;
  readonly grandfather_name_en: string | null;
  readonly address: string | null;
  readonly email: string;
  readonly locale: string;
  readonly default_tenant_id: number | null;
}

export type AccountProfileUpdate = Partial<Pick<
  AccountProfile,
  | 'first_name_am'
  | 'first_name_en'
  | 'father_name_am'
  | 'father_name_en'
  | 'grandfather_name_am'
  | 'grandfather_name_en'
  | 'address'
>>;

export interface AccountPreferences {
  readonly theme: 'light' | 'dark' | 'system';
  readonly density: 'comfortable' | 'compact';
  readonly notifications: {
    readonly email: boolean;
    readonly push: boolean;
  };
  readonly dashboard: {
    readonly default_view: 'overview' | 'calendar';
  };
}

export interface AccountSession {
  readonly session_id: string;
  readonly platform: string;
  readonly device_label: string | null;
  readonly app_version: string | null;
  readonly created_at: string | null;
  readonly last_seen_at: string | null;
  readonly expires_at: string | null;
  readonly revoked_at: string | null;
  readonly is_current: boolean;
}

export async function fetchAccountProfile(): Promise<AccountProfile> {
  return api.get<AccountProfile>('/api/profile');
}

export async function updateAccountProfile(
  payload: AccountProfileUpdate,
): Promise<{ readonly profile: AccountProfile }> {
  return api.patch<{ readonly profile: AccountProfile }>('/api/profile', payload);
}

export async function fetchAccountPreferences(): Promise<AccountPreferences> {
  const result = await api.get<{ readonly preferences: AccountPreferences }>('/api/preferences');
  return result.preferences;
}

export async function updateAccountPreferences(
  preferences: Partial<AccountPreferences>,
): Promise<AccountPreferences> {
  const result = await api.patch<{ readonly preferences: AccountPreferences }>('/api/preferences', { preferences });
  return result.preferences;
}

export async function updateAccountPassword(payload: {
  readonly current_password: string;
  readonly password: string;
  readonly password_confirmation: string;
}): Promise<{ readonly password_updated: boolean; readonly login_required: boolean }> {
  return api.patch('/api/auth/password/update', payload);
}

export async function fetchAccountSessions(): Promise<readonly AccountSession[]> {
  const result = await api.get<{ readonly sessions: readonly AccountSession[] }>('/api/auth/sessions');
  return result.sessions;
}

export async function revokeAccountSession(sessionId: string): Promise<void> {
  await api.delete<{ readonly revoked: boolean }>(
    \`/api/auth/sessions/\${encodeURIComponent(sessionId)}\`,
  );
}
