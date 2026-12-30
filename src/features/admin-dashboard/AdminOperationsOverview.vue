<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { api } from '@/core/api/client';
import { useAuthStore } from '@/stores/auth';
import { useTenantStore } from '@/stores/tenant';
import { useLocaleStore } from '@/stores/locale';

interface Page<T> {
  readonly data: readonly T[];
  readonly total: number;
}
interface AuditEntry {
  readonly id: number;
  readonly action: string;
  readonly created_at: string;
}
interface SecurityEntry {
  readonly id: number;
  readonly event_type: string;
  readonly severity: 'info' | 'warning' | 'critical';
  readonly created_at: string;
}
type MetricState = 'loading' | 'ready' | 'unavailable' | 'restricted';

const auth = useAuthStore();
const tenant = useTenantStore();
const locale = useLocaleStore();
const auditTotal = ref<number | null>(null);
const openSecurityTotal = ref<number | null>(null);
const auditState = ref<MetricState>('restricted');
const securityState = ref<MetricState>('restricted');
const refreshSequence = ref(0);
const isAmharic = computed(() => locale.locale === 'am');

const labels = computed(() => isAmharic.value ? {
  title: 'የአስተዳደር ሁኔታ',
  description: 'በተፈቀዱ የኦዲትና የደህንነት መዝገቦች ላይ የተመሠረተ የአሁኑ አጠቃላይ ሁኔታ።',
  audit: 'የኦዲት መዝገቦች',
  security: 'ክፍት የደህንነት ክስተቶች',
  loading: 'በመጫን ላይ…',
  unavailable: 'መረጃው አሁን አይገኝም',
  restricted: 'የመመልከቻ ፈቃድ የለም',
  refresh: 'አድስ',
} : {
  title: 'Administration status',
  description: 'Live totals derived from the audit and security records your account is authorized to view.',
  audit: 'Audit records',
  security: 'Open security events',
  loading: 'Loading…',
  unavailable: 'Data is currently unavailable',
  restricted: 'View permission not assigned',
  refresh: 'Refresh',
});

function clearMetrics(): void {
  auditTotal.value = null;
  openSecurityTotal.value = null;
  auditState.value = auth.hasPermission('audit.view') ? 'loading' : 'restricted';
  securityState.value = auth.hasPermission('security-event.view') ? 'loading' : 'restricted';
}

async function load(): Promise<void> {
  const sequence = ++refreshSequence.value;
  clearMetrics();

  const requests: Promise<void>[] = [];
  if (auth.hasPermission('audit.view')) {
    requests.push((async () => {
      try {
        const result = await api.get<Page<AuditEntry>>('/api/admin/audit-logs', {
          params: { per_page: 1, page: 1 },
        });
        if (sequence !== refreshSequence.value) return;
        auditTotal.value = result.total;
        auditState.value = 'ready';
      } catch {
        if (sequence === refreshSequence.value) auditState.value = 'unavailable';
      }
    })());
  }

  if (auth.hasPermission('security-event.view')) {
    requests.push((async () => {
      try {
        const result = await api.get<Page<SecurityEntry>>('/api/admin/security-events', {
          params: { per_page: 1, page: 1, status: 'open' },
        });
        if (sequence !== refreshSequence.value) return;
        openSecurityTotal.value = result.total;
        securityState.value = 'ready';
      } catch {
        if (sequence === refreshSequence.value) securityState.value = 'unavailable';
      }
    })());
  }

  await Promise.all(requests);
}

function displayValue(value: number | null, state: MetricState): string {
  if (state === 'loading') return labels.value.loading;
  if (state === 'restricted') return labels.value.restricted;
  if (state === 'unavailable' || value === null) return labels.value.unavailable;
  return new Intl.NumberFormat(isAmharic.value ? 'am-ET' : 'en').format(value);
}

watch(() => [auth.user, tenant.effectiveTenantId] as const, () => {
  // Never retain one user's or tenant's aggregate counts after the auth
  // context changes. Sequence numbers discard responses from older scopes.
  clearMetrics();
  void load();
}, { flush: 'sync' });

onMounted(() => { void load(); });
</script>

<template>
  <section class="admin-operations" data-testid="admin-operations-overview">
    <header class="admin-operations__heading">
      <div>
        <h2>{{ labels.title }}</h2>
        <p>{{ labels.description }}</p>
      </div>
      <button type="button" class="admin-operations__refresh" @click="load">
        {{ labels.refresh }}
      </button>
    </header>

    <div class="admin-operations__grid">
      <article class="admin-operations__metric" data-testid="admin-audit-total">
        <span>{{ labels.audit }}</span>
        <strong>{{ displayValue(auditTotal, auditState) }}</strong>
      </article>
      <article class="admin-operations__metric" data-testid="admin-open-security-total">
        <span>{{ labels.security }}</span>
        <strong>{{ displayValue(openSecurityTotal, securityState) }}</strong>
      </article>
    </div>
  </section>
</template>

<style scoped>
.admin-operations { display:flex; flex-direction:column; gap:var(--arna-space-4); min-width:0; }
.admin-operations__heading { display:flex; align-items:flex-start; justify-content:space-between; gap:var(--arna-space-3); }
.admin-operations__heading h2,.admin-operations__heading p { margin:0; overflow-wrap:anywhere; }
.admin-operations__heading h2 { color:var(--arna-color-text-primary); font-size:var(--arna-font-size-heading-5); line-height:var(--arna-line-height-heading-5); font-weight:var(--arna-font-weight-semibold); }
.admin-operations__heading p { margin-top:var(--arna-space-1); color:var(--arna-color-text-secondary); font-size:var(--arna-font-size-body-sm); }
.admin-operations__refresh { flex:0 0 auto; border:1px solid var(--arna-color-border-default); border-radius:var(--arna-radius-md); padding:var(--arna-space-2) var(--arna-space-3); color:var(--arna-color-text-primary); background:var(--arna-color-surface-raised); cursor:pointer; }
.admin-operations__grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr)); gap:var(--arna-space-4); }
.admin-operations__metric { display:flex; flex-direction:column; gap:var(--arna-space-2); min-width:0; padding:var(--arna-space-5); border:1px solid var(--arna-color-border-default); border-radius:var(--arna-radius-lg); background:var(--arna-color-surface); }
.admin-operations__metric span { color:var(--arna-color-text-secondary); font-size:var(--arna-font-size-body-sm); }
.admin-operations__metric strong { color:var(--arna-color-text-primary); font-size:var(--arna-font-size-heading-3); line-height:var(--arna-line-height-heading-3); overflow-wrap:anywhere; font-variant-numeric:tabular-nums; }
@media(max-width:40rem) { .admin-operations__heading { flex-direction:column; } }
</style>
