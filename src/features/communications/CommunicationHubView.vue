<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  createConversation, getConversation, listConversations, listNotifications,
  markAllNotificationsRead, markConversationRead, markNotificationRead,
  sendConversationMessage, leaveConversation, addConversationParticipants,
  type CommunicationNotification, type ConversationDetail, type ConversationSummary,
} from './api';

const router = useRouter();
const notifications = ref<readonly CommunicationNotification[]>([]);
const conversations = ref<readonly ConversationSummary[]>([]);
const canCreateConversation = ref(false);
const active = ref<ConversationDetail | null>(null);
const activeId = ref('');
const unreadCount = ref(0);
const loading = ref(false);
const sending = ref(false);
const error = ref('');
const success = ref('');
const composerOpen = ref(false);
const kind = ref<'direct' | 'group'>('group');
const title = ref('');
const participantIds = ref('');
const message = ref('');
const addParticipantsOpen = ref(false);
const additionalIds = ref('');

const activeTitle = computed(() => {
  if (!active.value) return '';
  if (active.value.conversation.title) return active.value.conversation.title;
  return active.value.participants.map((person) => person.first_name_am || person.first_name_en || String(person.id)).join(', ');
});

function localized(value: string | { am?: string; en?: string } | null): string {
  if (value === null) return '';
  if (typeof value === 'string') {
    try { const parsed = JSON.parse(value) as { am?: string; en?: string }; return parsed.am || parsed.en || value; }
    catch { return value; }
  }
  return value.am || value.en || '';
}

function parseIds(value: string): number[] | null {
  const parts = value.split(',').map((part) => part.trim()).filter(Boolean);
  const ids = parts.map(Number);
  if (ids.length === 0 || ids.some((id) => !Number.isSafeInteger(id) || id < 1) || new Set(ids).size !== ids.length) return null;
  return ids;
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const [inbox, chatList] = await Promise.all([listNotifications(), listConversations()]);
    notifications.value = inbox.items;
    unreadCount.value = inbox.unread_count;
    conversations.value = chatList.items;
    canCreateConversation.value = chatList.can_create_conversation;
    if (!canCreateConversation.value) composerOpen.value = false;
    if (activeId.value && conversations.value.some((item) => item.id === activeId.value)) {
      await openConversation(activeId.value, false);
    } else if (activeId.value) {
      activeId.value = '';
      active.value = null;
    }
  } catch {
    error.value = 'የግንኙነት መረጃዎችን ማምጣት አልተቻለም። ፈቃድዎን እና የቴናንት አባልነትዎን ያረጋግጡ።';
  } finally {
    loading.value = false;
  }
}

async function openConversation(id: string, markRead = true): Promise<void> {
  error.value = '';
  try {
    activeId.value = id;
    active.value = await getConversation(id);
    if (markRead) {
      await markConversationRead(id);
      conversations.value = conversations.value.map((item) => item.id === id ? { ...item, unread_count: 0 } : item);
    }
  } catch {
    error.value = 'ውይይቱን ማምጣት አልተቻለም።';
  }
}

async function createChat(): Promise<void> {
  error.value = '';
  success.value = '';
  const ids = parseIds(participantIds.value);
  if (!ids) { error.value = 'እባክዎ ትክክለኛ የተጠቃሚ መለያ ቁጥሮችን በኮማ ይለዩ።'; return; }
  try {
    const result = await createConversation({ kind: kind.value, title: title.value.trim() || undefined, participant_ids: ids });
    composerOpen.value = false;
    participantIds.value = '';
    title.value = '';
    success.value = 'ውይይቱ ተፈጥሯል።';
    await load();
    await openConversation(result.id);
  } catch {
    error.value = 'ውይይቱን መፍጠር አልተቻለም። ሁሉም ተሳታፊዎች በዚህ ቴናንት ውስጥ ንቁ አባላት መሆን አለባቸው።';
  }
}

async function send(): Promise<void> {
  if (!activeId.value || !message.value.trim()) return;
  sending.value = true;
  error.value = '';
  try {
    await sendConversationMessage(activeId.value, message.value.trim());
    message.value = '';
    await openConversation(activeId.value, false);
    await load();
  } catch {
    error.value = 'መልዕክቱን መላክ አልተቻለም።';
  } finally {
    sending.value = false;
  }
}

