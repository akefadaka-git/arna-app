<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import {
  getElectionSourceSnapshotDetail,
  getElectionVoterRegister,
  getGovernanceElection,
  listElectionAuthorityEvidence,
  listElectionCommitteeMembers,
  listElectionManualBallots,
  listElectionProxyEntitlements,
  listElectionSourceSnapshots,
  listElectionVoterRegisters,
  prepareElectionVoterRegister,
  reconcileElectionVoterRegister,
  listGovernanceElections,
} from './election-api';
import ElectionAuthorityLifecyclePanel from './ElectionAuthorityLifecyclePanel.vue';
import type {
  ElectionAuthorityEvidence,
  ElectionCommitteeMember,
  ElectionManualBallot,
  ElectionProxyEntitlement,
  ElectionSourceSnapshot,
  ElectionSourceSnapshotDetail,
  ElectionVoterRegister,
  ElectionVoterRegisterDetail,
  ElectionTransition,
  GovernanceElection,
} from './election-api';

type Panel = 'overview' | 'authority' | 'committee' | 'register' | 'proxies' | 'ballots';
type PanelErrors = Partial<Record<Exclude<Panel, 'overview'>, string>>;

const language = ref<'en' | 'am'>('en');
const page = ref(1);
const perPage = 20;
const search = ref('');
const statusFilter = ref('all');
const elections = ref<readonly GovernanceElection[]>([]);
const total = ref(0);
const lastPage = ref(1);
const selected = ref<GovernanceElection | null>(null);
const transitions = ref<readonly ElectionTransition[]>([]);
const authorityEvidence = ref<readonly ElectionAuthorityEvidence[]>([]);
const committeeMembers = ref<readonly ElectionCommitteeMember[]>([]);
const sourceSnapshots = ref<readonly ElectionSourceSnapshot[]>([]);
const proxyEntitlements = ref<readonly ElectionProxyEntitlement[]>([]);
const manualBallots = ref<readonly ElectionManualBallot[]>([]);
const snapshotDetail = ref<ElectionSourceSnapshotDetail | null>(null);
const voterRegisters = ref<readonly ElectionVoterRegister[]>([]);
const voterRegisterDetail = ref<ElectionVoterRegisterDetail | null>(null);
const voterRegisterError = ref('');
const voterRegisterBusy = ref(false);
const prepareSnapshotId = ref<number | null>(null);
const prepareReason = ref('');
const reconcileReason = ref('');
const activePanel = ref<Panel>('overview');
const loading = ref(true);
const detailLoading = ref(false);
const panelsLoading = ref(false);
const snapshotLoading = ref(false);
const error = ref('');
const panelErrors = ref<PanelErrors>({});

const t = computed(() => language.value === 'am' ? {
  title: 'የምርጫ አስተዳደር',
  subtitle: 'የምርጫ ሂደትና ደጋፊ መዝገቦች · በፈቃድ የተገደበ እይታ',
  refresh: 'አድስ',
  search: 'በኮድ ወይም በርዕስ ፈልግ',
  status: 'ሁኔታ',
  all: 'ሁሉም',
  register: 'የምርጫ መዝገብ',
  loaded: 'የተጫኑ መዝገቦች',
  records: 'ጠቅላላ መዝገቦች',
  page: 'ገጽ',
  previous: 'ቀዳሚ',
  next: 'ቀጣይ',
  select: 'የምርጫ መዝገብ ይምረጡ',
  selectHint: 'ዝርዝርን፣ የሥልጣን ማስረጃን፣ ኮሚቴን፣ የባለአክሲዮን ምንጭ ቅጽበታዊ መዝገብንና የውክልና መብቶችን ይመልከቱ።',
  overview: 'አጠቃላይ',
  authority: 'የሥልጣን ማስረጃ',
  committee: 'ኮሚቴ',
  registerTab: 'የባለአክሲዮን መዝገብ',
  proxies: 'የውክልና መብቶች',
  ballots: 'የወረቀት መሣሪያ አያያዝ',
  lifecycle: 'የሂደት ታሪክ',
  noRecords: 'መዝገብ የለም።',
  loading: 'በመጫን ላይ…',
  failed: 'መረጃውን ማምጣት አልተቻለም። ፈቃድዎን ያረጋግጡና እንደገና ይሞክሩ።',
  blocked: 'ያልተረጋገጠ የቴክኒክ ምንጭ ቅጽበታዊ መዝገብ — የተፈቀደ የምርጫ መዝገብ አይደለም።',
  readOnly: 'የሥልጣን ማስረጃና የሂደት እርምጃዎች በAPI ይመዘገባሉ። የምርጫ ድምፅ መስጠት፣ ቆጠራና ማረጋገጫ አሁንም አልተከፈቱም።',
} : {
  title: 'Election Governance',
  subtitle: 'Election lifecycle and supporting records · permission-scoped workspace',
  refresh: 'Refresh',
  search: 'Search by code or title',
  status: 'Status',
  all: 'All',
  register: 'Election register',
  loaded: 'Loaded records',
  records: 'Total records',
  page: 'Page',
  previous: 'Previous',
  next: 'Next',
  select: 'Select an election',
  selectHint: 'Inspect the lifecycle, authority evidence, committee, shareholder source snapshots and proxy entitlements.',
  overview: 'Overview',
  authority: 'Authority evidence',
  committee: 'Committee',
  registerTab: 'Shareholder register',
  proxies: 'Proxy entitlements',
  ballots: 'Physical stock custody',
  lifecycle: 'Lifecycle history',
  noRecords: 'No records found.',
  loading: 'Loading…',
  failed: 'Election data could not be loaded. Check your access and retry.',
  blocked: 'Unverified technical source snapshot — not an approved statutory electorate.',
  readOnly: 'Authority evidence and lifecycle actions are API-backed. Production voting, counting and certification remain unavailable.',
});

