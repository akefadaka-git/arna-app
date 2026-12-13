<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { fetchCurrentUser } from '@/features/auth/api';
import {
  fetchAccountPreferences,
  fetchAccountProfile,
  fetchAccountSessions,
  revokeAccountSession,
  fetchAccountMfaStatus,
  beginAccountTotpEnrollment,
  confirmAccountTotpEnrollment,
  disableAccountTotp,
  rotateAccountRecoveryCodes,
  updateAccountPassword,
  updateAccountPreferences,
  updateAccountProfile,
  uploadAccountAvatar,
  removeAccountAvatar,
  resendAccountEmailVerification,
  requestAccountIdentityChallenge,
  verifyAccountIdentityChallenge,
  changeAccountIdentity,
} from '@/features/account/api';
import type {
  AccountPreferences,
  AccountProfile,
  AccountSession,
  AccountIdentityField,
  AccountMfaStatus,
  AccountTotpEnrollment,
} from '@/features/account/api';
import { useAuthStore } from '@/stores/auth';
import { useLocaleStore } from '@/stores/locale';

type AccountTab = 'profile' | 'preferences' | 'security' | 'social';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const locale = useLocaleStore();
const isAm = computed(() => locale.locale === 'am');
const tab = ref<AccountTab>('profile');
const loading = ref(true);
const saving = ref(false);
const error = ref('');
const notice = ref('');
const profile = ref<AccountProfile | null>(null);
const sessions = ref<readonly AccountSession[]>([]);
const mfaStatus = ref<AccountMfaStatus | null>(null);
const mfaEnrollment = ref<AccountTotpEnrollment | null>(null);
const recoveryCodes = ref<readonly string[]>([]);
const mfaForm = reactive({ password: '', confirmation_code: '', disable_code: '', rotate_code: '' });
const preferences = reactive<AccountPreferences>({
  density: 'comfortable',
  notifications: { email: true, push: true, in_app_unread_only: false },
  dashboard: { default_view: 'overview' },
});
const password = reactive({ current_password: '', password: '', password_confirmation: '' });
const showCurrentPassword = ref(false);
const showNewPassword = ref(false);
const showConfirmedPassword = ref(false);
const avatarInput = ref<HTMLInputElement | null>(null);
const identityChange = reactive({
  field: 'email' as AccountIdentityField,
  value: '',
  code: '',
  challenge_token: '',
  destination: '',
});

