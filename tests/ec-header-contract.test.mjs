import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const shell = readFileSync('src/layouts/AppShell/AppShell.vue', 'utf8');

test('header month names follow the selected UI language while retaining the E.C. calendar', () => {
  assert.match(shell, /calendar:\s*'ethiopic'/);
  assert.ok(shell.includes("timeZone: 'Africa/Addis_Ababa'"));
  assert.match(shell, /am-ET-u-ca-ethiopic/);
  assert.match(shell, /en-ET-u-ca-ethiopic/);
  assert.match(shell, /dateStyle:\s*'medium'/);
  assert.doesNotMatch(shell, /Addis Ababa ·|አዲስ አበባ ·|EAT · E\\.C\\./);
  assert.ok(shell.includes("new Intl.DateTimeFormat('en-GB'"));
  assert.ok(shell.includes("localeStore.locale !== 'am'"));
});

test('Amharic header time uses the Ethiopian clock and named local periods', () => {
  assert.ok(shell.includes("timeZone: 'Africa/Addis_Ababa'"));
  assert.match(shell, /const ethiopianHour = \(\(civilHour \+ 5\) % 12\) \+ 1/);
  assert.match(shell, /'ከማለዳው'/);
  assert.match(shell, /'ከጠዋቱ'/);
  assert.match(shell, /'ከረፋዱ'/);
  assert.match(shell, /'እኩለ ቀን'/);
  assert.match(shell, /'ከሰዓቱ'/);
  assert.match(shell, /'ከማምሻው'/);
  assert.match(shell, /'ከምሽቱ'/);
  assert.match(shell, /'እኩለ ሌሊት'/);
  assert.match(shell, /'ከሌሊቱ'/);

  const toEthiopianHour = (civilHour) => ((civilHour + 5) % 12) + 1;
  assert.equal(toEthiopianHour(6), 12, '06:00 civil time must be 12:00 Ethiopian time');
  assert.equal(toEthiopianHour(7), 1, '07:00 civil time must be 1:00 Ethiopian time');
  assert.equal(toEthiopianHour(12), 6, '12:00 noon must be 6:00 Ethiopian time');
  assert.equal(toEthiopianHour(18), 12, '18:00 civil time must be 12:00 Ethiopian time');
  assert.equal(toEthiopianHour(0), 6, 'midnight must be 6:00 Ethiopian time');
  assert.match(shell, /localeStore\.locale !== 'am'/);
});

test('the profile trigger remains visible as an avatar-and-chevron control in the header', () => {
  assert.match(shell, /<UserMenu[\s\S]*?:compact="true"[\s\S]*?@select="onUserMenuSelect"/);
  const userMenu = readFileSync('src/layouts/AppShell/UserMenu/UserMenu.vue', 'utf8');
  assert.match(userMenu, /data-testid="user-menu-trigger"/);
  assert.match(userMenu, /<BaseAvatar[\s\S]*?size="sm"/);
  assert.match(userMenu, /name="chevron-down"/);
});

test('the sidebar does not render a second date or CalendarContext', () => {
  assert.doesNotMatch(shell, /CalendarContext/);
  assert.doesNotMatch(shell, /app-shell-aside-calendar/);
  assert.match(shell, /<CalendarPreferenceControl\s*\/>/);
});

test('the header clock refreshes after background-tab suspension and is cleaned up', () => {
  assert.match(shell, /setInterval\([\s\S]*?30_000\)/);
  assert.match(shell, /document\.addEventListener\('visibilitychange', refreshHeaderClockOnVisibility\)/);
  assert.match(shell, /document\.removeEventListener\('visibilitychange', refreshHeaderClockOnVisibility\)/);
});

test('Intl provides English and Amharic month names for the same E.C. date', () => {
  const instant = new Date('2026-12-19T18:22:00.000Z');
  const english = new Intl.DateTimeFormat('en-ET-u-ca-ethiopic', {
    calendar: 'ethiopic', timeZone: 'Africa/Addis_Ababa', dateStyle: 'medium',
  });
  const amharic = new Intl.DateTimeFormat('am-ET-u-ca-ethiopic', {
    calendar: 'ethiopic', timeZone: 'Africa/Addis_Ababa', dateStyle: 'medium',
  });
  assert.equal(english.resolvedOptions().calendar, 'ethiopic');
  assert.equal(amharic.resolvedOptions().calendar, 'ethiopic');
  assert.match(english.format(instant), /[A-Za-z]/);
  assert.match(amharic.format(instant), /[\u1200-\u137F]/);
});

const header = readFileSync('src/layouts/AppShell/AppHeader/AppHeader.vue', 'utf8');
const brand = readFileSync('src/layouts/AppShell/AranaBrand/AranaBrand.vue', 'utf8');
const search = readFileSync('src/layouts/AppShell/AppHeaderNavigation/AppHeaderNavigation.vue', 'utf8');
const messages = readFileSync('src/core/localization/messages.ts', 'utf8');

test('the header follows the four-row, three-column ARNA composition', () => {
  assert.match(header, /grid-template-columns:\s*var\(--arna-header-brand-column\)\s+minmax\(0,1fr\)\s+var\(--arna-header-actions-column\)/);
  assert.match(header, /grid-template-rows:\s*repeat\(4,/);
  assert.match(header, /grid-template-areas:\s*"brand identity actions"\s*"brand meta calendar"\s*"brand tagline search"\s*"brand nav \."/);
  assert.match(header, /<slot name="calendar" \/>/);
  assert.match(header, /<slot name="search" \/>/);
  assert.doesNotMatch(header, /data-testid="app-header-motif"/);
  assert.match(shell, /<template #tagline>[\s\S]*app-shell__motto/);
  assert.match(shell, /<template #search>[\s\S]*mode="search"/);
  assert.match(shell, /<template #nav>[\s\S]*mode="breadcrumbs"/);
});

test('the app identity uses the official circular emblem and remains visible on mobile', () => {
  assert.match(brand, /src="\/logo\.png"/);
  assert.match(brand, /border-radius:\s*50%/);
  assert.match(brand, /@media \(max-width: 639px\)[\s\S]*display: inline-flex/);
  assert.match(header, /app-header__brand :deep\(\.arna-brand__symbol-image\)/);
});

test('communications action links to the existing workspace Communication Hub only', () => {
  assert.match(shell, /router\.hasRoute\('communications'\)/);
  assert.match(shell, /:to="\{ name: 'communications' \}"/);
  assert.match(shell, /data-testid="app-header-communications-link"/);
  assert.match(shell, /name="message-square"/);
  assert.match(messages, /'shell\.communications': 'Communications'/);
  assert.match(messages, /'shell\.communications': 'ግንኙነት'/);
});

test('global search is styled as a full-width command bar with keyboard hint', () => {
  assert.match(search, /app-header-navigation__search-shortcut/);
  assert.ok(search.includes('aria-hidden="true">Ctrl K'));
  assert.doesNotMatch(search, /:aria-label="labels\\.triggerText"/);
  assert.match(search, /app-header-navigation__search-label/);
  assert.match(search, /aria-keyshortcuts="Control\+K Meta\+K"/);
  assert.match(header, /app-header__search[\s\S]*min-height: 2\.75rem/);
});
