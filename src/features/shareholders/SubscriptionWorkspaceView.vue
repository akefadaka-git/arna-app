<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter, RouterLink } from 'vue-router';
import { NormalizedApiError } from '@/core/api/client';
import { useAuthStore } from '@/stores/auth';
import { useLocaleStore } from '@/stores/locale';
import {
  createShareSubscription, getShareSubscription, listShareSubscriptions,
  listShareholders, getShareholder, listShareClasses, getShareClass, submitShareSubscription,
  withdrawShareSubscription,
} from '@/features/shareholders/service';
import type {
  ShareSubscription, Shareholder, ShareClass,
  CreateShareSubscriptionPayload,
} from '@/features/shareholders/api';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const locale = useLocaleStore();
const isAm = computed(() => locale.locale === 'am');
const canCreate = computed(() => auth.hasPermission('shareholder.create'));
const canUpdate = computed(() => auth.hasPermission('shareholder.update'));
const id = computed(() => Number(route.params.id || 0));
const isDetail = computed(() => id.value > 0);
const isNew = computed(() => route.name === 'shareholder-subscription-new');
const busy = ref(false);
const loading = ref(true);
const error = ref('');
const fieldErrors = ref<Record<string, string[]>>({});
const subscriptions = ref<readonly ShareSubscription[]>([]);
const selected = ref<ShareSubscription | null>(null);
const shareholders = ref<readonly Shareholder[]>([]);
const classes = ref<readonly ShareClass[]>([]);
const shareholderId = ref('');
const shareClassId = ref('');
const quantity = ref('1');
const idempotencyKey = ref('');
const success = ref('');
const page = ref(1);
const meta = ref<{ total?: number; last_page?: number }>({});

const t = computed(() => isAm.value ? {
  title: 'የአክሲዮን ግዢ ጥያቄዎች', subtitle: 'የአክሲዮን ጥያቄዎችን ይመልከቱ፣ ያዘጋጁ እና ያስገቡ።',
  new: 'አዲስ ጥያቄ', back: 'ወደ ዝርዝር ተመለስ', create: 'ረቂቅ ጥያቄ ፍጠር',
  shareholder: 'ባለአክሲዮን', shareClass: 'የአክሲዮን ክፍል', quantity: 'የአክሲዮን ብዛት',
  capital: 'የካፒታል መጠን', fee: 'የአገልግሎት ክፍያ', registration: 'የምዝገባ ክፍያ', total: 'ጠቅላላ',
  status: 'ሁኔታ', created: 'የተፈጠረበት', submitted: 'የቀረበበት', reviewed: 'የተገመገመበት',
  withdrawn: 'የተነሳበት', submit: 'ጥያቄውን አስገባ', withdraw: 'ጥያቄውን አንሳ',
  empty: 'ምንም የአክሲዮን ጥያቄ የለም።', loading: 'በመጫን ላይ…',
  noShareholders: 'ንቁ ባለአክሲዮን አልተገኘም።', noClasses: 'ንቁ የአክሲዮን ክፍል አልተገኘም።',
  retry: 'እንደገና ሞክር', save: 'ማስቀመጥ', draft: 'ረቂቅ', submittedState: 'ቀርቧል',
  accepted: 'ተቀባይነት አግኝቷል', rejected: 'ውድቅ ተደርጓል', withdrawnState: 'ተነስቷል',
  history: 'የሂደት ታሪክ', policy: 'የዋጋ መመሪያ', requestError: 'ጥያቄውን ማስኬድ አልተቻለም።',
  forbidden: 'ይህን ተግባር ለማከናወን ፈቃድ የለዎትም።', conflict: 'የጥያቄው ሁኔታ ተቀይሯል። እባክዎ ያድሱ።',
  validation: 'የገባውን መረጃ ያረጋግጡ።', unavailable: 'አገልግሎቱ ለጊዜው አይገኝም።',
  draftNote: 'ይህ ረቂቅ ጥያቄ ብቻ ነው፤ ክፍያ ወይም የባለቤትነት ለውጥ አያከናውንም።',
} : {
  title: 'Share subscription requests', subtitle: 'Review, prepare, and submit share subscription requests.',
  new: 'New request', back: 'Back to list', create: 'Create draft',
  shareholder: 'Shareholder', shareClass: 'Share class', quantity: 'Share quantity',
  capital: 'Capital amount', fee: 'Service fee', registration: 'Registration fee', total: 'Total',
  status: 'Status', created: 'Created', submitted: 'Submitted', reviewed: 'Reviewed',
  withdrawn: 'Withdrawn', submit: 'Submit request', withdraw: 'Withdraw request',
  empty: 'No subscription requests found.', loading: 'Loading…',
  noShareholders: 'No active shareholders found.', noClasses: 'No active share classes found.',
  retry: 'Retry', save: 'Save', draft: 'Draft', submittedState: 'Submitted',
  accepted: 'Accepted', rejected: 'Rejected', withdrawnState: 'Withdrawn',
  history: 'Lifecycle history', policy: 'Pricing policy', requestError: 'The request could not be completed.',
  forbidden: 'You are not authorized to perform this action.', conflict: 'The request state has changed. Refresh and try again.',
  validation: 'Check the submitted values.', unavailable: 'The service is temporarily unavailable.',
  draftNote: 'This is only a draft request; it does not execute payment or change ownership.',
});
const statusLabel = (status: ShareSubscription['status']) => ({
  draft: t.value.draft, submitted: t.value.submittedState,
  accepted: t.value.accepted, rejected: t.value.rejected,
  withdrawn: t.value.withdrawnState,
}[status]);
const money = (value: string, currency: string) => {
  const amount = Number(value);
  return Number.isFinite(amount)
    ? new Intl.NumberFormat(isAm.value ? 'am-ET' : 'en-ET', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount) + ' ' + currency
    : value + ' ' + currency;
};
const shareholderName = (sid: number) => shareholders.value.find(s => s.id === sid)?.display_name || String(sid);
const className = (cid: number) => classes.value.find(s => s.id === cid)?.display_name || String(cid);

