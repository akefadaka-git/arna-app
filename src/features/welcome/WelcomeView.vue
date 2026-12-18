<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useLocaleStore } from '@/stores/locale';
import { useTenantStore } from '@/stores/tenant';
import { useAuthStore } from '@/stores/auth';
import { fetchWelcomeSnapshot, type WelcomeSnapshot, type LocalizedWelcomeText } from './api';
import { clearWelcomeSnapshotCache, loadWelcomeSnapshotCache, saveWelcomeSnapshotCache } from './cache';

const router = useRouter();
const localeStore = useLocaleStore();
const tenantStore = useTenantStore();
const authStore = useAuthStore();
const snapshot = ref<WelcomeSnapshot | null>(null);
const loading = ref(true);
const failed = ref(false);
const stale = ref(false);
const online = ref(typeof navigator === 'undefined' ? true : navigator.onLine);
const locale = computed(() => localeStore.locale);

const labels = computed(() => locale.value === 'am'
  ? {
      eyebrow: 'ዓርና · የግል መረጃ ማዕከል',
      title: 'እንኳን ወደ ዓርና በደህና መጡ',
      subtitle: 'የድርጅት መረጃዎችዎን፣ ማሳወቂያዎችዎን እና የሚጠቀሙባቸውን መተግበሪያዎች ከዚህ ይመልከቱ።',
      openLauncher: 'መተግበሪያዎችን ክፈት',
      openUpdate: 'ዝርዝሩን ክፈት',
      allUpdates: 'ሁሉንም ዝመናዎች ይመልከቱ',
      acknowledged: 'ተቀብለው አረጋግጠዋል',
      updates: 'የመረጃ ዝመናዎች',
      notifications: 'ማሳወቂያዎች',
      unread: 'ያልተነበቡ',
      emptyUpdates: 'አዲስ የታተመ መረጃ የለም።',
      emptyNotifications: 'አዲስ ማሳወቂያ የለም።',
      loading: 'መረጃዎችን በማምጣት ላይ…',
      offline: 'ከመስመር ውጭ ነዎት። የመጨረሻው የተመሳሰለ መረጃ ከተገኘ ከዚህ ይታያል።',
      stale: 'የሚታየው መረጃ የመጨረሻ ማመሳሰል ነው፤ አዲስ አይደለም።',
      error: 'የWelcome መረጃዎችን ማምጣት አልተቻለም።',
      retry: 'እንደገና ሞክር',
      lastSync: 'የመጨረሻ ማመሳሰል',
    }
  : {
      eyebrow: 'ARNA · PERSONAL INFORMATION CENTER',
      title: 'Welcome to Maale Arna',
      subtitle: 'Your organization updates, notifications and available applications in one place.',
      openLauncher: 'Open applications',
      openUpdate: 'Open details',
      allUpdates: 'View all updates',
      acknowledged: 'Acknowledged',
      updates: 'Information updates',
      notifications: 'Notifications',
      unread: 'unread',
      emptyUpdates: 'There are no newly published updates.',
      emptyNotifications: 'You have no new notifications.',
      loading: 'Loading your information…',
      offline: 'You are offline. The last synchronized information is shown when available.',
      stale: 'This is the last synchronized snapshot and may be out of date.',
      error: 'Could not load your Welcome information.',
      retry: 'Retry',
      lastSync: 'Last synchronized',
    });

function localized(value: LocalizedWelcomeText | string | null | undefined): string {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return value[locale.value] ?? value.am ?? value.en ?? '';
}

function openUpdate(routeName: string): void {
  // Never navigate to a server-supplied URL. Only the fixed announcements
  // route is accepted, and the current application build must own it.
  if (routeName === 'announcements' && router.hasRoute('announcements')) {
    void router.push({ name: 'announcements' });
  }
}

