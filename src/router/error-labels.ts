/*
 * ARNA error-route labels — Amharic-first.
 * All visible copy for the shared error routes lives here.
 */
import type { ErrorPageAction, ErrorPageLabels } from '@/components/patterns/ErrorPage';
import type { AccessDeniedLabels } from '@/components/patterns/AccessDeniedPage';

export const errorSupportLabels: ErrorPageLabels['support'] = {
  toggle: 'ቴክኒካዊ ዝርዝሮች',
  errorCode: 'የስህተት ኮድ',
  requestId: 'የጥያቄ ማጣቀሻ',
  timestamp: 'ጊዜ',
  occurredAt: 'የአካባቢ ጊዜ',
  copy: 'ቅዳ',
  copied: 'ተቀድቷል',
  copyFallbackInstruction: 'ከታች ያለውን ጽሑፍ ይምረጡና በእጅ ይቅዱ።',
};

export const errorCommonActionLabels = {
  navigation: 'የስህተት ገጽ አማራጮች',
  back: 'ወደ ቀደመው ገጽ ተመለስ',
  report: 'ችግሩን ሪፖርት አድርግ',
  contact: 'ድጋፍን አግኝ',
};

export const errorNotFoundStatusLabel = 'አልተገኘም';
export const errorNotFoundTitle = 'ገጹ አልተገኘም';
export const errorNotFoundMessage = 'የፈለጉት ገጽ የለም፣ ወይም ተዛውሮ ሊሆን ይችላል።';
export const errorNotFoundPageLabels: ErrorPageLabels = { support: errorSupportLabels };
export const errorNotFoundActions: ReadonlyArray<ErrorPageAction> = [
  { id: 'home', label: 'ወደ መነሻ ሂድ', variant: 'primary' },
];

export const errorMaintenanceStatusLabel = 'አገልግሎቱ አይገኝም';
export const errorMaintenanceTitle = 'በጊዜያዊነት አገልግሎት ላይ ነን';
export const errorMaintenanceMessage = 'አገልግሎቱ በጥገና ላይ ነው። እባክዎ በጥቂት ደቂቃዎች ውስጥ እንደገና ይሞክሩ።';
export const errorMaintenancePageLabels: ErrorPageLabels = { support: errorSupportLabels };
export const errorMaintenanceActions: ReadonlyArray<ErrorPageAction> = [
  { id: 'retry', label: 'እንደገና ይሞክሩ', variant: 'primary' },
  { id: 'home', label: 'ወደ መነሻ ሂድ', variant: 'secondary' },
];

export const errorServerStatusLabel = 'የአገልግሎት ስህተት';
export const errorServerTitle = 'ያልተጠበቀ ስህተት ተፈጥሯል';
export const errorServerMessage = 'ጥያቄዎን ማጠናቀቅ አልተቻለም። እባክዎ እንደገና ይሞክሩ፤ ችግሩ ከቀጠለ ለድጋፍ ያሳውቁ።';
export const errorServerPageLabels: ErrorPageLabels = { support: errorSupportLabels };
export const errorServerActions: ReadonlyArray<ErrorPageAction> = [
  { id: 'retry', label: 'እንደገና ይሞክሩ', variant: 'primary' },
  { id: 'home', label: 'ወደ መነሻ ሂድ', variant: 'secondary' },
];

export const errorAccessDeniedLabels: AccessDeniedLabels = {
  title: 'መዳረሻ ተከልክሏል',
  message: 'ይህን ገጽ ለመመልከት ፈቃድ የለዎትም። ይህ ስህተት ነው ብለው ካሰቡ፣ አስተዳዳሪዎን ያግኙ።',
  statusLabel: 'የተከለከለ',
  launcher: 'ወደ መነሻ ተመለስ',
  fileHint: 'ይህን ተግባር ለማከናወን ተጨማሪ ቀጥተኛ ፈቃዶች ሊያስፈልጉዎት ይችላሉ።',
  support: errorSupportLabels,
};


import type { CoreMessageKey } from '@/core/localization/messages';

type ErrorMessage = (key: CoreMessageKey) => string;

/** Build the route's complete presentation labels from the active locale. */
export function createErrorRouteLabels(t: ErrorMessage) {
  const support: ErrorPageLabels['support'] = {
    toggle: t('error.support.toggle'),
    errorCode: t('error.support.code'),
    requestId: t('error.support.requestId'),
    timestamp: t('error.support.timestamp'),
    occurredAt: t('error.support.occurredAt'),
    copy: t('error.support.copy'),
    copied: t('error.support.copied'),
    copyFallbackInstruction: t('error.support.copyFallback'),
  };
  const commonActions = {
    navigation: t('error.actions.navigation'),
    back: t('error.actions.back'),
    report: t('error.actions.report'),
    contact: t('error.actions.contact'),
  };
  return {
    commonActions,
    notFound: {
      statusLabel: t('error.notFound.status'),
      title: t('error.notFound.title'),
      message: t('error.notFound.message'),
      pageLabels: { support },
      actions: [{ id: 'home', label: t('error.notFound.home'), variant: 'primary' as const }],
    },
    maintenance: {
      statusLabel: t('error.maintenance.status'),
      title: t('error.maintenance.title'),
      message: t('error.maintenance.message'),
      pageLabels: { support },
      actions: [
        { id: 'retry', label: t('error.action.retry'), variant: 'primary' as const },
        { id: 'home', label: t('error.notFound.home'), variant: 'secondary' as const },
      ],
    },
    server: {
      statusLabel: t('error.server.status'),
      title: t('error.server.title'),
      message: t('error.server.message'),
      pageLabels: { support },
      actions: [
        { id: 'retry', label: t('error.action.retry'), variant: 'primary' as const },
        { id: 'home', label: t('error.notFound.home'), variant: 'secondary' as const },
      ],
    },
    accessDenied: {
      title: t('error.access.title'),
      message: t('error.access.message'),
      statusLabel: t('error.access.status'),
      launcher: t('error.access.launcher'),
      fileHint: t('error.access.fileHint'),
      support,
    },
  };
}
