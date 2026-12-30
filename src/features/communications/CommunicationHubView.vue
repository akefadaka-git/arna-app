<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useLocaleStore } from '@/stores/locale';
import { fetchNotifications, markAllNotificationsRead, markNotificationRead } from '@/features/notifications/api';
import type { ArnaNotification } from '@/stores/notifications';

const router = useRouter();
const locale = useLocaleStore();
const am = computed(() => locale.locale === 'am');
const t = (amText: string, enText: string) => am.value ? amText : enText;
const notifications = ref<readonly ArnaNotification[]>([]);
const unreadCount = ref(0);
const loading = ref(false);
const error = ref('');
const success = ref('');

async function load(): Promise<void> {
  loading.value = true; error.value = '';
  try {
    const inbox = await fetchNotifications(1, 20, locale.locale);
    notifications.value = inbox.items;
    unreadCount.value = inbox.unreadCount;
  } catch {
    error.value = t('ማሳወቂያዎችን ማምጣት አልተቻለም። የፈቃድዎንና የቴናንት አባልነትዎን ያረጋግጡ።', 'Could not load notifications. Check your access and tenant membership.');
  } finally { loading.value = false; }
}
async function markRead(item: ArnaNotification): Promise<void> {
  if (item.is_read) return;
  error.value = '';
  try {
    const unread = await markNotificationRead(item.id);
    notifications.value = notifications.value.map(entry => entry.id === item.id ? { ...entry, is_read: true } : entry);
    unreadCount.value = unread;
  } catch { error.value = t('ማሳወቂያውን እንደተነበበ ማድረግ አልተቻለም።', 'Could not mark this notification as read.'); }
}
async function markAllRead(): Promise<void> {
  if (unreadCount.value === 0) return;
  error.value = '';
  try {
    const result = await markAllNotificationsRead();
    notifications.value = notifications.value.map(entry => ({ ...entry, is_read: true }));
    unreadCount.value = result.unread_count;
    success.value = t('ሁሉም ማሳወቂያዎች እንደተነበቡ ተመልክተዋል።', 'All notifications marked as read.');
  } catch { error.value = t('ማሳወቂያዎችን ማዘመን አልተቻለም።', 'Could not update notifications.'); }
}
onMounted(() => { void load(); });
</script>

<template>
  <main class="hub" aria-labelledby="communications-title">
    <header class="hero">
      <div><p class="eyebrow">ARNA · WORKSPACE</p><h1 id="communications-title">{{ t('የግንኙነት ማዕከል', 'Communications') }}</h1><p>{{ t('የግል ማሳወቂያዎችን ይመልከቱና የይፋ ማስታወቂያ ሂደትን ይክፈቱ።', 'Review personal notifications and open the official announcements workflow.') }}</p></div>
      <div class="count"><strong>{{ unreadCount }}</strong><span>{{ t('ያልተነበቡ', 'Unread') }}</span></div>
    </header>
    <p v-if="error" class="notice error" role="alert">{{ error }}</p>
    <p v-if="success" class="notice success" role="status">{{ success }}</p>
    <nav class="tiles" :aria-label="t('የግንኙነት ሞጁሎች', 'Communication modules')">
      <button class="tile primary" type="button" @click="router.push({ name: 'announcements' })"><span class="tile-icon">◈</span><strong>{{ t('ይፋዊ ማስታወቂያዎች', 'Official announcements') }}</strong></button>
      <button class="tile" type="button" @click="load" :disabled="loading"><span class="tile-icon">↻</span><strong>{{ t('አድስ', 'Refresh') }}</strong></button>
    </nav>
    <section class="inbox" aria-labelledby="inbox-title">
      <div class="section-head"><div><h2 id="inbox-title">{{ t('የማሳወቂያ ሳጥን', 'Notification inbox') }}</h2><p>{{ t('የግል ማሳወቂያዎች', 'Personal notifications') }} · {{ unreadCount }} {{ t('ያልተነበቡ', 'unread') }}</p></div><button type="button" @click="markAllRead" :disabled="unreadCount === 0 || loading">{{ t('ሁሉንም አንብብ', 'Mark all read') }}</button></div>
      <p v-if="loading && notifications.length === 0" class="empty" role="status">{{ t('በመጫን ላይ…', 'Loading…') }}</p>
      <p v-else-if="notifications.length === 0" class="empty">{{ t('ምንም ማሳወቂያ የለም።', 'Your inbox is clear.') }}</p>
      <article v-for="item in notifications" :key="item.id" class="notification" :class="{ unread: !item.is_read }">
        <span class="dot" :class="{ visible: !item.is_read }" aria-hidden="true"></span>
        <div class="notification-copy"><strong>{{ item.title }}</strong><p>{{ item.body }}</p><small>{{ item.category }} · {{ item.created_at }}</small></div>
        <button v-if="!item.is_read" type="button" @click="markRead(item)">{{ t('አንብብ', 'Mark read') }}</button>
      </article>
    </section>
  </main>
</template>

<style scoped>
.hub{max-width:1120px;margin:0 auto;padding:clamp(16px,3vw,36px);color:var(--arna-color-text-primary)}
.hero,.section-head{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap}.hero{margin-bottom:22px}
.eyebrow{font-size:11px;letter-spacing:.14em;font-weight:700;color:var(--arna-color-text-brand)}
h1{font-size:clamp(25px,4vw,34px);margin:8px 0}h2{font-size:18px;margin:0}
.hero p:not(.eyebrow),.section-head p{color:var(--arna-color-text-secondary);margin:4px 0}
.count{min-width:100px;padding:12px;border:1px solid var(--arna-color-border-default);border-radius:12px;text-align:center;display:grid}.count strong{font-size:25px}
.count span,.notification small{font-size:11px;color:var(--arna-color-text-secondary)}
button{font:inherit;border:1px solid var(--arna-color-border-default);border-radius:8px;padding:9px 12px;background:var(--arna-color-surface-subtle);color:var(--arna-color-text-primary);cursor:pointer}
button:disabled{opacity:.55;cursor:not-allowed}.primary{background:var(--arna-color-action-primary);border-color:var(--arna-color-action-primary);color:var(--arna-color-text-on-action)}
.tiles{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:16px}.tile{display:flex;align-items:center;gap:10px}.tile-icon{font-size:20px}
.inbox{border:1px solid var(--arna-color-border-default);border-radius:14px;padding:16px;background:var(--arna-color-surface-raised)}
.section-head{padding-bottom:12px;border-bottom:1px solid var(--arna-color-border-subtle)}
.notification{display:flex;gap:10px;align-items:flex-start;padding:12px 5px;border-top:1px solid var(--arna-color-border-subtle)}.notification.unread{background:var(--arna-color-surface-subtle)}
.dot{width:8px;height:8px;margin-top:7px;border-radius:50%;background:transparent;flex:none}.dot.visible{background:var(--arna-color-text-brand)}
.notification-copy{min-width:0;flex:1}.notification-copy p{white-space:pre-wrap;margin:5px 0;color:var(--arna-color-text-secondary)}
.notice{padding:12px 15px;border:1px solid var(--arna-color-border-default);border-radius:9px;margin:12px 0}.error{border-inline-start:3px solid var(--arna-color-text-danger)}.success{border-inline-start:3px solid var(--arna-color-text-success)}
.empty{padding:32px;text-align:center;color:var(--arna-color-text-secondary)}
@media(max-width:620px){.notification{flex-wrap:wrap}.notification-copy{flex-basis:calc(100% - 24px)}.notification button{margin-inline-start:18px}}
</style>