const copy = computed(() => isAm.value ? {
  title: 'መለያ ማዕከል',
  subtitle: 'የግል መረጃዎን፣ ምርጫዎችዎን እና የደህንነት ቅንብሮችዎን ያስተዳድሩ።',
  profile: 'የግል መረጃ',
  preferences: 'የግል ምርጫዎች',
  security: 'ደህንነት',
  social: 'ማኅበራዊ እና ግላዊነት',
  socialInfo: 'የግል ማኅበራዊ መገለጫዎች፣ የተገናኙ መለያዎች እና የግላዊነት ቁጥጥሮች በተለየ የልማት ደረጃ ይጨመራሉ።',
  firstAm: 'ስም (አማርኛ)',
  firstEn: 'ስም (በእንግሊዝኛ)',
  fatherAm: 'የአባት ስም (አማርኛ)',
  fatherEn: 'የአባት ስም (በእንግሊዝኛ)',
  grandfatherAm: 'የአያት ስም (አማርኛ)',
  grandfatherEn: 'የአያት ስም (በእንግሊዝኛ)',
  address: 'አድራሻ',
  email: 'ኢሜይል',
  avatar: 'የመገለጫ ፎቶ',
  uploadAvatar: 'ፎቶ ይቀይሩ',
  removeAvatar: 'ፎቶ ያስወግዱ',
  avatarHelp: 'JPG, PNG ወይም WebP · እስከ 2 MB',
  emailVerified: 'ኢሜይል ተረጋግጧል',
  emailUnverified: 'ኢሜይል አልተረጋገጠም',
  resendVerification: 'የማረጋገጫ ኢሜይል እንደገና ላክ',
  emailSent: 'የማረጋገጫ ኢሜይል ተልኳል።',
  phone: 'ስልክ',
  phoneVerified: 'ስልክ ተረጋግጧል',
  phoneUnverified: 'ስልክ አልተረጋገጠም',
  phoneUnavailable: 'የSMS ማረጋገጫ አገልግሎት ገና አልተገናኘም።',
  changeContact: 'የመግቢያ መረጃ ቀይር',
  contactType: 'የሚቀየረው መረጃ',
  newEmail: 'አዲስ ኢሜይል',
  newPhone: 'አዲስ ስልክ ቁጥር (E.164)',
  sendCode: 'የደህንነት ኮድ ላክ',
  securityCode: 'የተላከው 6 አሃዝ ኮድ',
  confirmIdentity: 'አረጋግጥ እና ቀይር',
  identityChangeInfo: 'ለደህንነት ኮዱ ወደ አሁኑ የተረጋገጠ ኢሜይልዎ ይላካል። ለውጡ ከተሳካ ከሁሉም መሣሪያዎች ይወጣሉ።',
  identityCodeSent: 'የደህንነት ኮድ ወደዚህ ተልኳል፦',
  save: 'ለውጦችን አስቀምጥ',
  density: 'የይዘት ክፍተት',
  comfortable: 'ሰፊ',
  compact: 'ጠባብ',
  emailNotifications: 'የኢሜይል ማሳወቂያዎች',
  pushNotifications: 'የመሣሪያ ማሳወቂያዎች',
  inAppUnreadOnly: 'በማሳወቂያ ማዕከሉ ያልተነበቡትን ብቻ አሳይ',
  channelAvailability: 'የኢሜይልና የመሣሪያ ማሳወቂያ ምርጫዎች ይቀመጣሉ፤ መላክ የሚቻለው ተዛማጅ አገልግሎት ሲዋቀር ብቻ ነው።',
  dashboard: 'ነባሪ መነሻ ገጽ',
  overview: 'አጠቃላይ እይታ',
  calendar: 'ቀን መቁጠሪያ',
  currentPassword: 'የአሁኑ የይለፍ ቃል',
  newPassword: 'አዲስ የይለፍ ቃል',
  confirmPassword: 'አዲሱን የይለፍ ቃል ያረጋግጡ',
  changePassword: 'የይለፍ ቃል ቀይር',
  mfaTitle: 'ባለብዙ ደረጃ ማረጋገጫ (MFA)',
  mfaEnabled: 'MFA በርቷል።',
  mfaDisabled: 'MFA አልበራም።',
  mfaDescription: 'በAuthenticator መተግበሪያ የሚፈጠር የጊዜ መሠረት ያለው 6 አሃዝ ኮድ ይጠቀሙ።',
  mfaPassword: 'የአሁኑ የይለፍ ቃል',
  mfaEnable: 'MFA አብራ',
  mfaSecret: 'የማዋቀሪያ ሚስጥር',
  mfaSetupHelp: 'ይህን ሚስጥር በAuthenticator መተግበሪያ ያስገቡ፣ ከዚያ የሚፈጠረውን 6 አሃዝ ኮድ ያስገቡ።',
  mfaConfirm: 'ማዋቀሩን አረጋግጥ',
  mfaCode: 'የAuthenticator 6 አሃዝ ኮድ',
  mfaDisable: 'MFA አጥፋ',
  mfaCurrentFactor: 'የአሁኑ MFA ኮድ ወይም ያልተጠቀሙበት የመመለሻ ኮድ',
  recoveryCodes: 'የመመለሻ ኮዶች',
  recoveryRemaining: 'የቀሩ ኮዶች',
  rotateRecovery: 'የመመለሻ ኮዶችን አድስ',
  recoveryNotice: 'እነዚህን ኮዶች በደህና ያስቀምጡ። አንድ ጊዜ ብቻ ይታያሉ።',
  recoveryStored: 'ኮዶቹን አስቀምጫለሁ',
  sessionsScope: 'ይህ ዝርዝር በመለያዎ ላይ የተመዘገቡ የመሣሪያ ክፍለ ጊዜዎችን ያሳያል። ሁሉንም የድር አሳሽ ግንኙነቶች አይወክልም።',
  sessions: 'የተመዘገቡ መሣሪያዎች',
  current: 'ይህ መሣሪያ',
  revoke: 'ክፍለ ጊዜውን ዝጋ',
  noSessions: 'የተመዘገቡ የመሣሪያ ክፍለ ጊዜዎች የሉም።',
  loading: 'በመጫን ላይ…',
  showPassword: 'የይለፍ ቃሉን አሳይ',
  hidePassword: 'የይለፍ ቃሉን ደብቅ',
} : {
  title: 'Account center',
  subtitle: 'Manage your personal information, preferences and security settings.',
  profile: 'Profile',
  preferences: 'Preferences',
  security: 'Security',
  social: 'Social & privacy',
  socialInfo: 'Personal social profiles, connected accounts and privacy controls will be delivered in a separately verified work package. No provider authorization is active in this release.',
  firstAm: 'First name (Amharic)',
  firstEn: 'First name (English)',
  fatherAm: 'Father name (Amharic)',
  fatherEn: 'Father name (English)',
  grandfatherAm: 'Grandfather name (Amharic)',
  grandfatherEn: 'Grandfather name (English)',
  address: 'Address',
  email: 'Email',
  avatar: 'Profile photo',
  uploadAvatar: 'Change photo',
  removeAvatar: 'Remove photo',
  avatarHelp: 'JPG, PNG or WebP · up to 2 MB',
  emailVerified: 'Email verified',
  emailUnverified: 'Email not verified',
  resendVerification: 'Resend verification email',
  emailSent: 'Verification email sent.',
  phone: 'Phone',
  phoneVerified: 'Phone verified',
  phoneUnverified: 'Phone not verified',
  phoneUnavailable: 'SMS verification is not available until the SMS provider is integrated.',
  changeContact: 'Change sign-in contact',
  contactType: 'Contact to change',
  newEmail: 'New email address',
  newPhone: 'New phone number (E.164)',
  sendCode: 'Send security code',
  securityCode: 'Six-digit security code',
  confirmIdentity: 'Verify and update',
  identityChangeInfo: 'A security code is sent to your current verified email. Changing a sign-in identifier revokes all active sessions and requires you to sign in again.',
  identityCodeSent: 'A security code was sent to:',
  save: 'Save changes',
  density: 'Content density',
  comfortable: 'Comfortable',
  compact: 'Compact',
  emailNotifications: 'Email notifications',
  pushNotifications: 'Device notifications',
  inAppUnreadOnly: 'Show only unread items in the notification center',
  channelAvailability: 'Email and device-delivery choices are saved; delivery is available only when the corresponding provider is configured.',
  dashboard: 'Default landing page',
  overview: 'Overview',
  calendar: 'Calendar',
  currentPassword: 'Current password',
  newPassword: 'New password',
  confirmPassword: 'Confirm new password',
  changePassword: 'Change password',
  mfaTitle: 'Multi-factor authentication',
  mfaEnabled: 'MFA is enabled.',
  mfaDisabled: 'MFA is not enabled.',
  mfaDescription: 'Use a time-based six-digit code generated by an authenticator app.',
  mfaPassword: 'Current password',
  mfaEnable: 'Enable MFA',
  mfaSecret: 'Setup secret',
  mfaSetupHelp: 'Enter this secret in your authenticator app, then enter the six-digit code it generates.',
  mfaConfirm: 'Confirm setup',
  mfaCode: 'Authenticator six-digit code',
  mfaDisable: 'Disable MFA',
  mfaCurrentFactor: 'Current MFA code or an unused recovery code',
  recoveryCodes: 'Recovery codes',
  recoveryRemaining: 'Codes remaining',
  rotateRecovery: 'Regenerate recovery codes',
  recoveryNotice: 'Store these codes securely. They are shown only once.',
  recoveryStored: 'I have stored these codes',
  sessionsScope: 'This list shows recognized device sessions registered to your account. It does not represent every browser login context.',
  sessions: 'Recognized device sessions',
  current: 'This device',
  revoke: 'Revoke session',
  noSessions: 'No recognized device sessions.',
  loading: 'Loading…',
  showPassword: 'Show password',
  hidePassword: 'Hide password',
});