async function addParticipants(): Promise<void> {
  if (!activeId.value) return;
  const ids = parseIds(additionalIds.value);
  if (!ids) { error.value = 'እባክዎ ትክክለኛ የተጠቃሚ መለያ ቁጥሮችን ያስገቡ።'; return; }
  try {
    await addConversationParticipants(activeId.value, ids);
    addParticipantsOpen.value = false;
    additionalIds.value = '';
    await openConversation(activeId.value, false);
    success.value = 'ተሳታፊዎች ተጨምረዋል።';
  } catch {
    error.value = 'ተሳታፊዎችን ማከል አልተቻለም። ይህን ውይይት የፈጠረው ተጠቃሚ ብቻ ሊያስተዳድር ይችላል።';
  }
}

async function leaveChat(): Promise<void> {
  if (!activeId.value || !window.confirm('Leave this conversation?')) return;
  try {
    await leaveConversation(activeId.value);
    activeId.value = '';
    active.value = null;
    await load();
  } catch { error.value = 'ከውይይቱ መውጣት አልተቻለም።'; }
}

async function markRead(item: CommunicationNotification): Promise<void> {
  if (item.is_read) return;
  try { await markNotificationRead(item.id); await load(); }
  catch { error.value = 'ማሳወቂያውን እንደተነበበ ማድረግ አልተቻለም።'; }
}

async function markAllRead(): Promise<void> {
  try { await markAllNotificationsRead(); await load(); }
  catch { error.value = 'ማሳወቂያዎችን ማዘመን አልተቻለም።'; }
}

onMounted(() => { void load(); });
</script>

