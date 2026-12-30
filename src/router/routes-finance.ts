import type { RouteRecordRaw } from 'vue-router';

import { financeWorkspaceLabels } from '@/features/finance/labels';

/** Independent Finance host: same shared shell, Finance-owned routes and permissions. */
export const routesFinance: RouteRecordRaw[] = [
  {
    path: '/',
    component: () => import('@/layouts/FinanceLayout.vue'),
    meta: { requiresAuth: true, applicationAccess: 'app.finance.access' },
    children: [
      {
        path: '',
        name: 'finance-dashboard',
        component: () => import('@/features/finance/FinanceDashboardView.vue'),
      },
      {
        path: 'finance',
        name: 'finance-workspace',
        component: () => import('@/features/finance/FinanceWorkspaceView.vue'),
        props: { labels: financeWorkspaceLabels },
        meta: { permission: 'finance.entity.view' },
      },
      {
        path: 'account',
        name: 'finance-account-center',
        component: () => import('@/features/account/AccountCenterView.vue'),
      },
    ],
  },
];
