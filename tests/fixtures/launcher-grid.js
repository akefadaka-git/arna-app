import { createApp, h } from 'vue';
import { createPinia } from 'pinia';
import { useLauncherStore } from '../../src/stores/launcher.ts';
import { useLocaleStore } from '../../src/stores/locale.ts';
import LauncherGrid from '../../src/layouts/AppShell/LauncherGrid/LauncherGrid.vue';
import { launcherGridLabels } from '../../src/router/launcher-labels.ts';
import '../../src/styles/reset.css';
import '../../src/styles/themes.css';

const requestedLocale = new URLSearchParams(window.location.search).get('locale');
const locale = requestedLocale === 'en' ? 'en' : 'am';
localStorage.setItem('arna.locale', locale);
document.documentElement.lang = locale;
document.documentElement.dir = 'ltr';
document.documentElement.dataset.theme = 'light';

const pinia = createPinia();
const launcher = useLauncherStore(pinia);
launcher.setApplications([
  {
    slug: 'app',
    name_am: 'ወርክስፔስ',
    name_en: 'Workspace',
    domain: 'app.maalearna.com.et',
    description_am: 'የሥራ ቦታዎችንና የዕለት ተግባራትን ያስተዳድሩ።',
    description_en: 'Manage workspaces and daily operations.',
    is_active: true,
    is_frontend_ready: true,
    icon_key: null,
    category: 'operational',
    display_order: 1,
  },
  {
    slug: 'portal',
    name_am: 'ባለአክሲዮን ፖርታል',
    name_en: 'Shareholder Portal',
    domain: 'portal.maalearna.com.et',
    description_am: 'የአክሲዮን ባለቤትነትንና ተሳትፎን ይከታተሉ።',
    description_en: 'Review shareholding and participation.',
    is_active: true,
    is_frontend_ready: true,
    icon_key: null,
    category: 'governance',
    display_order: 2,
  },
  {
    slug: 'admin',
    name_am: 'አድሚንስትሬሽን',
    name_en: 'Administration',
    domain: 'admin.maalearna.com.et',
    description_am: 'የመድረኩን አስተዳደር ይቆጣጠሩ።',
    description_en: 'Administer and govern the platform.',
    is_active: true,
    is_frontend_ready: true,
    icon_key: null,
    category: 'governance',
    display_order: 3,
  },
  {
    slug: 'finance',
    name_am: 'ፋይናንስ',
    name_en: 'Finance',
    domain: 'finance.maalearna.com.et',
    description_am: 'የፋይናንስ ሥራዎችን ያስተዳድሩ።',
    description_en: 'Manage finance operations.',
    is_active: true,
    is_frontend_ready: true,
    icon_key: null,
    category: 'financial',
    display_order: 4,
  },
  {
    slug: 'hr',
    name_am: 'የሰው ኃይል',
    name_en: 'Human Resources',
    domain: 'hr.maalearna.com.et',
    description_am: 'የሰው ኃይል ሥራዎች።',
    description_en: 'Human resources operations.',
    is_active: true,
    is_frontend_ready: true,
    icon_key: 'users',
    category: 'operations',
    display_order: 5,
  },
]);

const localeStore = useLocaleStore(pinia);
if (localeStore.locale !== locale) localeStore.setLocale(locale);

const app = createApp({
  render: () => h('main', { id: 'arna-main-content', class: 'launcher-review-page' }, [
    h('h1', { class: 'launcher-review-page__title' }, locale === 'am' ? 'የአፕሊኬሽን መክፈቻ' : 'Application launcher'),
    h(LauncherGrid, { labels: launcherGridLabels }),
  ]),
});
app.use(pinia);
app.config.errorHandler = (error) => {
  window.__ARNA_LAUNCHER_FIXTURE_ERROR__ = error instanceof Error ? error.stack : String(error);
};
app.mount('#app');
