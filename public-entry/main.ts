import { createApp, h } from 'vue';
import '@/styles/themes.css';
import { initializeThemePreference } from '@/core/theme-preference';
import { createRouter, createWebHistory, RouterView } from 'vue-router';

import PublicHome from '@/public-site/PublicHome.vue';
import ApplicationDirectory from '@/public-site/ApplicationDirectory.vue';
import CorporatePageRoute from '@/public-site/CorporatePageRoute.vue';
import CorporateEntryRoute from '@/public-site/CorporateEntryRoute.vue';
import PublicContributionRoute from '@/public-site/PublicContributionRoute.vue';
import PublicVerificationRoute from '@/router/pages/PublicVerificationRoute.vue';
import LegalCenterRoute from '@/router/pages/LegalCenterRoute.vue';
import LegalDocumentRoute from '@/router/pages/LegalDocumentRoute.vue';

/**
 * The corporate public site owns a small, independent route table.
 * It deliberately does not import the authenticated application router,
 * guards, workspace shell, or session bootstrap.
 */
initializeThemePreference();

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'public-home',
      component: PublicHome,
    },
    {
      path: '/applications',
      name: 'application-directory',
      component: ApplicationDirectory,
    },
    {
      path: '/contribute',
      name: 'public-content-contribution',
      component: PublicContributionRoute,
    },
    {
      path: '/verify',
      name: 'public-document-verification',
      component: PublicVerificationRoute,
    },
    {
      path: '/legal',
      name: 'public-legal-center',
      component: LegalCenterRoute,
      props: { publicMode: true },
    },
    {
      path: '/legal/:slug',
      name: 'public-legal-document',
      component: LegalDocumentRoute,
    },
    {
      path: '/:locale(am|en)/media/:collection(gallery|slides|videos)',
      name: 'public-media-collection',
      component: () => import('@/public-site/CorporateContentDirectoryRoute.vue'),
    },
    {
      path: '/:locale(am|en)/media',
      name: 'public-media-directory',
      component: () => import('@/public-site/CorporateContentDirectoryRoute.vue'),
    },
    {
      path: '/:locale(am|en)/:collection(news|announcements|blog)',
      name: 'public-editorial-directory',
      component: () => import('@/public-site/CorporateContentDirectoryRoute.vue'),
    },
    {
      path: '/:locale(am|en)/content/:type/:slug',
      name: 'public-corporate-entry',
      component: CorporateEntryRoute,
    },
    {
      path: '/:locale(am|en)/:slug',
      name: 'public-corporate-page',
      component: CorporatePageRoute,
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/',
    },
  ],
});

createApp({
  render: () => h(RouterView),
})
  .use(router)
  .mount('#app');
