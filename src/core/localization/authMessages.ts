/** Bilingual authentication UI catalogue. The Amharic strings are preserved verbatim from the six legacy label contracts. */
import { computed } from 'vue';
import { useLocaleStore } from '@/stores/locale';

const am = {
  "login": {
    "formAriaLabel": "ግባ",
    "emailLabel": "የመግቢያ መለያ / Sign-in identifier",
    "identifierHelpText": "ከሚከተሉት አንዱን ያስገቡ፦ ኢሜይል፣ የተጠቃሚ ስም፣ ሞባይል ቁጥር፣ የሰራተኛ ቁጥር፣ የባለአክሲዮን ቁጥር ወይም የWallet ቁጥር። / Enter one: email, username, mobile number, employee ID, shareholder number, or wallet number.",
    "otpOptionLabel": "አንድ ጊዜ የሚጠቀሙበት ኮድ / Use a one-time code",
    "otpChannelLabel": "ኮዱን በየትኛው መንገድ እንላክ? / Send code by",
    "otpEmailOption": "ኢሜይል / Email",
    "otpSmsOption": "SMS",
    "requestOtpLabel": "ኮድ ላክ / Send code",
    "otpInstructions": "የተላከልዎትን አንድ ጊዜ የሚጠቀሙበት ኮድ ያስገቡ። / Enter the one-time code sent to your selected channel.",
    "otpCodeLabel": "የአንድ ጊዜ ኮድ / One-time code",
    "verifyOtpLabel": "ኮዱን አረጋግጥ / Verify code",
    "cancelOtpLabel": "የOTP መግቢያ ሰርዝ / Cancel OTP login",
    "passwordLabel": "የይለፍ ቃል",
    "mfaInstructions": "በAuthenticator መተግበሪያዎ የሚታየውን ኮድ ወይም የመልሶ ማግኛ ኮድ ያስገቡ።",
    "mfaCodeLabel": "የማረጋገጫ ኮድ",
    "verifyMfaLabel": "ኮዱን አረጋግጥ",
    "cancelMfaLabel": "ወደ መግቢያ ተመለስ",
    "showPasswordLabel": "የይለፍ ቃል አሳይ",
    "hidePasswordLabel": "የይለፍ ቃል ደብቅ",
    "capsLockWarning": "Caps Lock በርቷል",
    "rememberMeLabel": "አስታውሰኝ",
    "forgotPasswordLabel": "የይለፍ ቃልዎን ረሱ?",
    "submitLabel": "ግባ",
    "submittingLabel": "በመግባት ላይ…",
    "registerPrompt": "መለያ የለዎትም?",
    "registerActionLabel": "ይመዝገቡ",
    "invalidCredentialsTitle": "የመግቢያ መለያ ወይም የይለፍ ቃል ትክክል አይደለም / Invalid sign-in details",
    "invalidCredentialsMessage": "እባክዎ ያስገቡትን መለያ እና የይለፍ ቃል ያረጋግጡ። / Check your identifier and password, then try again.",
    "rateLimitTitle": "ብዙ ሙከራዎች",
    "rateLimitMessage": "እባክዎ ትንሽ ቆይተው እንደገና ይሞክሩ።",
    "networkErrorTitle": "የኔትወርክ ስህተት",
    "networkErrorMessage": "አገልጋዩን ማግኘት አልቻልንም። ግንኙነትዎን ያረጋግጡ እንደገና ይሞክሩ።",
    "genericErrorTitle": "የሆነ ችግር ተፈጥሯል",
    "genericErrorMessage": "እባክዎ በአጭር ጊዜ ውስጥ እንደገና ይሞክሩ።",
    "requestIdPrefix": "ማጣቀሻ፦",
    "sessionExpiredTitle": "ክፍለ ጊዜዎ አልቋል",
    "sessionExpiredMessage": "እባክዎ እንደገና ይግቡ።"
  },
  "register": {
    "formAriaLabel": "መለያ ይፍጠሩ",
    "nameAmGroupLabel": "ስም በአማርኛ",
    "nameEnGroupLabel": "ስም በእንግሊዝኛ (አማራጭ)",
    "firstNameAmLabel": "የመጀመሪያ ስም",
    "fatherNameAmLabel": "የአባት ስም",
    "grandfatherNameAmLabel": "የአያት ስም",
    "firstNameEnLabel": "First name",
    "fatherNameEnLabel": "Father's name",
    "grandfatherNameEnLabel": "Grandfather's name",
    "atLeastOneNameRequired": "እባክዎ ቢያንስ አንድ ስም ያስገቡ (በአማርኛ ወይም በእንግሊዝኛ)።",
    "emailLabel": "ኢሜይል",
    "passwordLabel": "የይለፍ ቃል",
    "passwordConfirmLabel": "የይለፍ ቃል ያረጋግጡ",
    "passwordHelperText": "ቢያንስ 8 ቁምፊዎች።",
    "showPasswordLabel": "የይለፍ ቃል አሳይ",
    "hidePasswordLabel": "የይለፍ ቃል ደብቅ",
    "capsLockWarning": "Caps Lock በርቷል",
    "submitLabel": "መለያ ይፍጠሩ",
    "submittingLabel": "መለያ በመፍጠር ላይ…",
    "loginPrompt": "መለያ አለዎት?",
    "loginActionLabel": "ግባ",
    "emailTakenTitle": "ይህ ኢሜይል ተመዝግቧል",
    "emailTakenMessage": "ይህ ኢሜይልዎ ከሆነ፣ ይግቡ ወይም ሌላ አድራሻ ይጠቀሙ።",
    "rateLimitTitle": "ብዙ ሙከራዎች",
    "rateLimitMessage": "እባክዎ ትንሽ ቆይተው እንደገና ይሞክሩ።",
    "networkErrorTitle": "የኔትወርክ ስህተት",
    "networkErrorMessage": "አገልጋዩን ማግኘት አልቻልንም። ግንኙነትዎን ያረጋግጡ እንደገና ይሞክሩ።",
    "genericErrorTitle": "የሆነ ችግር ተፈጥሯል",
    "genericErrorMessage": "እባክዎ በአጭር ጊዜ ውስጥ እንደገና ይሞክሩ።",
    "requestIdPrefix": "ማጣቀሻ፦"
  },
  "forgotPassword": {
    "formAriaLabel": "የይለፍ ቃል ማስጀመሪያ ይጠይቁ",
    "emailLabel": "ኢሜይል",
    "submitLabel": "ማስፈንጠሪያ ላክ",
    "submittingLabel": "በመላክ ላይ…",
    "successTitle": "ገቢ ሳጥንዎን ይመልከቱ",
    "successMessage": "ለ {email} መለያ ካለ፣ የይለፍ ቃል ማስጀመሪያ አገናኝ ልከናል። ገቢ ሳጥንዎን እና የ spam አቃፊዎን ይመልከቱ።",
    "tryAnotherEmailLabel": "ሌላ ኢሜይል ይሞክሩ",
    "backToLoginLabel": "ወደ መግቢያ ይመለሱ",
    "rateLimitTitle": "ብዙ ሙከራዎች",
    "rateLimitMessage": "እባክዎ ትንሽ ቆይተው እንደገና ይሞክሩ።",
    "networkErrorTitle": "የኔትወርክ ስህተት",
    "networkErrorMessage": "አገልጋዩን ማግኘት አልቻልንም። ግንኙነትዎን ያረጋግጡ እንደገና ይሞክሩ።",
    "genericErrorTitle": "የሆነ ችግር ተፈጥሯል",
    "genericErrorMessage": "እባክዎ በአጭር ጊዜ ውስጥ እንደገና ይሞክሩ።",
    "requestIdPrefix": "ማጣቀሻ፦"
  },
  "resetPassword": {
    "formAriaLabel": "የይለፍ ቃልዎን ያስጀምሩ",
    "emailLabel": "ኢሜይል",
    "emailReadonlyHint": "ይህ አድራሻ በተከተሉት የማስጀመሪያ አገናኝ ተዘጋጅቷል።",
    "passwordLabel": "አዲስ የይለፍ ቃል",
    "passwordHelperText": "ቢያንስ 8 ቁምፊዎች።",
    "passwordConfirmLabel": "አዲሱን የይለፍ ቃል ያረጋግጡ",
    "showPasswordLabel": "የይለፍ ቃል አሳይ",
    "hidePasswordLabel": "የይለፍ ቃል ደብቅ",
    "capsLockWarning": "Caps Lock በርቷል",
    "submitLabel": "የይለፍ ቃል አስጀምር",
    "submittingLabel": "በማስጀመር ላይ…",
    "backToLoginLabel": "ወደ መግቢያ ይመለሱ",
    "successTitle": "የይለፍ ቃልዎ ተቀይሯል",
    "successMessage": "አሁን በአዲሱ የይለፍ ቃልዎ መግባት ይችላሉ።",
    "invalidLinkTitle": "ይህ አገናኝ ትክክል አይደለም",
    "invalidLinkMessage": "የይለፍ ቃል ማስጀመሪያ አገናኙ ጠፍቷል፣ ጊዜው አልፎበታል፣ ወይም ጥቅም ላይ ውሏል። ለመቀጠል አዲስ ይጠይቁ።",
    "requestNewLinkLabel": "አዲስ አገናኝ ጠይቅ",
    "rateLimitTitle": "ብዙ ሙከራዎች",
    "rateLimitMessage": "እባክዎ ትንሽ ቆይተው እንደገና ይሞክሩ።",
    "networkErrorTitle": "የኔትወርክ ስህተት",
    "networkErrorMessage": "አገልጋዩን ማግኘት አልቻልንም። ግንኙነትዎን ያረጋግጡ እንደገና ይሞክሩ።",
    "genericErrorTitle": "የሆነ ችግር ተፈጥሯል",
    "genericErrorMessage": "እባክዎ በአጭር ጊዜ ውስጥ እንደገና ይሞክሩ።",
    "requestIdPrefix": "ማጣቀሻ፦",
    "passwordsDoNotMatch": "ሁለቱ የይለፍ ቃሎች አይመሳሰሉም።"
  },
  "verifyEmailPanel": {
    "verifyingTitle": "ኢሜይልዎን በማረጋገጥ ላይ",
    "verifyingMessage": "ይህ ትንሽ ጊዜ ይወስዳል።",
    "verifiedTitle": "ኢሜይልዎ ተረጋግጧል",
    "verifiedMessage": "አሁን መግባት እና መለያዎን መጠቀም ይችላሉ።",
    "alreadyVerifiedTitle": "ኢሜይልዎ ቀድሞውኑ ተረጋግጧል",
    "alreadyVerifiedMessage": "ሌላ ምንም አያስፈልግም። መግባት ይችላሉ።",
    "failedTitle": "ኢሜይልዎን ማረጋገጥ አልቻልንም",
    "failedMessage": "የማረጋገጫ አገናኙ ጠፍቷል፣ ጊዜው አልፎበታል፣ ወይም ጥቅም ላይ ውሏል። ለመቀጠል አዲስ ይጠይቁ።",
    "invalidTokenTitle": "ይህ የማረጋገጫ አገናኝ ትክክል አይደለም",
    "invalidTokenMessage": "አገናኙ ጊዜው አልፎበት ወይም ቀድሞውኑ ጥቅም ላይ ውሏል። አዲስ የማረጋገጫ ኢሜይል ይጠይቁ።",
    "userNotFoundTitle": "መለያ አልተገኘም",
    "userNotFoundMessage": "ለዚህ አገናኝ መለያ ማግኘት አልቻልንም። ተወግዶ ሊሆን ይችላል።",
    "rateLimitTitle": "ብዙ ሙከራዎች",
    "rateLimitMessage": "እባክዎ ትንሽ ቆይተው እንደገና ይሞክሩ።",
    "continueLabel": "ወደ መግቢያ ይቀጥሉ",
    "requestNewLinkLabel": "አዲስ የማረጋገጫ ኢሜይል ይጠይቁ",
    "backToLoginLabel": "ወደ መግቢያ ይመለሱ",
    "requestIdPrefix": "ማጣቀሻ፦"
  },
  "verifyEmailResend": {
    "formAriaLabel": "የማረጋገጫ ኢሜይል እንደገና ላክ",
    "emailLabel": "ኢሜይል",
    "submitLabel": "የማረጋገጫ ኢሜይል እንደገና ላክ",
    "submittingLabel": "በመላክ ላይ…",
    "sentTitle": "ገቢ ሳጥንዎን ይመልከቱ",
    "sentMessage": "ለ {email} አዲስ የማረጋገጫ አገናኝ ልከናል። ገቢ ሳጥንዎን እና የ spam አቃፊዎን ይመልከቱ።",
    "alreadyVerifiedTitle": "ኢሜይልዎ ቀድሞውኑ ተረጋግጧል",
    "alreadyVerifiedMessage": "ኢሜይል {email} ቀድሞውኑ ተረጋግጧል። ለመቀጠል መግባት ይችላሉ።",
    "tryAnotherEmailLabel": "ሌላ ኢሜይል ይሞክሩ",
    "backToLoginLabel": "ወደ መግቢያ ይመለሱ",
    "rateLimitTitle": "ብዙ ሙከራዎች",
    "rateLimitMessage": "እባክዎ ትንሽ ቆይተው እንደገና ይሞክሩ።",
    "networkErrorTitle": "የኔትወርክ ስህተት",
    "networkErrorMessage": "አገልጋዩን ማግኘት አልቻልንም። ግንኙነትዎን ያረጋግጡ እንደገና ይሞክሩ።",
    "genericErrorTitle": "የሆነ ችግር ተፈጥሯል",
    "genericErrorMessage": "እባክዎ በአጭር ጊዜ ውስጥ እንደገና ይሞክሩ።",
    "requestIdPrefix": "ማጣቀሻ፦"
  }
} as const;
const en = {
  "login": {
    "formAriaLabel": "Sign in",
    "emailLabel": "Email address",
    "identifierHelpText": "Enter one of the following: email, username, mobile number, employee ID, shareholder number, or wallet number.",
    "otpOptionLabel": "Use a one-time code",
    "otpChannelLabel": "Send the code by",
    "otpEmailOption": "Email",
    "otpSmsOption": "SMS",
    "requestOtpLabel": "Send code",
    "otpInstructions": "Enter the one-time code sent to your selected channel.",
    "otpCodeLabel": "One-time code",
    "verifyOtpLabel": "Verify code",
    "cancelOtpLabel": "Cancel one-time-code sign-in",
    "passwordLabel": "Password",
    "mfaInstructions": "Enter the code shown in your authenticator app or a recovery code.",
    "mfaCodeLabel": "Verification code",
    "verifyMfaLabel": "Verify code",
    "cancelMfaLabel": "Return to sign in",
    "showPasswordLabel": "Show password",
    "hidePasswordLabel": "Hide password",
    "capsLockWarning": "Caps Lock is on",
    "rememberMeLabel": "Remember me",
    "forgotPasswordLabel": "Forgot your password?",
    "submitLabel": "Sign in",
    "submittingLabel": "Signing in…",
    "registerPrompt": "Don't have an account?",
    "registerActionLabel": "Register",
    "invalidCredentialsTitle": "Invalid sign-in details",
    "invalidCredentialsMessage": "Check your sign-in identifier and password, then try again.",
    "rateLimitTitle": "Too many attempts",
    "rateLimitMessage": "Please wait a moment and try again.",
    "networkErrorTitle": "Network error",
    "networkErrorMessage": "We couldn't reach the server. Check your connection and try again.",
    "genericErrorTitle": "Something went wrong",
    "genericErrorMessage": "Please try again shortly.",
    "requestIdPrefix": "Reference:",
    "sessionExpiredTitle": "Your session has expired",
    "sessionExpiredMessage": "Please sign in again."
  },
  "register": {
    "formAriaLabel": "Create an account",
    "nameAmGroupLabel": "Name in Amharic",
    "nameEnGroupLabel": "Name in English (optional)",
    "firstNameAmLabel": "First name (Amharic)",
    "fatherNameAmLabel": "Father's name (Amharic)",
    "grandfatherNameAmLabel": "Grandfather's name (Amharic)",
    "firstNameEnLabel": "First name",
    "fatherNameEnLabel": "Father's name",
    "grandfatherNameEnLabel": "Grandfather's name",
    "atLeastOneNameRequired": "Please enter at least one name in Amharic or English.",
    "emailLabel": "Email address",
    "passwordLabel": "Password",
    "passwordConfirmLabel": "Confirm password",
    "passwordHelperText": "At least 8 characters.",
    "showPasswordLabel": "Show password",
    "hidePasswordLabel": "Hide password",
    "capsLockWarning": "Caps Lock is on",
    "submitLabel": "Create account",
    "submittingLabel": "Creating account…",
    "loginPrompt": "Already have an account?",
    "loginActionLabel": "Sign in",
    "emailTakenTitle": "This email is already registered",
    "emailTakenMessage": "If this is your email address, sign in or use a different address.",
    "rateLimitTitle": "Too many attempts",
    "rateLimitMessage": "Please wait a moment and try again.",
    "networkErrorTitle": "Network error",
    "networkErrorMessage": "We couldn't reach the server. Check your connection and try again.",
    "genericErrorTitle": "Something went wrong",
    "genericErrorMessage": "Please try again shortly.",
    "requestIdPrefix": "Reference:"
  },
  "forgotPassword": {
    "formAriaLabel": "Request a password reset",
    "emailLabel": "Email address",
    "submitLabel": "Send reset link",
    "submittingLabel": "Sending…",
    "successTitle": "Check your inbox",
    "successMessage": "If an account exists for {email}, we have sent a password reset link. Check your inbox and spam folder.",
    "tryAnotherEmailLabel": "Try another email address",
    "backToLoginLabel": "Back to sign in",
    "rateLimitTitle": "Too many attempts",
    "rateLimitMessage": "Please wait a moment and try again.",
    "networkErrorTitle": "Network error",
    "networkErrorMessage": "We couldn't reach the server. Check your connection and try again.",
    "genericErrorTitle": "Something went wrong",
    "genericErrorMessage": "Please try again shortly.",
    "requestIdPrefix": "Reference:"
  },
  "resetPassword": {
    "formAriaLabel": "Reset your password",
    "emailLabel": "Email address",
    "emailReadonlyHint": "This address was set by the password reset link.",
    "passwordLabel": "Password",
    "passwordHelperText": "At least 8 characters.",
    "passwordConfirmLabel": "Confirm password",
    "showPasswordLabel": "Show password",
    "hidePasswordLabel": "Hide password",
    "capsLockWarning": "Caps Lock is on",
    "submitLabel": "Reset password",
    "submittingLabel": "Resetting…",
    "backToLoginLabel": "Back to sign in",
    "successTitle": "Your password has been changed",
    "successMessage": "You can now sign in with your new password.",
    "invalidLinkTitle": "This link is invalid",
    "invalidLinkMessage": "The password reset link is missing, has expired, or has already been used. Request a new link to continue.",
    "requestNewLinkLabel": "Request a new link",
    "rateLimitTitle": "Too many attempts",
    "rateLimitMessage": "Please wait a moment and try again.",
    "networkErrorTitle": "Network error",
    "networkErrorMessage": "We couldn't reach the server. Check your connection and try again.",
    "genericErrorTitle": "Something went wrong",
    "genericErrorMessage": "Please try again shortly.",
    "requestIdPrefix": "Reference:",
    "passwordsDoNotMatch": "The passwords do not match."
  },
  "verifyEmailPanel": {
    "verifyingTitle": "Verifying your email",
    "verifyingMessage": "This will only take a moment.",
    "verifiedTitle": "Your email is verified",
    "verifiedMessage": "You can now sign in and use your account.",
    "alreadyVerifiedTitle": "Your email is already verified",
    "alreadyVerifiedMessage": "No further action is needed. You can sign in.",
    "failedTitle": "We couldn't verify your email",
    "failedMessage": "The verification link is missing, has expired, or has already been used. Request a new link to continue.",
    "invalidTokenTitle": "This verification link is invalid",
    "invalidTokenMessage": "The link has expired or has already been used. Request a new verification email.",
    "userNotFoundTitle": "Account not found",
    "userNotFoundMessage": "We couldn't find an account for this link. It may have been removed.",
    "rateLimitTitle": "Too many attempts",
    "rateLimitMessage": "Please wait a moment and try again.",
    "continueLabel": "Continue to sign in",
    "requestNewLinkLabel": "Request a new link",
    "backToLoginLabel": "Back to sign in",
    "requestIdPrefix": "Reference:"
  },
  "verifyEmailResend": {
    "formAriaLabel": "Resend verification email",
    "emailLabel": "Email address",
    "submitLabel": "Resend verification email",
    "submittingLabel": "Sending…",
    "sentTitle": "Check your inbox",
    "sentMessage": "We sent a new verification link to {email}. Check your inbox and spam folder.",
    "alreadyVerifiedTitle": "Your email is already verified",
    "alreadyVerifiedMessage": "The email {email} is already verified. You can sign in to continue.",
    "tryAnotherEmailLabel": "Try another email address",
    "backToLoginLabel": "Back to sign in",
    "rateLimitTitle": "Too many attempts",
    "rateLimitMessage": "Please wait a moment and try again.",
    "networkErrorTitle": "Network error",
    "networkErrorMessage": "We couldn't reach the server. Check your connection and try again.",
    "genericErrorTitle": "Something went wrong",
    "genericErrorMessage": "Please try again shortly.",
    "requestIdPrefix": "Reference:"
  }
} as const satisfies {
  [F in keyof typeof am]: { [K in keyof (typeof am)[F]]: string };
};

