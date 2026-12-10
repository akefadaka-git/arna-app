<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import OnlineVotingTestPanel from './OnlineVotingTestPanel.vue';
import {
  getElectionSourceSnapshotDetail,
  getGovernanceElection,
  listElectionAuthorityEvidence,
  listElectionCommitteeMembers,
  listElectionProxyEntitlements,
  listElectionSourceSnapshots,
  listGovernanceElections,
  listElectionManualBallots,
  allocateElectionManualBallots,
  issueElectionManualBallot,
  returnElectionManualBallot,
  spoilElectionManualBallot,
  replaceElectionManualBallot,
  type ElectionAuthorityEvidence,
  type ElectionCommitteeMember,
  type ElectionProxyEntitlement,
  type ElectionSourceSnapshot,
  type ElectionSourceSnapshotDetail,
  type ElectionTransition,
  type GovernanceElection,
  type ElectionManualBallot,
} from './election-api';

type WorkspacePanel = 'authority' | 'committee' | 'register' | 'proxy' | 'ballots';

const onlineVotingTestUi = import.meta.env.MODE === 'workspace-e2e'
  && import.meta.env.VITE_ARNA_ONLINE_VOTING_TEST_UI === 'true';
const elections = ref<readonly GovernanceElection[]>([]);
const selected = ref<GovernanceElection | null>(null);
const transitions = ref<readonly ElectionTransition[]>([]);
const authorityEvidence = ref<readonly ElectionAuthorityEvidence[]>([]);
const committeeMembers = ref<readonly ElectionCommitteeMember[]>([]);
const sourceSnapshots = ref<readonly ElectionSourceSnapshot[]>([]);
const proxyEntitlements = ref<readonly ElectionProxyEntitlement[]>([]);
const manualBallots = ref<readonly ElectionManualBallot[]>([]);
const ballotError = ref('');
const ballotNotice = ref('');
const ballotBusy = ref(false);
const serialPrefix = ref('AGM');
const allocationQuantity = ref(20);
const activeBallotAction = ref<{ id: number; action: 'issue' | 'return' | 'spoil' | 'replace' } | null>(null);
const custodyStation = ref('');
const custodyCustodianId = ref<number | null>(null);
const custodyReason = ref('');
const snapshotDetail = ref<ElectionSourceSnapshotDetail | null>(null);
const activePanel = ref<WorkspacePanel>('authority');
const panelErrors = ref<Partial<Record<WorkspacePanel, string>>>({});
const loading = ref(true);
const detailLoading = ref(false);
const panelLoading = ref(false);
const snapshotDetailLoading = ref(false);
const error = ref('');
const page = ref(1);
const searchQuery = ref('');
const statusFilter = ref('all');
const snapshotQuery = ref('');
const proxyStatusFilter = ref('all');
const proxyChannelFilter = ref('all');
const interfaceLanguage = ref<'en' | 'am'>('en');
const custodyConfirmed = ref(false);
const total = ref(0);
const lastPage = ref(1);
const canGoBack = computed(() => page.value > 1);
const canGoForward = computed(() => page.value < lastPage.value);
const statusOptions = computed(() => [...new Set(elections.value.map((item) => item.status))].sort());
const filteredElections = computed(() => {
  const query = searchQuery.value.trim().toLocaleLowerCase();
  return elections.value.filter((item) => {
    const matchesQuery = !query || [item.title_en, item.title_am, item.code, item.status]
      .some((value) => String(value ?? '').toLocaleLowerCase().includes(query));
    return matchesQuery && (statusFilter.value === 'all' || item.status === statusFilter.value);
  });
});
const snapshotResults = computed(() => {
  const query = snapshotQuery.value.trim().toLocaleLowerCase();
  return sourceSnapshots.value.filter((item) => !query || [item.version, item.snapshot_state, item.electorate_state, item.source_digest, item.manifest_digest]
    .some((value) => String(value ?? '').toLocaleLowerCase().includes(query)));
});
const proxyStatusOptions = computed(() => [...new Set(proxyEntitlements.value.map((item) => item.status))].sort());
const proxyChannelOptions = computed(() => [...new Set(proxyEntitlements.value.map((item) => item.channel))].sort());
const filteredProxyEntitlements = computed(() => proxyEntitlements.value.filter((item) =>
  (proxyStatusFilter.value === 'all' || item.status === proxyStatusFilter.value)
  && (proxyChannelFilter.value === 'all' || item.channel === proxyChannelFilter.value)));
