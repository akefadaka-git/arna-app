import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const shell = readFileSync('src/layouts/AppShell/AppShell.vue', 'utf8');

test('App Shell keeps the content region shrink-safe at every breakpoint', () => {
  assert.match(shell, /\.app-shell__body\s*\{[^}]*min-height:\s*0/s);
  assert.match(shell, /\.app-shell__main\s*\{[^}]*min-width:\s*0/s);
  assert.match(shell, /\.app-shell__content\s*\{[^}]*width:\s*100%/s);
});

test('tablet navigation column uses a fluid width without hiding bilingual labels', () => {
  assert.match(shell, /@media\s*\(min-width:\s*640px\)\s*and\s*\(max-width:\s*1023px\)/);
  assert.match(shell, /width:\s*clamp\(13rem,\s*25vw,\s*15rem\)/);
  assert.match(shell, /\.app-shell__aside-nav\s+:deep\(\.app-sidebar\)\s*\{\s*width:\s*100%/);
  assert.doesNotMatch(shell, /app-sidebar__label\s*\{[^}]*display:\s*none/s);
});

test('mobile navigation remains delegated to the existing accessible drawer', () => {
  assert.match(shell, /<AppMobileDrawer[\s\S]*v-model:open="isMobileDrawerOpen"/);
  assert.match(shell, /<SkipToContent/);
  assert.match(shell, /<main[\s\S]*tabindex="-1"/);
});

test('shell layout retains reduced-motion and forced-colors accommodations', () => {
  // AppShell defines no animation or transition; child controls own their motion policy.
  assert.doesNotMatch(shell, /(?:animation|transition)\s*:/);
  assert.match(shell, /forced-colors:\s*active/);
  assert.match(shell, /outline-color:\s*Highlight/);
});

test('brand lockup uses the corporate emblem, canonical identity and explicit locale prop', () => {
  const brand = readFileSync('src/layouts/AppShell/AranaBrand/AranaBrand.vue', 'utf8');
  const labels = readFileSync('src/router/shell-labels.ts', 'utf8');
  assert.match(brand, /src="\/logo\.png"/);
  assert.match(brand, /width="56"[\s\S]*height="56"/);
  assert.match(brand, /border-radius:\s*50%/);
  assert.match(brand, /aranaBrandLabels\.applicationShortNameAm/);
  assert.match(brand, /aranaBrandLabels\.applicationNameEn/);
  assert.doesNotMatch(brand, /VITE_PLATFORM_NAME|arna-brand__platform/);
  assert.match(brand, /data-testid="arna-brand-application-name"/);
  assert.match(brand, /props\.locale === 'en'/);
  assert.match(brand, /aranaBrandLabels\.applicationShortNameEn/);
  assert.match(brand, /aranaBrandLabels\.applicationNameAm/);
  assert.doesNotMatch(brand, /VITE_PLATFORM_NAME|arna-brand__platform/);
  assert.match(labels, /companyNameEn: 'Maale Arna Share Company'/);
  assert.match(labels, /applicationNameEn: 'Maale Arna Smart System'/);
  assert.match(labels, /companyNameAm: 'ማሌ ዓርና አክሲዮን ማኅበር'/);
  assert.match(labels, /One platform · One design language · All experiences/);
});

test('notification control is connected to the authenticated notification center', () => {
  assert.ok(shell.includes('<NotificationsBell') && shell.includes(':disabled="false"'));
  assert.ok(shell.includes('<NotificationsCenter') && shell.includes(':open="isNotificationsOpen"'));
  const api = readFileSync('src/features/notifications/api.ts', 'utf8');
  assert.ok(api.includes('/api/notifications/unread-count'));
  assert.ok(api.includes('/api/notifications/read-all'));
});

test('brand lockup exposes the approved emblem, Amharic product name and platform identity', () => {
  const brand = readFileSync('src/layouts/AppShell/AranaBrand/AranaBrand.vue', 'utf8');
  assert.match(brand, /src="\/logo\.png"/);
  assert.match(brand, /border-radius:\s*50%/);
  assert.match(brand, /width:\s*44px/);
  assert.match(brand, /@media \(max-width: 639px\)[\s\S]*width:\s*34px/);
  assert.match(brand, /@media \(max-width: 359px\)[\s\S]*width:\s*30px/);
  assert.match(brand, /aranaBrandLabels\.applicationShortNameAm/);
  assert.match(brand, /aranaBrandLabels\.applicationNameEn/);
  assert.match(brand, /data-testid="arna-brand-application-name"/);
});

test('authenticated header uses the five-band A–J hierarchy and preserves account actions', () => {
  const header = readFileSync('src/layouts/AppShell/AppHeader/AppHeader.vue', 'utf8');
  const shellLayout = readFileSync('src/layouts/AppShell/AppShell.vue', 'utf8');
  const userMenu = readFileSync('src/layouts/AppShell/UserMenu/UserMenu.vue', 'utf8');
  const labels = readFileSync('src/router/shell-labels.ts', 'utf8');

  assert.match(header, /grid-template-areas:[\s\S]*"toggle brand actions"[\s\S]*"identity identity meta"[\s\S]*"tagline tagline tagline"[\s\S]*"nav nav nav"[\s\S]*"motif search search"/);
  assert.match(header, /<slot name="search" \/>/);
  assert.match(header, /data-testid="app-header-motif"/);
  assert.match(header, /\.app-header__search\s*\{[^}]*min-height:\s*2\.75rem/s);
  assert.match(header, /\.app-header__actions\s*\{[^}]*flex-wrap:\s*wrap;[^}]*overflow:\s*visible/s);
  assert.match(shellLayout, /\.app-shell__header-action-cluster\s*\{[^}]*flex-wrap:\s*wrap;[^}]*overflow:\s*visible/s);
  assert.match(header, /@media\s*\(max-width:\s*899px\)/);
  assert.match(header, /@media\s*\(max-width:\s*899px\)[\s\S]*?flex-wrap:\s*wrap;[\s\S]*?overflow:\s*visible/);
  assert.match(header, /@media\s*\(max-width:\s*639px\)[\s\S]*?"toggle brand brand"[\s\S]*?"actions actions actions"/);
  assert.match(header, /@media\s*\(max-width:\s*639px\)/);
  assert.match(header, /@media\s*\(max-width:\s*639px\)[\s\S]*?\.app-header__tagline\s*\{[^}]*min-height:/s);
  assert.doesNotMatch(header, /@media\s*\(max-width:\s*639px\)[\s\S]*?app-shell__motto[\s\S]*?display:\s*none/);
  assert.match(header, /@media\s*\(max-width:\s*359px\)/);
  assert.match(header, /@media\s*\(min-width:\s*640px\)/);
  assert.match(header, /@media\s*\(min-width:\s*900px\)/);
  assert.match(header, /@media\s*\(min-width:\s*1200px\)/);
  assert.match(header, /prefers-reduced-motion:\s*reduce/);
  assert.match(header, /forced-colors:\s*active/);

  assert.match(shellLayout, /Africa\/Addis_Ababa/);
  assert.match(shellLayout, /data-testid="app-header-addis-clock"/);
  assert.match(shellLayout, /<template #meta>/);
  assert.match(shellLayout, /<template #tagline>/);
  assert.match(shellLayout, /<template #search>/);
  assert.match(shellLayout, /<template #nav>/);
  assert.match(shellLayout, /mode="search"/);
  assert.match(shellLayout, /:compact="false"/);
  assert.match(shellLayout, /app-shell__header-tooltip--tenant/);
  assert.match(shellLayout, /app-shell__header-tooltip--account/);
  assert.ok(shellLayout.includes('.app-shell__header-tooltip--tenant::after'));
  assert.ok(shellLayout.includes('inset-inline-end: 0;'));
  assert.match(userMenu, /displayEmail/);
  assert.match(userMenu, /triggerAriaLabel = computed/);
  assert.match(userMenu, /props\.labels\.triggerAriaLabel[\s\S]*displayName\.value/);
  assert.match(userMenu, /:aria-label="triggerAriaLabel"/);
  assert.match(userMenu, /separatorAbove: item\.separatorAbove/);
  assert.match(labels, /id: 'support'[\s\S]*group: groups\.help/);
  assert.match(shellLayout, /mailto:support@maalearna\.com\.et/);
  assert.match(labels, /id: 'logout'[\s\S]*separatorAbove: true/);

  const dropdown = readFileSync('src/components/composites/DropdownMenu/DropdownMenu.vue', 'utf8');
  assert.match(dropdown, /emit\('select', item\.key\)/);
  assert.match(dropdown, /close\(\{ returnFocus: true \}\)/);
  assert.match(userMenu, /emit\('select', \{ id: key \}\)/);

  const layouts = [
    'src/layouts/AuthenticatedLayout/AuthenticatedLayout.vue',
    'src/layouts/FinanceLayout.vue',
    'src/layouts/AdminLayout/AdminLayout.vue',
    'src/features/portal/PortalLayout.vue',
  ];
  for (const path of layouts) {
    const layout = readFileSync(path, 'utf8');
    assert.match(layout, /payload\.id === 'profile'[\s\S]*payload\.id === 'logout'/);
    assert.match(layout, /await logout\(\)/);
  }

  const account = readFileSync('src/features/account/AccountCenterView.vue', 'utf8');
  assert.match(account, /async function saveProfile/);
  assert.match(account, /async function savePreferences/);
  assert.match(account, /async function changePassword/);
  assert.match(account, /async function revokeSession/);
  assert.match(account, /<LanguageSelector/);
  assert.match(account, /<CalendarPreferenceControl/);
  assert.match(account, /saveLocalePreference\(payload\.code\)/);
  assert.match(account, /locale\.setLocale\(payload\.code\)/);
});

test('notification bell is enabled with the implemented service adapter and center', () => {
  assert.ok(shell.includes('<NotificationsBell') && shell.includes(':disabled="false"'));
  const center = readFileSync('src/features/notifications/NotificationsCenter.vue', 'utf8');
  assert.match(center, /markNotificationRead/);
  assert.match(center, /markAllNotificationsRead/);
  const bell = readFileSync('src/layouts/AppShell/NotificationsBell/NotificationsBell.vue', 'utf8');
  assert.match(bell, /fetchUnreadCount/);
});

test('header exposes route breadcrumbs and accessible navigation search', () => {
  const shell = readFileSync('src/layouts/AppShell/AppShell.vue', 'utf8');
  const navigation = readFileSync('src/layouts/AppShell/AppHeaderNavigation/AppHeaderNavigation.vue', 'utf8');
  assert.match(shell, /<AppHeaderNavigation :items="navItems"/);
  assert.match(navigation, /:aria-label="labels\.breadcrumb"/);
  assert.match(navigation, /data-testid="app-header-search-trigger"/);
  assert.match(navigation, /aria-keyshortcuts="Control\+K Meta\+K"/);
  assert.match(navigation, /<dialog[\s\S]*aria-labelledby="app-header-search-title"/);
  assert.match(navigation, /results\.value|v-for="item in results"/);
  assert.match(navigation, /if \(item\.to\)\s*\{\s*void router\.push\(item\.to\)/);
  assert.match(navigation, /resolvePlatformApplicationDestination/);
  assert.match(shell, /:applications=\"launcherStore\.applications\"/);
  assert.match(navigation, /applicationCatalogueState/);
  assert.match(navigation, /labels\.hint/);
  assert.match(navigation, /useLocaleStore/);
  assert.match(navigation, /localeStore\.locale === 'en'/);
});

test('E.C. is the default calendar and G.C. is a mutually exclusive preference', () => {
  const calendar = readFileSync('src/core/dates/calendar.ts', 'utf8');
  const control = readFileSync('src/layouts/AppShell/CalendarPreferenceControl.vue', 'utf8');
  assert.match(calendar, /ref<CalendarSystem>\('ethiopic'\)/);
  assert.match(calendar, /'arna.ui.calendar-system'/);
  assert.match(calendar, /calendar = selected === 'ethiopic' \? 'ethiopic' : 'gregory'/);
  assert.match(calendar, /formatter\.resolvedOptions\(\)\.calendar !== calendar/);
  assert.match(control, /<option value="ethiopic">/);
  assert.match(control, /<option value="gregory">/);
  assert.match(shell, /<CalendarPreferenceControl\s*\/>/);
});

test('AppShell calendar context follows the shared E.C./G.C. preference and active locale', () => {
  const context = readFileSync('src/layouts/AppShell/CalendarContext/CalendarContext.vue', 'utf8');
  const calendar = readFileSync('src/core/dates/calendar.ts', 'utf8');
  assert.match(context, /useLocaleStore/);
  assert.match(context, /formatCalendarDate\(date, \{ dateStyle: 'medium' \}, localeStore\.locale\)/);
  assert.match(context, /timeZone: 'Africa\/Addis_Ababa'/);
  assert.match(context, /msUntilNextAddisMidnight/);
  assert.match(context, /datetimeAttribute[\s\S]*formatShellIsoDate/);
  assert.match(calendar, /ref<CalendarSystem>\('ethiopic'\)/);
});

test('date-bearing views use the shared calendar formatter instead of dual calendar labels', () => {
  const center = readFileSync('src/features/notifications/NotificationsCenter.vue', 'utf8');
  const copyright = readFileSync('src/layouts/shared/AranaCopyright.vue', 'utf8');
  assert.match(center, /formatCalendarDate\(value/);
  assert.match(copyright, /formatCalendarDate\(new Date\(\)/);
});


test('mobile footer attribution and legal links fill the available row', () => {
  const footer = readFileSync('src/layouts/AppShell/AranaFooterContent/AranaFooterContent.vue', 'utf8');
  assert.match(footer, /\.arana-footer-content__copyright\s*\{[^}]*width:\s*100%/s);
  assert.match(footer, /\.arana-footer-content__links\s*\{[^}]*width:\s*100%/s);
  assert.match(footer, /@media\s*\(min-width:\s*900px\)[\s\S]*\.arana-footer-content__copyright\s*\{[^}]*width:\s*auto/s);
  assert.match(footer, /@media\s*\(min-width:\s*900px\)[\s\S]*\.arana-footer-content__links\s*\{[^}]*width:\s*auto/s);
});


test('footer slot stacks on mobile and uses a two-track desktop grid', () => {
  const footer = readFileSync('src/layouts/AppShell/AppFooter/AppFooter.vue', 'utf8');
  const shellLayout = readFileSync('src/layouts/AppShell/AppShell.vue', 'utf8');
  assert.match(footer, /\.app-footer__slot\s*\{[^}]*flex-direction:\s*column[^}]*align-items:\s*stretch/s);
  assert.match(footer, /@media\s*\(min-width:\s*900px\)[\s\S]*\.app-footer__slot\s*\{[^}]*display:\s*grid[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)\s+auto/s);
  assert.match(shellLayout, /<PlatformAccessLinks variant="footer"/);
  assert.doesNotMatch(shellLayout, /app-shell__footer-preferences|ThemePreferenceControl/);
});


test('composed AppShell footer opts into stretch without changing default single-slot alignment', () => {
  const footer = readFileSync('src/layouts/AppShell/AppFooter/AppFooter.vue', 'utf8');
  const shellLayout = readFileSync('src/layouts/AppShell/AppShell.vue', 'utf8');
  assert.match(footer, /stretchSlot\?: boolean/);
  assert.match(footer, /:data-stretch-slot="stretchSlot \? 'true' : undefined"/);
  assert.match(footer, /\.app-footer\[data-region-count='1'\]\[data-has-slot='true'\]\[data-stretch-slot='true'\] \.app-footer__slot\s*\{[^}]*flex:\s*1 1 auto/s);
  assert.match(shellLayout, /<AppFooter[\s\S]*:stretch-slot="true"/);
});


test('AppShell mobile drawer preserves modal, dismissal, route and scroll-lock lifecycle', () => {
  const drawer = readFileSync('src/layouts/AppShell/AppMobileDrawer/AppMobileDrawer.vue', 'utf8');
  const shellLayout = readFileSync('src/layouts/AppShell/AppShell.vue', 'utf8');
  assert.match(shellLayout, /<AppMobileDrawer[\s\S]*v-model:open="isMobileDrawerOpen"/);
  assert.match(shellLayout, /@open-mobile-menu="openMobileDrawer"/);
  assert.match(drawer, /<dialog[\s\S]*data-testid="app-mobile-drawer-root"/);
  assert.match(drawer, /dialog\.showModal\(\)/);
  assert.match(drawer, /emit\('update:open', false\)/);
  assert.match(drawer, /emit\('close'\)/);
  assert.match(drawer, /event\.target === dialogRef\.value/);
  assert.match(drawer, /watch\(\s*\(\) => router\.currentRoute\.value\.fullPath/);
  assert.match(drawer, /document\.body\.style\.overflow = 'hidden'/);
  assert.match(drawer, /document\.body\.style\.overflow = previousBodyOverflow/);
  assert.match(drawer, /onBeforeUnmount\(\(\) => \{\s*unlockBodyScroll\(\)/);
  assert.match(drawer, /:aria-label="labels\.dialogAriaLabel"/);
  assert.match(drawer, /data-testid="app-mobile-drawer-close"/);
});

test('global search shortcut ignores editable targets and IME composition', () => {
  const navigation = readFileSync('src/layouts/AppShell/AppHeaderNavigation/AppHeaderNavigation.vue', 'utf8');
  assert.match(navigation, /event\.isComposing\s*\|\|\s*isEditableTarget/);
  assert.match(navigation, /target\.isContentEditable/);
  assert.match(navigation, /target\.closest\('\[contenteditable="true"\], input, textarea, select'\)/);
  assert.match(navigation, /!event\.shiftKey/);
  assert.match(navigation, /!event\.altKey/);
});

test('global search trigger exposes a stable expanded state and dialog relationship', () => {
  const navigation = readFileSync('src/layouts/AppShell/AppHeaderNavigation/AppHeaderNavigation.vue', 'utf8');
  assert.match(navigation, /id="app-header-search-trigger"/);
  assert.match(navigation, /:aria-expanded="isSearchOpen"/);
  assert.match(navigation, /aria-controls="app-header-search-dialog"/);
  assert.match(navigation, /<dialog[\s\S]*id="app-header-search-dialog"/);
});


test('notification bell exposes its controlled dialog state and stable relationship', () => {
  const bell = readFileSync('src/layouts/AppShell/NotificationsBell/NotificationsBell.vue', 'utf8');
  const center = readFileSync('src/features/notifications/NotificationsCenter.vue', 'utf8');
  const shellLayout = readFileSync('src/layouts/AppShell/AppShell.vue', 'utf8');
  assert.match(bell, /expanded\?: boolean/);
  assert.match(bell, /controls\?: string/);
  assert.match(bell, /aria-haspopup="dialog"/);
  assert.match(bell, /:aria-expanded="expanded"/);
  assert.match(bell, /:aria-controls="expanded \? controls : undefined"/);
  assert.match(bell, /id="notifications-bell-trigger"/);
  assert.match(center, /id="notification-center"/);
  assert.match(shellLayout, /:expanded="isNotificationsOpen"/);
  assert.match(shellLayout, /:controls="'notification-center'"/);
});


test('mobile drawer trigger exposes a stable expanded state and dialog relationship', () => {
  const header = readFileSync('src/layouts/AppShell/AppHeader/AppHeader.vue', 'utf8');
  const shellLayout = readFileSync('src/layouts/AppShell/AppShell.vue', 'utf8');
  const drawer = readFileSync('src/layouts/AppShell/AppMobileDrawer/AppMobileDrawer.vue', 'utf8');
  assert.match(header, /mobileMenuExpanded\?: boolean/);
  assert.match(header, /mobileMenuControls\?: string/);
  assert.match(header, /aria-haspopup="dialog"/);
  assert.match(header, /:aria-expanded="mobileMenuExpanded"/);
  assert.match(header, /:aria-controls="mobileMenuControls"/);
  assert.match(header, /id="app-header-mobile-toggle"/);
  assert.match(shellLayout, /:mobile-menu-expanded="isMobileDrawerOpen"/);
  assert.match(shellLayout, /:mobile-menu-controls="'app-mobile-drawer'"/);
  assert.match(drawer, /<dialog[\s\S]*id="app-mobile-drawer"/);
});