export const authMessages = { am, en } as const;
export type AuthFormKey = keyof typeof am;
export type AuthMessageKey = {
  [F in AuthFormKey]: `${F}.${Extract<keyof (typeof am)[F], string>}`;
}[AuthFormKey];
export type AuthTranslator = (key: AuthMessageKey) => string;
export type AuthLabelSet<F extends AuthFormKey> = {
  [K in keyof (typeof am)[F]]: string;
};

export const authMessageKeys = Object.freeze(
  Object.entries(am).flatMap(([form, messages]) =>
    Object.keys(messages).map((key) => `${form}.${key}`),
  ),
) as readonly AuthMessageKey[];

export function useAuthTranslations() {
  const localeStore = useLocaleStore();
  const messages = computed(() => authMessages[localeStore.locale]);
  const t: AuthTranslator = (key) => {
    const [form, ...parts] = key.split('.');
    const field = parts.join('.');
    return messages.value[form as AuthFormKey][field as keyof (typeof am)[AuthFormKey]] as string;
  };
  return { messages, t };
}

function createLabels<F extends AuthFormKey>(form: F, t: AuthTranslator): AuthLabelSet<F> {
  const keys = Object.keys(am[form]) as Array<keyof (typeof am)[F] & string>;
  return Object.fromEntries(keys.map((key) => [key, t(`${form}.${key}` as AuthMessageKey)])) as AuthLabelSet<F>;
}

export const createLoginFormLabels = (t: AuthTranslator) => createLabels('login', t);
export const createRegisterFormLabels = (t: AuthTranslator) => createLabels('register', t);
export const createForgotPasswordFormLabels = (t: AuthTranslator) => createLabels('forgotPassword', t);
export const createResetPasswordFormLabels = (t: AuthTranslator) => createLabels('resetPassword', t);
export const createVerifyEmailPanelLabels = (t: AuthTranslator) => createLabels('verifyEmailPanel', t);
export const createVerifyEmailResendLabels = (t: AuthTranslator) => createLabels('verifyEmailResend', t);