const ui = computed(() => interfaceLanguage.value === 'am' ? {
  title: 'የቦርድ ምርጫ የሥራ ቦታ', register: 'የምርጫ መዝገብ', search: 'በአሁኑ ገጽ ይፈልጉ', status: 'በሁኔታ ያጣሩ', all: 'ሁሉም ሁኔታዎች', clear: 'ማጣሪያዎችን አጽዳ', snapshots: 'የባለአክሲዮኖች ምንጭ ቅጽበታዊ መዝገቦች', proxies: 'የውክልና መብቶች', channel: 'የድምፅ መስጫ መንገድ', noMatch: 'ከአሁኑ ፍለጋ ጋር የሚዛመድ መዝገብ የለም።', subtitle: 'የምርጫ ዝርዝርና ደጋፊ መዝገቦች · ለማየት ብቻ', refresh: 'አድስ', tenantRecords: 'የማኅበሩ ምርጫ መዝገቦች', acrossPages: 'በሁሉም ገጾች', currentPage: 'የአሁኑ ገጽ', loaded: 'የተጫኑ መዝገቦች', active: 'ንቁ / ክፍት', draft: 'ረቂቅ / በመጠባበቅ ላይ', authority: 'የሥልጣን ማስረጃ', committee: 'ኮሚቴ', committeeRoster: 'የኮሚቴ አባላት ዝርዝር', manualBallots: 'የወረቀት ድምፅ መስጫዎች', physicalCustody: 'የወረቀት ድምፅ መስጫ እቃና አያያዝ', noAuthority: 'የሥልጣን ማስረጃ አልተገኘም።', noCommittee: 'የኮሚቴ ሹመት መዝገቦች አልተገኙም።', previous: 'ቀዳሚ', next: 'ቀጣይ', page: 'ገጽ', detail: 'የምርጫ ዝርዝር', lifecycle: 'የሂደት ታሪክ', noTransitions: 'የሂደት ለውጦች አልተመዘገቡም።', noSnapshots: 'የምንጭ ቅጽበታዊ መዝገቦች አልተገኙም።', noProxies: 'የውክልና መብት ጥያቄዎች አልተገኙም።'
} : {
  title: 'Board Election Workspace', register: 'Election register', search: 'Search current page', status: 'Filter by status', all: 'All statuses', clear: 'Clear filters', snapshots: 'Shareholder snapshots', proxies: 'Proxy entitlements', channel: 'Voting channel', noMatch: 'No records match the current filters.', subtitle: 'Election detail and supporting records · read-only view.', refresh: 'Refresh elections', tenantRecords: 'Tenant election records', acrossPages: 'Across all register pages', currentPage: 'Current page', loaded: 'Loaded records', active: 'Active / open', draft: 'Draft / pending', authority: 'Authority evidence', committee: 'Committee', committeeRoster: 'Committee roster', manualBallots: 'Manual ballots', physicalCustody: 'Physical ballot inventory and custody', noAuthority: 'No authority evidence records are available.', noCommittee: 'No committee appointment records are available.', previous: 'Previous', next: 'Next', page: 'Page', detail: 'ELECTION DETAIL', lifecycle: 'Lifecycle history', noTransitions: 'No lifecycle transitions recorded.', noSnapshots: 'No source snapshots are available.', noProxies: 'No entitlement claims are available.'
});
const statusCounts = computed(() => ({
  total: elections.value.length,
  active: elections.value.filter((item) => ['active', 'open', 'in_progress'].includes(item.status.toLowerCase())).length,
  draft: elections.value.filter((item) => ['draft', 'pending'].includes(item.status.toLowerCase())).length,
}));

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const result = await listGovernanceElections(25, page.value);
    elections.value = result.data;
    page.value = result.current_page;
    total.value = result.total;
    lastPage.value = result.last_page;
  } catch {
    error.value = 'Election records could not be loaded. Check your access and retry.';
  } finally {
    loading.value = false;
  }
}

async function openElection(election: GovernanceElection): Promise<void> {
  selected.value = election;
  transitions.value = [];
  authorityEvidence.value = [];
  committeeMembers.value = [];
  sourceSnapshots.value = [];
  proxyEntitlements.value = [];
  manualBallots.value = [];
  ballotError.value = '';
  ballotNotice.value = '';
  activeBallotAction.value = null;
  snapshotDetail.value = null;
  panelErrors.value = {};
  detailLoading.value = true;
  panelLoading.value = true;

  const [detail, authority, committee, snapshots, proxies, ballots] = await Promise.allSettled([
    getGovernanceElection(election.id),
    listElectionAuthorityEvidence(election.id),
    listElectionCommitteeMembers(election.id),
    listElectionSourceSnapshots(election.id),
    listElectionProxyEntitlements(election.id),
    listElectionManualBallots(election.id),
  ]);

  if (detail.status === 'fulfilled') {
    selected.value = detail.value.election;
    transitions.value = detail.value.transitions;
  } else {
    error.value = 'Election detail could not be loaded. Other permitted read sections may still be available.';
  }
  if (authority.status === 'fulfilled') authorityEvidence.value = authority.value;
  else panelErrors.value = { ...panelErrors.value, authority: 'Authority evidence is unavailable with the current access or API response.' };
  if (committee.status === 'fulfilled') committeeMembers.value = committee.value;
  else panelErrors.value = { ...panelErrors.value, committee: 'Committee records are unavailable with the current access or API response.' };
  if (snapshots.status === 'fulfilled') sourceSnapshots.value = snapshots.value;
  else panelErrors.value = { ...panelErrors.value, register: 'Shareholder source snapshots are unavailable with the current access or API response.' };
  if (proxies.status === 'fulfilled') proxyEntitlements.value = proxies.value;
  else panelErrors.value = { ...panelErrors.value, proxy: 'Proxy entitlement records are unavailable with the current access or API response.' };
  if (ballots.status === 'fulfilled') manualBallots.value = ballots.value.ballots;
  else panelErrors.value = { ...panelErrors.value, ballots: 'Manual ballot inventory is unavailable with the current access or API response.' };

  detailLoading.value = false;
  panelLoading.value = false;
}

