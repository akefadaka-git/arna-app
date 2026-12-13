import { api } from '@/core/api/client';

export interface AccountProfile {
  id: number;
  name: string;
  first_name_am: string | null;
  first_name_en: string | null;
  father_name_am: string | null;
  father_name_en: string | null;
  grandfather_name_am: string | null;
  grandfather_name_en: string | null;
  address: string | null;
  email: string;
  phone: string | null;
  email_verified_at: string | null;
  phone_verified_at: string | null;
  phone_is_verified: boolean;
  avatar_url: string | null;
  locale: string;
  default_tenant_id: number | null;
}

export interface AccountSummary {
  user_id: number;
  display_name: string | null;
  avatar: { url: string } | null;
  email: string;
  email_verified: boolean;
  phone: string | null;
  phone_verified: boolean;
  active_tenant: { id: number; name: string; slug: string } | null;
  account_status: 'active' | 'locked' | 'pending';
  locale: 'am' | 'en';
}

export async function fetchAccountSummary(): Promise<AccountSummary> {
  const result = await api.get<{ account: AccountSummary }>('/api/account/summary');
  return result.account;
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
  density: 'comfortable' | 'compact';
  notifications: {
    email: boolean;
    push: boolean;
    in_app_unread_only: boolean;
  };
  dashboard: {
    default_view: 'overview' | 'calendar';
  };
}

export interface AccountSession {
  session_id: string;
  platform: string;
  device_label: string | null;
  app_version: string | null;
  created_at: string | null;
  last_seen_at: string | null;
  expires_at: string | null;
  revoked_at: string | null;
  is_current: boolean;
}

export async function fetchAccountProfile(): Promise<AccountProfile> {
  return api.get<AccountProfile>('/api/profile');
}

export async function updateAccountProfile(
  payload: AccountProfileUpdate,
): Promise<{ profile: AccountProfile }> {
  return api.patch<{ profile: AccountProfile }>('/api/profile', payload);
}

export async function fetchAccountPreferences(): Promise<AccountPreferences> {
  const result = await api.get<{ preferences: AccountPreferences }>('/api/preferences');
  return result.preferences;
}

export async function updateAccountPreferences(
  preferences: Partial<AccountPreferences>,
): Promise<AccountPreferences> {
  const result = await api.patch<{ preferences: AccountPreferences }>('/api/preferences', { preferences });
  return result.preferences;
}

export async function updateAccountPassword(payload: {
  current_password: string;
  password: string;
  password_confirmation: string;
}): Promise<{ password_updated: boolean; login_required: boolean }> {
  return api.patch<{ readonly password_updated: boolean; readonly login_required: boolean }>('/api/auth/password/update', payload);
}

export interface AccountMfaStatus {
  mfa_enabled: boolean;
  enabled_at: string | null;
  pending_enrollment: boolean;
  recovery_codes_remaining: number;
}

export interface AccountTotpEnrollment {
  secret: string;
  otpauth_url: string;
}

export async function fetchAccountMfaStatus(): Promise<AccountMfaStatus> {
  const result = await api.get<AccountMfaStatus>('/api/mfa/totp/status');
  return result;
}

export async function beginAccountTotpEnrollment(payload: {
  password: string;
  current_mfa_code?: string;
}): Promise<AccountTotpEnrollment> {
  return api.post<AccountTotpEnrollment>('/api/mfa/totp/enroll', payload);
}

export async function confirmAccountTotpEnrollment(code: string): Promise<{
  mfa_enabled: boolean;
  recovery_codes: string[];
  recovery_codes_notice: string;
}> {
  return api.post('/api/mfa/totp/confirm', { code });
}

export async function disableAccountTotp(code: string): Promise<{ mfa_enabled: false }> {
  return api.post('/api/mfa/totp/disable', { code });
}

export async function rotateAccountRecoveryCodes(code: string): Promise<{
  recovery_codes: string[];
  recovery_codes_notice: string;
}> {
  return api.post('/api/mfa/totp/recovery-codes/rotate', { code });
}

export async function fetchAccountSessions(): Promise<AccountSession[]> {
  const result = await api.get<{ sessions: AccountSession[] }>('/api/auth/sessions');
  return result.sessions;
}

export async function revokeAccountSession(sessionId: string): Promise<void> {
  await api.delete<{ revoked: boolean }>(
    '/api/auth/sessions/' + encodeURIComponent(sessionId),
  );
}

export async function uploadAccountAvatar(file: File): Promise<{ avatar_url: string }> {
  const body = new FormData();
  body.append('avatar', file);
  return api.post<{ avatar_url: string }>('/api/account/avatar', body);
}

export async function removeAccountAvatar(): Promise<{ avatar_url: null }> {
  return api.delete<{ avatar_url: null }>('/api/account/avatar');
}

export async function resendAccountEmailVerification(): Promise<{ verification_email_sent: boolean }> {
  return api.post<{ verification_email_sent: boolean }>('/api/auth/email/verification/resend');
}

export type AccountIdentityField = 'email' | 'mobile_number';

export interface AccountIdentityChallenge {
  challenge_token: string;
  channel: 'email';
  destination: string;
  expires_at: string;
}

export async function requestAccountIdentityChallenge(
  field: AccountIdentityField,
  value: string,
): Promise<AccountIdentityChallenge> {
  return api.post<AccountIdentityChallenge>('/api/auth/identity-change/challenge', {
    field,
    value,
    channel: 'email',
  });
}

export async function verifyAccountIdentityChallenge(payload: {
  field: AccountIdentityField;
  value: string;
  code: string;
  challenge_token: string;
}): Promise<{ step_up_token: string; expires_in: number; single_use: boolean }> {
  return api.post<{ step_up_token: string; expires_in: number; single_use: boolean }>(
    '/api/auth/identity-change/verify',
    { ...payload, authenticator: 'otp' },
  );
}

export async function changeAccountIdentity(payload: {
  field: AccountIdentityField;
  value: string;
  step_up_token: string;
}): Promise<{ identity_updated: boolean; field: AccountIdentityField; verification_required: boolean; login_required: boolean }> {
  return api.patch<{ identity_updated: boolean; field: AccountIdentityField; verification_required: boolean; login_required: boolean }>('/api/auth/identity', payload);
}