function setTab(value: AccountTab): void {
  tab.value = value;
  void router.replace({ query: { ...route.query, tab: value } });
}

watch(() => route.query.tab, (value) => {
  if (value === 'profile' || value === 'preferences' || value === 'security' || value === 'social') tab.value = value;
}, { immediate: true });

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const [nextProfile, nextPreferences, nextSessions, nextMfaStatus] = await Promise.all([
      fetchAccountProfile(),
      fetchAccountPreferences(),
      fetchAccountSessions(),
      fetchAccountMfaStatus(),
    ]);
    profile.value = nextProfile;
    Object.assign(preferences, nextPreferences);
    sessions.value = nextSessions.filter((session) => session.revoked_at === null);
    mfaStatus.value = nextMfaStatus;
  } catch {
    error.value = isAm.value
      ? 'የመለያ መረጃን ማግኘት አልተቻለም። እባክዎ እንደገና ይሞክሩ።'
      : 'Account information could not be loaded. Please try again.';
  } finally {
    loading.value = false;
  }
}

function resetIdentityChallenge(): void {
  identityChange.challenge_token = '';
  identityChange.code = '';
  identityChange.destination = '';
}

async function requestIdentityChangeCode(): Promise<void> {
  if (saving.value || !profile.value || !identityChange.value.trim()) return;
  if (!profile.value.email_verified_at) {
    error.value = isAm.value
      ? 'የመግቢያ መረጃ ለመቀየር መጀመሪያ የአሁኑን ኢሜይል ያረጋግጡ።'
      : 'Verify your current email before changing a sign-in identifier.';
    return;
  }
  if (
    (identityChange.field === 'email' && identityChange.value.trim().toLowerCase() === profile.value.email.toLowerCase()) ||
    (identityChange.field === 'mobile_number' && identityChange.value.trim() === (profile.value.phone || ''))
  ) {
    error.value = isAm.value ? 'አዲሱ መረጃ ከአሁኑ ጋር አንድ ነው።' : 'The new contact is the same as the current one.';
    return;
  }
  saving.value = true;
  error.value = '';
  notice.value = '';
  resetIdentityChallenge();
  try {
    const challenge = await requestAccountIdentityChallenge(identityChange.field, identityChange.value.trim());
    identityChange.challenge_token = challenge.challenge_token;
    identityChange.destination = challenge.destination;
    notice.value = `${copy.value.identityCodeSent} ${challenge.destination}`;
  } catch {
    error.value = isAm.value
      ? 'የደህንነት ኮዱን መላክ አልተቻለም። የአሁኑ ኢሜይል መረጋገጡን ያረጋግጡ።'
      : 'The security code could not be sent. Confirm that your current email is verified.';
  } finally {
    saving.value = false;
  }
}

async function confirmIdentityChange(): Promise<void> {
  if (saving.value || !profile.value || !identityChange.challenge_token || !/^\d{6}$/.test(identityChange.code)) return;
  saving.value = true;
  error.value = '';
  notice.value = '';
  try {
    const proof = await verifyAccountIdentityChallenge({
      field: identityChange.field,
      value: identityChange.value.trim(),
      code: identityChange.code,
      challenge_token: identityChange.challenge_token,
    });
    const result = await changeAccountIdentity({
      field: identityChange.field,
      value: identityChange.value.trim(),
      step_up_token: proof.step_up_token,
    });
    if (result.identity_updated && result.login_required) {
      auth.clearSession();
      await router.replace('/login');
      return;
    }
  } catch {
    resetIdentityChallenge();
    error.value = isAm.value
      ? 'ማረጋገጫው ወይም የመግቢያ መረጃ ለውጡ አልተሳካም። አዲስ ኮድ ጠይቀው እንደገና ይሞክሩ።'
      : 'Verification or contact update failed. Request a new code and try again.';
  } finally {
    saving.value = false;
  }
}

async function uploadAvatar(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file || saving.value || !profile.value) return;
  saving.value = true;
  error.value = '';
  notice.value = '';
  try {
    const result = await uploadAccountAvatar(file);
    profile.value.avatar_url = result.avatar_url;
    notice.value = isAm.value ? 'የመገለጫ ፎቶዎ ተቀይሯል።' : 'Profile photo updated.';
  } catch {
    error.value = isAm.value ? 'የመገለጫ ፎቶውን መጫን አልተቻለም። JPG፣ PNG ወይም WebP እና ከ2 MB በታች ይጠቀሙ።' : 'Photo upload failed. Use a JPG, PNG or WebP image up to 2 MB.';
  } finally {
    input.value = '';
    saving.value = false;
  }
}

async function removeAvatar(): Promise<void> {
  if (saving.value || !profile.value) return;
  saving.value = true;
  error.value = '';
  notice.value = '';
  try {
    await removeAccountAvatar();
    profile.value.avatar_url = null;
    notice.value = isAm.value ? 'የመገለጫ ፎቶዎ ተወግዷል።' : 'Profile photo removed.';
  } catch {
    error.value = isAm.value ? 'ፎቶውን ማስወገድ አልተቻለም።' : 'The profile photo could not be removed.';
  } finally {
    saving.value = false;
  }
}