async function inspectSnapshot(snapshot: ElectionSourceSnapshot): Promise<void> {
  if (!selected.value) return;
  snapshotDetailLoading.value = true;
  snapshotDetail.value = null;
  try {
    snapshotDetail.value = await getElectionSourceSnapshotDetail(selected.value.id, snapshot.id);
  } catch {
    panelErrors.value = { ...panelErrors.value, register: 'Snapshot details could not be loaded with the current access.' };
  } finally {
    snapshotDetailLoading.value = false;
  }
}


async function refreshManualBallots(): Promise<void> {
  if (!selected.value) return;
  ballotBusy.value = true;
  ballotError.value = '';
  try {
    const result = await listElectionManualBallots(selected.value.id);
    manualBallots.value = result.ballots;
  } catch {
    ballotError.value = 'Manual ballot inventory could not be refreshed.';
  } finally {
    ballotBusy.value = false;
  }
}

async function allocateManualBallots(): Promise<void> {
  if (!selected.value) return;
  ballotBusy.value = true;
  ballotError.value = '';
  ballotNotice.value = '';
  try {
    const result = await allocateElectionManualBallots(selected.value.id, serialPrefix.value, allocationQuantity.value);
    ballotNotice.value = `${result.count} physical ballot serials allocated to stock.`;
    await refreshManualBallots();
  } catch (error) {
    ballotError.value = error instanceof Error ? error.message : 'Ballot stock allocation failed.';
  } finally {
    ballotBusy.value = false;
  }
}

function beginBallotAction(ballot: ElectionManualBallot, action: 'issue' | 'return' | 'spoil' | 'replace'): void {
  activeBallotAction.value = { id: ballot.id, action };
  custodyReason.value = '';
  custodyConfirmed.value = false;
  custodyStation.value = ballot.polling_station_code ?? '';
  custodyCustodianId.value = ballot.current_custodian_id;
  ballotError.value = '';
  ballotNotice.value = '';
}

async function submitCustodyAction(): Promise<void> {
  if (!selected.value || !activeBallotAction.value) return;
  const { id, action } = activeBallotAction.value;
  if (!custodyConfirmed.value) {
    ballotError.value = 'Confirm the physical custody details before submitting.';
    return;
  }
  ballotBusy.value = true;
  ballotError.value = '';
  ballotNotice.value = '';
  try {
    if (action === 'issue') {
      if (!custodyStation.value.trim() || !custodyCustodianId.value) throw new Error('Polling station and tenant-member custodian are required.');
      await issueElectionManualBallot(selected.value.id, id, custodyStation.value.trim(), custodyCustodianId.value);
    } else if (action === 'return') {
      if (!custodyReason.value.trim()) throw new Error('A return reason is required.');
      await returnElectionManualBallot(selected.value.id, id, custodyReason.value.trim());
    } else if (action === 'spoil') {
      if (!custodyReason.value.trim()) throw new Error('A spoilage reason is required.');
      await spoilElectionManualBallot(selected.value.id, id, custodyReason.value.trim());
    } else {
      if (!custodyStation.value.trim() || !custodyCustodianId.value || !custodyReason.value.trim()) {
        throw new Error('Replacement station, tenant-member custodian and reason are required.');
      }
      await replaceElectionManualBallot(selected.value.id, id, custodyStation.value.trim(), custodyCustodianId.value, custodyReason.value.trim());
    }
    ballotNotice.value = 'Custody event recorded.';
    activeBallotAction.value = null;
    custodyConfirmed.value = false;
    await refreshManualBallots();
  } catch (error) {
    ballotError.value = error instanceof Error ? error.message : 'The custody operation was rejected.';
  } finally {
    ballotBusy.value = false;
  }
}

function shortDigest(value: string): string {
  return value ? `${value.slice(0, 12)}…${value.slice(-8)}` : '—';
}

function displayDate(value: string | null | undefined): string {
  if (!value) return '—';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString();
}

onMounted(load);
</script>

