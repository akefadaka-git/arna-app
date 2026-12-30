import type { CoreMessageKey } from '@/core/localization/messages';
import type { SupportedLocale } from '@/stores/locale';

const NAVIGATION_MESSAGE_KEYS: Readonly<Record<string, CoreMessageKey>> = {
  dashboard: 'nav.dashboard',
  'executive-overview': 'nav.executiveOverview',
  'organization-management': 'nav.organizationManagement',
  people: 'nav.people',
  communications: 'nav.communications',
  announcements: 'nav.announcements',
  launcher: 'nav.home',
  files: 'nav.files',
  shareholders: 'nav.shareholders',
  'share-classes': 'nav.shareClasses',
  wallets: 'nav.wallets',
  loans: 'nav.loans',
  'loan-products': 'nav.loanProducts',
  governance: 'nav.governance',
  'governance-bodies': 'nav.governance',
  'governance-proxies': 'nav.governanceProxies',
  appointments: 'nav.appointments',
  tasks: 'nav.tasks',
  calendar: 'nav.calendar',
  'portal-home': 'nav.home',
  'my-holdings': 'nav.myHoldings',
  'my-certificates': 'nav.myCertificates',
  'my-wallet': 'nav.myWallet',
  'my-loans': 'nav.myLoans',
  'my-proxies': 'nav.myProxies',
  finance: 'nav.finance',
};

export function resolveNavigationLabel(
  id: string,
  fallback: string,
  locale: SupportedLocale,
  translate: (key: CoreMessageKey) => string,
): string {
  const messageKey = NAVIGATION_MESSAGE_KEYS[id];
  if (messageKey) return translate(messageKey);

  const containsEthiopic = /[\u1200-\u137F]/.test(fallback);
  if (locale === 'en' && containsEthiopic) {
    return id.replace(/[-_]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
  }
  if (locale === 'am' && !containsEthiopic) return translate('nav.page');
  return fallback;
}
