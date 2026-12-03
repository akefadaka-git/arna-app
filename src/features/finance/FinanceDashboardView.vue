<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink } from 'vue-router';

import { useAuthStore } from '@/stores/auth';

const auth = useAuthStore();
const canOpenFinanceWorkspace = computed(() => auth.hasPermission('finance.entity.view'));
</script>

<template>
  <section class="finance-dashboard" data-testid="finance-dashboard">
    <header class="finance-dashboard__header">
      <p class="finance-dashboard__eyebrow">MAALE ARNA SHARE COMPANY</p>
      <h1>የፋይናንስ ዳሽቦርድ</h1>
      <p class="finance-dashboard__intro">
        የፋይናንስ አገልግሎቶችዎን እና የመድረሻ ፈቃዶችዎን በአንድ ቦታ ይመልከቱ።
      </p>
    </header>

    <section class="finance-dashboard__access" aria-labelledby="finance-access-title">
      <div class="finance-dashboard__access-copy">
        <h2 id="finance-access-title">የፋይናንስ መድረክ መዳረሻ ተፈቅዷል</h2>
        <p>የሚታዩ አገልግሎቶች በእርስዎ ሚና እና በተመደቡ ፈቃዶች መሠረት ይወሰናሉ።</p>
      </div>

      <RouterLink
        v-if="canOpenFinanceWorkspace"
        to="/finance"
        class="finance-dashboard__action"
        data-testid="finance-dashboard-workspace-link"
      >
        ወደ ፋይናንስ ሥራ ቦታ ይግቡ
      </RouterLink>

      <p
        v-else
        class="finance-dashboard__notice"
        data-testid="finance-dashboard-no-workspace-permission"
      >
        የፋይናንስ ሥራ ቦታ ፈቃድ አልተመደበም። የሥራ ቦታ መዳረሻ በተገቢው ሚና እና ፈቃድ ሲፈቀድ ይታያል።
      </p>
    </section>
  </section>
</template>

<style scoped>
.finance-dashboard {
  display: flex;
  flex-direction: column;
  gap: var(--arna-space-6);
  max-width: 76rem;
  margin-inline: auto;
}

.finance-dashboard__header {
  display: flex;
  flex-direction: column;
  gap: var(--arna-space-2);
}

.finance-dashboard__eyebrow {
  margin: 0;
  color: var(--arna-color-text-secondary);
  font-size: var(--arna-font-size-caption);
  font-weight: var(--arna-font-weight-semibold);
  letter-spacing: 0.08em;
}

.finance-dashboard__header h1 {
  margin: 0;
  color: var(--arna-color-text-primary);
  font-size: var(--arna-font-size-heading-2);
  font-weight: var(--arna-font-weight-bold);
}

.finance-dashboard__intro {
  margin: 0;
  color: var(--arna-color-text-secondary);
  max-width: 52rem;
}

.finance-dashboard__access {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--arna-space-4);
  padding: var(--arna-space-6);
  border: 1px solid var(--arna-color-border-subtle);
  border-radius: var(--arna-radius-xl);
  background: var(--arna-color-surface-raised);
}

.finance-dashboard__access-copy {
  display: flex;
  flex-direction: column;
  gap: var(--arna-space-2);
}

.finance-dashboard__access h2 {
  margin: 0;
  color: var(--arna-color-text-primary);
  font-size: var(--arna-font-size-heading-5);
}

.finance-dashboard__access p {
  margin: 0;
  color: var(--arna-color-text-secondary);
}

.finance-dashboard__action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  padding: var(--arna-space-3) var(--arna-space-4);
  border-radius: var(--arna-radius-md);
  background: var(--arna-color-surface-brand);
  color: var(--arna-color-text-inverse);
  font-weight: var(--arna-font-weight-semibold);
  text-decoration: none;
}

.finance-dashboard__action:focus-visible {
  outline: var(--arna-focus-ring-width) solid var(--arna-focus-ring-color);
  outline-offset: var(--arna-focus-ring-offset);
}

.finance-dashboard__notice {
  max-width: 36rem;
}

@media (max-width: 640px) {
  .finance-dashboard__access {
    align-items: stretch;
    padding: var(--arna-space-4);
  }

  .finance-dashboard__action {
    width: 100%;
  }
}
</style>