async function resendEmailVerification(): Promise<void> {
  if (saving.value || !profile.value || profile.value.email_verified_at) return;
  saving.value = true;
  error.value = '';
  notice.value = '';
  try {
    await resendAccountEmailVerification();
    notice.value = copy.value.emailSent;
  } catch {
    error.value = isAm.value ? 'የማረጋገጫ ኢሜይሉን መላክ አልተቻለም። በኋላ ይሞክሩ።' : 'The verification email could not be sent. Please try again later.';
  } finally {
    saving.value = false;
  }
}

async function saveProfile(): Promise<void> {
  if (!profile.value || saving.value) return;
  saving.value = true;
  error.value = '';
  notice.value = '';
  try {
    await updateAccountProfile({
      first_name_am: profile.value.first_name_am,
      first_name_en: profile.value.first_name_en,
      father_name_am: profile.value.father_name_am,
      father_name_en: profile.value.father_name_en,
      grandfather_name_am: profile.value.grandfather_name_am,
      grandfather_name_en: profile.value.grandfather_name_en,
      address: profile.value.address,
    });
    auth.setUser(await fetchCurrentUser());
    notice.value = isAm.value ? 'የግል መረጃዎ ተቀምጧል።' : 'Profile changes saved.';
    profile.value = await fetchAccountProfile();
  } catch {
    error.value = isAm.value ? 'መረጃውን ማስቀመጥ አልተቻለም።' : 'Profile changes could not be saved.';
  } finally {
    saving.value = false;
  }
}

async function savePreferences(): Promise<void> {
  if (saving.value) return;
  saving.value = true;
  error.value = '';
  notice.value = '';
  try {
    const saved = await updateAccountPreferences({
      density: preferences.density,
      notifications: { ...preferences.notifications },
      dashboard: { ...preferences.dashboard },
    });
    Object.assign(preferences, saved);
    notice.value = isAm.value ? 'ምርጫዎችዎ ተቀምጠዋል።' : 'Preferences saved.';
  } catch {
    error.value = isAm.value ? 'ምርጫዎችን ማስቀመጥ አልተቻለም።' : 'Preferences could not be saved.';
  } finally {
    saving.value = false;
  }
}

async function changePassword(): Promise<void> {
  if (saving.value) return;
  saving.value = true;
  error.value = '';
  notice.value = '';
  try {
    const result = await updateAccountPassword({ ...password });
    if (result.login_required) {
      auth.clearSession();
      await router.push('/login');
    }
  } catch {
    error.value = isAm.value
      ? 'የይለፍ ቃሉን መቀየር አልተቻለም። የአሁኑን የይለፍ ቃል እና ማረጋገጫውን ያረጋግጡ።'
      : 'Password change failed. Check your current password and confirmation.';
  } finally {
    saving.value = false;
  }
}

async function startMfaEnrollment(): Promise<void> {
  if (saving.value || !mfaForm.password) return;
  saving.value = true;
  error.value = '';
  notice.value = '';
  try {
    mfaEnrollment.value = await beginAccountTotpEnrollment({ password: mfaForm.password });
    mfaForm.password = '';
    mfaForm.confirmation_code = '';
    notice.value = isAm.value
      ? 'የMFA ማዋቀሪያ ተጀምሯል። ሚስጥሩን በAuthenticator ያስገቡ።'
      : 'MFA setup started. Add the secret to your authenticator app.';
  } catch {
    error.value = isAm.value ? 'የMFA ማዋቀር መጀመር አልተቻለም። የአሁኑን የይለፍ ቃል ያረጋግጡ።' : 'MFA setup could not start. Check your current password.';
  } finally {
    saving.value = false;
  }
}

async function confirmMfaEnrollment(): Promise<void> {
  if (saving.value || !/^\d{6}$/.test(mfaForm.confirmation_code)) return;
  saving.value = true;
  error.value = '';
  notice.value = '';
  try {
    const result = await confirmAccountTotpEnrollment(mfaForm.confirmation_code);
    recoveryCodes.value = result.recovery_codes;
    mfaEnrollment.value = null;
    mfaForm.confirmation_code = '';
    mfaStatus.value = await fetchAccountMfaStatus();
    notice.value = result.recovery_codes_notice || copy.value.recoveryNotice;
  } catch {
    error.value = isAm.value ? 'የAuthenticator ኮዱ ትክክል አይደለም ወይም ማዋቀሩ ጊዜው አልፎበታል።' : 'The authenticator code is invalid or the setup has expired.';
  } finally {
    saving.value = false;
  }
}

async function disableMfa(): Promise<void> {
  if (saving.value || !/^\d{6}$/.test(mfaForm.disable_code)) return;
  saving.value = true;
  error.value = '';
  notice.value = '';
  try {
    await disableAccountTotp(mfaForm.disable_code);
    mfaForm.disable_code = '';
    recoveryCodes.value = [];
    mfaStatus.value = await fetchAccountMfaStatus();
    notice.value = isAm.value ? 'MFA ጠፍቷል።' : 'MFA has been disabled.';
  } catch {
    error.value = isAm.value ? 'MFA ማጥፋት አልተቻለም። አዲስ የAuthenticator ኮድ ይሞክሩ።' : 'MFA could not be disabled. Try a current authenticator code.';
  } finally {
    saving.value = false;
  }
}

async function regenerateRecoveryCodes(): Promise<void> {
  if (saving.value || !mfaForm.rotate_code.trim()) return;
  saving.value = true;
  error.value = '';
  notice.value = '';
  try {
    const result = await rotateAccountRecoveryCodes(mfaForm.rotate_code.trim());
    recoveryCodes.value = result.recovery_codes;
    mfaForm.rotate_code = '';
    mfaStatus.value = await fetchAccountMfaStatus();
    notice.value = result.recovery_codes_notice || copy.value.recoveryNotice;
  } catch {
    error.value = isAm.value ? 'የመመለሻ ኮዶችን ማደስ አልተቻለም። የአሁኑን MFA ወይም የመመለሻ ኮድ ያረጋግጡ።' : 'Recovery codes could not be regenerated. Verify your current MFA or recovery code.';
  } finally {
    saving.value = false;
  }
}

