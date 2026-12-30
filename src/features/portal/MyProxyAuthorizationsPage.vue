<script setup lang="ts">
import { useMyShareholder } from './useMyShareholder';
import { useLocaleStore } from '@/stores/locale';
import ProxyAuthorizationView from '@/features/governance/ProxyAuthorizationView.vue';

const identity = useMyShareholder();
const locale = useLocaleStore();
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
    <section v-else-if="identity.shareholder.value && !identity.shareholder.value.is_active" role="status">
      <h1>{{ locale.locale === 'am' ? 'የባለአክሲዮን መዝገብ ንቁ አይደለም' : 'Shareholder record is inactive' }}</h1>
      <p>{{ locale.locale === 'am' ? 'የውክልና ማስተዳደር ለንቁ የባለአክሲዮን መዝገብ ብቻ ይገኛል።' : 'Proxy management is available only for an active shareholder record.' }}</p>
    </section>
    <ProxyAuthorizationView v-else-if="identity.shareholder.value" :shareholder-id="identity.shareholder.value.id" />
  </main>
</template>

<style scoped>
.portal-proxies { min-width: 0; }
</style>