function showError(value: unknown) {
  if (value instanceof NormalizedApiError) {
    if (value.category === 'forbidden' || value.category === 'unauthorized') error.value = t.value.forbidden;
    else if (value.category === 'conflict' || value.category === 'validation') error.value = value.category === 'conflict' ? t.value.conflict : t.value.validation;
    else if (value.category === 'server-error' || value.category === 'network' || value.category === 'rate-limit') error.value = t.value.unavailable;
    else error.value = value.message || t.value.requestError;
    fieldErrors.value = value.fieldErrors || {};
  } else error.value = t.value.requestError;
}
async function load() {
  loading.value = true; error.value = ''; fieldErrors.value = {};
  try {
    if (isDetail.value) {
      selected.value = await getShareSubscription(id.value);
      const [personResult, classResult] = await Promise.allSettled([
        getShareholder(selected.value.shareholder_id),
        getShareClass(selected.value.share_class_id),
      ]);
      if (personResult.status === 'fulfilled') shareholders.value = [personResult.value];
      if (classResult.status === 'fulfilled') classes.value = [classResult.value];
    } else {
      const result = await listShareSubscriptions(page.value);
      subscriptions.value = result.items; meta.value = result.meta;
      if (canCreate.value) {
        const people = await listShareholders({ is_active: true, per_page: 100 });
        shareholders.value = people.items.filter(p => p.is_active);
      }
      if (isNew.value && canCreate.value) {
        const shareClasses = await listShareClasses();
        classes.value = shareClasses.filter(c => c.is_active);
      }
    }
  } catch (e) { showError(e); }
  finally { loading.value = false; }
}
async function createDraft() {
  if (busy.value || !canCreate.value) return;
  const payload: CreateShareSubscriptionPayload = {
    shareholder_id: Number(shareholderId.value),
    share_class_id: Number(shareClassId.value),
    requested_quantity: Number(quantity.value),
  };
  if (!Number.isInteger(payload.shareholder_id) || payload.shareholder_id < 1 ||
      !Number.isInteger(payload.share_class_id) || payload.share_class_id < 1 ||
      !Number.isInteger(payload.requested_quantity) || payload.requested_quantity < 1) {
    error.value = t.value.validation; return;
  }
  busy.value = true; error.value = ''; fieldErrors.value = {};
  if (!idempotencyKey.value) idempotencyKey.value = globalThis.crypto?.randomUUID?.() || ('sub-' + Date.now() + '-' + Math.random().toString(16).slice(2));
  try {
    const created = await createShareSubscription(payload, idempotencyKey.value);
    idempotencyKey.value = '';
    await router.replace('/shareholders/subscriptions/' + created.id);
    selected.value = created;
    success.value = t.value.draft;
    await load();
  } catch (e) { showError(e); }
  finally { busy.value = false; }
}
async function transition(action: 'submit' | 'withdraw') {
  if (!selected.value || busy.value || !canUpdate.value) return;
  busy.value = true; error.value = ''; success.value = '';
  try {
    selected.value = action === 'submit'
      ? await submitShareSubscription(selected.value.id)
      : await withdrawShareSubscription(selected.value.id);
    success.value = action === 'submit' ? t.value.submittedState : t.value.withdrawnState;
    await load();
  } catch (e) { showError(e); }
  finally { busy.value = false; }
}
watch([shareholderId, shareClassId, quantity], () => { idempotencyKey.value = ''; });
watch(() => route.fullPath, () => { selected.value = null; page.value = 1; void load(); });
onMounted(() => { void load(); });
</script>