const filteredElections = computed(() => {
  const q = search.value.trim().toLocaleLowerCase();
  return elections.value.filter((row) => {
    const matchesQuery = !q || [row.code, row.title_am, row.title_en, row.election_scope, row.election_type]
      .some((value) => String(value ?? '').toLocaleLowerCase().includes(q));
    return matchesQuery && (statusFilter.value === 'all' || row.status === statusFilter.value);
  });
});

const statusOptions = computed(() => [...new Set(elections.value.map((row) => row.status))].sort());
const selectedTitle = computed(() => {
  if (!selected.value) return '';
  return (language.value === 'am' ? selected.value.title_am : selected.value.title_en)
    || selected.value.title_en || selected.value.title_am || selected.value.code;
});
const tabs = computed(() => [
  { id: 'overview' as const, label: t.value.overview },
  { id: 'authority' as const, label: t.value.authority, count: authorityEvidence.value.length },
  { id: 'committee' as const, label: t.value.committee, count: committeeMembers.value.length },
  { id: 'register' as const, label: t.value.registerTab, count: sourceSnapshots.value.length },
  { id: 'proxies' as const, label: t.value.proxies, count: proxyEntitlements.value.length },
  { id: 'ballots' as const, label: t.value.ballots, count: manualBallots.value.length },
]);

function pretty(value: string | null | undefined): string {
  if (!value) return '—';
  return value.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function dateTime(value: string | null | undefined): string {
  if (!value) return '—';
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return value;
  return new Intl.DateTimeFormat(language.value === 'am' ? 'am-ET' : 'en-ET', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(timestamp));
}

function shortDigest(value: string | null | undefined): string {
  if (!value) return '—';
  return value.length > 24 ? `${value.slice(0, 12)}…${value.slice(-8)}` : value;
}

function statusTone(value: string | null | undefined): string {
  const status = (value ?? '').toLowerCase();
  if (['approved', 'verified', 'active', 'completed', 'returned_unused'].includes(status)) return 'positive';
  if (['blocked_unverified', 'pending', 'draft', 'submitted', 'scheduled', 'issued'].includes(status)) return 'warning';
  if (['rejected', 'failed', 'cancelled', 'revoked', 'suspended', 'spoiled'].includes(status)) return 'negative';
  return 'neutral';
}

async function loadElections(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const result = await listGovernanceElections(perPage, page.value);
    elections.value = result.data;
    total.value = result.total;
    lastPage.value = Math.max(1, result.last_page);
    page.value = result.current_page;
  } catch {
    elections.value = [];
    total.value = 0;
    lastPage.value = 1;
    error.value = t.value.failed;
  } finally {
    loading.value = false;
  }
}

async function openElection(row: GovernanceElection): Promise<void> {
  selected.value = row;
  activePanel.value = 'overview';
  transitions.value = [];
  authorityEvidence.value = [];
  committeeMembers.value = [];
  sourceSnapshots.value = [];
  proxyEntitlements.value = [];
  manualBallots.value = [];
  snapshotDetail.value = null;
  voterRegisters.value = [];
  voterRegisterDetail.value = null;
  voterRegisterError.value = '';
  prepareSnapshotId.value = null;
  prepareReason.value = '';
  reconcileReason.value = '';
  panelErrors.value = {};
  detailLoading.value = true;
  panelsLoading.value = true;

  const results = await Promise.allSettled([
    getGovernanceElection(row.id),
    listElectionAuthorityEvidence(row.id),
    listElectionCommitteeMembers(row.id),
    listElectionSourceSnapshots(row.id),
    listElectionVoterRegisters(row.id),
    listElectionProxyEntitlements(row.id),
    listElectionManualBallots(row.id),
  ] as const);

  if (selected.value?.id !== row.id) return;

  const [detail, authority, committee, snapshots, registers, proxies, ballots] = results;
  if (detail.status === 'fulfilled') {
    selected.value = detail.value.election;
    transitions.value = detail.value.transitions;
  } else {
    error.value = 'Election detail is unavailable for the current account.';
  }
  if (authority.status === 'fulfilled') authorityEvidence.value = authority.value;
  else panelErrors.value.authority = 'Authority evidence is unavailable with the current access.';
  if (committee.status === 'fulfilled') committeeMembers.value = committee.value;
  else panelErrors.value.committee = 'Committee records are unavailable with the current access.';
  if (snapshots.status === 'fulfilled') sourceSnapshots.value = snapshots.value;
  else panelErrors.value.register = 'Shareholder source snapshots are unavailable with the current access.';
  if (registers.status === 'fulfilled') voterRegisters.value = registers.value;
  else voterRegisterError.value = 'Voter-register controls are unavailable. Confirm that the matching API release is deployed and that your tenant permission is granted.';
  if (proxies.status === 'fulfilled') proxyEntitlements.value = proxies.value;
  else panelErrors.value.proxies = 'Proxy entitlement records are unavailable with the current access.';
  if (ballots.status === 'fulfilled') manualBallots.value = ballots.value.ballots;
  else panelErrors.value.ballots = 'Physical stock custody records are unavailable with the current access.';

  detailLoading.value = false;
  panelsLoading.value = false;
}

