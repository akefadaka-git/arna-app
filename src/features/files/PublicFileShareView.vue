<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';
import { accessPublicShare, downloadPublicShare } from '@/features/files/api';

const route = useRoute();
const token = computed(() => String(route.params.token ?? ''));
const scope = computed<'view' | 'download'>(() => route.params.scope === 'download' ? 'download' : 'view');
const password = ref('');
const busy = ref(false);
const error = ref('');
const metadata = ref<Awaited<ReturnType<typeof accessPublicShare>> | null>(null);
const downloaded = ref(false);

async function openShare(): Promise<void> {
  if (!token.value || busy.value) return;
  busy.value = true;
  error.value = '';
  metadata.value = null;
  downloaded.value = false;
  try {
    if (scope.value === 'download') {
      const blob = await downloadPublicShare(token.value, password.value || undefined);
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = 'shared-file';
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(objectUrl);
      downloaded.value = true;
    } else {
      metadata.value = await accessPublicShare(token.value, password.value || undefined);
    }
    password.value = '';
  } catch {
    error.value = 'This share is unavailable, expired, revoked, or the password is incorrect.';
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <main class="public-file-share" aria-labelledby="public-file-share-title">
    <section class="public-file-share__card">
      <h1 id="public-file-share-title">Shared file</h1>
      <p v-if="scope === 'download'">Enter the share password, if one was set, to download this file.</p>
      <p v-else>Enter the share password, if one was set, to view file details.</p>
      <form @submit.prevent="openShare">
        <label for="public-file-share-password">Password (if required)</label>
        <input
          id="public-file-share-password"
          v-model="password"
          type="password"
          autocomplete="current-password"
          maxlength="200"
          :disabled="busy"
        />
        <button type="submit" :disabled="busy || !token">
          {{ busy ? 'Please wait…' : scope === 'download' ? 'Download file' : 'Open shared file' }}
        </button>
      </form>
      <p v-if="error" role="alert">{{ error }}</p>
      <p v-if="downloaded" role="status">The download has started.</p>
      <dl v-if="metadata">
        <dt>File name</dt><dd>{{ metadata.name }}</dd>
        <dt>Type</dt><dd>{{ metadata.mime_type }}</dd>
        <dt>Size</dt><dd>{{ metadata.size }} bytes</dd>
        <dt>Shared on</dt><dd>{{ metadata.created_at ?? '—' }}</dd>
      </dl>
    </section>
  </main>
</template>

<style scoped>
.public-file-share { min-height: 100vh; display: grid; place-items: center; padding: 1.5rem; background: var(--surface-page, #f5f3ee); }
.public-file-share__card { width: min(100%, 34rem); padding: 2rem; border: 1px solid var(--border-subtle, #d8dce2); border-radius: 1rem; background: var(--surface-card, #fff); }
.public-file-share__card form { display: grid; gap: .75rem; margin-block: 1.5rem; }
.public-file-share__card input, .public-file-share__card button { min-height: 2.75rem; padding: .65rem .8rem; }
.public-file-share__card button { cursor: pointer; }
.public-file-share__card dl { display: grid; grid-template-columns: max-content 1fr; gap: .5rem 1rem; overflow-wrap: anywhere; }
.public-file-share__card dt { font-weight: 600; }
.public-file-share__card dd { margin: 0; }
</style>