async function revokeSession(sessionId: string): Promise<void> {
  if (saving.value) return;
  saving.value = true;
  error.value = '';
  try {
    await revokeAccountSession(sessionId);
    sessions.value = sessions.value.filter((session) => session.session_id !== sessionId);
    notice.value = isAm.value ? 'የመሣሪያ ክፍለ ጊዜው ተዘግቷል።' : 'Device session revoked.';
  } catch {
    error.value = isAm.value ? 'ክፍለ ጊዜውን መዝጋት አልተቻለም።' : 'The session could not be revoked.';
  } finally {
    saving.value = false;
  }
}

onMounted(load);
</script>

<template>
  <main class="account-center" :lang="isAm ? 'am' : 'en'" :data-density="preferences.density">
    <header class="account-center__hero">
      <div class="account-center__eyebrow">{{ isAm ? 'ዓርና · መለያ' : 'ARNA · ACCOUNT' }}</div>
      <h1>{{ copy.title }}</h1>
      <p>{{ copy.subtitle }}</p>
      <div class="account-center__identity" v-if="profile">
        <span class="account-center__avatar"><img v-if="profile.avatar_url" :src="profile.avatar_url" :alt="profile.name" /><span v-else>{{ profile.name.slice(0, 1) }}</span></span>
        <span><strong>{{ profile.name }}</strong><small>{{ profile.email }}</small></span>
      </div>
    </header>

    <nav class="account-center__tabs" :aria-label="copy.title">
      <button type="button" :aria-current="tab === 'profile' ? 'page' : undefined" @click="setTab('profile')">{{ copy.profile }}</button>
      <button type="button" :aria-current="tab === 'preferences' ? 'page' : undefined" @click="setTab('preferences')">{{ copy.preferences }}</button>
      <button type="button" :aria-current="tab === 'security' ? 'page' : undefined" @click="setTab('security')">{{ copy.security }}</button>
      <button type="button" :aria-current="tab === 'social' ? 'page' : undefined" @click="setTab('social')">{{ copy.social }}</button>
    </nav>

    <p v-if="loading" class="account-center__message" role="status">{{ copy.loading }}</p>
    <p v-if="error" class="account-center__message account-center__message--error" role="alert">{{ error }}</p>
    <p v-if="notice" class="account-center__message account-center__message--success" role="status">{{ notice }}</p>

    <section v-if="!loading && tab === 'profile' && profile" class="account-center__panel">
      <div class="account-center__section-heading">
        <h2>{{ copy.profile }}</h2>
        <p>{{ isAm ? 'የስም መረጃዎ በሁለቱም ቋንቋዎች ሊታደስ ይችላል።' : 'Maintain your name in both supported languages.' }}</p>
      </div>
      <div class="account-center__avatar-editor">
        <div class="account-center__avatar-preview">
          <img v-if="profile.avatar_url" :src="profile.avatar_url" :alt="profile.name" />
          <span v-else>{{ profile.name.slice(0, 1) }}</span>
        </div>
        <div>
          <h3>{{ copy.avatar }}</h3>
          <p>{{ copy.avatarHelp }}</p>
          <input ref="avatarInput" class="account-center__file-input" type="file" accept="image/jpeg,image/png,image/webp" @change="uploadAvatar" />
          <button class="account-center__secondary" type="button" :disabled="saving" @click="avatarInput?.click()">{{ copy.uploadAvatar }}</button>
          <button v-if="profile.avatar_url" class="account-center__secondary" type="button" :disabled="saving" @click="removeAvatar">{{ copy.removeAvatar }}</button>
        </div>
      </div>
      <div class="account-center__fields">
        <label>{{ copy.firstAm }}<input v-model="profile.first_name_am" maxlength="100" /></label>
        <label>{{ copy.firstEn }}<input v-model="profile.first_name_en" maxlength="100" /></label>
        <label>{{ copy.fatherAm }}<input v-model="profile.father_name_am" maxlength="100" /></label>
        <label>{{ copy.fatherEn }}<input v-model="profile.father_name_en" maxlength="100" /></label>
        <label>{{ copy.grandfatherAm }}<input v-model="profile.grandfather_name_am" maxlength="100" /></label>
        <label>{{ copy.grandfatherEn }}<input v-model="profile.grandfather_name_en" maxlength="100" /></label>
        <label class="account-center__field--wide">{{ copy.address }}<input v-model="profile.address" maxlength="255" /></label>
        <label class="account-center__field--wide">{{ copy.email }}<input :value="profile.email" disabled /></label>
      </div>
      <button class="account-center__primary" type="button" :disabled="saving" @click="saveProfile">{{ copy.save }}</button>
      <div class="account-center__contact-grid">
        <section>
          <h3>{{ copy.email }}</h3>
          <p>{{ profile.email }}</p>
          <span :class="profile.email_verified_at ? 'account-center__verified' : 'account-center__unverified'">{{ profile.email_verified_at ? copy.emailVerified : copy.emailUnverified }}</span>
          <button v-if="!profile.email_verified_at" class="account-center__secondary" type="button" :disabled="saving" @click="resendEmailVerification">{{ copy.resendVerification }}</button>
        </section>
        <section>
          <h3>{{ copy.phone }}</h3>
          <p>{{ profile.phone || '—' }}</p>
          <span :class="profile.phone_is_verified ? 'account-center__verified' : 'account-center__unverified'">{{ profile.phone_is_verified ? copy.phoneVerified : copy.phoneUnverified }}</span>
          <small>{{ copy.phoneUnavailable }}</small>
        </section>
      </div>
      <form class="account-center__identity-change" @submit.prevent="requestIdentityChangeCode">
        <h3>{{ copy.changeContact }}</h3>
        <p>{{ copy.identityChangeInfo }}</p>
        <div class="account-center__fields">
          <label>{{ copy.contactType }}
            <select v-model="identityChange.field" @change="resetIdentityChallenge">
              <option value="email">{{ copy.email }}</option>
              <option value="mobile_number">{{ copy.phone }}</option>
            </select>
          </label>
          <label>{{ identityChange.field === 'email' ? copy.newEmail : copy.newPhone }}
            <input v-model="identityChange.value" :type="identityChange.field === 'email' ? 'email' : 'tel'" :maxlength="identityChange.field === 'email' ? 255 : 16" :placeholder="identityChange.field === 'mobile_number' ? '+251911234567' : undefined" required @input="resetIdentityChallenge" />
          </label>
        </div>
        <button class="account-center__secondary" type="submit" :disabled="saving || !profile.email_verified_at">{{ copy.sendCode }}</button>
      </form>
      <form v-if="identityChange.challenge_token" class="account-center__identity-change" @submit.prevent="confirmIdentityChange">
        <p>{{ copy.identityCodeSent }} <strong>{{ identityChange.destination }}</strong></p>
        <label>{{ copy.securityCode }}<input v-model="identityChange.code" type="text" inputmode="numeric" autocomplete="one-time-code" minlength="6" maxlength="6" pattern="[0-9]{6}" required /></label>
        <button class="account-center__primary" type="submit" :disabled="saving || identityChange.code.length !== 6">{{ copy.confirmIdentity }}</button>
      </form>

    </section>

    <section v-if="!loading && tab === 'preferences'" class="account-center__panel">
      <div class="account-center__section-heading"><h2>{{ copy.preferences }}</h2></div>
      <div class="account-center__fields">
        <label>{{ copy.density }}
          <select v-model="preferences.density">
            <option value="comfortable">{{ copy.comfortable }}</option><option value="compact">{{ copy.compact }}</option>
          </select>
        </label>
        <label>{{ copy.dashboard }}
          <select v-model="preferences.dashboard.default_view">
            <option value="overview">{{ copy.overview }}</option><option value="calendar">{{ copy.calendar }}</option>
          </select>
        </label>
        <p class="account-center__field--wide">{{ copy.channelAvailability }}</p>
        <label class="account-center__toggle"><input v-model="preferences.notifications.email" type="checkbox" />{{ copy.emailNotifications }}</label>
        <label class="account-center__toggle"><input v-model="preferences.notifications.push" type="checkbox" />{{ copy.pushNotifications }}</label>
        <label class="account-center__toggle account-center__field--wide"><input v-model="preferences.notifications.in_app_unread_only" type="checkbox" />{{ copy.inAppUnreadOnly }}</label>
      </div>
      <button class="account-center__primary" type="button" :disabled="saving" @click="savePreferences">{{ copy.save }}</button>
    </section>

    <section v-if="!loading && tab === 'security'" class="account-center__panel">
      <div class="account-center__section-heading"><h2>{{ copy.security }}</h2></div>
      <form class="account-center__fields" @submit.prevent="changePassword">
        <label class="account-center__field--wide">{{ copy.currentPassword }}<input v-model="password.current_password" :type="showCurrentPassword ? 'text' : 'password'" autocomplete="current-password" required /></label>
        <button class="account-center__reveal" type="button" :aria-pressed="showCurrentPassword" @click="showCurrentPassword = !showCurrentPassword">{{ showCurrentPassword ? copy.hidePassword : copy.showPassword }}</button>
        <label>{{ copy.newPassword }}<input v-model="password.password" :type="showNewPassword ? 'text' : 'password'" minlength="6" autocomplete="new-password" required /></label>
        <button class="account-center__reveal" type="button" :aria-pressed="showNewPassword" @click="showNewPassword = !showNewPassword">{{ showNewPassword ? copy.hidePassword : copy.showPassword }}</button>
        <label>{{ copy.confirmPassword }}<input v-model="password.password_confirmation" :type="showConfirmedPassword ? 'text' : 'password'" minlength="6" autocomplete="new-password" required /></label>
        <button class="account-center__reveal" type="button" :aria-pressed="showConfirmedPassword" @click="showConfirmedPassword = !showConfirmedPassword">{{ showConfirmedPassword ? copy.hidePassword : copy.showPassword }}</button>
        <div class="account-center__field--wide"><button class="account-center__primary" type="submit" :disabled="saving">{{ copy.changePassword }}</button></div>
      </form>

      <div class="account-center__sessions account-center__mfa">
        <h3>{{ copy.mfaTitle }}</h3>
        <p>{{ mfaStatus?.mfa_enabled ? copy.mfaEnabled : copy.mfaDisabled }}</p>
        <p>{{ copy.mfaDescription }}</p>

        <form v-if="!mfaStatus?.mfa_enabled && !mfaEnrollment" class="account-center__identity-change" @submit.prevent="startMfaEnrollment">
          <label>{{ copy.mfaPassword }}<input v-model="mfaForm.password" type="password" autocomplete="current-password" required /></label>
          <button class="account-center__primary" type="submit" :disabled="saving || !mfaForm.password">{{ copy.mfaEnable }}</button>
        </form>

        <div v-if="mfaEnrollment" class="account-center__identity-change">
          <h4>{{ copy.mfaSecret }}</h4>
          <p>{{ copy.mfaSetupHelp }}</p>
          <code class="account-center__mfa-secret">{{ mfaEnrollment.secret }}</code>
          <form @submit.prevent="confirmMfaEnrollment">
            <label>{{ copy.mfaCode }}<input v-model="mfaForm.confirmation_code" type="text" inputmode="numeric" autocomplete="one-time-code" minlength="6" maxlength="6" pattern="[0-9]{6}" required /></label>
            <button class="account-center__primary" type="submit" :disabled="saving || mfaForm.confirmation_code.length !== 6">{{ copy.mfaConfirm }}</button>
          </form>
        </div>

        <div v-if="mfaStatus?.mfa_enabled" class="account-center__identity-change">
          <p>{{ copy.recoveryRemaining }}: <strong>{{ mfaStatus.recovery_codes_remaining }}</strong></p>
          <form @submit.prevent="regenerateRecoveryCodes">
            <label>{{ copy.mfaCurrentFactor }}<input v-model="mfaForm.rotate_code" type="text" autocomplete="one-time-code" required /></label>
            <button class="account-center__secondary" type="submit" :disabled="saving || !mfaForm.rotate_code.trim()">{{ copy.rotateRecovery }}</button>
          </form>
          <form @submit.prevent="disableMfa">
            <label>{{ copy.mfaCode }}<input v-model="mfaForm.disable_code" type="text" inputmode="numeric" autocomplete="one-time-code" minlength="6" maxlength="6" pattern="[0-9]{6}" required /></label>
            <button class="account-center__secondary" type="submit" :disabled="saving || mfaForm.disable_code.length !== 6">{{ copy.mfaDisable }}</button>
          </form>
        </div>

        <div v-if="recoveryCodes.length" class="account-center__identity-change" aria-live="polite">
          <h4>{{ copy.recoveryCodes }}</h4>
          <p>{{ copy.recoveryNotice }}</p>
          <ul><li v-for="code in recoveryCodes" :key="code"><code>{{ code }}</code></li></ul>
          <button class="account-center__secondary" type="button" @click="recoveryCodes = []">{{ copy.recoveryStored }}</button>
        </div>
      </div>

      <div class="account-center__sessions">
        <h3>{{ copy.sessions }}</h3>
        <p>{{ copy.sessionsScope }}</p>
        <p v-if="sessions.length === 0">{{ copy.noSessions }}</p>
        <article v-for="session in sessions" :key="session.session_id" class="account-center__session">
          <div><strong>{{ session.device_label || session.platform }}</strong><small>{{ session.platform }} · {{ session.app_version || '—' }} · {{ session.last_seen_at || session.created_at || '—' }} · {{ session.expires_at || '—' }}</small></div>
          <span v-if="session.is_current" class="account-center__current">{{ copy.current }}</span>
          <button v-else type="button" :disabled="saving" @click="revokeSession(session.session_id)">{{ copy.revoke }}</button>
        </article>
      </div>
    </section>
    <section v-if="!loading && tab === 'social'" class="account-center__panel">
      <div class="account-center__section-heading">
        <h2>{{ copy.social }}</h2>
        <p>{{ copy.socialInfo }}</p>
      </div>
    </section>
  </main>
