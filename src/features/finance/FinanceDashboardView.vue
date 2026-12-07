<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { getFinanceTrialBalance, listFinanceAccounts, listFinanceEntities, listFinanceJournals, listFinancePeriods, type FinanceEntity, type FinanceTrialBalance } from './api';

const auth = useAuthStore();
const canOpen = computed(() => auth.hasPermission('finance.entity.view'));
const canAccounts = computed(() => auth.hasPermission('finance.account.view'));
const canPeriods = computed(() => auth.hasPermission('finance.period.view'));
const canJournals = computed(() => auth.hasPermission('finance.journal.view'));
const canReports = computed(() => auth.hasPermission('finance.report.view'));
const entity = ref<FinanceEntity | null>(null);
const accountCount = ref<number | null>(null);
const periodCount = ref<number | null>(null);
const journalCount = ref<number | null>(null);
const report = ref<FinanceTrialBalance | null>(null);
const loading = ref(false);
const loaded = ref(false);
const error = ref('');
const partialErrors = ref<string[]>([]);
function today(): string {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
}
function message(cause: unknown): string {
  return cause instanceof Error && cause.message ? cause.message : 'የፋይናንስ መረጃ ማምጣት አልተቻለም።';
}
async function refresh(): Promise<void> {
  if (!canOpen.value) return;
  loading.value = true; error.value = ''; partialErrors.value = [];
  accountCount.value = null; periodCount.value = null; journalCount.value = null; report.value = null;
  try {
    const page = await listFinanceEntities();
    entity.value = page.data[0] ?? null;
    if (!entity.value) { loaded.value = true; return; }
    const id = entity.value.id;
    const results = await Promise.allSettled([
      canAccounts.value ? listFinanceAccounts(id) : Promise.resolve(null),
      canPeriods.value ? listFinancePeriods(id) : Promise.resolve(null),
      canJournals.value ? listFinanceJournals(id) : Promise.resolve(null),
      canReports.value ? getFinanceTrialBalance(id, today()) : Promise.resolve(null),
    ]);
    const [accounts, periods, journals, balance] = results;
    if (accounts.status === 'fulfilled') accountCount.value = accounts.value?.total ?? accounts.value?.data.length ?? null;
    else partialErrors.value.push('የሂሳብ አካውንቶች');
    if (periods.status === 'fulfilled') periodCount.value = periods.value?.total ?? periods.value?.data.length ?? null;
    else partialErrors.value.push('የሂሳብ ወቅቶች');
    if (journals.status === 'fulfilled') journalCount.value = journals.value?.total ?? journals.value?.data.length ?? null;
    else partialErrors.value.push('ጆርናሎች');
    if (balance.status === 'fulfilled') report.value = balance.value;
    else partialErrors.value.push('የሙከራ ሚዛን');
  } catch (cause) { error.value = message(cause); }
  finally { loading.value = false; loaded.value = true; }
}
onMounted(() => { if (canOpen.value) void refresh(); });
</script>