async function inspectSnapshot(snapshot: ElectionSourceSnapshot): Promise<void> {
  if (!selected.value) return;
  snapshotLoading.value = true;
  snapshotDetail.value = null;
  try {
    snapshotDetail.value = await getElectionSourceSnapshotDetail(selected.value.id, snapshot.id);
  } catch {
    panelErrors.value.register = 'Snapshot detail is unavailable with the current access.';
  } finally {
    snapshotLoading.value = false;
  }
}

async function inspectVoterRegister(registerId: number): Promise<void> {
  if (!selected.value) return;
  voterRegisterBusy.value = true;
  voterRegisterError.value = '';
  try {
    voterRegisterDetail.value = await getElectionVoterRegister(selected.value.id, registerId);
    reconcileReason.value = '';
  } catch {
    voterRegisterError.value = 'Voter-register detail could not be loaded. Check the API release and register-view permission.';
  } finally {
    voterRegisterBusy.value = false;
  }
}

async function prepareVoterRegister(): Promise<void> {
  if (!selected.value || !prepareSnapshotId.value || prepareReason.value.trim().length < 10) return;
  voterRegisterBusy.value = true;
  voterRegisterError.value = '';
  try {
    await prepareElectionVoterRegister(selected.value.id, {
      source_snapshot_id: prepareSnapshotId.value,
      reason: prepareReason.value.trim(),
    });
    voterRegisters.value = await listElectionVoterRegisters(selected.value.id);
    prepareReason.value = '';
    voterRegisterDetail.value = null;
  } catch {
    voterRegisterError.value = 'Preparation was rejected. Confirm the source snapshot is captured and independently reconciled, then retry with the required permission.';
  } finally {
    voterRegisterBusy.value = false;
  }
}

async function reconcileVoterRegister(): Promise<void> {
  if (!selected.value || !voterRegisterDetail.value || reconcileReason.value.trim().length < 10) return;
  const registerId = voterRegisterDetail.value.register.id;
  voterRegisterBusy.value = true;
  voterRegisterError.value = '';
  try {
    await reconcileElectionVoterRegister(selected.value.id, registerId, reconcileReason.value.trim());
    voterRegisters.value = await listElectionVoterRegisters(selected.value.id);
    voterRegisterDetail.value = await getElectionVoterRegister(selected.value.id, registerId);
    reconcileReason.value = '';
  } catch {
    voterRegisterError.value = 'Reconciliation was rejected. The preparer cannot reconcile their own register; verify the source digest and your tenant permission.';
  } finally {
    voterRegisterBusy.value = false;
  }
}

async function refreshSelected(): Promise<void> {
  if (!selected.value) return;
  const row = selected.value;
  const panel = activePanel.value;
  await openElection(row);
  activePanel.value = panel;
  await loadElections();
}

function backToRegister(): void {
  selected.value = null;
  activePanel.value = 'overview';
  error.value = '';
}

async function changePage(nextPage: number): Promise<void> {
  if (nextPage < 1 || nextPage > lastPage.value || nextPage === page.value) return;
  page.value = nextPage;
  await loadElections();
}

onMounted(loadElections);
</script>

