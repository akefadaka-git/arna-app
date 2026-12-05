import { createApp } from 'vue';
import { setAuthHeaderProvider, setTenantHeaderProvider } from '@/core/api/client';
import ElectionWorkspacePage from './ElectionWorkspacePage.vue';

declare global {
  interface Window {
    __ARNA_E2E_AUTH__?: { token: string; tenantId: string };
  }
}

// In live CI mode the browser uses a real short-lived Sanctum token and
// explicit tenant header. No route interception or auth bypass is installed.
const e2eAuth = window.__ARNA_E2E_AUTH__;
if (e2eAuth) {
  setAuthHeaderProvider(() => e2eAuth.token);
  setTenantHeaderProvider(() => e2eAuth.tenantId);
}

createApp(ElectionWorkspacePage).mount('#election-workspace-test-root');