<template>
  <main class="election-workspace">
    <header class="page-heading">
      <div>
        <p class="eyebrow">GOVERNANCE · ELECTIONS</p>
        <h1>{{ ui.title }}</h1>
        <p class="muted">{{ ui.subtitle }}</p>
      </div>
      <div class="heading-actions">
        <button type="button" class="secondary language-toggle" :aria-label="interfaceLanguage === 'en' ? 'አማ — Switch to Amharic' : 'EN — Switch to English'" @click="interfaceLanguage = interfaceLanguage === 'en' ? 'am' : 'en'">{{ interfaceLanguage === 'en' ? 'አማ' : 'EN' }}</button>
        <button type="button" class="secondary" @click="load" :disabled="loading">{{ ui.refresh }}</button>
      </div>
    </header>

    <p v-if="error" class="notice" role="alert">{{ error }}</p>
    <p v-if="loading" class="muted" role="status">Loading election records…</p>
    <section v-else class="workspace-content">
      <section class="overview-grid" aria-label="Election register summary">
        <article class="overview-card"><span class="overview-label">{{ ui.tenantRecords }}</span><strong>{{ total }}</strong><small>{{ ui.acrossPages }}</small></article>
        <article class="overview-card"><span class="overview-label">{{ ui.currentPage }}</span><strong>{{ statusCounts.total }}</strong><small>{{ ui.loaded }} · {{ ui.page }} {{ page }}</small></article>
        <article class="overview-card"><span class="overview-label">{{ ui.active }}</span><strong>{{ statusCounts.active }}</strong><small>Current page only</small></article>
        <article class="overview-card"><span class="overview-label">{{ ui.draft }}</span><strong>{{ statusCounts.draft }}</strong><small>Current page only</small></article>
      </section>
      <div class="workspace-grid">
      <div class="panel election-list">
        <div class="panel-heading">
          <h2>{{ ui.register }}</h2>
          <span>{{ total }} records</span>
        </div>
        <div class="register-filters">
          <label>{{ ui.search }} <input v-model="searchQuery" type="search" placeholder="Title, code or status" autocomplete="off"></label>
          <label>{{ ui.status }} <select v-model="statusFilter"><option value="all">{{ ui.all }}</option><option v-for="status in statusOptions" :key="status" :value="status">{{ status }}</option></select></label>
          <button v-if="searchQuery || statusFilter !== 'all'" type="button" class="secondary" @click="searchQuery = ''; statusFilter = 'all'">{{ ui.clear }}</button>
        </div>
        <p v-if="elections.length === 0" class="muted" role="status">No election records are available in this tenant.</p>
        <p v-else-if="filteredElections.length === 0" class="muted" role="status">{{ ui.noMatch }}</p>
        <button
          v-for="election in filteredElections"
          :key="election.id"
          type="button"
          class="election-row"
          :aria-pressed="selected?.id === election.id"
          @click="openElection(election)"
        >
          <span class="record-title">{{ election.title_en || election.title_am || election.code }}</span>
          <span class="record-meta">{{ election.code }}</span>
          <span class="state">{{ election.status }}</span>
        </button>
        <div class="pagination">
          <button class="secondary" type="button" :disabled="!canGoBack" @click="page = Math.max(1, page - 1); load()">{{ ui.previous }}</button>
          <span>{{ ui.page }} {{ page }} / {{ lastPage }}</span>
          <button class="secondary" type="button" :disabled="!canGoForward" @click="page = Math.min(lastPage, page + 1); load()">{{ ui.next }}</button>
        </div>
      </div>

      <section class="panel detail-panel">
        <template v-if="selected">
          <p class="eyebrow">{{ ui.detail }}</p>
          <h2>{{ selected.title_en || selected.title_am || selected.code }}</h2>
          <section class="detail-summary" aria-label="Selected election record counts">
            <div><strong>{{ authorityEvidence.length }}</strong><span>Authority records</span></div>
            <div><strong>{{ committeeMembers.length }}</strong><span>Committee appointments</span></div>
            <div><strong>{{ sourceSnapshots.length }}</strong><span>Source snapshots</span></div>
            <div><strong>{{ proxyEntitlements.length }}</strong><span>Proxy claims</span></div>
            <div><strong>{{ manualBallots.length }}</strong><span>Physical stock records</span></div>
          </section>
          <dl class="election-facts">
            <div><dt>Reference</dt><dd>{{ selected.code }}</dd></div>
            <div><dt>Status</dt><dd>{{ selected.status }}</dd></div>
            <div><dt>Scope</dt><dd>{{ selected.election_scope }}</dd></div>
            <div><dt>Type</dt><dd>{{ selected.election_type }}</dd></div>
            <div><dt>Version</dt><dd>{{ selected.version }}</dd></div>
            <div><dt>Time zone</dt><dd>{{ selected.timezone }}</dd></div>
          </dl>
          <p v-if="detailLoading" class="muted">Refreshing lifecycle history…</p>
          <h3>{{ ui.lifecycle }}</h3>
          <p v-if="!detailLoading && transitions.length === 0" class="muted">No lifecycle transitions recorded.</p>
          <ol v-else class="timeline">
            <li v-for="event in transitions" :key="event.id">
              <strong>{{ event.action }}</strong>
              <span>{{ event.from_status || '—' }} → {{ event.to_status }}</span>
              <small>{{ event.reason || 'No reason supplied' }} · {{ displayDate(event.created_at) }}</small>
            </li>
          </ol>

          <nav class="section-tabs" aria-label="Election supporting records">
            <button type="button" :aria-pressed="activePanel === 'authority'" @click="activePanel = 'authority'">{{ ui.authority }}</button>
            <button type="button" :aria-pressed="activePanel === 'committee'" @click="activePanel = 'committee'">{{ ui.committee }}</button>
            <button type="button" :aria-pressed="activePanel === 'register'" @click="activePanel = 'register'">{{ ui.snapshots }}</button>
            <button type="button" :aria-pressed="activePanel === 'proxy'" @click="activePanel = 'proxy'">{{ ui.proxies }}</button>
            <button type="button" :aria-pressed="activePanel === 'ballots'" @click="activePanel = 'ballots'">{{ ui.manualBallots }}</button>
          </nav>
          <p v-if="panelLoading" class="muted" role="status">Loading supporting records…</p>

          <section v-if="activePanel === 'authority'" class="support-section" aria-label="Authority evidence">
            <h3>{{ ui.authority }}</h3>
            <p v-if="panelErrors.authority" class="notice" role="alert">{{ panelErrors.authority }}</p>
            <p v-else-if="!panelLoading && authorityEvidence.length === 0" class="muted">{{ ui.noAuthority }}</p>
            <article v-for="item in authorityEvidence" :key="item.id" class="record-card">
              <div class="record-heading"><strong>{{ item.instrument_type }} · {{ item.instrument_reference }}</strong><span class="state">{{ item.status }}</span></div>
              <p>Document #{{ item.document_id }} · dated {{ item.instrument_date || 'not recorded' }}</p>
              <p class="record-meta">SHA-256: {{ shortDigest(item.content_sha256) }}</p>
              <p class="record-meta">Recorded by #{{ item.recorded_by }}</p>
              <p v-if="item.reviewed_by" class="record-meta">Reviewed by #{{ item.reviewed_by }} · {{ displayDate(item.reviewed_at) }}</p>
              <p v-if="item.review_reason" class="record-meta">Review note: {{ item.review_reason }}</p>
              <p v-if="item.verified_by" class="record-meta">Verified by #{{ item.verified_by }} · {{ displayDate(item.verified_at) }}</p>
              <p v-if="item.verification_reason" class="record-meta">Verification note: {{ item.verification_reason }}</p>
            </article>
          </section>

          <section v-if="activePanel === 'committee'" class="support-section" aria-label="Committee roster">
            <h3>{{ ui.committeeRoster }}</h3>
            <p v-if="panelErrors.committee" class="notice" role="alert">{{ panelErrors.committee }}</p>
            <p v-else-if="!panelLoading && committeeMembers.length === 0" class="muted">{{ ui.noCommittee }}</p>
            <article v-for="member in committeeMembers" :key="member.id" class="record-card">
              <div class="record-heading"><strong>{{ member.member_role }}</strong><span class="state">{{ member.status }}</span></div>
              <p>Person #{{ member.person_id }} · account #{{ member.user_id }} · {{ member.ex_officio ? 'Ex officio' : 'Appointed member' }}</p>
              <p class="record-meta">Appointment {{ member.appointment_reference }} · evidence #{{ member.appointment_evidence_id }}</p>
              <p class="record-meta">Appointed {{ displayDate(member.appointed_at) }} by #{{ member.appointed_by }}</p>
              <p v-if="member.revoked_at" class="record-meta">Revoked {{ displayDate(member.revoked_at) }} by #{{ member.revoked_by }} · {{ member.revocation_reason }}</p>
            </article>
          </section>

          <section v-if="activePanel === 'register'" class="support-section" aria-label="Shareholder source snapshots">
            <h3>{{ ui.snapshots }}</h3>
            <p class="safeguard">Technical source evidence only. The electorate remains blocked_unverified; matching digests do not establish legal ownership or voting rights.</p>
      <div class="record-filters">
        <label>{{ interfaceLanguage === 'am' ? 'የቅጽበታዊ መዝገብ ፍለጋ' : 'Search source snapshots' }} <input v-model="snapshotQuery" type="search" placeholder="Version, state or digest" autocomplete="off"></label>
        <button v-if="snapshotQuery" type="button" class="secondary" @click="snapshotQuery = ''">{{ ui.clear }}</button>
      </div>
            <p v-if="panelErrors.register" class="notice" role="alert">{{ panelErrors.register }}</p>
            <p v-else-if="!panelLoading && sourceSnapshots.length === 0" class="muted">{{ ui.noSnapshots }}</p>
            <p v-else-if="!panelLoading && snapshotResults.length === 0" class="muted" role="status">{{ ui.noMatch }}</p>
            <article v-for="snapshot in snapshotResults" :key="snapshot.id" class="record-card">
              <div class="record-heading"><strong>Snapshot v{{ snapshot.version }}</strong><span class="state">{{ snapshot.snapshot_state }}</span></div>
              <p>{{ snapshot.shareholder_count }} shareholders · {{ snapshot.holding_count }} holdings · {{ snapshot.ledger_entry_count }} ledger entries</p>
              <p>Record date {{ displayDate(snapshot.record_date_time_utc) }} ({{ snapshot.record_date_timezone }})</p>
              <p class="record-meta">Source {{ shortDigest(snapshot.source_digest) }} · Manifest {{ shortDigest(snapshot.manifest_digest) }}</p>
              <p class="record-meta">Electorate: <strong>{{ snapshot.electorate_state }}</strong></p>
              <button type="button" class="secondary" @click="inspectSnapshot(snapshot)" :disabled="snapshotDetailLoading">Inspect snapshot contents</button>
            </article>
            <p v-if="snapshotDetailLoading" class="muted">Loading immutable snapshot contents…</p>
            <section v-if="snapshotDetail" class="snapshot-detail">
              <h4>Snapshot v{{ snapshotDetail.snapshot.version }} contents</h4>
              <p>{{ snapshotDetail.holders.length }} holders · {{ snapshotDetail.holdings.length }} holdings · {{ snapshotDetail.source_entries.length }} source entries · {{ snapshotDetail.reconciliations.length }} reconciliation records</p>
              <p class="safeguard">Inspection only. No electorate approval, reconciliation action, share weighting or eligibility decision is performed here.</p>
            </section>
          </section>


          <section v-if="activePanel === 'ballots'" class="support-section" aria-label="Physical ballot custody">
            <h3>{{ ui.physicalCustody }}</h3>
            <p class="safeguard">Physical stock control only. This does not issue a ballot to a shareholder, consume an entitlement, record a marked choice or count votes. Custody operations are blocked by the API until election authority is independently verified. Online voting remains disabled.</p>
            <OnlineVotingTestPanel v-if="onlineVotingTestUi && selected" :election-id="selected.id" />
            <p v-if="panelErrors.ballots" class="notice" role="alert">{{ panelErrors.ballots }}</p>
            <p v-if="ballotError" class="notice" role="alert">{{ ballotError }}</p>
            <p v-if="ballotNotice" class="success-notice" role="status">{{ ballotNotice }}</p>
            <form class="ballot-allocation-form" @submit.prevent="allocateManualBallots">
              <label>Serial prefix <input v-model="serialPrefix" maxlength="16" required autocomplete="off"></label>
              <label>Quantity <input v-model.number="allocationQuantity" type="number" min="1" max="5000" required></label>
              <button type="submit" class="secondary" :disabled="ballotBusy">Allocate physical stock</button>
              <button type="button" class="secondary" :disabled="ballotBusy" @click="refreshManualBallots">Refresh stock</button>
            </form>
            <p v-if="!panelLoading && manualBallots.length === 0" class="muted">No manual ballot serials have been allocated.</p>
            <article v-for="ballot in manualBallots" :key="ballot.id" class="record-card">
              <div class="record-heading"><strong>{{ ballot.ballot_serial }}</strong><span class="state">{{ ballot.status }}</span></div>
              <p>Station: {{ ballot.polling_station_code || 'Unassigned' }} · Custodian: {{ ballot.current_custodian_id ?? 'Unassigned' }}</p>
              <p v-if="ballot.replacement_for_ballot_id" class="record-meta">Replacement for ballot #{{ ballot.replacement_for_ballot_id }}</p>
              <p v-if="ballot.spoiled_reason" class="record-meta">Spoilage: {{ ballot.spoiled_reason }}</p>
              <div class="ballot-action-buttons">
                <button v-if="['available','returned_unused'].includes(ballot.status)" type="button" class="secondary" :disabled="ballotBusy" @click="beginBallotAction(ballot,'issue')">Issue to custodian</button>
                <button v-if="ballot.status === 'issued'" type="button" class="secondary" :disabled="ballotBusy" @click="beginBallotAction(ballot,'return')">Return unused</button>
                <button v-if="ballot.status === 'issued'" type="button" class="secondary" :disabled="ballotBusy" @click="beginBallotAction(ballot,'spoil')">Mark spoiled</button>
                <button v-if="ballot.status === 'spoiled'" type="button" class="secondary" :disabled="ballotBusy" @click="beginBallotAction(ballot,'replace')">Issue replacement</button>
              </div>
              <form v-if="activeBallotAction?.id === ballot.id" class="ballot-action-form" @submit.prevent="submitCustodyAction">
                <strong>{{ activeBallotAction.action }} · {{ ballot.ballot_serial }}</strong>
                <label v-if="['issue','replace'].includes(activeBallotAction.action)">Polling station code <input v-model="custodyStation" maxlength="40" required></label>
                <label v-if="['issue','replace'].includes(activeBallotAction.action)">Custodian user ID <input v-model.number="custodyCustodianId" type="number" min="1" required></label>
                <label v-if="['return','spoil','replace'].includes(activeBallotAction.action)">Reason <textarea v-model="custodyReason" minlength="3" maxlength="2000" required></textarea></label>
                <label class="custody-confirmation"><input v-model="custodyConfirmed" type="checkbox"> I confirm this physical custody event and its recorded details. This does not authorize ballot marking, vote casting or counting.</label>
                <div class="ballot-action-buttons">
                  <button type="submit" class="secondary" :disabled="ballotBusy || !custodyConfirmed">Confirm custody event</button>
                  <button type="button" class="secondary" :disabled="ballotBusy" @click="activeBallotAction = null">Cancel</button>
                </div>
              </form>
              <details v-if="ballot.custody_events.length" class="claim-events">
                <summary>{{ ballot.custody_events.length }} custody events</summary>
                <ol><li v-for="event in ballot.custody_events" :key="event.id">{{ event.event_type }} · {{ event.reason || 'No reason supplied' }} · actor #{{ event.actor_id }} · {{ displayDate(event.occurred_at) }}</li></ol>
              </details>
            </article>
          </section>

          <section v-if="activePanel === 'proxy'" class="support-section" aria-label="Proxy entitlements">
            <h3>{{ ui.proxies }}</h3>
            <p class="safeguard">Proxy is representation attached to an entitlement, not a third voting channel. The only non-proxy channels are personal and physical. This workspace cannot reserve, consume or revoke claims.</p>
      <div class="record-filters proxy-filters">
        <label>{{ interfaceLanguage === 'am' ? 'ሁኔታ' : 'Status' }} <select v-model="proxyStatusFilter"><option value="all">{{ ui.all }}</option><option v-for="status in proxyStatusOptions" :key="status" :value="status">{{ status }}</option></select></label>
        <label>{{ ui.channel }} <select v-model="proxyChannelFilter"><option value="all">{{ ui.all }}</option><option v-for="channel in proxyChannelOptions" :key="channel" :value="channel">{{ channel }}</option></select></label>
        <button v-if="proxyStatusFilter !== 'all' || proxyChannelFilter !== 'all'" type="button" class="secondary" @click="proxyStatusFilter = 'all'; proxyChannelFilter = 'all'">{{ ui.clear }}</button>
      </div>
            <p v-if="panelErrors.proxy" class="notice" role="alert">{{ panelErrors.proxy }}</p>
            <p v-else-if="!panelLoading && proxyEntitlements.length === 0" class="muted">{{ ui.noProxies }}</p>
            <p v-else-if="!panelLoading && filteredProxyEntitlements.length === 0" class="muted" role="status">{{ ui.noMatch }}</p>
            <article v-for="claim in filteredProxyEntitlements" :key="claim.id" class="record-card">
              <div class="record-heading"><strong>Claim #{{ claim.id }} · Shareholder #{{ claim.shareholder_id }}</strong><span class="state">{{ claim.status }}</span></div>
              <p>Channel: <strong>{{ claim.channel }}</strong> · Proxy authorization: {{ claim.proxy_authorization_id ?? '—' }}</p>
              <p class="record-meta">Source snapshot #{{ claim.source_snapshot_id ?? '—' }} · reserved {{ displayDate(claim.reserved_at) }}</p>
              <p v-if="claim.consumed_at" class="record-meta">Consumed {{ displayDate(claim.consumed_at) }} by #{{ claim.consumed_by }}</p>
              <p v-if="claim.revoked_at" class="record-meta">Revoked {{ displayDate(claim.revoked_at) }} by #{{ claim.revoked_by }} · {{ claim.revocation_reason }}</p>
              <details v-if="claim.events.length" class="claim-events">
                <summary>{{ claim.events.length }} audit events</summary>
                <ol>
                  <li v-for="event in claim.events" :key="event.id">
                    {{ event.event_type || event.to_status || 'Claim event' }} · {{ event.reason || 'No reason supplied' }} · {{ displayDate(event.created_at) }}
                  </li>
                </ol>
              </details>
            </article>
          </section>
        </template>
        <div v-else class="empty-detail">
          <h2>Select an election</h2>
          <p class="muted">Choose a record to inspect its lifecycle, authority evidence, committee roster, shareholder snapshots and proxy entitlements.</p>
        </div>
      </section>
      </div>
    </section>

    <footer class="safeguard">
      This workspace provides read-only election and supporting-record views plus permission-gated physical ballot stock/custody controls. It does not determine voter eligibility or voting rights, issue ballots to shareholders, record ballot choices, count votes, activate elections or enable online voting. Custody operations remain blocked until independently verified authority is recorded.
    </footer>
  </main>
