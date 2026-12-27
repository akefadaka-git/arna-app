<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { api } from '@/core/api/client';
import { useLocaleStore } from '@/stores/locale';

type Conversation = {
  id: string;
  agent_key: string;
  title: string | null;
  status: 'active' | 'archived';
  updated_at: string;
};

type Message = {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  status: string;
  created_at: string;
};

type Page<T> = {
  data: T[];
};

type ConversationDetail = {
  conversation: Conversation;
  messages: Page<Message>;
};

type EvidenceItem = {
  evidence_id: string;
  source: { domain: string; reference: string; label: string };
  metric: string;
  observed_at: string;
  summary: string;
  values: { active: number };
};

type EvidenceResponse = {
  status: 'available' | 'unavailable';
  items: EvidenceItem[];
};

const localeStore = useLocaleStore();
const isEnglish = computed(() => localeStore.locale === 'en');
const labels = computed(() => isEnglish.value ? {
  title: 'ARNA Intelligence',
  subtitle: 'A governed workspace for conversations and authorized evidence.',
  newConversation: 'New conversation',
  selectAgent: 'Specialist',
  messagePlaceholder: 'Write a message in Amharic or English…',
  send: 'Save message',
  noConversation: 'Start a conversation to keep your work organized.',
  noMessages: 'No messages yet.',
  storedNotice: 'AI execution is disabled. Messages are stored securely; no model response will be generated.',
  savedNotice: 'Message saved. AI execution remains disabled.',
  createError: 'Could not create a conversation.',
  loadError: 'Could not load conversations.',
  sendError: 'Could not save the message.',
  archive: 'Archive',
  archived: 'Archived',
  active: 'Active',
  status: 'Execution status: disabled',
  history: 'Conversation history',
  historyCount: 'Conversations',
  evidenceTitle: 'Evidence and sources',
  loadEvidence: 'Load authorized People evidence',
  loadingEvidence: 'Loading evidence…',
  evidenceAvailable: 'Source-backed People evidence. This is a read-only aggregate, not an AI-generated conclusion.',
  evidenceUnavailable: 'No authorized People evidence is available for this conversation. Check access or try again later.',
  evidenceError: 'Could not retrieve authorized evidence.',
  evidenceScope: 'Only the server-approved active-workforce aggregate is enabled. Retrieval is read-only and separately permission-checked.',
  evidenceIdle: 'No evidence has been retrieved yet.',
  source: 'Source',
  observedAt: 'Observed',
  you: 'You',
  assistant: 'ARNA AI',
  system: 'System',
  agents: {
    executive_intelligence: 'Executive Intelligence',
    finance_intelligence: 'Finance Intelligence',
    governance_intelligence: 'Governance Intelligence',
    people_intelligence: 'People Intelligence',
    document_intelligence: 'Document Intelligence',
    communication_intelligence: 'Communication Intelligence',
    operations_intelligence: 'Operations Intelligence',
    analytics_intelligence: 'Analytics Intelligence',
    calendar_planning_intelligence: 'Calendar & Planning Intelligence',
  },
} : {
  title: 'ዓርና አርቴፊሻል ኢንተሊጀንስ',
  subtitle: 'የውይይትና የተፈቀደ መረጃ ሥራዎችን የሚያስተዳድር የሥራ ቦታ።',
  newConversation: 'አዲስ ውይይት',
  selectAgent: 'ልዩ ባለሙያ',
  messagePlaceholder: 'በአማርኛ ወይም በእንግሊዝኛ መልዕክት ይጻፉ…',
  send: 'መልዕክት አስቀምጥ',
  noConversation: 'ሥራዎን ለማደራጀት አዲስ ውይይት ይጀምሩ።',
  noMessages: 'ገና ምንም መልዕክት የለም።',
  storedNotice: 'የAI አፈጻጸም ተዘግቷል። መልዕክቶች በደህና ይቀመጣሉ፤ የሞዴል ምላሽ አይፈጠርም።',
  savedNotice: 'መልዕክቱ ተቀምጧል። የAI አፈጻጸም አሁንም ተዘግቷል።',
  createError: 'ውይይት መፍጠር አልተቻለም።',
  loadError: 'ውይይቶችን መጫን አልተቻለም።',
  sendError: 'መልዕክቱን ማስቀመጥ አልተቻለም።',
  archive: 'ወደ ማህደር አስገባ',
  archived: 'በማህደር ውስጥ',
  active: 'ንቁ',
  status: 'የአፈጻጸም ሁኔታ፦ ተዘግቷል',
  history: 'የውይይት ታሪክ',
  historyCount: 'ውይይቶች',
  evidenceTitle: 'ማስረጃና ምንጮች',
  loadEvidence: 'የተፈቀደ የሰው ኃይል ማስረጃ ጫን',
  loadingEvidence: 'ማስረጃ በመጫን ላይ…',
  evidenceAvailable: 'ከሰው ኃይል ዶሜይን የተገኘ የምንጭ ማስረጃ ነው። ለንባብ ብቻ የሆነ አጠቃላይ መረጃ ነው፤ በAI የተፈጠረ ውሳኔ አይደለም።',
  evidenceUnavailable: 'ለዚህ ውይይት የተፈቀደ የሰው ኃይል ማስረጃ የለም። ፈቃድዎን ይመርምሩ ወይም በኋላ ይሞክሩ።',
  evidenceError: 'የተፈቀደ ማስረጃ ማግኘት አልተቻለም።',
  evidenceScope: 'በአገልጋዩ የተፈቀደው የንቁ የሰው ኃይል አጠቃላይ መረጃ ብቻ ነው። ማስረጃው ለንባብ ብቻ ነው እና የተለየ የፈቃድ ማረጋገጫ አለው።',
  evidenceIdle: 'ገና ማስረጃ አልተጫነም።',
  source: 'ምንጭ',
  observedAt: 'የታየበት ጊዜ',
  you: 'እርስዎ',
  assistant: 'ዓርና አይ',
  system: 'ሥርዓት',
  agents: {
    executive_intelligence: 'የአስፈጻሚ ኢንተሊጀንስ',
    finance_intelligence: 'የፋይናንስ ኢንተሊጀንስ',
    governance_intelligence: 'የአስተዳደር ኢንተሊጀንስ',
    people_intelligence: 'የሰው ኃይል ኢንተሊጀንስ',
    document_intelligence: 'የሰነድ ኢንተሊጀንስ',
    communication_intelligence: 'የግንኙነት ኢንተሊጀንስ',
    operations_intelligence: 'የኦፕሬሽን ኢንተሊጀንስ',
    analytics_intelligence: 'የትንታኔ ኢንተሊጀንስ',
    calendar_planning_intelligence: 'የቀን መቁጠሪያና ዕቅድ ኢንተሊጀንስ',
  },
});