<template>
  <main class="hub">
    <header class="hero">
      <div><p class="eyebrow">ARNA PLATFORM SERVICE</p><h1>የግንኙነት ማዕከል <span>Communication Hub</span></h1><p>የውስጥ ውይይቶች፣ የቡድን መልዕክቶች እና ይፋዊ ማሳወቂያዎች።</p></div>
      <div class="count"><strong>{{ unreadCount }}</strong><span>Unread notifications</span></div>
    </header>
    <p v-if="error" class="notice error" role="alert">{{ error }}</p>
    <p v-if="success" class="notice success" role="status">{{ success }}</p>
    <nav class="tiles" aria-label="Communication modules">
      <button class="tile" type="button" @click="router.push({ name: 'announcements' })"><span class="tile-icon">◈</span><strong>ማስታወቂያዎች · Announcements</strong><small>Official notices and approval workflow</small></button>
      <button class="tile" type="button" @click="load" :disabled="loading"><span class="tile-icon">↻</span><strong>Refresh · አድስ</strong><small>Refresh conversations and notifications</small></button>
    </nav>

    <section class="messaging">
      <aside class="conversation-list">
        <div class="section-head"><div><h2>ውይይቶች</h2><p>Conversations</p></div><button v-if="canCreateConversation" class="primary" type="button" @click="composerOpen = !composerOpen">＋ New</button></div>
        <form v-if="composerOpen" class="new-chat" @submit.prevent="createChat">
          <label>Conversation type<select v-model="kind"><option value="group">Group</option><option value="direct">Direct</option></select></label>
          <label v-if="kind === 'group'">Group name<input v-model="title" maxlength="180" placeholder="Optional group name" /></label>
          <label>Participant user IDs<input v-model="participantIds" required placeholder="e.g. 12, 18" /><small>Use active user IDs from this tenant. Your account is included automatically.</small></label>
          <button class="primary" type="submit">Create conversation</button>
        </form>
        <p v-if="loading && conversations.length === 0" class="empty">Loading…</p>
        <p v-else-if="conversations.length === 0" class="empty">ገና ውይይት የለም · No conversations yet.</p>
        <button v-for="chat in conversations" :key="chat.id" class="conversation-item" :class="{ selected: activeId === chat.id }" type="button" @click="openConversation(chat.id)">
          <span class="avatar">{{ chat.kind === 'group' ? 'G' : 'D' }}</span>
          <span class="chat-copy"><strong>{{ chat.title || chat.participants.map((p) => p.first_name_am || p.first_name_en || p.id).join(', ') }}</strong><small>{{ chat.last_message?.body || (chat.kind === 'group' ? 'Group conversation' : 'Direct conversation') }}</small></span>
          <span v-if="chat.unread_count" class="unread">{{ chat.unread_count }}</span>
        </button>
      </aside>

      <section class="thread" aria-label="Conversation messages">
        <template v-if="active">
          <header class="thread-head"><div><h2>{{ activeTitle }}</h2><p>{{ active.participants.length }} participants · {{ active.conversation.kind }}</p></div>
            <div class="thread-actions"><button v-if="active.can_manage_participants" type="button" @click="addParticipantsOpen = !addParticipantsOpen">Add people</button><button type="button" @click="leaveChat">Leave</button></div>
          </header>
          <form v-if="addParticipantsOpen" class="add-people" @submit.prevent="addParticipants"><input v-model="additionalIds" placeholder="User IDs, comma separated" required /><button class="primary" type="submit">Add</button></form>
          <div class="messages" aria-live="polite">
            <p v-if="active.messages.length === 0" class="empty">ውይይቱን ይጀምሩ · Start the conversation.</p>
            <article v-for="item in active.messages" :key="item.id" class="message">
              <strong>{{ item.first_name_am || item.first_name_en || ('User ' + item.sender_id) }}</strong><p>{{ item.body }}</p><small>{{ new Date(item.created_at).toLocaleString() }}</small>
            </article>
          </div>
          <form v-if="active.can_send_messages" class="send-box" @submit.prevent="send"><textarea v-model="message" rows="2" maxlength="10000" placeholder="Write a message…" required /><button class="primary" type="submit" :disabled="sending || !message.trim()">{{ sending ? 'Sending…' : 'Send' }}</button></form>
          <p v-else class="empty">You have read-only access to this conversation.</p>
        </template>
        <div v-else class="thread-placeholder"><span>✉</span><h2>Choose a conversation</h2><p>Select a thread or start a new direct or group conversation.</p></div>
      </section>
    </section>

    <section class="inbox">
      <div class="section-head"><div><h2>የማሳወቂያ ሳጥን</h2><p>Personal notifications · {{ unreadCount }} unread</p></div><button type="button" @click="markAllRead" :disabled="unreadCount === 0">Mark all read</button></div>
      <p v-if="notifications.length === 0" class="empty">ምንም አዲስ ማሳወቂያ የለም · Your inbox is clear.</p>
      <article v-for="item in notifications" :key="item.id" class="notification" :class="{ unread: !item.is_read }">
        <span class="dot" :class="{ visible: !item.is_read }"></span>
        <div class="notification-copy"><strong>{{ localized(item.title) }}</strong><p>{{ localized(item.body) }}</p><small>{{ item.category }} · {{ new Date(item.created_at).toLocaleString() }}</small></div>
        <button v-if="!item.is_read" type="button" @click="markRead(item)">Mark read</button>
      </article>
    </section>
  </main>
</template>

