<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { api } from '@/core/api/client';
import PageHeader from '@/components/patterns/PageHeader';
import Card from '@/components/patterns/Card';

interface Membership {
  readonly tenant_id: number;
  readonly user_id: number;
  readonly name: string | null;
  readonly email: string | null;
  readonly status: 'active' | 'suspended' | 'revoked';
  readonly joined_at: string | null;
}
interface Page<T> {
  readonly data: readonly T[];
  readonly current_page: number;
  readonly last_page: number;
  readonly total: number;
}
interface Result {
  readonly tenant: { readonly id: number; readonly slug: string; readonly name: string };
  readonly memberships: Page<Membership>;
}
const route = useRoute();
const result = ref<Result | null>(null);
const loading = ref(false);
const error = ref('');
const labels = {
  title: 'የቴናንት አባልነቶች',
  description: 'የተመዘገቡ የአባልነት ሁኔታዎችን በንባብ ብቻ ይመልከቱ።',
  name: 'ስም', email: 'ኢሜይል', status: 'ሁኔታ', joined: 'የተቀላቀለበት ቀን',
  active: 'ንቁ', suspended: 'ታግዷል', revoked: 'ተሰርዟል',
  empty: 'ምንም አባልነት አልተገኘም።',
  error: 'የአባልነት መዝገቡን ማምጣት አልተቻለም። የplatform.tenancy.read ፈቃድና የAPI ግንኙነት ያረጋግጡ።',
};
async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const tenantId = Number(route.params.tenantId);
    if (!Number.isSafeInteger(tenantId) || tenantId < 1) throw new Error('Invalid tenant identifier');
    result.value = await api.get<Result>(`/api/admin/platform/tenants/${tenantId}/memberships`);
  } catch {
    error.value = labels.error;
  } finally {
    loading.value = false;
  }
}
onMounted(() => { void load(); });
</script>

<template>
  <main class="tenant-memberships-page">
    <PageHeader :title="labels.title" :description="labels.description" />
    <p><RouterLink :to="{ name: 'admin-tenants' }">← ወደ ቴናንት መዝገብ</RouterLink></p>
    <p v-if="loading" role="status">በማምጣት ላይ…</p>
    <p v-if="error" role="alert">{{ error }}</p>
    <Card v-if="result">
      <h2>{{ result.tenant.name }}</h2>
      <p>{{ result.tenant.slug }} · {{ result.memberships.total }} አባላት</p>
      <div class="table-wrap">
        <table>
          <thead><tr><th>{{ labels.name }}</th><th>{{ labels.email }}</th><th>{{ labels.status }}</th><th>{{ labels.joined }}</th></tr></thead>
          <tbody>
            <tr v-for="membership in result.memberships.data" :key="`${membership.tenant_id}:${membership.user_id}`">
              <td>{{ membership.name ?? '—' }}</td>
              <td>{{ membership.email ?? '—' }}</td>
              <td>{{ labels[membership.status] }}</td>
              <td>{{ membership.joined_at ?? '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="result.memberships.data.length === 0">{{ labels.empty }}</p>
    </Card>
  </main>
</template>

<style scoped>
.tenant-memberships-page { display: grid; gap: 1rem; }
.table-wrap { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; text-align: start; }
th, td { padding: .7rem; border-bottom: 1px solid var(--color-border, #ddd); text-align: start; }
</style>