const agentKeys = [
  'executive_intelligence',
  'finance_intelligence',
  'governance_intelligence',
  'people_intelligence',
  'document_intelligence',
  'communication_intelligence',
  'operations_intelligence',
  'analytics_intelligence',
  'calendar_planning_intelligence',
] as const;

const conversations = ref<Conversation[]>([]);
const activeConversation = ref<Conversation | null>(null);
const messages = ref<Message[]>([]);
const selectedAgent = ref<(typeof agentKeys)[number]>('executive_intelligence');
const draft = ref('');
const busy = ref(false);
const error = ref('');
const notice = ref('');
const evidenceItems = ref<EvidenceItem[]>([]);
const evidenceBusy = ref(false);
const evidenceStatus = ref<'idle' | 'available' | 'unavailable'>('idle');
const evidenceError = ref('');

const conversationCount = computed(() => new Intl.NumberFormat(
  isEnglish.value ? 'en-ET' : 'am-ET',
).format(conversations.value.length));

function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  const options: Intl.DateTimeFormatOptions = {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Africa/Addis_Ababa',
  };
  const locale = isEnglish.value ? 'en-ET' : 'am-ET-u-ca-ethiopic';
  try {
    return new Intl.DateTimeFormat(locale, options).format(date);
  } catch {
    return new Intl.DateTimeFormat(isEnglish.value ? 'en-ET' : 'am-ET', options).format(date);
  }
}

function formatMessageRole(role: Message['role']): string {
  if (role === 'user') return labels.value.you;
  if (role === 'assistant') return labels.value.assistant;
  return labels.value.system;
}

async function loadConversations(): Promise<void> {
  busy.value = true;
  error.value = '';
  try {
    const result = await api.get<Page<Conversation>>('/api/ai/conversations');
    conversations.value = result.data ?? [];
    if (conversations.value.length > 0 && !activeConversation.value) {
      await openConversation(conversations.value[0].id);
    }
  } catch {
    error.value = labels.value.loadError;
  } finally {
    busy.value = false;
  }
}

async function openConversation(id: string): Promise<void> {
  busy.value = true;
  error.value = '';
  evidenceItems.value = [];
  evidenceStatus.value = 'idle';
  evidenceBusy.value = false;
  evidenceError.value = '';
  try {
    const result = await api.get<ConversationDetail>(`/api/ai/conversations/${encodeURIComponent(id)}`);
    activeConversation.value = result.conversation;
    messages.value = result.messages.data ?? [];
    notice.value = '';
    await loadEvidence();
  } catch {
    error.value = labels.value.loadError;
  } finally {
    busy.value = false;
  }
}