<template>
  <main class="election-workspace" aria-labelledby="election-workspace-title">
    <header class="workspace-heading">
      <div>
        <p class="eyebrow">ARNA · GOVERNANCE</p>
        <h1 id="election-workspace-title">{{ t.title }}</h1>
        <p class="subtitle">{{ t.subtitle }}</p>
      </div>
      <div class="heading-actions">
        <button class="button button-quiet" type="button" @click="language = language === 'en' ? 'am' : 'en'">
          {{ language === 'en' ? 'አማርኛ' : 'English' }}
        </button>
        <button class="button button-primary" type="button" :disabled="loading" @click="loadElections">
          <span aria-hidden="true">↻</span> {{ t.refresh }}
        </button>
      </div>
    </header>

    <p class="readonly-notice"><strong>{{ t.readOnly }}</strong></p>

    <section class="workspace-grid" aria-label="Election register and details">
      <aside class="register-card">
        <div class="register-heading">
          <div>
            <p class="eyebrow">REGISTER</p>
            <h2>{{ t.register }}</h2>
          </div>
          <span class="record-count">{{ total }}</span>
        </div>

        <label class="field-label" for="election-search">{{ t.search }}</label>
        <input id="election-search" v-model="search" class="field" type="search" autocomplete="off">
        <label class="field-label" for="election-status">{{ t.status }}</label>
        <select id="election-status" v-model="statusFilter" class="field">
          <option value="all">{{ t.all }}</option>
          <option v-for="status in statusOptions" :key="status" :value="status">{{ pretty(status) }}</option>
        </select>

        <div v-if="loading" class="state-message" role="status">{{ t.loading }}</div>
        <div v-else-if="error && !selected" class="state-message state-error" role="alert">{{ error }}</div>
        <div v-else-if="filteredElections.length === 0" class="state-message">{{ t.noRecords }}</div>
        <div v-else class="election-list">
          <button
            v-for="row in filteredElections"
            :key="row.id"
            type="button"
            class="election-row"
            :class="{ 'is-selected': selected?.id === row.id }"
            :aria-pressed="selected?.id === row.id"
            @click="openElection(row)"
          >
            <span class="row-topline">
              <span class="election-code">{{ row.code }}</span>
              <span class="status-pill" :class="'tone-' + statusTone(row.status)">{{ pretty(row.status) }}</span>
            </span>
            <strong class="row-title">{{ row.title_en || row.title_am || row.code }}</strong>
            <span class="row-meta">{{ pretty(row.election_scope) }} · {{ pretty(row.election_type) }}</span>
          </button>
        </div>

        <footer class="pagination">
          <span>{{ t.page }} {{ page }} / {{ lastPage }}</span>
          <div>
            <button class="button button-quiet" type="button" :disabled="page <= 1 || loading" @click="changePage(page - 1)">{{ t.previous }}</button>
            <button class="button button-quiet" type="button" :disabled="page >= lastPage || loading" @click="changePage(page + 1)">{{ t.next }}</button>
          </div>
        </footer>
      </aside>

      <section class="detail-card" aria-live="polite">
        <div v-if="!selected" class="empty-detail">
          <div class="empty-mark" aria-hidden="true">◎</div>
          <h2>{{ t.select }}</h2>
          <p>{{ t.selectHint }}</p>
          <div class="empty-metrics">
            <span><strong>{{ elections.length }}</strong>{{ t.loaded }}</span>
            <span><strong>{{ total }}</strong>{{ t.records }}</span>
          </div>
        </div>

        <template v-else>
          <header class="detail-heading">
            <div>
              <p class="eyebrow">{{ selected.code }} · {{ t.register }}</p>
              <h2>{{ selectedTitle }}</h2>
              <p class="detail-subtitle">{{ pretty(selected.election_scope) }} · {{ pretty(selected.election_type) }} · v{{ selected.version }}</p>
            </div>
            <button class="button button-quiet" type="button" @click="backToRegister">← {{ t.register }}</button>
            <RouterLink class="button button-quiet" :to="`/admin/elections/${selected.id}/candidates`">Candidates / ዕጩዎች</RouterLink>
          </header>

          <div v-if="error && selected" class="inline-error" role="alert">{{ error }}</div>
          <div class="tab-strip" role="tablist" aria-label="Election information">
            <button
              v-for="tab in tabs"
              :key="tab.id"
              type="button"
              role="tab"
              :aria-selected="activePanel === tab.id"
              class="tab-button"
              :class="{ 'is-active': activePanel === tab.id }"
              @click="activePanel = tab.id"
            >
              {{ tab.label }}
              <span v-if="tab.count !== undefined" class="tab-count">{{ tab.count }}</span>
            </button>
          </div>

          <div v-if="detailLoading || panelsLoading" class="state-message" role="status">{{ t.loading }}</div>

          <section v-else-if="activePanel === 'overview'" class="panel-content">
            <div class="overview-grid">
              <article class="metric-tile"><span>Lifecycle status</span><strong>{{ pretty(selected.status) }}</strong></article>
              <article class="metric-tile"><span>Record version</span><strong>v{{ selected.version }}</strong></article>
              <article class="metric-tile"><span>Created</span><strong>{{ dateTime(selected.created_at) }}</strong></article>
              <article class="metric-tile"><span>Timezone</span><strong>{{ selected.timezone || '—' }}</strong></article>
            </div>
            <div class="section-heading"><h3>{{ t.lifecycle }}</h3><span>{{ transitions.length }}</span></div>
            <ol v-if="transitions.length" class="timeline">
              <li v-for="event in transitions" :key="event.id">
                <span class="timeline-dot" />
                <div>
                  <strong>{{ pretty(event.action) }} · {{ pretty(event.to_status) }}</strong>
                  <p v-if="event.reason">{{ event.reason }}</p>
                  <time>{{ dateTime(event.created_at) }}</time>
                </div>
              </li>
            </ol>
            <p v-else class="state-message">{{ t.noRecords }}</p>
          </section>

          <section v-else-if="activePanel === 'authority'" class="panel-content">
            <p v-if="panelErrors.authority" class="inline-error">{{ panelErrors.authority }}</p>
            <ElectionAuthorityLifecyclePanel
              v-else
              :election="selected"
              :evidence="authorityEvidence"
              :transitions="transitions"
              :language="language"
              @refresh="refreshSelected"
            />
          </section>

          <section v-else-if="activePanel === 'committee'" class="panel-content">
            <p v-if="panelErrors.committee" class="inline-error">{{ panelErrors.committee }}</p>
            <div v-else-if="committeeMembers.length" class="record-list">
              <article v-for="member in committeeMembers" :key="member.id" class="record-item">
                <div><strong>{{ pretty(member.member_role) }}</strong><p>Person #{{ member.person_id }} · User #{{ member.user_id }} · {{ member.appointment_reference }}</p></div>
                <span class="status-pill" :class="'tone-' + statusTone(member.status)">{{ pretty(member.status) }}</span>
                <small>Appointed {{ dateTime(member.appointed_at) }} · Evidence #{{ member.appointment_evidence_id }}<template v-if="member.revoked_at"> · Revoked {{ dateTime(member.revoked_at) }}</template></small>
              </article>
            </div>
            <p v-else class="state-message">{{ t.noRecords }}</p>
          </section>

          <section v-else-if="activePanel === 'register'" class="panel-content">
            <p class="warning-notice"><strong>{{ t.blocked }}</strong></p>
            <p v-if="panelErrors.register" class="inline-error">{{ panelErrors.register }}</p>
            <div v-else-if="sourceSnapshots.length" class="record-list">
              <article v-for="snapshot in sourceSnapshots" :key="snapshot.id" class="record-item snapshot-item">
                <div>
                  <strong>Snapshot v{{ snapshot.version }} · #{{ snapshot.id }}</strong>
                  <p>Record date {{ dateTime(snapshot.record_date_time_utc) }} · {{ snapshot.shareholder_count }} shareholders · {{ snapshot.holding_count }} holdings · {{ snapshot.ledger_entry_count }} ledger entries</p>
                  <p>Source {{ shortDigest(snapshot.source_digest) }} · Manifest {{ shortDigest(snapshot.manifest_digest) }}</p>
                </div>
                <span class="status-pill tone-warning">{{ pretty(snapshot.electorate_state) }}</span>
                <button class="button button-quiet" type="button" :disabled="snapshotLoading" @click="inspectSnapshot(snapshot)">Inspect snapshot</button>
              </article>
            </div>
            <p v-else class="state-message">{{ t.noRecords }}</p>
            <div v-if="snapshotLoading" class="state-message" role="status">{{ t.loading }}</div>
            <section v-if="snapshotDetail" class="snapshot-detail">
              <h3>Snapshot detail · #{{ snapshotDetail.snapshot.id }}</h3>
              <p class="warning-notice">{{ t.blocked }}</p>
              <div class="overview-grid">
                <article class="metric-tile"><span>Holders</span><strong>{{ snapshotDetail.holders.length }}</strong></article>
                <article class="metric-tile"><span>Holdings</span><strong>{{ snapshotDetail.holdings.length }}</strong></article>
                <article class="metric-tile"><span>Source entries</span><strong>{{ snapshotDetail.source_entries.length }}</strong></article>
                <article class="metric-tile"><span>Reconciliations</span><strong>{{ snapshotDetail.reconciliations.length }}</strong></article>
              </div>
            </section>

            <section class="register-controls" aria-labelledby="voter-register-controls-title">
              <div class="section-heading">
                <h3 id="voter-register-controls-title">{{ language === 'am' ? 'የመራጮች መዝገብ ቁጥጥር' : 'Voter-register controls' }}</h3>
                <span>{{ voterRegisters.length }}</span>
              </div>
              <p class="warning-notice">{{ language === 'am' ? 'ይህ የቴክኒክ ቁጥጥር ሂደት ብቻ ነው። የመራጮች ብቁነት፣ የድምፅ መብት ወይም የምርጫ መዝገብ ማጽደቅ አያረጋግጥም።' : 'Technical source control only. It does not establish voter eligibility, voting rights, or an approved statutory electorate.' }}</p>
              <p v-if="voterRegisterError" class="inline-error" role="alert">{{ voterRegisterError }}</p>
              <form class="register-control-form" @submit.prevent="prepareVoterRegister">
                <label class="field-label" for="voter-register-source">{{ language === 'am' ? 'የተስማማ ምንጭ ቅጽበታዊ መዝገብ' : 'Reconciled source snapshot' }}</label>
                <select id="voter-register-source" v-model.number="prepareSnapshotId" class="field" required>
                  <option :value="null" disabled>{{ language === 'am' ? 'ቅጽበታዊ መዝገብ ይምረጡ' : 'Select a source snapshot' }}</option>
                  <option v-for="snapshot in sourceSnapshots" :key="snapshot.id" :value="snapshot.id">#{{ snapshot.id }} · v{{ snapshot.version }} · {{ pretty(snapshot.electorate_state) }}</option>
                </select>
                <label class="field-label" for="voter-register-prepare-reason">{{ language === 'am' ? 'የዝግጅት ምክንያት' : 'Preparation reason' }}</label>
                <textarea id="voter-register-prepare-reason" v-model="prepareReason" class="field" rows="2" minlength="10" maxlength="2000" required></textarea>
                <button class="button button-primary" type="submit" :disabled="voterRegisterBusy || !prepareSnapshotId || prepareReason.trim().length < 10">{{ language === 'am' ? 'ቁጥጥር መዝገብ አዘጋጅ' : 'Prepare control record' }}</button>
              </form>
              <div v-if="voterRegisters.length" class="record-list">
                <article v-for="control in voterRegisters" :key="control.id" class="record-item">
                  <div><strong>Register v{{ control.version }} · #{{ control.id }}</strong><p>Snapshot #{{ control.source_snapshot_id }} · Prepared {{ dateTime(control.prepared_at_utc) }} · {{ shortDigest(control.source_digest) }}</p></div>
                  <span class="status-pill tone-warning">{{ pretty(control.status) }} · {{ pretty(control.electorate_state) }}</span>
                  <button class="button button-quiet" type="button" :disabled="voterRegisterBusy" @click="inspectVoterRegister(control.id)">{{ language === 'am' ? 'ዝርዝር' : 'Inspect' }}</button>
                </article>
              </div>
              <p v-else-if="!voterRegisterError" class="state-message">{{ language === 'am' ? 'የቁጥጥር መዝገብ የለም።' : 'No voter-register control records yet.' }}</p>
              <section v-if="voterRegisterDetail" class="snapshot-detail">
                <h3>Register v{{ voterRegisterDetail.register.version }} · #{{ voterRegisterDetail.register.id }}</h3>
                <div class="overview-grid">
                  <article class="metric-tile"><span>{{ language === 'am' ? 'ሁኔታ' : 'Status' }}</span><strong>{{ pretty(voterRegisterDetail.register.status) }}</strong></article>
                  <article class="metric-tile"><span>{{ language === 'am' ? 'የመራጮች ሁኔታ' : 'Electorate' }}</span><strong>{{ pretty(voterRegisterDetail.meta.electorate_state) }}</strong></article>
                  <article class="metric-tile"><span>{{ language === 'am' ? 'የኦዲት ክስተቶች' : 'Audit events' }}</span><strong>{{ voterRegisterDetail.events.length }}</strong></article>
                  <article class="metric-tile"><span>{{ language === 'am' ? 'የክስተት ሰንሰለት' : 'Event chain' }}</span><strong>{{ voterRegisterDetail.event_chain_valid ? (language === 'am' ? 'ትክክል' : 'Valid') : (language === 'am' ? 'ስህተት' : 'Invalid') }}</strong></article>
                </div>
                <p class="warning-notice">{{ voterRegisterDetail.meta.notice }}</p>
                <ol v-if="voterRegisterDetail.events.length" class="timeline">
                  <li v-for="event in voterRegisterDetail.events" :key="event.id"><span class="timeline-dot" /><div><strong>{{ event.sequence }} · {{ pretty(event.event_type) }}</strong><p>{{ event.reason }}</p><time>{{ dateTime(event.occurred_at_utc) }}</time></div></li>
                </ol>
                <form v-if="voterRegisterDetail.register.status === 'prepared'" class="register-control-form" @submit.prevent="reconcileVoterRegister">
                  <label class="field-label" for="voter-register-reconcile-reason">{{ language === 'am' ? 'የተለየ አረጋጋጭ ማስታረቂያ ምክንያት' : 'Independent reconciliation reason' }}</label>
                  <textarea id="voter-register-reconcile-reason" v-model="reconcileReason" class="field" rows="2" minlength="10" maxlength="2000" required></textarea>
                  <button class="button button-primary" type="submit" :disabled="voterRegisterBusy || !voterRegisterDetail.event_chain_valid || reconcileReason.trim().length < 10">{{ language === 'am' ? 'በተለየ አረጋጋጭ አስታርቅ' : 'Reconcile as independent actor' }}</button>
                </form>
                <p class="warning-notice">{{ language === 'am' ? 'የሕጋዊ መዝገብ ማስረጃና የባለአክሲዮን ብቁነት ግምገማ እስኪተገበሩ ድረስ ማጽደቅና ማቆም አይፈቀድም።' : 'Approval and freeze are intentionally unavailable until legal register evidence and holder-level eligibility adjudication are implemented.' }}</p>
              </section>
            </section>
          </section>

          <section v-else-if="activePanel === 'proxies'" class="panel-content">
            <p v-if="panelErrors.proxies" class="inline-error">{{ panelErrors.proxies }}</p>
            <div v-else-if="proxyEntitlements.length" class="record-list">
              <article v-for="claim in proxyEntitlements" :key="claim.id" class="record-item">
                <div><strong>Shareholder #{{ claim.shareholder_id }} · {{ pretty(claim.channel) }}</strong><p>Authorization #{{ claim.proxy_authorization_id ?? '—' }} · Snapshot #{{ claim.source_snapshot_id ?? '—' }}</p></div>
                <span class="status-pill" :class="'tone-' + statusTone(claim.status)">{{ pretty(claim.status) }}</span>
                <small>Reserved {{ dateTime(claim.reserved_at) }} · Consumed {{ dateTime(claim.consumed_at) }} · Revoked {{ dateTime(claim.revoked_at) }}</small>
                <small>{{ claim.events.length }} audit events · proxy claims do not create an additional independent voting entitlement</small>
              </article>
            </div>
            <p v-else class="state-message">{{ t.noRecords }}</p>
          </section>

          <section v-else class="panel-content">
            <p class="warning-notice">Physical blank-ballot inventory and custody only. This is not voter issuance, marked-ballot capture or vote counting.</p>
            <p v-if="panelErrors.ballots" class="inline-error">{{ panelErrors.ballots }}</p>
            <div v-else-if="manualBallots.length" class="record-list">
              <article v-for="ballot in manualBallots" :key="ballot.id" class="record-item">
                <div><strong>{{ ballot.ballot_serial }}</strong><p>{{ ballot.polling_station_code || 'No station assigned' }} · Custodian #{{ ballot.current_custodian_id ?? '—' }}</p></div>
                <span class="status-pill" :class="'tone-' + statusTone(ballot.status)">{{ pretty(ballot.status) }}</span>
                <small>{{ ballot.custody_events.length }} custody events · {{ dateTime(ballot.issued_at) }}</small>
              </article>
            </div>
            <p v-else class="state-message">{{ t.noRecords }}</p>
          </section>
        </template>
      </section>
    </section>
  </main>
