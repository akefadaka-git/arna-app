import { createApp, h } from 'vue';
import { createPinia } from 'pinia';
import { useLauncherStore } from '../../src/stores/launcher.ts';
import { useLocaleStore } from '../../src/stores/locale.ts';
import AppShell from '../../src/layouts/AppShell/AppShell.vue';
import LauncherGrid from '../../src/layouts/AppShell/LauncherGrid/LauncherGrid.vue';
import { launcherGridLabels } from '../../src/router/launcher-labels.ts';
import { arnaShellLabels, arnaUserMenuItems, authenticatedNavItems } from '../../src/router/shell-labels.ts';
import '../../src/styles/reset.css';
import '../../src/styles/themes.css';

document.documentElement.lang = 'am';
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
]);

const localeStore = useLocaleStore(pinia);
if (localeStore.locale !== 'am') localeStore.setLocale('am');

const app = createApp({
  render: () => h(AppShell, {
    navItems: authenticatedNavItems,
    userMenuItems: arnaUserMenuItems,
    labels: arnaShellLabels,
    footerVersion: 'A4 browser fixture',
  }, {
    default: () => h('section', { class: 'launcher-app-shell-page' }, [
      h('h1', { class: 'launcher-app-shell-page__title' }, 'የአፕሊኬሽን መክፈቻ'),
      h(LauncherGrid, { labels: launcherGridLabels }),
    ]),
  }),
});
app.use(pinia);
app.config.errorHandler = (error) => {
  window.__ARNA_LAUNCHER_SHELL_ERROR__ = error instanceof Error ? error.stack : String(error);
};
window.addEventListener('error', (event) => {
  window.__ARNA_LAUNCHER_SHELL_ERROR__ = event.error?.stack || event.message;
});
window.addEventListener('unhandledrejection', (event) => {
  window.__ARNA_LAUNCHER_SHELL_ERROR__ = String(event.reason);
});
app.mount('#app');
