<script setup lang="ts">
import { computed } from 'vue';
import { useRouter, RouterView } from 'vue-router';

import AppShell from '@/layouts/AppShell';
import { logout } from '@/features/auth/service';
import { useLocaleStore } from '@/stores/locale';
import { financeNavItems, getArnaShellLabels, getArnaUserMenuItems } from '@/router/shell-labels';

const router = useRouter();
const localeStore = useLocaleStore();
const userMenuItems = computed(() => getArnaUserMenuItems(localeStore.locale));
const shellLabels = computed(() => getArnaShellLabels(localeStore.locale));
const footerVersion = 'v0.1.0';

async function onUserMenuSelect(payload: { id: string }): Promise<void> {
  if (payload.id === 'profile' || payload.id === 'preferences' || payload.id === 'security' || payload.id === 'social') {
    await router.push({ path: '/account', query: { tab: payload.id } });
    return;
  }
  if (payload.id === 'logout') {
    await logout();
    await router.push('/login');
  }
}
</script>

<template>
  <AppShell
    :nav-items="financeNavItems"
    :user-menu-items="userMenuItems"
    :labels="shellLabels"
    :footer-version="footerVersion"
    @user-menu-select="onUserMenuSelect"
  >
    <RouterView />
  </AppShell>
</template>
