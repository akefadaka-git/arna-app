<script setup lang="ts">
import { useMyShareholder } from './useMyShareholder';
import ProxyAuthorizationView from '@/features/governance/ProxyAuthorizationView.vue';

const identity = useMyShareholder();
</script>

<template>
  <main class="portal-proxies">
    <p v-if="identity.state.value === 'loading'">Loading shareholder identity…</p>
    <section v-else-if="identity.state.value === 'unlinked'" role="status">
      <h1>Proxy authorizations / ውክልና</h1>
      <p>Your ARNA account is not linked to an active shareholder record. Contact the shareholder registry to resolve the link before registering a proxy.</p>
    </section>
    <section v-else-if="identity.state.value === 'error'" role="alert">
      <h1>Shareholder identity unavailable</h1>
      <p>We could not resolve your shareholder identity. Please retry.</p>
      <button type="button" @click="identity.load">Retry</button>
    </section>
    <ProxyAuthorizationView v-else-if="identity.shareholder.value" :shareholder-id="identity.shareholder.value.id" />
  </main>
</template>

<style scoped>
.portal-proxies { min-width: 0; }
</style>
