import { createApp, h } from 'vue';
import { createPinia } from 'pinia';
import { useLauncherStore } from '../../src/stores/launcher.ts';
import { createMemoryHistory, createRouter, RouterView } from 'vue-router';
import AuthenticatedLayout from '../../src/layouts/AuthenticatedLayout/AuthenticatedLayout.vue';
import PortalLayout from '../../src/features/portal/PortalLayout.vue';
import AdminLayout from '../../src/layouts/AdminLayout/AdminLayout.vue';
import FinanceLayout from '../../src/layouts/FinanceLayout.vue';
import '../../src/styles/reset.css';
import '../../src/styles/themes.css';

const child = (surface) => ({
  render: () => h('section', { 'data-testid': 'shell-child-page' }, [
    h('h1', { tabindex: '-1' }, `ARNA ${surface} mounted route`),
    h('p', `Mounted child content for the ${surface} surface.`),
  ]),
});

const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: '/workspace', component: AuthenticatedLayout, children: [{ path: '', component: child('Workspace') }] },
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
  { slug: 'workspace', name_am: 'ወርክስፔስ', name_en: 'Workspace', domain: 'app.maalearna.com.et', description_am: '', description_en: '', is_active: true, is_frontend_ready: true, icon_key: null, category: null, display_order: 1 },
  { slug: 'portal', name_am: 'ባለአክሲዮን ፖርታል', name_en: 'Shareholder Portal', domain: 'portal.maalearna.com.et', description_am: '', description_en: '', is_active: true, is_frontend_ready: true, icon_key: null, category: null, display_order: 2 },
  { slug: 'admin', name_am: 'አድሚንስትሬሽን', name_en: 'Administration', domain: 'admin.maalearna.com.et', description_am: '', description_en: '', is_active: true, is_frontend_ready: true, icon_key: null, category: null, display_order: 3 },
  { slug: 'finance', name_am: 'ፋይናንስ', name_en: 'Finance', domain: 'finance.maalearna.com.et', description_am: '', description_en: '', is_active: true, is_frontend_ready: true, icon_key: null, category: null, display_order: 4 },
]);
app.use(router);

const requested = new URLSearchParams(window.location.search).get('surface') || 'workspace';
const surface = ['workspace', 'portal', 'admin', 'finance'].includes(requested) ? requested : 'workspace';
await router.replace(`/${surface}`);
await router.isReady();
app.mount('#app');
