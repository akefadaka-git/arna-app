import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const messagesPath = new URL('../src/core/localization/messages.ts', import.meta.url);
const translatorPath = new URL('../src/core/localization/useTranslations.ts', import.meta.url);

test('shared locale catalogue defines the same core message keys for Amharic and English', async () => {
  const source = await readFile(messagesPath, 'utf8');
  const enBlock = source.match(/const en = \{([\s\S]*?)\n\} as const;/)?.[1];
  const amBlock = source.match(/const am = \{([\s\S]*?)\n\} as const;/)?.[1];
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