async function loadEvidence(): Promise<void> {
  const conversation = activeConversation.value;
  if (!conversation || evidenceBusy.value) return;

  evidenceBusy.value = true;
  evidenceError.value = '';
  evidenceItems.value = [];
  evidenceStatus.value = 'idle';

  try {
    const result = await api.get<EvidenceResponse>(
      '/api/ai/conversations/' + encodeURIComponent(conversation.id) + '/evidence?domain=people&metric=active_workforce',
    );
    if (activeConversation.value?.id !== conversation.id) return;
    evidenceItems.value = Array.isArray(result.items) ? result.items : [];
    evidenceStatus.value = result.status === 'available' && evidenceItems.value.length > 0
      ? 'available'
      : 'unavailable';
  } catch {
    if (activeConversation.value?.id === conversation.id) {
      evidenceItems.value = [];
      evidenceStatus.value = 'unavailable';
      evidenceError.value = labels.value.evidenceError;
    }
  } finally {
    if (activeConversation.value?.id === conversation.id) {
      evidenceBusy.value = false;
    }
  }
}
async function createConversation(): Promise<void> {
  busy.value = true;
  error.value = '';
  try {
    const result = await api.post<{ conversation: Conversation; execution: { status: string } }>(
      '/api/ai/conversations',
      { agent_key: selectedAgent.value },
    );
    activeConversation.value = result.conversation;
    conversations.value = [result.conversation, ...conversations.value];
    messages.value = [];
    evidenceItems.value = [];
    evidenceStatus.value = 'idle';
    evidenceError.value = '';
    evidenceBusy.value = false;
    notice.value = labels.value.storedNotice;
  } catch {
    error.value = labels.value.createError;
  } finally {
    busy.value = false;
  }
}

async function sendMessage(): Promise<void> {
  const content = draft.value.trim();
  if (!activeConversation.value || !content || busy.value || activeConversation.value.status !== 'active') return;

  busy.value = true;
  error.value = '';
  try {
    const result = await api.post<{ message: Message; execution: { status: string } }>(
      `/api/ai/conversations/${encodeURIComponent(activeConversation.value.id)}/messages`,
      { content, idempotency_key: crypto.randomUUID() },
    );
    messages.value = [...messages.value, result.message];
    draft.value = '';
    notice.value = labels.value.savedNotice;
    const updated = { ...activeConversation.value, updated_at: result.message.created_at };
    activeConversation.value = updated;
    conversations.value = conversations.value.map((item) => item.id === updated.id ? updated : item);
  } catch {
    error.value = labels.value.sendError;
  } finally {
    busy.value = false;
  }
}

async function archiveConversation(): Promise<void> {
  if (!activeConversation.value || activeConversation.value.status !== 'active' || busy.value) return;
  busy.value = true;
  error.value = '';
  try {
    await api.post(`/api/ai/conversations/${encodeURIComponent(activeConversation.value.id)}/archive`, {});
    activeConversation.value = { ...activeConversation.value, status: 'archived' };
    conversations.value = conversations.value.map((item) => item.id === activeConversation.value?.id
      ? { ...item, status: 'archived' }
      : item);
  } catch {
    error.value = labels.value.sendError;
  } finally {
    busy.value = false;
  }
}

onMounted(() => { void loadConversations(); });
</script>

