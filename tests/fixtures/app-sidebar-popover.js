import { createApp, h } from 'vue';
import { createPinia } from 'pinia';
import { createMemoryHistory, createRouter, RouterView } from 'vue-router';
import AppSidebar from '../../src/layouts/AppShell/AppSidebar';
import { useAuthStore } from '../../src/stores/auth';
import '../../src/styles/reset.css';
import '../../src/styles/themes.css';

const child = (name) => ({ render: () => h('p', { 'data-testid': 'sidebar-route' }, name) });
const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: '/', component: child('Home') },
    { path: '/reports', component: child('Reports destination') },
    { path: '/invoices', component: child('Invoices destination') },
  ],
});
const items = [
  { id: 'home', label: 'Home', icon: 'home', to: '/' },
  {
    id: 'finance',
    label: 'Finance',
    icon: 'wallet',
    children: [
      { id: 'reports', label: 'Reports', icon: 'file-text', to: '/reports' },
      { id: 'invoices', label: 'Invoices', icon: 'receipt', to: '/invoices' },
    ],
  },
];
const app = createApp({
  render: () => h('main', [
    h('h1', 'Collapsed sidebar popover fixture'),
    h(AppSidebar, { items, labels: { navigationAriaLabel: 'Primary navigation' }, collapsed: true }),
    h('button', { id: 'outside', type: 'button' }, 'Outside sidebar'),
    h(RouterView),
  ]),
});
const pinia = createPinia();
app.use(pinia);
useAuthStore(pinia);
app.use(router);
await router.replace('/');
await router.isReady();
app.mount('#app');