</template>

<style scoped>
.account-center{max-width:70rem;margin:0 auto;padding:var(--arna-space-8);color:var(--arna-color-text-primary)}
.account-center__hero{position:relative;isolation:isolate;overflow:hidden;border:1px solid var(--arna-color-border-subtle);border-radius:var(--arna-radius-xl);padding:clamp(var(--arna-space-6),4vw,var(--arna-space-12));background:linear-gradient(125deg,var(--arna-color-surface-raised),var(--arna-color-surface-subtle));box-shadow:var(--arna-shadow-elevation-1)}
.account-center__hero:after{content:"";position:absolute;z-index:-1;width:15rem;height:15rem;border:1px solid var(--arna-color-border-brand);border-radius:var(--arna-radius-full);right:-5rem;bottom:-9rem;box-shadow:0 0 0 1.75rem var(--arna-color-surface-subtle),0 0 0 3.6rem var(--arna-color-surface-page)}
.account-center__eyebrow{font-size:.75rem;font-weight:800;letter-spacing:.12em;color:var(--arna-color-text-brand)}
.account-center h1{font-size:clamp(1.8rem,4vw,2.7rem);margin:var(--arna-space-3) 0 var(--arna-space-2);letter-spacing:-.035em}
.account-center__hero p{margin:0;color:var(--arna-color-text-secondary);max-width:52rem}
.account-center__identity{display:flex;align-items:center;gap:var(--arna-space-3);margin-top:var(--arna-space-6)}
.account-center__avatar{display:grid;place-items:center;width:2.9rem;height:2.9rem;overflow:hidden;border-radius:var(--arna-radius-lg);background:var(--arna-color-action-primary);color:var(--arna-color-text-inverse);font-weight:800;font-size:1.2rem}.account-center__avatar img{width:100%;height:100%;object-fit:cover}
 .account-center__identity strong,.account-center__identity small{display:block}