<template>
  <section class="ai-workspace" :aria-label="labels.title">
    <header class="ai-workspace__header">
      <div>
        <p class="ai-workspace__eyebrow">ARNA AI · A3.5</p>
        <h1>{{ labels.title }}</h1>
        <p class="ai-workspace__subtitle">{{ labels.subtitle }}</p>
      </div>
      <span class="ai-workspace__status">{{ labels.status }}</span>
    </header>

    <div class="ai-workspace__notice" role="status">{{ labels.storedNotice }}</div>
    <p v-if="error" class="ai-workspace__error" role="alert">{{ error }}</p>
    <p v-if="notice" class="ai-workspace__notice" role="status">{{ notice }}</p>

    <div class="ai-workspace__layout">
      <aside class="ai-workspace__sidebar" :aria-label="labels.newConversation">
        <label for="ai-agent">{{ labels.selectAgent }}</label>
        <select id="ai-agent" v-model="selectedAgent" :disabled="busy">
          <option v-for="key in agentKeys" :key="key" :value="key">{{ labels.agents[key] }}</option>
        </select>
        <button type="button" class="ai-workspace__primary" :disabled="busy" @click="createConversation">
          {{ labels.newConversation }}
        </button>
        <div class="ai-workspace__history-heading">
          <h2>{{ labels.history }}</h2>
          <small>{{ labels.historyCount }} · {{ conversationCount }}</small>
        </div>
        <ul class="ai-workspace__conversation-list">
          <li v-for="item in conversations" :key="item.id">
            <button
              type="button"
              class="ai-workspace__conversation"
              :class="{ 'is-active': activeConversation?.id === item.id }"
              :disabled="busy"
              @click="openConversation(item.id)"
            >
              <span>{{ item.title || labels.agents[item.agent_key as keyof typeof labels.agents] || item.agent_key }}</span>
              <small>{{ item.status === 'active' ? labels.active : labels.archived }}</small>
              <time :datetime="item.updated_at">{{ formatDateTime(item.updated_at) }}</time>
            </button>
          </li>
        </ul>
      </aside>

      <main class="ai-workspace__main">
        <template v-if="activeConversation">
          <div class="ai-workspace__conversation-header">
            <h2>{{ labels.agents[activeConversation.agent_key as keyof typeof labels.agents] || activeConversation.agent_key }}</h2>
            <button
              v-if="activeConversation.status === 'active'"
              type="button"
              class="ai-workspace__quiet"
              :disabled="busy"
              @click="archiveConversation"
            >{{ labels.archive }}</button>
          </div>
          <div class="ai-workspace__messages" aria-live="polite">
            <p v-if="messages.length === 0" class="ai-workspace__empty">{{ labels.noMessages }}</p>
            <article v-for="message in messages" :key="message.id" class="ai-workspace__message">
              <small>
                {{ formatMessageRole(message.role) }} ·
                <time :datetime="message.created_at">{{ formatDateTime(message.created_at) }}</time>
              </small>
              <p>{{ message.content }}</p>
            </article>
          </div>
          <section class="ai-workspace__evidence" :aria-label="labels.evidenceTitle">
            <div class="ai-workspace__evidence-header">
              <h3>{{ labels.evidenceTitle }}</h3>
              <button
                type="button"
                class="ai-workspace__quiet"
                :disabled="evidenceBusy"
                @click="loadEvidence"
              >{{ evidenceBusy ? labels.loadingEvidence : labels.loadEvidence }}</button>
            </div>
            <p v-if="evidenceStatus === 'idle'">{{ labels.evidenceIdle }}</p>
            <p v-else-if="evidenceStatus === 'unavailable'">{{ evidenceError || labels.evidenceUnavailable }}</p>
            <div v-else class="ai-workspace__evidence-list">
              <p>{{ labels.evidenceAvailable }}</p>
              <article v-for="item in evidenceItems" :key="item.evidence_id" class="ai-workspace__evidence-card">
                <strong>{{ item.source.label }}</strong>
                <small>{{ labels.source }} · {{ item.source.reference }}</small>
                <p>{{ item.summary }}</p>
                <small>{{ labels.observedAt }} · <time :datetime="item.observed_at">{{ formatDateTime(item.observed_at) }}</time></small>
              </article>
            </div>
            <p class="ai-workspace__evidence-scope">{{ labels.evidenceScope }}</p>
          </section>
          <form v-if="activeConversation.status === 'active'" class="ai-workspace__composer" @submit.prevent="sendMessage">
            <textarea v-model="draft" :placeholder="labels.messagePlaceholder" rows="3" maxlength="12000" :disabled="busy" />
            <button type="submit" class="ai-workspace__primary" :disabled="busy || !draft.trim()">{{ labels.send }}</button>
          </form>
        </template>
        <div v-else class="ai-workspace__empty-state">
          <h2>{{ labels.title }}</h2>
          <p>{{ labels.noConversation }}</p>
        </div>
      </main>
    </div>
  </section>
</template>