</template>

<style scoped>
.election-workspace { display: grid; gap: 1.25rem; min-width: 0; color: var(--color-text, inherit); }
.page-heading, .panel-heading, .pagination, .record-heading { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
.page-heading h1 { margin: .2rem 0; font-size: clamp(1.5rem, 3vw, 2rem); }
.eyebrow { font-size: .72rem; letter-spacing: .12em; font-weight: 700; opacity: .7; }
.muted, .panel-heading span { color: var(--color-muted, #687386); }
.record-meta { color: #566174; }
 .workspace-content { display: grid; gap: 1rem; min-width: 0; }
.overview-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: .75rem; }
.overview-card, .detail-summary > div { display: grid; gap: .25rem; min-width: 0; padding: .9rem 1rem; border: 1px solid var(--color-border, #d9dee7); border-radius: .8rem; background: var(--color-surface, white); }
.overview-card strong, .detail-summary strong { font-size: 1.45rem; font-variant-numeric: tabular-nums; }
.overview-label, .detail-summary span { color: var(--color-muted, #687386); font-size: .82rem; }
.workspace-grid { display: grid; grid-template-columns: minmax(15rem, .8fr) minmax(0, 1.7fr); gap: 1rem; align-items: start; }
.panel { border: 1px solid var(--color-border, #d9dee7); border-radius: 1rem; padding: 1rem; min-width: 0; background: var(--color-surface, white); }
.panel h2 { margin-top: 0; }
.election-list { position: sticky; top: 1rem; }
 .record-filters { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: .65rem; align-items: end; margin: .8rem 0; }
.record-filters label { display: grid; gap: .3rem; color: var(--color-muted, #687386); font-size: .82rem; }
.record-filters input, .record-filters select { width: 100%; min-width: 0; padding: .55rem .65rem; border: 1px solid var(--color-border, #cbd2dd); border-radius: .5rem; background: var(--color-surface, white); color: inherit; font: inherit; }
.proxy-filters { grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr)); }
.language-toggle { margin-inline-start: .5rem; }
.heading-actions { display: flex; align-items: center; gap: .5rem; flex-wrap: wrap; }
.register-filters { display: grid; gap: .6rem; padding: .75rem 0; }
.register-filters label { display: grid; gap: .3rem; color: var(--color-muted, #687386); font-size: .82rem; }
.register-filters input, .register-filters select { width: 100%; min-width: 0; padding: .55rem .65rem; border: 1px solid var(--color-border, #cbd2dd); border-radius: .5rem; background: var(--color-surface, white); color: inherit; font: inherit; }
.election-row { display: grid; width: 100%; text-align: left; gap: .3rem; padding: .9rem .65rem; border: 0; border-top: 1px solid var(--color-border, #e3e7ee); background: transparent; cursor: pointer; color: inherit; }
.election-row[aria-pressed="true"] { background: var(--color-surface, white); border-radius: .5rem; outline: 1px solid var(--color-border, #cbd2dd); }
.record-title { font-weight: 650; }
.pagination { padding-top: 1rem; font-size: .85rem; }
button.secondary { border: 1px solid var(--color-border, #cbd2dd); border-radius: .55rem; padding: .55rem .8rem; background: transparent; color: inherit; cursor: pointer; }
button:disabled { opacity: .45; cursor: not-allowed; }
button:focus-visible, input:focus-visible, select:focus-visible, textarea:focus-visible, summary:focus-visible { outline: 3px solid var(--color-focus, #4779c7); outline-offset: 2px; }
 .detail-summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(7rem, 1fr)); gap: .55rem; margin: 1rem 0; }
.election-facts { display: grid; gap: .6rem; }
.election-facts div { display: flex; justify-content: space-between; gap: 1rem; border-bottom: 1px solid var(--color-border, #e3e7ee); padding-bottom: .4rem; }
dt, small { color: var(--color-muted, #687386); }
dd { margin: 0; text-align: right; overflow-wrap: anywhere; }
.timeline li, .claim-events li { display: grid; gap: .2rem; margin: .75rem 0; }
.section-tabs { display: flex; flex-wrap: wrap; gap: .45rem; border-bottom: 1px solid var(--color-border, #d9dee7); padding: .75rem 0; margin: 1rem 0; }
.section-tabs button { border: 1px solid var(--color-border, #cbd2dd); border-radius: .55rem; padding: .55rem .75rem; background: transparent; color: inherit; cursor: pointer; }
.section-tabs button[aria-pressed="true"] { background: var(--color-surface-subtle, #edf1f6); border-color: var(--color-text, #687386); }
.support-section { display: grid; gap: .7rem; }
.support-section h3 { margin-bottom: 0; }
.record-card, .snapshot-detail { border: 1px solid var(--color-border, #d9dee7); border-radius: .7rem; padding: .8rem; min-width: 0; }
.record-card p { margin: .45rem 0; overflow-wrap: anywhere; }
.record-heading { align-items: flex-start; }
.state { font-size: .78rem; border: 1px solid var(--color-border, #cbd2dd); border-radius: 2rem; padding: .15rem .55rem; white-space: nowrap; }
.notice { padding: .8rem; border: 1px solid #d49a42; border-radius: .6rem; }
.safeguard { font-size: .85rem; color: var(--color-muted, #687386); border-left: 3px solid var(--color-border, #cbd2dd); padding: .5rem .8rem; }
.claim-events summary { cursor: pointer; font-weight: 600; }
.ballot-allocation-form, .ballot-action-form { display: grid; grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr)); gap: .65rem; align-items: end; padding: .8rem; border: 1px solid var(--color-border, #d9dee7); border-radius: .7rem; }
.ballot-allocation-form label, .ballot-action-form label { display: grid; gap: .3rem; font-size: .85rem; }
.ballot-allocation-form input, .ballot-action-form input, .ballot-action-form textarea { width: 100%; min-width: 0; border: 1px solid var(--color-border, #cbd2dd); border-radius: .45rem; padding: .5rem; color: inherit; background: var(--color-surface, white); }
.ballot-action-form textarea { min-height: 4rem; }
 .custody-confirmation { display: flex; align-items: flex-start; gap: .55rem; grid-column: 1 / -1; font-size: .85rem; line-height: 1.45; }
.custody-confirmation input { width: 1rem; min-width: 1rem; margin-top: .15rem; }
.ballot-action-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
.success-notice { padding: .65rem; border: 1px solid #3b8059; border-radius: .55rem; color: #245c3d; }
@media (max-width: 850px) { .workspace-grid { grid-template-columns: 1fr; } .election-list { position: static; } .page-heading { align-items: flex-start; } .overview-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 480px) { .overview-grid { grid-template-columns: 1fr 1fr; gap: .5rem; } .overview-card { padding: .7rem; } .panel { padding: .8rem; } .record-heading { flex-direction: column; } .section-tabs { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); } .section-tabs button { min-width: 0; } .pagination { flex-wrap: wrap; } }
</style>