<template>
  <main class="subscription-workspace" data-testid="subscription-workspace">
    <header class="subscription-workspace__header">
      <div>
        <h1>{{ isDetail ? (isAm ? 'የጥያቄ ዝርዝር' : 'Subscription detail') : isNew ? (isAm ? 'አዲስ የአክሲዮን ጥያቄ' : 'New subscription') : t.title }}</h1>
        <p>{{ isDetail ? (isAm ? 'የጥያቄው ዋጋ፣ ሁኔታ እና የሂደት ታሪክ' : 'Pricing, status, and lifecycle history') : t.subtitle }}</p>
      </div>
      <RouterLink v-if="isDetail || isNew" to="/shareholders/subscriptions" class="subscription-workspace__secondary">{{ t.back }}</RouterLink>
      <RouterLink v-else-if="canCreate" to="/shareholders/subscriptions/new" class="subscription-workspace__primary">{{ t.new }}</RouterLink>
    </header>

    <p v-if="success" class="subscription-workspace__success" role="status">{{ success }}</p>
    <section v-if="error" class="subscription-workspace__error" role="alert">
      <span>{{ error }}</span><button type="button" @click="load">{{ t.retry }}</button>
      <ul v-if="Object.keys(fieldErrors).length"><li v-for="(messages, field) in fieldErrors" :key="field">{{ field }}: {{ messages.join(', ') }}</li></ul>
    </section>

    <p v-if="loading" class="subscription-workspace__muted" data-testid="subscription-loading">{{ t.loading }}</p>

    <form v-else-if="isNew && canCreate" class="subscription-workspace__panel" @submit.prevent="createDraft">
      <p class="subscription-workspace__notice">{{ t.draftNote }}</p>
      <label>{{ t.shareholder }}
        <select v-model="shareholderId" required>
          <option value="" disabled>{{ isAm ? 'ባለአክሲዮን ይምረጡ' : 'Select shareholder' }}</option>
          <option v-for="person in shareholders" :key="person.id" :value="String(person.id)">{{ person.display_name }}</option>
        </select>
      </label>
      <p v-if="!shareholders.length" class="subscription-workspace__muted">{{ t.noShareholders }}</p>
      <label>{{ t.shareClass }}
        <select v-model="shareClassId" required>
          <option value="" disabled>{{ isAm ? 'የአክሲዮን ክፍል ይምረጡ' : 'Select share class' }}</option>
          <option v-for="shareClass in classes" :key="shareClass.id" :value="String(shareClass.id)">{{ shareClass.display_name }} · {{ money(shareClass.par_value, shareClass.currency) }}</option>
        </select>
      </label>
      <p v-if="!classes.length" class="subscription-workspace__muted">{{ t.noClasses }}</p>
      <label>{{ t.quantity }}
        <input v-model="quantity" type="number" min="1" max="1000000" step="1" required inputmode="numeric">
      </label>
      <button class="subscription-workspace__primary" type="submit" :disabled="busy || !shareholders.length || !classes.length">{{ busy ? t.loading : t.create }}</button>
    </form>

    <section v-else-if="isDetail && selected" class="subscription-workspace__panel">
      <div class="subscription-workspace__row"><strong>{{ t.status }}</strong><span class="subscription-workspace__status">{{ statusLabel(selected.status) }}</span></div>
      <div class="subscription-workspace__row"><strong>{{ t.shareholder }}</strong><span>{{ shareholderName(selected.shareholder_id) }}</span></div>
      <div class="subscription-workspace__row"><strong>{{ t.shareClass }}</strong><span>{{ className(selected.share_class_id) }}</span></div>
      <div class="subscription-workspace__row"><strong>{{ t.quantity }}</strong><span>{{ selected.requested_quantity }}</span></div>
      <h2>{{ isAm ? 'የዋጋ ማጠቃለያ' : 'Pricing summary' }}</h2>
      <div class="subscription-workspace__row"><span>{{ t.capital }}</span><strong>{{ money(selected.capital_amount, selected.currency) }}</strong></div>
      <div class="subscription-workspace__row"><span>{{ t.fee }} ({{ selected.service_fee_rate }})</span><strong>{{ money(selected.service_fee_amount, selected.currency) }}</strong></div>
      <div class="subscription-workspace__row"><span>{{ t.registration }}</span><strong>{{ money(selected.registration_fee_amount, selected.currency) }}</strong></div>
      <div class="subscription-workspace__row subscription-workspace__total"><strong>{{ t.total }}</strong><strong>{{ money(selected.total_amount, selected.currency) }}</strong></div>
      <p class="subscription-workspace__muted">{{ t.policy }}: {{ selected.pricing_policy_version }}</p>
      <h2>{{ t.history }}</h2>
      <ol class="subscription-workspace__history">
        <li><strong>{{ t.created }}</strong><time v-if="selected.created_at" :datetime="selected.created_at">{{ new Date(selected.created_at).toLocaleString(isAm ? 'am-ET' : 'en-ET') }}</time></li>
        <li v-if="selected.submitted_at"><strong>{{ t.submitted }}</strong><time :datetime="selected.submitted_at">{{ new Date(selected.submitted_at).toLocaleString(isAm ? 'am-ET' : 'en-ET') }}</time></li>
        <li v-if="selected.reviewed_at"><strong>{{ t.reviewed }}</strong><time :datetime="selected.reviewed_at">{{ new Date(selected.reviewed_at).toLocaleString(isAm ? 'am-ET' : 'en-ET') }}</time></li>
        <li v-if="selected.withdrawn_at"><strong>{{ t.withdrawn }}</strong><time :datetime="selected.withdrawn_at">{{ new Date(selected.withdrawn_at).toLocaleString(isAm ? 'am-ET' : 'en-ET') }}</time></li>
      </ol>
      <p v-if="selected.review_reason" class="subscription-workspace__notice">{{ selected.review_reason }}</p>
      <div class="subscription-workspace__actions" v-if="canUpdate && ['draft','submitted'].includes(selected.status)">
        <button v-if="selected.status === 'draft'" type="button" class="subscription-workspace__primary" :disabled="busy" @click="transition('submit')">{{ t.submit }}</button>
        <button type="button" class="subscription-workspace__secondary" :disabled="busy" @click="transition('withdraw')">{{ t.withdraw }}</button>
      </div>
      <p class="subscription-workspace__notice">{{ t.draftNote }}</p>
    </section>

    <section v-else-if="!isDetail && !isNew" class="subscription-workspace__panel">
      <div v-if="subscriptions.length" class="subscription-workspace__table-wrap">
        <table>
          <thead><tr><th>ID</th><th>{{ t.shareholder }}</th><th>{{ t.quantity }}</th><th>{{ t.total }}</th><th>{{ t.status }}</th><th>{{ t.created }}</th></tr></thead>
          <tbody>
            <tr v-for="item in subscriptions" :key="item.id">
              <td><RouterLink :to="'/shareholders/subscriptions/' + item.id">#{{ item.id }}</RouterLink></td>
              <td>{{ shareholderName(item.shareholder_id) }}</td><td>{{ item.requested_quantity }}</td>
              <td>{{ money(item.total_amount, item.currency) }}</td><td>{{ statusLabel(item.status) }}</td>
              <td>{{ item.created_at ? new Date(item.created_at).toLocaleDateString(isAm ? 'am-ET' : 'en-ET') : '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else class="subscription-workspace__muted" data-testid="subscription-empty">{{ t.empty }}</p>
      <div v-if="(meta.last_page || 1) > 1" class="subscription-workspace__actions">
        <button type="button" :disabled="page <= 1 || busy" @click="page -= 1; load()">{{ isAm ? 'ቀዳሚ' : 'Previous' }}</button>
        <span>{{ page }} / {{ meta.last_page }}</span>
        <button type="button" :disabled="page >= (meta.last_page || 1) || busy" @click="page += 1; load()">{{ isAm ? 'ቀጣይ' : 'Next' }}</button>
      </div>
    </section>
  </main>
</template>

<style scoped>
.subscription-workspace { max-width: 1120px; margin: 0 auto; padding: clamp(1rem, 3vw, 2rem); color: var(--text-primary, #182b26); }
.subscription-workspace__header { display:flex; align-items:flex-start; justify-content:space-between; gap:1rem; margin-bottom:1.5rem; }
.subscription-workspace__header h1 { margin:0; font-size:clamp(1.35rem, 3vw, 1.8rem); }
.subscription-workspace__header p { margin:.5rem 0 0; color:var(--text-secondary, #60736d); }
.subscription-workspace__panel { background:var(--surface-primary, #fff); border:1px solid var(--border-subtle, #dce5e1); border-radius:1rem; padding:clamp(1rem, 3vw, 1.5rem); box-shadow:0 4px 18px #1232; }
.subscription-workspace form { display:grid; gap:1rem; max-width:720px; }
.subscription-workspace label { display:grid; gap:.45rem; font-weight:600; }
.subscription-workspace input,.subscription-workspace select { width:100%; min-height:44px; padding:.65rem .75rem; border:1px solid var(--border-subtle,#cbd8d2); border-radius:.55rem; background:var(--surface-primary,#fff); color:inherit; font:inherit; }
.subscription-workspace button,.subscription-workspace__primary,.subscription-workspace__secondary { min-height:42px; padding:.6rem 1rem; border-radius:.55rem; font:inherit; font-weight:650; cursor:pointer; text-decoration:none; }
.subscription-workspace__primary { background:var(--color-primary,#176b58); color:white; border:1px solid var(--color-primary,#176b58); }
.subscription-workspace__secondary { border:1px solid var(--border-subtle,#cbd8d2); color:inherit; background:transparent; }
.subscription-workspace button:disabled { opacity:.55; cursor:not-allowed; }
.subscription-workspace__row { display:flex; justify-content:space-between; gap:1rem; padding:.7rem 0; border-bottom:1px solid var(--border-subtle,#e2e9e5); }
.subscription-workspace h2 { margin:1.5rem 0 .5rem; font-size:1.1rem; }
.subscription-workspace__total { font-size:1.1rem; border-bottom:0; }
.subscription-workspace__status { border-radius:99px; padding:.2rem .7rem; background:var(--surface-muted,#edf3f0); }
.subscription-workspace__history { display:grid; gap:.7rem; padding-inline-start:1.3rem; }
.subscription-workspace__history li { display:flex; justify-content:space-between; gap:1rem; flex-wrap:wrap; }
.subscription-workspace__actions { display:flex; align-items:center; gap:.7rem; flex-wrap:wrap; margin-top:1rem; }
.subscription-workspace__notice { padding:.8rem 1rem; border-inline-start:3px solid var(--color-primary,#176b58); background:var(--surface-muted,#f0f5f2); border-radius:.35rem; }
.subscription-workspace__error { display:flex; flex-wrap:wrap; gap:.8rem; align-items:center; padding:1rem; margin-bottom:1rem; color:#8b2020; background:#fff1f0; border:1px solid #e8b8b4; border-radius:.7rem; }
.subscription-workspace__success { color:#176b58; }
.subscription-workspace__muted { color:var(--text-secondary,#65756f); }
.subscription-workspace__table-wrap { overflow-x:auto; }
.subscription-workspace table { width:100%; border-collapse:collapse; min-width:680px; }
.subscription-workspace th,.subscription-workspace td { text-align:start; padding:.75rem; border-bottom:1px solid var(--border-subtle,#e2e9e5); }
.subscription-workspace a { color:var(--color-primary,#176b58); }
@media(max-width:640px) { .subscription-workspace__header { flex-direction:column; } .subscription-workspace__row { align-items:flex-start; } }
</style>