.account-center__identity small{color:var(--arna-color-text-secondary);margin-top:var(--arna-space-1)}
.account-center__tabs{display:flex;gap:var(--arna-space-2);flex-wrap:wrap;margin:var(--arna-space-5) 0}
.account-center__tabs button,.account-center__session button{border:1px solid var(--arna-color-border-default);background:var(--arna-color-surface-raised);color:var(--arna-color-text-primary);border-radius:var(--arna-radius-md);padding:var(--arna-space-3) var(--arna-space-4);font:inherit;font-weight:700;cursor:pointer}
.account-center__tabs button[aria-current="page"]{background:var(--arna-color-action-primary);color:var(--arna-color-text-inverse);border-color:var(--arna-color-action-primary)}
.account-center__panel{border:1px solid var(--arna-color-border-subtle);border-radius:var(--arna-radius-xl);background:var(--arna-color-surface-raised);padding:var(--arna-space-8);box-shadow:var(--arna-shadow-elevation-1)}
.account-center__section-heading{margin-bottom:var(--arna-space-5)}
.account-center__section-heading h2{margin:0 0 var(--arna-space-2);font-size:1.3rem}
.account-center__section-heading p{margin:0;color:var(--arna-color-text-secondary)}
.account-center__fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--arna-space-4)}
.account-center__fields label{display:flex;flex-direction:column;gap:var(--arna-space-2);font-size:.9rem;font-weight:700;color:var(--arna-color-text-secondary)}
.account-center__fields input,.account-center__fields select{width:100%;box-sizing:border-box;border:1px solid var(--arna-color-border-default);border-radius:var(--arna-radius-md);padding:var(--arna-space-3) var(--arna-space-4);background:var(--arna-color-surface-page);color:var(--arna-color-text-primary);font:inherit;font-weight:500;min-height:2.75rem}
.account-center__fields input:focus,.account-center__fields select:focus{outline:3px solid var(--arna-color-state-focus-ring);outline-offset:2px;border-color:var(--arna-color-border-focus)}
.account-center__fields input:disabled{background:var(--arna-color-surface-disabled);color:var(--arna-color-text-disabled)}
.account-center__field--wide{grid-column:1/-1}
.account-center__toggle{flex-direction:row!important;align-items:center;gap:var(--arna-space-3)!important;min-height:2.75rem}
.account-center__toggle input{width:1.1rem;height:1.1rem;min-height:0;accent-color:var(--arna-color-action-primary)}
.account-center__primary{margin-top:var(--arna-space-5);border:0;border-radius:var(--arna-radius-md);background:var(--arna-color-action-primary);color:var(--arna-color-text-inverse);padding:var(--arna-space-3) var(--arna-space-5);font:inherit;font-weight:800;cursor:pointer;box-shadow:var(--arna-shadow-elevation-1)}
.account-center__primary:hover{background:var(--arna-color-action-primary-hover)}
.account-center__primary:disabled,.account-center__session button:disabled{opacity:.55;cursor:wait}
.account-center__reveal{justify-self:start;border:0;background:transparent;color:var(--arna-color-action-link);font:inherit;font-size:.85rem;font-weight:700;cursor:pointer}
.account-center__message{padding:var(--arna-space-3) var(--arna-space-4);border-radius:var(--arna-radius-md);background:var(--arna-color-surface-info);color:var(--arna-color-text-info)}
.account-center__message--error{background:var(--arna-color-surface-danger);color:var(--arna-color-text-danger)}
.account-center__message--success{background:var(--arna-color-surface-success);color:var(--arna-color-text-success)}
.account-center__avatar-editor{display:flex;align-items:center;gap:var(--arna-space-4);margin:var(--arna-space-5) 0}
.account-center__avatar-preview{display:grid;place-items:center;flex:0 0 5rem;width:5rem;height:5rem;overflow:hidden;border-radius:var(--arna-radius-full);background:var(--arna-color-action-primary);color:var(--arna-color-text-inverse);font-size:2rem;font-weight:800}
.account-center__avatar-preview img{width:100%;height:100%;object-fit:cover}
.account-center__avatar-editor h3,.account-center__contact-grid h3{margin:0 0 var(--arna-space-1)}
.account-center__avatar-editor p,.account-center__contact-grid p{margin:0 0 var(--arna-space-2);color:var(--arna-color-text-secondary)}
.account-center__file-input{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}
.account-center__secondary{margin:var(--arna-space-2) var(--arna-space-2) 0 0;border:1px solid var(--arna-color-border-default);border-radius:var(--arna-radius-md);background:var(--arna-color-surface-raised);color:var(--arna-color-text-primary);padding:var(--arna-space-2) var(--arna-space-3);font:inherit;font-weight:700;cursor:pointer}
.account-center__secondary:disabled{opacity:.55;cursor:wait}
.account-center__contact-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--arna-space-4);margin-top:var(--arna-space-6);padding-top:var(--arna-space-5);border-top:1px solid var(--arna-color-border-subtle)}
.account-center__contact-grid section{display:flex;flex-direction:column;align-items:flex-start;gap:var(--arna-space-2)}
.account-center__contact-grid small{color:var(--arna-color-text-secondary)}
.account-center__verified,.account-center__unverified{font-size:.8rem;font-weight:800}
.account-center__verified{color:var(--arna-color-text-success)}
.account-center__unverified{color:var(--arna-color-text-warning)}
.account-center__identity-change{margin-top:var(--arna-space-6);padding-top:var(--arna-space-5);border-top:1px solid var(--arna-color-border-subtle)}
.account-center__identity-change h3{margin:0 0 var(--arna-space-2)}
.account-center__identity-change p{color:var(--arna-color-text-secondary)}
.account-center__identity-change label{display:flex;flex-direction:column;gap:var(--arna-space-2);font-size:.9rem;font-weight:700;color:var(--arna-color-text-secondary)}
.account-center__identity-change input,.account-center__identity-change select{width:100%;box-sizing:border-box;border:1px solid var(--arna-color-border-default);border-radius:var(--arna-radius-md);padding:var(--arna-space-3) var(--arna-space-4);background:var(--arna-color-surface-page);color:var(--arna-color-text-primary);font:inherit;min-height:2.75rem}
.account-center__sessions{margin-top:var(--arna-space-8);border-top:1px solid var(--arna-color-border-subtle);padding-top:var(--arna-space-5)}
.account-center__sessions h3{margin:0 0 var(--arna-space-3)}
.account-center__session{display:flex;align-items:center;justify-content:space-between;gap:var(--arna-space-4);padding:var(--arna-space-3) 0;border-top:1px solid var(--arna-color-border-subtle)}
.account-center__session strong,.account-center__session small{display:block}
.account-center__session small{color:var(--arna-color-text-secondary);margin-top:var(--arna-space-1)}
.account-center__current{font-size:.8rem;font-weight:800;color:var(--arna-color-text-success)}
.account-center[data-density="compact"] .account-center__panel{padding:var(--arna-space-5)}
.account-center[data-density="compact"] .account-center__fields{gap:var(--arna-space-3)}
@media(max-width:640px){.account-center{padding:var(--arna-space-4)}.account-center__fields,.account-center__contact-grid{grid-template-columns:1fr}.account-center__field--wide{grid-column:auto}.account-center__session{align-items:flex-start;flex-direction:column}}
</style>
