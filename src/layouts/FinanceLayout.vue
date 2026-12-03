<script setup lang="ts">
import { useRouter, RouterView } from 'vue-router';

import AppShell from '@/layouts/AppShell';
import { logout } from '@/features/auth/service';
import { arnaShellLabels, financeNavItems, financeUserMenuItems } from '@/router/shell-labels';

const router = useRouter();
const WORKSPACE_LAUNCHER_URL = 'https://app.maalearna.com.et/launcher';
const footerVersion = 'v0.1.0';

async function onUserMenuSelect(payload: { id: string }): Promise<void> {
  if (payload.id === 'go-to-workspace') {
    window.location.assign(WORKSPACE_LAUNCHER_URL);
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
    :user-menu-items="financeUserMenuItems"
    :labels="arnaShellLabels"
    :footer-version="footerVersion"
    @user-menu-select="onUserMenuSelect"
  >
    <RouterView />
  </AppShell>
</template>