<style scoped>
.ai-workspace { display: grid; gap: 1.25rem; color: var(--color-text, #172033); }
.ai-workspace__header { display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; flex-wrap: wrap; }
.ai-workspace__eyebrow { margin: 0 0 .4rem; color: var(--color-text-muted, #64748b); font-size: .75rem; letter-spacing: .12em; }
.ai-workspace h1 { margin: 0; font-size: clamp(1.5rem, 3vw, 2.25rem); }
.ai-workspace__subtitle { margin: .45rem 0 0; color: var(--color-text-muted, #64748b); }
.ai-workspace__status { border: 1px solid var(--color-border, #cbd5e1); border-radius: 999px; padding: .45rem .75rem; font-size: .8rem; }
.ai-workspace__notice { margin: 0; padding: .75rem 1rem; border-radius: .75rem; background: var(--color-surface-raised, #f1f5f9); }
.ai-workspace__error { margin: 0; color: var(--color-danger, #b91c1c); }
.ai-workspace__layout { display: grid; grid-template-columns: minmax(14rem, 18rem) minmax(0, 1fr); gap: 1rem; min-height: 28rem; }
.ai-workspace__sidebar, .ai-workspace__main { border: 1px solid var(--color-border, #cbd5e1); border-radius: 1rem; padding: 1rem; min-width: 0; }
.ai-workspace__sidebar { display: flex; flex-direction: column; gap: .75rem; }
.ai-workspace__sidebar label { font-weight: 600; }
.ai-workspace select, .ai-workspace textarea { width: 100%; border: 1px solid var(--color-border, #cbd5e1); border-radius: .65rem; padding: .7rem; background: var(--color-surface, #fff); color: inherit; font: inherit; }
.ai-workspace button { font: inherit; cursor: pointer; }
.ai-workspace button:disabled { cursor: not-allowed; opacity: .55; }
.ai-workspace__primary { border: 0; border-radius: .65rem; padding: .7rem 1rem; background: var(--color-primary, #1d4ed8); color: white; font-weight: 600; }
.ai-workspace__quiet { border: 1px solid var(--color-border, #cbd5e1); border-radius: .65rem; padding: .5rem .75rem; background: transparent; color: inherit; }
.ai-workspace__history-heading { display: flex; align-items: baseline; justify-content: space-between; gap: .5rem; margin-top: .5rem; }
.ai-workspace__history-heading h2 { margin: 0; font-size: .95rem; }
.ai-workspace__history-heading small, .ai-workspace__conversation time { color: var(--color-text-muted, #64748b); font-size: .75rem; }
.ai-workspace__conversation-list { list-style: none; padding: 0; margin: .25rem 0 0; display: grid; gap: .4rem; }
.ai-workspace__conversation { width: 100%; display: grid; gap: .25rem; text-align: left; padding: .7rem; border: 1px solid transparent; border-radius: .65rem; background: transparent; color: inherit; }
.ai-workspace__conversation.is-active { border-color: var(--color-border, #94a3b8); background: var(--color-surface-raised, #f1f5f9); }
.ai-workspace__conversation small { color: var(--color-text-muted, #64748b); }
.ai-workspace__main { display: flex; flex-direction: column; gap: 1rem; }
.ai-workspace__conversation-header { display: flex; align-items: center; justify-content: space-between; gap: .75rem; }
.ai-workspace__conversation-header h2 { margin: 0; font-size: 1.05rem; }
.ai-workspace__messages { flex: 1; display: flex; flex-direction: column; gap: .75rem; min-height: 12rem; }
.ai-workspace__message { max-width: min(48rem, 92%); padding: .8rem 1rem; border-radius: .8rem; background: var(--color-surface-raised, #f1f5f9); overflow-wrap: anywhere; }
.ai-workspace__message small { color: var(--color-text-muted, #64748b); }
.ai-workspace__message p { margin: .3rem 0 0; white-space: pre-wrap; }
.ai-workspace__evidence { border: 1px solid var(--color-border, #cbd5e1); border-radius: .8rem; padding: .85rem 1rem; background: var(--color-surface, #fff); }
.ai-workspace__evidence-header { display: flex; align-items: center; justify-content: space-between; gap: .75rem; margin-bottom: .5rem; }
.ai-workspace__evidence h3 { margin: 0; font-size: .9rem; }
.ai-workspace__evidence p { margin: 0; color: var(--color-text-muted, #64748b); font-size: .85rem; }
.ai-workspace__evidence-list { display: grid; gap: .65rem; }
.ai-workspace__evidence-card { display: grid; gap: .25rem; border: 1px solid var(--color-border, #cbd5e1); border-radius: .65rem; padding: .7rem; background: var(--color-surface-raised, #f8fafc); }
.ai-workspace__evidence-card small, .ai-workspace__evidence-scope { color: var(--color-text-muted, #64748b); font-size: .75rem; overflow-wrap: anywhere; }
.ai-workspace__evidence-scope { margin-top: .65rem !important; }
.ai-workspace__empty, .ai-workspace__empty-state { margin: auto; text-align: center; color: var(--color-text-muted, #64748b); }
.ai-workspace__composer { display: grid; justify-items: end; gap: .6rem; }
@media (max-width: 760px) { .ai-workspace__layout { grid-template-columns: minmax(0, 1fr); } .ai-workspace__sidebar { order: 2; } }
</style>
