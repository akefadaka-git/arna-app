import { createApp, h } from 'vue';
import { createPinia } from 'pinia';
import { useLauncherStore } from '../../src/stores/launcher.ts';
import { useAuthStore } from '../../src/stores/auth.ts';
import { adminNavItems } from '../../src/router/admin-labels.ts';
import { financeNavItems } from '../../src/router/shell-labels.ts';
import { createMemoryHistory, createRouter, RouterView } from 'vue-router';
import AuthenticatedLayout from '../../src/layouts/AuthenticatedLayout/AuthenticatedLayout.vue';
import PortalLayout from '../../src/features/portal/PortalLayout.vue';
import AdminLayout from '../../src/layouts/AdminLayout/AdminLayout.vue';
import FinanceLayout from '../../src/layouts/FinanceLayout.vue';
import LauncherGrid from '../../src/layouts/AppShell/LauncherGrid/LauncherGrid.vue';
import { launcherGridLabels } from '../../src/router/launcher-labels.ts';
import '../../src/styles/reset.css';
import '../../src/styles/themes.css';

const child = (surface) => ({
  render: () => h('section', { 'data-testid': 'shell-child-page' }, [
    h('h1', { tabindex: '-1' }, `ARNA ${surface} mounted route`),
    h('p', `Mounted child content for the ${surface} surface.`),
  ]),
});
const launcherPage = {
  render: () => h('section', { class: 'launcher-review-page', 'data-testid': 'app-shell-launcher-page' }, [
    h('h1', { class: 'launcher-review-page__title' }, 'Application launcher'),
    h(LauncherGrid, { labels: launcherGridLabels }),
  ]),
};

const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: '/workspace', component: AuthenticatedLayout, children: [{ path: '', component: child('Workspace') }] },
    { path: '/launcher', component: AuthenticatedLayout, children: [{ path: '', component: launcherPage }] },
    { path: '/portal', component: PortalLayout, children: [{ path: '', component: child('Shareholder Portal') }] },
    { path: '/admin', component: AdminLayout, children: [{ path: '', component: child('Administration') }] },
    { path: '/finance', component: FinanceLayout, children: [{ path: '', component: child('Finance') }] },
    { path: '/legal', name: 'legal', component: child('Legal Center') },
  ],
});

const app = createApp({ render: () => h(RouterView) });
app.config.errorHandler = (error) => { window.__ARNA_SHELL_FIXTURE_ERROR__ = error instanceof Error ? error.stack : String(error); };
window.addEventListener('error', (event) => { window.__ARNA_SHELL_FIXTURE_ERROR__ = event.error?.stack || event.message; });
window.addEventListener('unhandledrejection', (event) => { window.__ARNA_SHELL_FIXTURE_ERROR__ = String(event.reason); });
const pinia = createPinia();
app.use(pinia);
const launcherStore = useLauncherStore(pinia);
launcherStore.setApplications([
  { slug: 'app', name_am: 'ወርክስፔስ', name_en: 'Workspace', domain: 'app.maalearna.com.et', description_am: 'የሥራ ቦታዎችንና የዕለት ተግባራትን ያስተዳድሩ።', description_en: 'Manage workspaces and daily operations.', is_active: true, is_frontend_ready: true, icon_key: null, category: 'operational', display_order: 1 },
  { slug: 'portal', name_am: 'ባለአክሲዮን ፖርታል', name_en: 'Shareholder Portal', domain: 'portal.maalearna.com.et', description_am: 'የአክሲዮን ባለቤትነትንና ተሳትፎን ይከታተሉ።', description_en: 'Review shareholding and participation.', is_active: true, is_frontend_ready: true, icon_key: null, category: 'governance', display_order: 2 },
  { slug: 'admin', name_am: 'አድሚንስትሬሽን', name_en: 'Administration', domain: 'admin.maalearna.com.et', description_am: 'የመድረኩን አስተዳደር ይቆጣጠሩ።', description_en: 'Administer and govern the platform.', is_active: true, is_frontend_ready: true, icon_key: null, category: 'governance', display_order: 3 },
  { slug: 'finance', name_am: 'ፋይናንስ', name_en: 'Finance', domain: 'finance.maalearna.com.et', description_am: 'የፋይናንስ ሥራዎችን ያስተዳድሩ።', description_en: 'Manage finance operations.', is_active: true, is_frontend_ready: true, icon_key: null, category: 'financial', display_order: 4 },
  { slug: 'hr', name_am: 'የሰው ኃይል', name_en: 'Human Resources', domain: 'hr.maalearna.com.et', description_am: 'የሰው ኃይል ሥራዎች።', description_en: 'Human resources operations.', is_active: true, is_frontend_ready: true, icon_key: 'users', category: 'operational', display_order: 5 },
]);
app.use(router);

const requested = new URLSearchParams(window.location.search).get('surface') || 'workspace';
const surface = ['workspace', 'launcher', 'portal', 'admin', 'finance'].includes(requested) ? requested : 'workspace';
const navigation = surface === 'admin' ? adminNavItems : surface === 'finance' ? financeNavItems : [];
const permissions = navigation.flatMap((item) => {
  if (item.permission === undefined) return [];
  return typeof item.permission === 'string' ? [item.permission] : [...item.permission];
});
const displayName = surface === 'admin'
  ? 'ARNA Browser Test Admin'
  : surface === 'finance'
    ? 'ARNA Browser Test Finance'
    : 'ARNA Browser Test User';
useAuthStore(pinia).setUser({
  id: surface === 'admin' ? 9001 : surface === 'finance' ? 9002 : 9000,
  name: displayName,
  email: surface === 'admin'
    ? 'browser-test-admin@example.test'
    : surface === 'finance'
      ? 'browser-test-finance@example.test'
      : 'browser-test-user@example.test',
  locale: 'am',
  default_tenant_id: 4101,
  roles: [surface === 'admin' ? 'platform-admin' : surface === 'finance' ? 'finance-user' : 'workspace-user'],
  permissions,
  tenants: [
    { id: 4101, slug: 'maale-arna', name: 'Maale Arna Share Company', is_active: true },
    { id: 4102, slug: 'maale-arna-training', name: 'Maale Arna Training Tenant', is_active: false },
  ],
});
await router.replace(`/${surface}`);
await router.isReady();
app.mount('#app');