</template>

<style scoped>
.election-workspace{display:flex;flex-direction:column;gap:1.25rem;min-width:0;color:var(--text-primary,#172033)}
.workspace-heading,.detail-heading,.register-heading,.section-heading{display:flex;align-items:center;justify-content:space-between;gap:1rem}
.workspace-heading h1{margin:.15rem 0;font-size:clamp(1.45rem,2.5vw,2rem);letter-spacing:-.035em}
.eyebrow{margin:0;color:var(--text-muted,#64748b);font-size:.68rem;font-weight:800;letter-spacing:.13em;text-transform:uppercase}
.subtitle,.detail-subtitle{margin:.3rem 0 0;color:var(--text-muted,#64748b);font-size:.9rem}
.heading-actions{display:flex;gap:.55rem;align-items:center}
.button{border:1px solid var(--border-subtle,#dce2eb);border-radius:.7rem;padding:.58rem .85rem;font:inherit;font-size:.82rem;font-weight:700;cursor:pointer;background:var(--surface,#fff);color:inherit}
.button:disabled{opacity:.45;cursor:not-allowed}
.button-primary{background:var(--brand-primary,#263f72);border-color:var(--brand-primary,#263f72);color:#fff}
.button-quiet{background:transparent}
.readonly-notice,.warning-notice{margin:0;padding:.8rem 1rem;border:1px solid #ead9a7;border-radius:.75rem;background:#fff9e8;color:#765716;font-size:.83rem;line-height:1.5}
.workspace-grid{display:grid;grid-template-columns:minmax(275px,330px) minmax(0,1fr);gap:1rem;align-items:start}
.register-card,.detail-card{min-width:0;border:1px solid var(--border-subtle,#e1e6ee);border-radius:1rem;background:var(--surface,#fff);box-shadow:0 8px 28px rgba(20,35,65,.045)}
.register-card{padding:1rem;position:sticky;top:1rem}
.detail-card{min-height:620px;padding:1.25rem}
.register-heading{margin-bottom:1rem}
.register-heading h2,.detail-heading h2{margin:.2rem 0;font-size:1.1rem;letter-spacing:-.02em}
.record-count,.tab-count{display:inline-flex;align-items:center;justify-content:center;min-width:1.6rem;height:1.6rem;padding:0 .35rem;border-radius:99px;background:#edf1f7;color:#42516a;font-size:.72rem;font-weight:800}
.field-label{display:block;margin:.75rem 0 .35rem;color:var(--text-muted,#64748b);font-size:.75rem;font-weight:700}
.field{width:100%;box-sizing:border-box;border:1px solid var(--border-subtle,#dce2eb);border-radius:.65rem;padding:.68rem .75rem;background:var(--surface,#fff);color:inherit;font:inherit;font-size:.85rem}
.field:focus-visible,.button:focus-visible,.election-row:focus-visible,.tab-button:focus-visible{outline:3px solid rgba(61,113,196,.35);outline-offset:2px}
.election-list{display:flex;flex-direction:column;gap:.45rem;margin-top:1rem;max-height:620px;overflow:auto}
.election-row{display:flex;flex-direction:column;gap:.42rem;width:100%;padding:.8rem;border:1px solid transparent;border-radius:.75rem;text-align:left;background:transparent;color:inherit;cursor:pointer}
.election-row:hover{background:#f7f9fc}
.election-row.is-selected{border-color:#b9c9e5;background:#f1f5fb}
.row-topline{display:flex;justify-content:space-between;align-items:center;gap:.5rem}
.election-code{font-size:.72rem;font-weight:800;letter-spacing:.06em;color:var(--text-muted,#64748b)}
.row-title{font-size:.88rem;line-height:1.35}
.row-meta{font-size:.74rem;color:var(--text-muted,#64748b)}
.status-pill{display:inline-flex;align-items:center;max-width:100%;padding:.25rem .5rem;border-radius:99px;font-size:.67rem;font-weight:800;white-space:nowrap}
.tone-positive{background:#e8f5ed;color:#21633c}.tone-warning{background:#fff2d3;color:#7b5811}.tone-negative{background:#fcebea;color:#9a302a}.tone-neutral{background:#edf1f6;color:#536176}
.pagination{display:flex;align-items:center;justify-content:space-between;gap:.5rem;padding-top:.9rem;margin-top:.9rem;border-top:1px solid var(--border-subtle,#e1e6ee);font-size:.72rem;color:var(--text-muted,#64748b)}
.pagination>div{display:flex;gap:.25rem}.pagination .button{padding:.4rem .55rem;font-size:.72rem}
.detail-heading{padding-bottom:1rem;border-bottom:1px solid var(--border-subtle,#e1e6ee)}
.detail-heading h2{font-size:1.35rem}
.tab-strip{display:flex;gap:.25rem;overflow-x:auto;padding:.7rem 0;border-bottom:1px solid var(--border-subtle,#e1e6ee)}
.tab-button{display:flex;align-items:center;gap:.4rem;flex:0 0 auto;border:0;border-radius:.6rem;padding:.55rem .7rem;background:transparent;color:var(--text-muted,#64748b);font:inherit;font-size:.77rem;font-weight:700;cursor:pointer}
.tab-button.is-active{background:#edf2fa;color:#263f72}
.tab-count{min-width:1.25rem;height:1.25rem;font-size:.65rem}
.panel-content{padding-top:1rem}
.register-controls{display:flex;flex-direction:column;gap:.8rem;margin-top:1.25rem;padding-top:1.1rem;border-top:1px solid var(--border-subtle,#e1e6ee)}
.register-control-form{display:grid;grid-template-columns:minmax(0,1fr);gap:.45rem;padding:1rem;border:1px solid var(--border-subtle,#e1e6ee);border-radius:.8rem;background:var(--surface-muted,#f8fafc)}
.register-control-form textarea{resize:vertical;min-height:4.2rem}
.overview-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.65rem}
.metric-tile{display:flex;flex-direction:column;gap:.45rem;min-width:0;padding:.85rem;border:1px solid var(--border-subtle,#e1e6ee);border-radius:.75rem;background:var(--surface-muted,#f8fafc)}
.metric-tile span{font-size:.7rem;color:var(--text-muted,#64748b)}
.metric-tile strong{font-size:.9rem;overflow-wrap:anywhere}
.section-heading{margin:1.2rem 0 .6rem}.section-heading h3,.snapshot-detail h3{margin:0;font-size:.95rem}.section-heading>span{color:var(--text-muted,#64748b);font-size:.75rem}
.timeline{list-style:none;margin:0;padding:0 0 0 .5rem}.timeline li{display:flex;gap:.7rem;padding:.55rem 0}.timeline-dot{flex:0 0 .55rem;width:.55rem;height:.55rem;margin-top:.3rem;border-radius:50%;background:#5274a8;box-shadow:0 0 0 4px #edf2fa}.timeline strong{font-size:.82rem}.timeline p,.timeline time{display:block;margin:.2rem 0;color:var(--text-muted,#64748b);font-size:.75rem;line-height:1.45}
.record-list{display:flex;flex-direction:column;gap:.6rem}.record-item{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.35rem .8rem;padding:.85rem;border:1px solid var(--border-subtle,#e1e6ee);border-radius:.75rem}
.record-item strong{font-size:.83rem}.record-item p,.record-item small{display:block;margin:.25rem 0 0;color:var(--text-muted,#64748b);font-size:.73rem;line-height:1.5;overflow-wrap:anywhere}.record-item small{grid-column:1/-1}
.snapshot-item .button{grid-column:1/-1;justify-self:start}
.snapshot-detail{margin-top:1rem;padding:1rem;border:1px solid var(--border-subtle,#e1e6ee);border-radius:.8rem}
.snapshot-detail h3{margin-bottom:.7rem}.snapshot-detail .overview-grid{margin-top:.7rem}
.state-message,.empty-detail{padding:2rem 1rem;text-align:center;color:var(--text-muted,#64748b);font-size:.84rem}
.state-error,.inline-error{color:#9a302a}.inline-error{margin:.75rem 0;padding:.7rem .8rem;border-radius:.65rem;background:#fcebea;font-size:.78rem}
.empty-detail{display:flex;min-height:520px;flex-direction:column;align-items:center;justify-content:center}
.empty-detail h2{margin:.9rem 0 .3rem;color:var(--text-primary,#172033)}
.empty-detail p{max-width:430px;line-height:1.6}
.empty-mark{display:grid;width:3.5rem;height:3.5rem;place-items:center;border-radius:1.1rem;background:#edf2fa;color:#34588e;font-size:2rem}
.empty-metrics{display:flex;gap:1.5rem;margin-top:1.5rem}.empty-metrics span{display:flex;flex-direction:column;gap:.2rem;font-size:.7rem}.empty-metrics strong{font-size:1.1rem;color:var(--text-primary,#172033)}
@media(max-width:1050px){.workspace-grid{grid-template-columns:1fr}.register-card{position:static}.election-list{max-height:360px}.detail-card{min-height:460px}}
@media(max-width:650px){.workspace-heading,.detail-heading{align-items:flex-start;flex-direction:column}.heading-actions{width:100%;justify-content:flex-end}.detail-card{padding:.85rem}.overview-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.record-item{grid-template-columns:minmax(0,1fr)}.record-item .status-pill{justify-self:start}.empty-metrics{gap:.8rem}}
</style>
