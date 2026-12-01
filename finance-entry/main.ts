import { createApp } from 'vue';
import { createPinia } from 'pinia';

import App from '@/App.vue';
import '@/styles/themes.css';
import { createAppRouter } from '@/router';
import { bootstrapApp } from '@/core/bootstrap';

/** Boot the independent Finance SPA with the shared ARNA identity bootstrap. */
export async function startFinance(): Promise<void> {
  const app = createApp(App);
  const pinia = createPinia();
  const router = createAppRouter('finance');

  app.use(pinia);
  await bootstrapApp(pinia, { tokenStorage: 'session' });
  app.use(router);
  await router.isReady();
  app.mount('#app');
}

void startFinance();
