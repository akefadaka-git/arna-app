import { createApp } from 'vue';
import { createPinia } from 'pinia';
import SyntheticVotingBrowserHarness from '@/test-harnesses/SyntheticVotingBrowserHarness.vue';
import { useAuthStore } from '@/stores/auth';

const pinia = createPinia();
const app = createApp(SyntheticVotingBrowserHarness);
app.use(pinia);

const auth = useAuthStore(pinia);
auth.setUser({
  id: 9001,
  name: 'Election Workspace Browser QA',
  email: 'election-workspace-qa@example.invalid',
  locale: 'am',
  default_tenant_id: 9001,
  roles: [],
  permissions: [
    'governance.election.view',
    'governance.election.committee.view',
    'governance.election.register.view',
    'governance.election.proxy.view',
  ],
  tenants: [],
});

app.mount('#election-workspace-test-root');
(window as Window & { __electionWorkspaceBrowserHarness?: typeof app }).__electionWorkspaceBrowserHarness = app;
