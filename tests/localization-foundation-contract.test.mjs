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

test('navigation fallback detects Ethiopic text and produces English route labels', async () => {
  const source = await readFile(new URL('../src/core/localization/navigation.ts', import.meta.url), 'utf8');
  assert.match(source, /const containsEthiopic = \/\[\\u1200-\\u137F\]\//);
  assert.match(source, /id\.replace\(\/\[-_\]\/g, ' '\)\.replace\(\/\\b\\w\/g/);
});

test('translator reads locale reactively and exposes the shared app binding', async () => {
  const source = await readFile(translatorPath, 'utf8');
  assert.match(source, /computed\(\(\) => coreMessages\[toValue\(locale\)\]\)/);
  assert.match(source, /export function useAppTranslations\(\)/);
  assert.match(source, /return useTranslations\(\(\) => localeStore\.locale\)/);
});

test('People profile page content and validation follow the active Amharic or English locale', async () => {
  const view = await readFile(new URL('../src/features/people/PeopleProfileView.vue', import.meta.url), 'utf8');
  assert.match(view, /import \{ useLocaleStore \} from '\@\/stores\/locale'/);
  assert.match(view, /const tx = \(am: string, en: string\): string => locale\.locale === 'en' \? en : am/);
  assert.match(view, /Employment records/);
  assert.match(view, /Manage identity links/);
  assert.match(view, /Documents and files/);
  assert.match(view, /import \{ computed, onMounted, reactive, ref \} from 'vue'/);
  assert.match(view, /relationshipDomains = computed/);
  assert.match(view, /fields = computed/);
  const untranslatedLines = view.split('\n').filter((line) =>
    /[\u1200-\u137F]/.test(line) && !line.includes('tx('));
  assert.deepEqual(untranslatedLines, [], 'People profile UI strings must be localized');
});

test('Loans and Shareholders list registries resolve complete English labels reactively without changing prop keys', async () => {
  const [helper, loans, shareholders] = await Promise.all([
    readFile(new URL('../src/core/localization/feature-labels.ts', import.meta.url), 'utf8'),
    readFile(new URL('../src/features/loans/labels.ts', import.meta.url), 'utf8'),
    readFile(new URL('../src/features/shareholders/labels.ts', import.meta.url), 'utf8'),
  ]);
  assert.match(helper, /useLocaleStore\(\)\.locale !== 'en'/);
  assert.match(helper, /new Proxy\(labels/);
  assert.match(loans, /loanListViewLabels: LoanListViewLabels = createLocaleAwareLabels/);
  assert.match(loans, /loanProductListViewLabels: LoanProductListViewLabels = createLocaleAwareLabels/);
  assert.match(loans, /loanDetailViewLabels: LoanDetailViewLabels = createLocaleAwareLabels/);
  assert.match(loans, /loanApplicationFormLabels: LoanApplicationFormLabels = createLocaleAwareLabels/);
  assert.match(shareholders, /shareholderListViewLabels: ShareholderListViewLabels = createLocaleAwareLabels/);
  assert.match(shareholders, /shareClassListViewLabels: ShareClassListViewLabels = createLocaleAwareLabels/);
  assert.match(shareholders, /shareholderDetailViewLabels: ShareholderDetailViewLabels = createLocaleAwareLabels/);
  assert.match(shareholders, /shareholderFormLabels: ShareholderFormLabels = createLocaleAwareLabels/);
  assert.match(shareholders, /ግለሰብ ላልሆኑ ባለአክሲዮኖች ያስፈልጋል/);
  assert.match(shareholders, /ግለሰብ ላልሆነ ባለአክሲዮን ተወካይ ያስፈልጋል/);
  assert.match(helper, /'የተመደበው ተወካይ የተጠቃሚ መለያ ቁጥር። ግለሰብ ላልሆኑ ባለአክሲዮኖች ያስፈልጋል።': 'User ID of the assigned representative. Required for non-individual shareholders.'/);
  assert.match(helper, /'ግለሰብ ላልሆነ ባለአክሲዮን ተወካይ ያስፈልጋል።': 'A representative is required for a non-individual shareholder.'/);
  assert.match(shareholders, /certificateIssueFormLabels: CertificateIssueFormLabels = createLocaleAwareLabels/);
  assert.match(shareholders, /certificateCancelDialogLabels: CertificateCancelDialogLabels = createLocaleAwareLabels/);
  assert.match(shareholders, /holdingEntryFormLabels: HoldingEntryFormLabels = createLocaleAwareLabels/);

  assert.match(loans, /loanApproveFormLabels: LoanApproveFormLabels = createLocaleAwareLabels/);
  assert.match(loans, /loanRejectFormLabels: LoanRejectFormLabels = createLocaleAwareLabels/);
  assert.match(loans, /loanDisburseFormLabels: LoanDisburseFormLabels = createLocaleAwareLabels/);
  assert.match(loans, /loanWriteOffFormLabels: LoanWriteOffFormLabels = createLocaleAwareLabels/);
  assert.match(loans, /loanRestructureFormLabels: LoanRestructureFormLabels = createLocaleAwareLabels/);
  assert.match(loans, /loanRepaymentFormLabels: LoanRepaymentFormLabels = createLocaleAwareLabels/);
  assert.match(loans, /loanCollateralFormLabels: LoanCollateralFormLabels = createLocaleAwareLabels/);
  assert.match(loans, /loanCollateralReleaseFormLabels: LoanCollateralReleaseFormLabels = createLocaleAwareLabels/);
  assert.match(loans, /loanScheduleViewLabels: LoanScheduleViewLabels = createLocaleAwareLabels/);
  assert.match(loans, /loanStatementViewLabels: LoanStatementViewLabels = createLocaleAwareLabels/);
  const objectBody = (source, declaration, closing) => {
    const declarationIndex = source.indexOf(declaration);
    assert.notEqual(declarationIndex, -1, `Missing registry declaration: ${declaration}`);
    const startIndex = source.indexOf('{', declarationIndex);
    const endIndex = source.indexOf(closing, startIndex);
    assert.ok(startIndex >= 0 && endIndex > startIndex, `Unable to read registry object: ${declaration}`);
    return source.slice(startIndex, endIndex);
  };
  const values = (body) => [...body.matchAll(/:\s*'([^']*)'/g)].map((match) => match[1]);
  const loanBodies = [
    objectBody(loans, 'export const loanStatusLabels:', '\n};'),
    objectBody(loans, 'const shared: LoanSharedLabels =', '\n};'),
    objectBody(loans, 'export const loanListViewLabels:', '\n});'),
    objectBody(loans, 'export const loanProductListViewLabels:', '\n});'),
    objectBody(loans, 'export const loanDetailViewLabels:', '\n});'),
    objectBody(loans, 'export const loanApplicationFormLabels:', '\n});'),
    objectBody(loans, 'export const loanApproveFormLabels:', '\n});'),
    objectBody(loans, 'export const loanRejectFormLabels:', '\n});'),
    objectBody(loans, 'export const loanDisburseFormLabels:', '\n});'),
    objectBody(loans, 'export const loanWriteOffFormLabels:', '\n});'),
    objectBody(loans, 'export const loanRestructureFormLabels:', '\n});'),
    objectBody(loans, 'export const loanRepaymentFormLabels:', '\n});'),
    objectBody(loans, 'export const loanCollateralFormLabels:', '\n});'),
    objectBody(loans, 'export const loanCollateralReleaseFormLabels:', '\n});'),
    objectBody(loans, 'export const loanScheduleViewLabels:', '\n});'),
    objectBody(loans, 'export const loanStatementViewLabels:', '\n});'),
  ];
  const shareholderBodies = [
    objectBody(shareholders, 'export const shareholderListViewLabels:', '\n});'),
    objectBody(shareholders, 'export const shareClassListViewLabels:', '\n});'),
    objectBody(shareholders, 'export const shareholderDetailViewLabels:', '\n});'),
    objectBody(shareholders, 'export const shareholderFormLabels:', '\n});'),
    objectBody(shareholders, 'export const certificateIssueFormLabels:', '\n});'),
    objectBody(shareholders, 'export const certificateCancelDialogLabels:', '\n});'),
    objectBody(shareholders, 'export const holdingEntryFormLabels:', '\n});'),
  ];
  const sourceLabels = [...new Set([...loanBodies.flatMap(values), ...shareholderBodies.flatMap(values)].filter((value) => /[\u1200-\u137F]/.test(value)))];
  const englishMap = helper.slice(helper.indexOf('export const featureLabelEnglish'), helper.indexOf('\n};', helper.indexOf('export const featureLabelEnglish')));
  const translated = new Set([...englishMap.matchAll(/^\s*'([^']+)':/gm)].map((match) => match[1]));
  assert.deepEqual(sourceLabels.filter((label) => !translated.has(label)), [], 'Every Amharic label in the migrated list registries must have an English value');
  const englishValues = [...englishMap.matchAll(/:\s*'([^']*)'/g)].map((match) => match[1]);
  assert.ok(englishValues.length > 0);
  assert.ok(englishValues.every((value) => !/[\u1200-\u137F]/.test(value)), 'English dictionary values must not contain Ethiopic text');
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
