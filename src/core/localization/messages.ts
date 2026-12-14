/**
 * Shared ARNA interface messages.
 *
 * Keep the Amharic and English key sets identical. Feature-specific
 * catalogues will be registered here as the route inventory is migrated.
 * Domain data and CMS-authored content are not static UI messages.
 */
import type { SupportedLocale } from '@/stores/locale';

const en = {
  'app.workspace': 'Workspace',
  'app.portal': 'Shareholder Portal',
  'app.admin': 'Administration',
  'app.finance': 'Finance',
  'app.public': 'Maale Arna Share Company',
  'nav.home': 'Home',
  'nav.dashboard': 'Dashboard',
  'nav.launcher': 'App launcher',
  'nav.shareholders': 'Shareholders',
  'nav.holdings': 'My shareholdings',
  'nav.certificates': 'My certificates',
  'nav.wallet': 'My wallet',
  'nav.loans': 'My loans',
  'nav.governance': 'Governance',
  'nav.files': 'Files',
  'nav.calendar': 'Calendar',
  'nav.tasks': 'Tasks',
  'nav.account': 'Account',
  'action.save': 'Save',
  'action.cancel': 'Cancel',
  'action.close': 'Close',
  'action.edit': 'Edit',
  'action.delete': 'Delete',
  'action.submit': 'Submit',
  'action.search': 'Search',
  'action.refresh': 'Refresh',
  'state.loading': 'Loading…',
  'state.empty': 'No records found.',
  'state.error': 'Something went wrong. Please try again.',
  'state.accessDenied': 'You do not have permission to access this page.',
  'state.notFound': 'The requested page could not be found.',
  'state.required': 'This field is required.',
  'language.amharic': 'Amharic',
  'language.english': 'English',
  'language.change': 'Change language',
} as const;

const am = {
  'app.workspace': 'ወርክስፔስ',
  'app.portal': 'ባለአክሲዮን ፖርታል',
  'app.admin': 'አድሚኒስትሬሽን',
  'app.finance': 'ፋይናንስ',
  'app.public': 'ማሌ ዓርና አክሲዮን ማኅበር',
  'nav.home': 'መነሻ',
  'nav.dashboard': 'ዳሽቦርድ',
  'nav.launcher': 'የመተግበሪያዎች መክፈቻ',
  'nav.shareholders': 'ባለአክሲዮኖች',
  'nav.holdings': 'የእኔ የአክሲዮን ይዞታዎች',
  'nav.certificates': 'የእኔ ምስክር ወረቀቶች',
  'nav.wallet': 'የእኔ ቦርሳ',
  'nav.loans': 'የእኔ ብድሮች',
  'nav.governance': 'አስተዳደር',
  'nav.files': 'ሰነዶች',
  'nav.calendar': 'የቀን መቁጠሪያ',
  'nav.tasks': 'ተግባራት',
  'nav.account': 'መለያ',
  'action.save': 'አስቀምጥ',
  'action.cancel': 'ሰርዝ',
  'action.close': 'ዝጋ',
  'action.edit': 'አርትዕ',
  'action.delete': 'ሰርዝ',
  'action.submit': 'አስገባ',
  'action.search': 'ፈልግ',
  'action.refresh': 'አድስ',
  'state.loading': 'በመጫን ላይ…',
  'state.empty': 'ምንም መዝገብ አልተገኘም።',
  'state.error': 'ችግር ተፈጥሯል። እባክዎ እንደገና ይሞክሩ።',
  'state.accessDenied': 'ይህን ገጽ ለመጠቀም ፈቃድ የለዎትም።',
  'state.notFound': 'የተጠየቀው ገጽ አልተገኘም።',
  'state.required': 'ይህ መስክ መሞላት አለበት።',
  'language.amharic': 'አማርኛ',
  'language.english': 'English',
  'language.change': 'ቋንቋ ቀይር',
} as const;

export type CoreMessageKey = keyof typeof en;

type LocaleMessages = Record<CoreMessageKey, string>;

export const coreMessages: Record<SupportedLocale, LocaleMessages> = {
  am: am satisfies LocaleMessages,
  en: en satisfies LocaleMessages,
};

export const coreMessageKeys = Object.freeze(Object.keys(en) as CoreMessageKey[]);