<template>
  <main class="finance-dashboard" data-testid="finance-dashboard" aria-labelledby="finance-dashboard-title">
    <header class="finance-dashboard__header">
      <div>
        <p class="finance-dashboard__eyebrow">MAALE ARNA SHARE COMPANY</p>
        <h1 id="finance-dashboard-title">የፋይናንስ ዳሽቦርድ</h1>
        <p class="finance-dashboard__intro">የፋይናንስ መረጃዎችን፣ የሂሳብ ሪፖርቶችን እና የሥራ ቦታ መዳረሻዎችን በአንድ ቦታ ይመልከቱ።</p>
      </div>
      <button v-if="canOpen" type="button" class="finance-dashboard__action" :disabled="loading" @click="refresh">{{ loading ? 'በመጫን ላይ…' : 'አድስ' }}</button>
    </header>

    <section v-if="!canOpen" class="finance-dashboard__state" data-testid="finance-dashboard-no-workspace-permission">
      <h2>የፋይናንስ መድረክ መዳረሻ ተፈቅዷል</h2>
      <p>የፋይናንስ ሥራ ቦታ ፈቃድ አልተመደበም። የሚታዩ አገልግሎቶች በተመደቡ ሚናዎችና ፈቃዶች መሠረት ይወሰናሉ።</p>
    </section>
    <section v-else-if="loading && !loaded" class="finance-dashboard__state" role="status" data-testid="finance-dashboard-loading">የፋይናንስ መረጃ በመጫን ላይ…</section>
    <section v-else-if="error" class="finance-dashboard__state finance-dashboard__state--error" role="alert" data-testid="finance-dashboard-error">
      <p>{{ error }}</p><button class="finance-dashboard__action" type="button" @click="refresh">እንደገና ሞክር</button>
    </section>
    <template v-else>
      <section class="finance-dashboard__entity">
        <div><p class="finance-dashboard__eyebrow">የአሁኑ ሕጋዊ አካል</p><h2>{{ entity?.name_am || entity?.name_en || 'የሕጋዊ አካል መረጃ የለም' }}</h2><p v-if="entity">{{ entity.code }} · {{ entity.base_currency }} · {{ entity.status }}</p></div>
        <RouterLink v-if="canOpen" to="/finance" class="finance-dashboard__action" data-testid="finance-dashboard-workspace-link">ወደ ፋይናንስ ሥራ ቦታ ይግቡ</RouterLink>
      </section>
      <section v-if="accountCount !== null || periodCount !== null || journalCount !== null || report" class="finance-dashboard__metrics" data-testid="finance-dashboard-metrics" aria-label="የፋይናንስ ማጠቃለያ">
        <article v-if="accountCount !== null" class="finance-dashboard__metric"><span>የሂሳብ አካውንቶች</span><strong>{{ accountCount }}</strong></article>
        <article v-if="periodCount !== null" class="finance-dashboard__metric"><span>የሂሳብ ወቅቶች</span><strong>{{ periodCount }}</strong></article>
        <article v-if="journalCount !== null" class="finance-dashboard__metric"><span>ጆርናሎች</span><strong>{{ journalCount }}</strong></article>
        <article v-if="report" class="finance-dashboard__metric"><span>የሙከራ ሚዛን</span><strong>{{ report.summary.is_balanced ? 'ሚዛኑ ተጠብቋል' : 'ሚዛኑ አልተጠበቀም' }}</strong><small>{{ report.currency }} · {{ report.as_of }}</small></article>
      </section>
      <p v-if="partialErrors.length" class="finance-dashboard__state" role="status" data-testid="finance-dashboard-partial-error">አንዳንድ መረጃዎች ማምጣት አልተቻለም: {{ partialErrors.join('፣ ') }}</p>
      <section v-if="loaded && !entity" class="finance-dashboard__state" data-testid="finance-dashboard-empty">ለዚህ መለያ የሚታይ ሕጋዊ አካል የለም።</section>
      <section class="finance-dashboard__state"><h2>የፋይናንስ አገልግሎቶች</h2><p>የሚታዩ ሪፖርቶችና የሥራ ክፍሎች በእርስዎ የተመደቡ ፈቃዶች መሠረት ይገደባሉ።</p><RouterLink to="/finance" class="finance-dashboard__action">የፋይናንስ ሥራ ቦታ</RouterLink></section>
    </template>
  </main>
</template>

<style scoped>
.finance-dashboard{display:flex;flex-direction:column;gap:var(--arna-space-6);width:100%;max-width:76rem;margin-inline:auto}
.finance-dashboard__header,.finance-dashboard__entity{display:flex;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;gap:var(--arna-space-4)}
.finance-dashboard__eyebrow{margin:0 0 var(--arna-space-2);color:var(--arna-color-text-secondary);font-size:var(--arna-font-size-caption);font-weight:var(--arna-font-weight-semibold);letter-spacing:.08em}
.finance-dashboard__header h1{margin:0;color:var(--arna-color-text-primary);font-size:var(--arna-font-size-heading-2);font-weight:var(--arna-font-weight-bold)}
.finance-dashboard__intro,.finance-dashboard__entity p,.finance-dashboard__state p{margin:var(--arna-space-2) 0 0;color:var(--arna-color-text-secondary)}
.finance-dashboard__entity,.finance-dashboard__state,.finance-dashboard__metric{padding:var(--arna-space-5);border:1px solid var(--arna-color-border-subtle);border-radius:var(--arna-radius-lg);background:var(--arna-color-surface-raised)}
.finance-dashboard__entity h2,.finance-dashboard__state h2{margin:0;color:var(--arna-color-text-primary);font-size:var(--arna-font-size-heading-5)}
.finance-dashboard__metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,13rem),1fr));gap:var(--arna-space-4)}
.finance-dashboard__metric{display:flex;min-width:0;flex-direction:column;gap:var(--arna-space-2)}
.finance-dashboard__metric span,.finance-dashboard__metric small{color:var(--arna-color-text-secondary)}
.finance-dashboard__metric strong{color:var(--arna-color-text-primary);font-size:var(--arna-font-size-heading-4)}
.finance-dashboard__action{display:inline-flex;min-height:44px;align-items:center;justify-content:center;padding:var(--arna-space-3) var(--arna-space-4);border:0;border-radius:var(--arna-radius-md);background:var(--arna-color-surface-brand);color:var(--arna-color-text-inverse);font:inherit;font-weight:var(--arna-font-weight-semibold);text-decoration:none;cursor:pointer}
.finance-dashboard__action:focus-visible{outline:var(--arna-focus-ring-width) solid var(--arna-focus-ring-color);outline-offset:var(--arna-focus-ring-offset)}
.finance-dashboard__action:disabled{opacity:.65;cursor:wait}
.finance-dashboard__state--error{border-color:var(--arna-color-border-danger)}
@media(max-width:640px){.finance-dashboard__entity{align-items:stretch}.finance-dashboard__entity .finance-dashboard__action,.finance-dashboard__header>.finance-dashboard__action{width:100%}}
</style>