function formatDate(value: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat(locale.value === 'am' ? 'am-ET' : 'en-ET', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function cacheIdentity(): { userId: string; tenantId: string } | null {
  const userId = authStore.user?.id;
  const tenantId = tenantStore.effectiveTenantId;
  if (userId === undefined || userId === null || tenantId === undefined || tenantId === null) return null;
  return { userId: String(userId), tenantId: String(tenantId) };
}

async function load(): Promise<void> {
  const identity = cacheIdentity();
  if (!online.value) {
    if (identity) snapshot.value = await loadWelcomeSnapshotCache(identity.userId, identity.tenantId);
    stale.value = snapshot.value !== null;
    loading.value = false;
    return;
  }

  loading.value = snapshot.value === null;
  failed.value = false;
  try {
    const fresh = await fetchWelcomeSnapshot();
    const current = cacheIdentity();
    if (!current || fresh.user.id !== current.userId || fresh.tenant.id !== current.tenantId) {
      throw new Error('The Welcome response no longer matches the active account and tenant.');
    }
    snapshot.value = fresh;
    stale.value = false;
    await saveWelcomeSnapshotCache(current.userId, current.tenantId, fresh).catch(() => undefined);
  } catch {
    failed.value = true;
    if (snapshot.value === null && identity) {
      snapshot.value = await loadWelcomeSnapshotCache(identity.userId, identity.tenantId);
    }
    stale.value = snapshot.value !== null;
  } finally {
    loading.value = false;
  }
}

function updateOnlineState(): void {
  online.value = navigator.onLine;
  void load();
}

watch(
  [() => authStore.user?.id, () => tenantStore.effectiveTenantId],
  async ([nextUser, nextTenant], [previousUser, previousTenant]) => {
    if (String(nextUser ?? '') === String(previousUser ?? '') && String(nextTenant ?? '') === String(previousTenant ?? '')) return;
    if (previousUser !== undefined && previousUser !== null && previousTenant !== undefined && previousTenant !== null) {
      await clearWelcomeSnapshotCache(String(previousUser), String(previousTenant)).catch(() => undefined);
    }
    snapshot.value = null;
    stale.value = false;
    failed.value = false;
    loading.value = true;
    void load();
  },
);

onMounted(() => {
  void load();
  window.addEventListener('online', updateOnlineState);
  window.addEventListener('offline', updateOnlineState);
});

onUnmounted(() => {
  window.removeEventListener('online', updateOnlineState);
  window.removeEventListener('offline', updateOnlineState);
});
</script>

<template>
  <main class="welcome-page">
    <section class="welcome-hero">
      <div class="welcome-hero__copy">
        <p class="welcome-eyebrow">{{ labels.eyebrow }}</p>
        <h1>{{ labels.title }}</h1>
        <p class="welcome-subtitle">{{ labels.subtitle }}</p>
        <p v-if="snapshot" class="welcome-greeting">
          {{ snapshot.user.display_name }}
        </p>
        <button class="welcome-primary" type="button" @click="router.push('/launcher')">
          {{ labels.openLauncher }}
          <span aria-hidden="true">→</span>
        </button>
      </div>
      <div class="welcome-mark" aria-hidden="true">ዓ</div>
    </section>

    <p v-if="!online" class="welcome-status" role="status">{{ labels.offline }}</p>
    <p v-else-if="stale" class="welcome-status" role="status">{{ labels.stale }}</p>

    <section v-if="loading" class="welcome-state" aria-live="polite">{{ labels.loading }}</section>
    <section v-else-if="failed && !snapshot" class="welcome-state" role="alert">
      <p>{{ labels.error }}</p>
      <button class="welcome-secondary" type="button" @click="load">{{ labels.retry }}</button>
    </section>

    <div v-if="snapshot" class="welcome-grid">
      <section class="welcome-panel">
        <div class="welcome-panel__heading">
          <h2>{{ labels.updates }}</h2>
          <button class="welcome-secondary" type="button" @click="openUpdate('announcements')">{{ labels.allUpdates }}</button>
        </div>
        <p v-if="snapshot.updates.length === 0" class="welcome-empty">{{ labels.emptyUpdates }}</p>
        <article v-for="item in snapshot.updates" :key="item.id" class="welcome-item">
          <div class="welcome-item__meta">
            <span>{{ item.priority }}</span>
            <time v-if="item.published_at" :datetime="item.published_at">{{ formatDate(item.published_at) }}</time>
          </div>
          <h3>{{ localized(item.title) }}</h3>
          <p class="welcome-update__content" :lang="item.content_locale">{{ item.content }}</p>
          <p v-if="item.reference" class="welcome-reference">{{ item.reference }}</p>
          <p v-if="item.acknowledged_at" class="welcome-update__acknowledged">{{ labels.acknowledged }}</p>
          <button class="welcome-secondary" type="button" @click="openUpdate(item.action.route_name)">{{ labels.openUpdate }}</button>
        </article>
      </section>

      <section class="welcome-panel">
        <div class="welcome-panel__heading">
          <h2>{{ labels.notifications }}</h2>
          <span class="welcome-count">{{ snapshot.notifications.unread_count }} {{ labels.unread }}</span>
        </div>
        <p v-if="snapshot.notifications.items.length === 0" class="welcome-empty">{{ labels.emptyNotifications }}</p>
        <article v-for="item in snapshot.notifications.items" :key="item.id" class="welcome-item">
          <div class="welcome-item__meta">
            <span>{{ item.category }}</span>
            <time :datetime="item.created_at">{{ formatDate(item.created_at) }}</time>
          </div>
          <h3>{{ localized(item.title) }}</h3>
          <p v-if="item.body">{{ localized(item.body) }}</p>
          <button v-if="item.action && item.action.route_name === 'announcements'" class="welcome-secondary" type="button" @click="openUpdate(item.action.route_name)">{{ labels.openUpdate }}</button>
        </article>
      </section>
    </div>

    <footer v-if="snapshot" class="welcome-footer">
      {{ labels.lastSync }}: {{ formatDate(snapshot.synced_at) }}
    </footer>
  </main>
</template>

<style scoped>
.welcome-page { display: grid; gap: 1.25rem; padding: clamp(1rem, 2.5vw, 2rem); color: var(--color-text, #1c2733); }
.welcome-hero { display: flex; align-items: center; justify-content: space-between; gap: 1.5rem; padding: clamp(1.5rem, 4vw, 3rem); border: 1px solid var(--color-border, #dfe5eb); border-radius: 1.5rem; background: var(--color-surface, #fff); }
.welcome-hero__copy { max-width: 48rem; }
.welcome-eyebrow { margin: 0 0 .65rem; color: var(--color-primary, #8a6b32); font-size: .75rem; font-weight: 700; letter-spacing: .12em; }
.welcome-hero h1 { margin: 0; font-size: clamp(1.8rem, 4vw, 3rem); line-height: 1.15; }
.welcome-subtitle { max-width: 42rem; color: var(--color-muted, #687684); line-height: 1.7; }
.welcome-greeting { font-weight: 700; }
.welcome-mark { display: grid; place-items: center; width: clamp(4.5rem, 10vw, 8rem); aspect-ratio: 1; border-radius: 1.75rem; background: var(--color-primary-soft, #f3eee3); color: var(--color-primary, #8a6b32); font-size: clamp(2.5rem, 6vw, 5rem); font-weight: 800; }
.welcome-primary, .welcome-secondary { display: inline-flex; align-items: center; gap: .75rem; min-height: 2.8rem; padding: .7rem 1.15rem; border: 0; border-radius: .8rem; font: inherit; font-weight: 700; cursor: pointer; }
.welcome-primary { background: var(--color-primary, #8a6b32); color: white; }
.welcome-secondary { background: var(--color-surface, #fff); border: 1px solid var(--color-border, #dfe5eb); color: inherit; }
.welcome-status { margin: 0; padding: .8rem 1rem; border: 1px solid var(--color-border, #dfe5eb); border-radius: .75rem; background: var(--color-surface, #fff); }
.welcome-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.25rem; }
.welcome-panel { min-width: 0; padding: 1.25rem; border: 1px solid var(--color-border, #dfe5eb); border-radius: 1.2rem; background: var(--color-surface, #fff); }
.welcome-panel__heading { display: flex; align-items: center; justify-content: space-between; gap: .75rem; }
.welcome-panel h2 { margin: 0; font-size: 1.1rem; }
.welcome-count { color: var(--color-muted, #687684); font-size: .8rem; }
.welcome-empty { color: var(--color-muted, #687684); }
.welcome-item { padding: .9rem 0; border-top: 1px solid var(--color-border, #e5e9ed); }
.welcome-item:first-of-type { margin-top: .75rem; }
.welcome-item h3 { margin: .35rem 0; font-size: 1rem; }
.welcome-item p { margin: .35rem 0 0; color: var(--color-muted, #687684); line-height: 1.5; }
.welcome-item__meta { display: flex; justify-content: space-between; gap: .75rem; color: var(--color-muted, #687684); font-size: .75rem; }
.welcome-reference { font-size: .8rem; }
.welcome-footer { color: var(--color-muted, #687684); font-size: .75rem; text-align: end; }
.welcome-state { padding: 2rem; border: 1px solid var(--color-border, #dfe5eb); border-radius: 1rem; background: var(--color-surface, #fff); }
@media (max-width: 760px) { .welcome-grid { grid-template-columns: 1fr; } .welcome-mark { display: none; } .welcome-hero { align-items: flex-start; } }
</style>