<style scoped>
.hub{max-width:1280px;margin:0 auto;padding:clamp(16px,3vw,36px);color:var(--arna-text,#24243a)}.hero,.section-head,.thread-head{display:flex;justify-content:space-between;align-items:center;gap:16px}.hero{margin-bottom:22px}.eyebrow{font-size:11px;letter-spacing:.14em;font-weight:700;color:var(--arna-primary,#244a78)}h1{font-size:clamp(25px,4vw,34px);margin:8px 0}h1 span{font-size:.58em;font-weight:500;color:var(--arna-muted,#777)}.hero p:not(.eyebrow),.section-head p,.thread-head p{color:var(--arna-muted,#777);margin:4px 0}.count{min-width:100px;padding:12px;border:1px solid var(--arna-border,#ddd);border-radius:12px;text-align:center;display:grid}.count strong{font-size:25px}.count span,.conversation-item small,.new-chat small,.message small,.notification small{font-size:11px;color:var(--arna-muted,#777)}button,input,textarea,select{font:inherit}button{border:1px solid var(--arna-border,#ddd);border-radius:8px;padding:8px 11px;background:transparent;color:inherit;cursor:pointer}button:disabled{opacity:.55;cursor:not-allowed}.primary{background:var(--arna-primary,#244a78);border-color:var(--arna-primary,#244a78);color:white}.tiles{display:flex;gap:12px;margin-bottom:14px}.tile{display:flex;align-items:center;gap:10px;padding:10px 14px}.tile-icon{font-size:20px;color:var(--arna-primary,#244a78)}.messaging{display:grid;grid-template-columns:minmax(260px,340px) minmax(0,1fr);min-height:520px;border:1px solid var(--arna-border,#ddd);border-radius:14px;overflow:hidden;background:var(--arna-surface,#fff)}.conversation-list{border-right:1px solid var(--arna-border,#ddd);min-width:0}.section-head{padding:15px;border-bottom:1px solid var(--arna-border,#eee)}h2{font-size:18px;margin:0}.new-chat{padding:14px;display:grid;gap:10px;border-bottom:1px solid var(--arna-border,#eee)}label{display:grid;gap:5px;font-size:12px;font-weight:600}input,textarea,select{width:100%;box-sizing:border-box;padding:10px;border:1px solid var(--arna-border,#ddd);border-radius:8px;background:var(--arna-canvas,#fff);color:inherit}.conversation-item{display:flex;align-items:center;gap:10px;width:100%;text-align:left;border:0;border-bottom:1px solid var(--arna-border,#eee);border-radius:0;padding:12px}.conversation-item.selected{background:color-mix(in srgb,var(--arna-primary,#244a78) 9%,transparent)}.avatar{width:36px;height:36px;display:grid;place-items:center;border-radius:50%;background:var(--arna-canvas,#eee);color:var(--arna-primary,#244a78);font-weight:700;flex:none}.chat-copy{display:grid;min-width:0;flex:1}.chat-copy strong,.chat-copy small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.unread{border-radius:20px;background:var(--arna-primary,#244a78);color:#fff;padding:2px 7px;font-size:11px}.thread{display:flex;flex-direction:column;min-width:0}.thread-head{padding:15px;border-bottom:1px solid var(--arna-border,#eee)}.thread-actions{display:flex;gap:6px}.messages{padding:16px;display:flex;flex-direction:column;gap:10px;flex:1;overflow:auto;max-height:480px}.message{max-width:85%;align-self:flex-start;padding:10px 12px;border-radius:10px;background:var(--arna-canvas,#f5f5f8)}.message p{white-space:pre-wrap;margin:5px 0}.message small{display:block}.send-box{display:flex;gap:10px;padding:12px;border-top:1px solid var(--arna-border,#eee);align-items:flex-end}.send-box textarea{resize:vertical;flex:1}.add-people{display:flex;gap:8px;padding:10px;border-bottom:1px solid var(--arna-border,#eee)}.thread-placeholder{margin:auto;text-align:center;padding:30px;color:var(--arna-muted,#777)}.thread-placeholder span{font-size:36px}.inbox{margin-top:16px;border:1px solid var(--arna-border,#ddd);border-radius:14px;padding:16px;background:var(--arna-surface,#fff)}.notification{display:flex;gap:10px;align-items:flex-start;padding:12px 5px;border-top:1px solid var(--arna-border,#eee)}.notification.unread{background:color-mix(in srgb,var(--arna-primary,#244a78) 4%,transparent)}.dot{width:8px;height:8px;border-radius:50%;margin-top:7px;flex:none}.dot.visible{background:var(--arna-primary,#244a78)}.notification-copy{flex:1;min-width:0}.notification-copy p{margin:5px 0;color:var(--arna-muted,#666);font-size:13px;white-space:pre-wrap}.empty{text-align:center;padding:22px;color:var(--arna-muted,#777)}.notice{padding:10px 13px;border-radius:8px;margin:10px 0}.error{background:#fff0ef;color:#9d302b}.success{background:#edf7ef;color:#24653a}
@media(max-width:760px){.messaging{grid-template-columns:1fr}.conversation-list{border-right:0;border-bottom:1px solid var(--arna-border,#ddd);max-height:300px;overflow:auto}.thread{min-height:440px}.hero{align-items:flex-start}.tiles{flex-wrap:wrap}.thread-head{align-items:flex-start;flex-direction:column}.send-box{align-items:stretch;flex-direction:column}.message{max-width:95%}}
</style>
