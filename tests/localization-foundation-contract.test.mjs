import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const messagesPath = new URL('../src/core/localization/messages.ts', import.meta.url);
const translatorPath = new URL('../src/core/localization/useTranslations.ts', import.meta.url);

test('shared locale catalogue defines the same core message keys for Amharic and English', async () => {
  const source = await readFile(messagesPath, 'utf8');
  const enBlock = source.match(/const en = \{([\s\S]*?)\} as const;/)?.[1];
  const amBlock = source.match(/const am = \{([\s\S]*?)\} as const;/)?.[1];
  assert.ok(enBlock, 'English message catalogue must exist');
  assert.ok(amBlock, 'Amharic message catalogue must exist');
  const keys = (block) => [...block.matchAll(/^\s*'([^']+)':/gm)].map((match) => match[1]);
  assert.deepEqual(keys(amBlock).sort(), keys(enBlock).sort());
  assert.ok(keys(enBlock).length >= 30, 'core catalogue should cover shared app chrome and common states');
});

test('catalogue is typed against the supported locale union and exports stable keys', async () => {
  const source = await readFile(messagesPath, 'utf8');
  assert.match(source, /Record<SupportedLocale, LocaleMessages>/);
  assert.match(source, /am: am satisfies LocaleMessages/);
  assert.match(source, /en: en satisfies LocaleMessages/);
  assert.match(source, /export const coreMessageKeys/);
});

test('translator reads locale reactively and exposes the shared app binding', async () => {
  const source = await readFile(translatorPath, 'utf8');
  assert.match(source, /computed\(\(\) => coreMessages\[toValue\(locale\)\]\)/);
  assert.match(source, /export function useAppTranslations\(\)/);
  assert.match(source, /return useTranslations\(\(\) => localeStore\.locale\)/);
});

test('shared shell search and language selector consume the common translator', async () => {
  const headerNavigation = await readFile(new URL('../src/layouts/AppShell/AppHeaderNavigation/AppHeaderNavigation.vue', import.meta.url), 'utf8');
  const languageSelector = await readFile(new URL('../src/layouts/AppShell/LanguageSelector/LanguageSelector.vue', import.meta.url), 'utf8');
  assert.match(headerNavigation, /useAppTranslations/);
  assert.match(headerNavigation, /t\('shell\.search\.title'\)/);
  assert.doesNotMatch(headerNavigation, /const labels = computed\(\(\) => localeStore\.locale === 'en'/);
  assert.match(languageSelector, /useAppTranslations/);
  assert.match(languageSelector, /t\('language\.amharic'\)/);
  assert.match(languageSelector, /t\('language\.english'\)/);
});

test('desktop sidebar, mobile drawer navigation and shell tooltips use shared localized messages', async () => {
  const navigation = await readFile(new URL('../src/core/localization/navigation.ts', import.meta.url), 'utf8');
  const sidebar = await readFile(new URL('../src/layouts/AppShell/AppSidebar/AppSidebar.vue', import.meta.url), 'utf8');
  const appShell = await readFile(new URL('../src/layouts/AppShell/AppShell.vue', import.meta.url), 'utf8');
  assert.match(navigation, /export function resolveNavigationLabel/);
  assert.match(navigation, /'executive-overview': 'nav\.executiveOverview'/);
  assert.match(navigation, /'my-proxies': 'nav\.myProxies'/);
  assert.match(sidebar, /useAppTranslations/);
  assert.match(sidebar, /resolveNavigationLabel/);
  assert.match(sidebar, /localizedLabel\(item\)/);
  assert.match(sidebar, /localizedLabel\(child\)/);
  for (const key of ['notifications', 'language', 'tenant', 'user']) {
    assert.ok(appShell.includes(`t('shell.tooltip.${key}')`), `AppShell tooltip must use shared key: ${key}`);
  }
});

test('authenticated footer links and copyright follow the active shared locale', async () => {
  const footer = await readFile(new URL('../src/layouts/AppShell/AranaFooterContent/AranaFooterContent.vue', import.meta.url), 'utf8');
  const copyright = await readFile(new URL('../src/layouts/shared/AranaCopyright.vue', import.meta.url), 'utf8');
  assert.match(footer, /useAppTranslations/);
  assert.match(footer, /t\('footer\.legal'\)/);
  assert.match(footer, /t\('footer\.support'\)/);
  assert.match(footer, /:locale="localeStore\.locale"/);
  assert.match(copyright, /useTranslations\(\(\) => props\.locale\)/);
  assert.match(copyright, /t\('footer\.copyrightTemplate'\)/);
});

test('platform access links and calendar preference controls use the shared locale catalogue', async () => {
  const platformLinks = await readFile(new URL('../src/layouts/AppShell/PlatformAccessLinks.vue', import.meta.url), 'utf8');
  const calendarPreference = await readFile(new URL('../src/layouts/AppShell/CalendarPreferenceControl.vue', import.meta.url), 'utf8');
  assert.match(platformLinks, /useTranslations\(\(\) => props\.locale\)/);
  for (const key of ['platformAccess.heading', 'platformAccess.trigger', 'platformAccess.sidebar', 'platformAccess.footer']) {
    assert.ok(platformLinks.includes(`t('${key}')`), `platform access must use shared key: ${key}`);
  }
  assert.doesNotMatch(platformLinks, /platformAccessLabels/);
  assert.match(calendarPreference, /useAppTranslations/);
  for (const key of ['calendar.preference', 'calendar.ethiopic', 'calendar.gregorian']) {
    assert.ok(calendarPreference.includes(`t('${key}')`), `calendar preference must use shared key: ${key}`);
  }
  assert.doesNotMatch(calendarPreference, /isEnglish\.value \?/);
});


test('legal chrome is resolved through the shared locale service without translating legal content', async () => {
  const legalLabels = await readFile(new URL('../src/router/legal-labels.ts', import.meta.url), 'utf8');
  const legalCenter = await readFile(new URL('../src/router/pages/LegalCenterRoute.vue', import.meta.url), 'utf8');
  const legalDocument = await readFile(new URL('../src/router/pages/LegalDocumentRoute.vue', import.meta.url), 'utf8');
  const legalContent = await readFile(new URL('../src/router/legal-content.ts', import.meta.url), 'utf8');
  assert.match(legalLabels, /createLegalCenterPageLabels/);
  assert.match(legalLabels, /createLegalDocumentPageLabels/);
  assert.match(legalCenter, /useTranslations/);
  assert.match(legalCenter, /route\.query\.locale === 'en'/);
  assert.match(legalCenter, /createLegalCenterPageLabels\(t\)/);
  assert.match(legalDocument, /useTranslations/);
  assert.match(legalDocument, /route\.query\.locale === 'en'/);
  assert.match(legalDocument, /createLegalDocumentPageLabels\(t\)/);
  assert.match(legalContent, /export const legalDocuments/);
  assert.doesNotMatch(legalContent, /useAppTranslations|createLegalDocumentPageLabels/);
});

test('shared error routes localize presentation while preserving diagnostic and navigation contracts', async () => {
  const errorLabels = await readFile(new URL('../src/router/error-labels.ts', import.meta.url), 'utf8');
  const errorRoute = await readFile(new URL('../src/router/pages/ErrorRoute.vue', import.meta.url), 'utf8');
  assert.match(errorLabels, /createErrorRouteLabels/);
  assert.match(errorRoute, /useTranslations/);
  assert.match(errorRoute, /route\.query\.locale === 'en'/);
  assert.match(errorRoute, /createErrorRouteLabels\(t\)/);
  assert.match(errorRoute, /request_id/);
  assert.match(errorRoute, /AUTH_PERMISSION_DENIED/);
  assert.match(errorRoute, /router\.back\(\)/);
  assert.match(errorRoute, /router\.push\('\/launcher'\)/);
  assert.match(errorRoute, /diagnosticCode/);
});
