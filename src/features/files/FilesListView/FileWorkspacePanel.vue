<script setup lang="ts">
import { onMounted, ref } from 'vue';
import type { FileResource, FileShareRecord } from '@/features/files/api';
import { useAuthStore } from '@/stores/auth';
import {
  listFolders, createFolder, moveFolder, deleteFolder, moveFileToFolder, listTags, createTag,
  listFavorites, toggleFavorite, createFileShare, assignFileTags, listFileShares, revokeFileShare, setFolderPermission,
} from '@/features/files/service';

const props = defineProps<{ files: readonly FileResource[] }>();
const authStore = useAuthStore();
const can = (permission: string) => authStore.permissions.includes(permission);
const folders = ref<readonly { id: number; name: string; parent_id: number | null }[]>([]);
const tags = ref<readonly { id: number; name: string; color?: string | null }[]>([]);
const favorites = ref<readonly FileResource[]>([]);
const shares = ref<readonly FileShareRecord[]>([]);
const selectedTagIds = ref<number[]>([]);
const folderName = ref('');
const tagName = ref('');
const selectedFileId = ref<number | null>(null);
const selectedFolderId = ref<number | null>(null);
const folderActionId = ref<number | null>(null);
const folderMoveParentId = ref<number | null>(null);
const folderAccessUserId = ref<number | null>(null);
const folderAccessPermission = ref<'file.view' | 'file.download' | 'file.update' | 'file.delete' | 'file.share'>('file.view');
const shareScope = ref<'view' | 'download'>('view');
const shareExpiry = ref(new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 16));
const sharePassword = ref('');
const shareUrl = ref('');
const busy = ref(false);
const error = ref('');

async function refresh(): Promise<void> {
  const [folderRows, tagRows, favoriteRows] = await Promise.all([
    can('file.folder.view') ? listFolders() : Promise.resolve([]),
    can('file.tag.view') ? listTags() : Promise.resolve([]),
    can('file.favorite') ? listFavorites() : Promise.resolve([]),
  ]);
  folders.value = folderRows;
  tags.value = tagRows;
  favorites.value = favoriteRows;
}
onMounted(() => { void refresh().catch(() => { error.value = 'የወርክስፔስ መረጃ መጫን አልተቻለም።'; }); });

async function addFolder(): Promise<void> {
  if (!folderName.value.trim()) return;
  busy.value = true; error.value = '';
  try { await createFolder(folderName.value.trim(), selectedFolderId.value); folderName.value = ''; await refresh(); }
  catch { error.value = 'አቃፊውን መፍጠር አልተቻለም።'; }
  finally { busy.value = false; }
}

async function moveSelectedFolder(): Promise<void> {
  if (folderActionId.value === null) return;
  busy.value = true; error.value = '';
  try {
    await moveFolder(folderActionId.value, folderMoveParentId.value);
    await refresh();
  } catch { error.value = 'አቃፊውን ማንቀሳቀስ አልተቻለም።'; }
  finally { busy.value = false; }
}
async function removeSelectedFolder(): Promise<void> {
  if (folderActionId.value === null) return;
  if (!window.confirm('ይህን ባዶ አቃፊ መሰረዝ ይፈልጋሉ?')) return;
  busy.value = true; error.value = '';
  try {
    const deletedFolderId = folderActionId.value;
    await deleteFolder(deletedFolderId);
    if (selectedFolderId.value === deletedFolderId) selectedFolderId.value = null;
    if (folderMoveParentId.value === deletedFolderId) folderMoveParentId.value = null;
    folderActionId.value = null;
    await refresh();
  } catch { error.value = 'አቃፊው ባዶ ካልሆነ ወይም መሰረዝ ካልተፈቀደ ሊሰረዝ አይችልም።'; }
  finally { busy.value = false; }
}

async function updateFolderAccess(enabled: boolean): Promise<void> {
  if (selectedFolderId.value === null || folderAccessUserId.value === null) return;
  busy.value = true; error.value = '';
  try { await setFolderPermission(selectedFolderId.value, { user_id: folderAccessUserId.value, permission_slug: folderAccessPermission.value, enabled }); }
  catch { error.value = 'የአቃፊ ፈቃድ ማዘመን አልተቻለም።'; }
  finally { busy.value = false; }
}
async function addTag(): Promise<void> {
  if (!tagName.value.trim()) return;
  busy.value = true; error.value = '';
  try { await createTag(tagName.value.trim()); tagName.value = ''; await refresh(); }
  catch { error.value = 'መለያውን መፍጠር አልተቻለም።'; }
  finally { busy.value = false; }
}
async function applyTags(): Promise<void> {
  if (selectedFileId.value === null) return;
  busy.value = true; error.value = '';
  try { await assignFileTags(selectedFileId.value, selectedTagIds.value); }
  catch { error.value = 'የፋይል መለያዎችን ማዘመን አልተቻለም።'; }
  finally { busy.value = false; }
}
async function loadShares(): Promise<void> {
  if (selectedFileId.value === null) return;
  try { shares.value = await listFileShares(selectedFileId.value); }
  catch { error.value = 'የማጋራት ዝርዝር መጫን አልተቻለም።'; }
}
async function revokeShare(shareId: number): Promise<void> {
  busy.value = true; error.value = '';
  try { await revokeFileShare(shareId); await loadShares(); }
  catch { error.value = 'ማጋራቱን መሻር አልተቻለም።'; }
  finally { busy.value = false; }
}
async function moveSelectedFile(): Promise<void> {
  if (selectedFileId.value === null) return;
  busy.value = true; error.value = '';
  try { await moveFileToFolder(selectedFileId.value, selectedFolderId.value); }
  catch { error.value = 'ፋይሉን ማንቀሳቀስ አልተቻለም።'; }
  finally { busy.value = false; }
}
async function favorite(fileId: number): Promise<void> {
  busy.value = true; error.value = '';
  try { await toggleFavorite(fileId); favorites.value = await listFavorites(); }
  catch { error.value = 'ተወዳጆችን ማዘመን አልተቻለም።'; }
  finally { busy.value = false; }
}
async function createShare(): Promise<void> {
  if (selectedFileId.value === null) return;
  busy.value = true; error.value = ''; shareUrl.value = '';
  try {
    const share = await createFileShare(selectedFileId.value, {
      scope: shareScope.value,
      expires_at: new Date(shareExpiry.value).toISOString(),
      ...(sharePassword.value ? { password: sharePassword.value } : {}),
    });
    const sharePath = `/file-share/${encodeURIComponent(share.token)}/${shareScope.value}`;
    // Share recipients land on the public App route, which submits optional
    // passwords via POST to the correct view or download API endpoint.
    shareUrl.value = new URL(sharePath, window.location.origin).toString();
    sharePassword.value = '';
    await loadShares();
  } catch { error.value = 'የደህንነት ማጋራት ማዘጋጀት አልተቻለም።'; }
  finally { busy.value = false; }
}
async function copyShareLink(): Promise<void> {
  if (shareUrl.value) await navigator.clipboard.writeText(shareUrl.value);
}
</script>

<template>
  <section class="file-workspace-panel" aria-label="የፋይል ወርክስፔስ መሳሪያዎች">
    <div class="file-workspace-panel__grid">
      <section v-if="can('file.folder.view')">
        <h2>አቃፊዎች</h2>
        <form v-if="can('file.folder.manage')" @submit.prevent="addFolder">
          <input v-model="folderName" maxlength="160" aria-label="የአቃፊ ስም" placeholder="የአቃፊ ስም" />
          <button type="submit" :disabled="busy || !folderName.trim()">አቃፊ ፍጠር</button>
        </form>
        <ul><li v-for="folder in folders" :key="folder.id">{{ folder.parent_id ? '↳ ' : '' }}{{ folder.name }}</li></ul>
        <div v-if="can('file.folder.manage')" class="file-workspace-panel__folder-actions">
          <h3>አቃፊ አንቀሳቅስ ወይም ሰርዝ</h3>
          <select v-model.number="folderActionId" aria-label="የሚንቀሳቀስ ወይም የሚሰረዝ አቃፊ">
            <option :value="null">አቃፊ ይምረጡ</option>
            <option v-for="folder in folders" :key="folder.id" :value="folder.id">{{ folder.name }}</option>
          </select>
          <select v-model="folderMoveParentId" aria-label="አዲስ የወላጅ አቃፊ">
            <option :value="null">ዋና አቃፊ</option>
            <option v-for="folder in folders.filter(item => item.id !== folderActionId)" :key="folder.id" :value="folder.id">{{ folder.name }}</option>
          </select>
          <button type="button" :disabled="busy || folderActionId === null || folderActionId === folderMoveParentId" @click="moveSelectedFolder">አቃፊ አንቀሳቅስ</button>
          <button type="button" class="file-workspace-panel__danger" :disabled="busy || folderActionId === null" @click="removeSelectedFolder">አቃፊ ሰርዝ</button>
        </div>
        <div v-if="can('file.folder.manage')">
          <select v-model="selectedFolderId" aria-label="የአቃፊ ፈቃድ የሚተገበርበት አቃፊ">
            <option :value="null">አቃፊ ይምረጡ</option>
            <option v-for="folder in folders" :key="folder.id" :value="folder.id">{{ folder.name }}</option>
          </select>
          <input v-model.number="folderAccessUserId" type="number" min="1" aria-label="የተጠቃሚ መለያ" placeholder="የተጠቃሚ መለያ" />
          <select v-model="folderAccessPermission" aria-label="የአቃፊ ፈቃድ">
            <option value="file.view">ማየት</option>
            <option value="file.download">ማውረድ</option>
            <option value="file.update">ማዘመን</option>
            <option value="file.delete">መሰረዝ</option>
            <option value="file.force_delete">በቋሚነት መሰረዝ</option>
            <option value="file.restore">መልሶ ማግኘት</option>
            <option value="file.share">ማጋራት</option>
          </select>
          <button type="button" :disabled="busy || selectedFolderId === null || !folderAccessUserId" @click="updateFolderAccess(true)">ፈቃድ ስጥ</button>
          <button type="button" :disabled="busy || selectedFolderId === null || !folderAccessUserId" @click="updateFolderAccess(false)">ፈቃድ አንሳ</button>
        </div>
      </section>
      <section v-if="can('file.tag.view')">
        <h2>መለያዎች</h2>
        <form v-if="can('file.tag.manage')" @submit.prevent="addTag">
          <input v-model="tagName" maxlength="80" aria-label="የመለያ ስም" placeholder="የመለያ ስም" />
          <button type="submit" :disabled="busy || !tagName.trim()">መለያ ፍጠር</button>
        </form>
        <ul><li v-for="tag in tags" :key="tag.id">{{ tag.name }}</li></ul>
        <select v-model="selectedTagIds" multiple aria-label="የፋይል መለያዎች">
          <option v-for="tag in tags" :key="tag.id" :value="tag.id">{{ tag.name }}</option>
        </select>
        <button v-if="can('file.tag.assign')" type="button" :disabled="busy || selectedFileId === null" @click="applyTags">መለያዎችን መድብ</button>
      </section>
      <section v-if="can('file.update') && can('file.folder.view')">
        <h2>የፋይል አደረጃጀት</h2>
        <select v-model.number="selectedFileId" aria-label="ፋይል ይምረጡ">
          <option :value="null">ፋይል ይምረጡ</option>
          <option v-for="file in props.files" :key="file.id" :value="file.id">{{ file.original_name }}</option>
        </select>
        <select v-model="selectedFolderId" aria-label="መድረሻ አቃፊ">
          <option :value="null">ዋና አቃፊ</option>
          <option v-for="folder in folders" :key="folder.id" :value="folder.id">{{ folder.name }}</option>
        </select>
        <button type="button" :disabled="busy || selectedFileId === null" @click="moveSelectedFile">ፋይል አንቀሳቅስ</button>
      </section>
      <section v-if="can('file.share')">
        <h2>ደህንነቱ የተጠበቀ ማጋራት</h2>
        <select v-model.number="selectedFileId" aria-label="የሚጋራ ፋይል">
          <option :value="null">ፋይል ይምረጡ</option>
          <option v-for="file in props.files" :key="file.id" :value="file.id">{{ file.original_name }}</option>
        </select>
        <select v-model="shareScope" aria-label="የማጋራት ወሰን">
          <option value="view">ማየት ብቻ</option>
          <option value="download">ማየትና ማውረድ</option>
        </select>
        <input v-model="shareExpiry" type="datetime-local" aria-label="የማጋራት ማብቂያ" />
        <input v-model="sharePassword" type="password" minlength="10" maxlength="200" aria-label="አማራጭ የይለፍ ቃል" placeholder="አማራጭ የይለፍ ቃል (10+)" />
        <button type="button" :disabled="busy || selectedFileId === null" @click="createShare">የማጋራት ቶከን ፍጠር</button>
        <button type="button" :disabled="selectedFileId === null" @click="loadShares">ማጋራቶችን አሳይ</button>
        <ul><li v-for="share in shares" :key="share.id">
          {{ share.scope }} · {{ share.expires_at }} · {{ share.revoked_at ? 'ተሽሯል' : 'ንቁ' }}
          <button v-if="!share.revoked_at" type="button" :disabled="busy" @click="revokeShare(share.id)">ሻር</button>
        </li></ul>
        <div v-if="shareUrl" role="status">
          <p>የማጋራት አገናኝ፦ <a :href="shareUrl" target="_blank" rel="noopener noreferrer">{{ shareUrl }}</a></p>
          <button type="button" @click="copyShareLink">የማጋራት አገናኙን ቅዳ</button>
        </div>
      </section>
    </div>
    <section v-if="can('file.favorite')" class="file-workspace-panel__favorites">
      <h2>ተወዳጅ ፋይሎች</h2>
      <ul><li v-for="file in favorites" :key="file.id">{{ file.original_name }}</li></ul>
      <h3>ፋይሎችን ወደ ተወዳጆች ያክሉ</h3>
      <button v-for="file in props.files" :key="file.id" type="button" :disabled="busy" @click="favorite(file.id)">☆ {{ file.original_name }}</button>
    </section>
    <p v-if="error" role="alert">{{ error }}</p>
  </section>
</template>

<style scoped>
.file-workspace-panel { margin-block: 1rem; padding: 1rem; border: 1px solid var(--border-subtle, #d8dce2); border-radius: var(--radius-lg, 12px); }
.file-workspace-panel__grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 230px), 1fr)); gap: 1rem; }
.file-workspace-panel section { min-width: 0; }
.file-workspace-panel form, .file-workspace-panel section { display: grid; gap: .5rem; align-content: start; }
.file-workspace-panel input, .file-workspace-panel select { width: 100%; min-height: 2.5rem; padding: .5rem; }
.file-workspace-panel button { min-height: 2.5rem; padding: .5rem .75rem; }
.file-workspace-panel__folder-actions { display: grid; gap: .5rem; }
.file-workspace-panel__danger { border-color: var(--border-danger, #b42318); color: var(--text-danger, #b42318); }
.file-workspace-panel ul { margin: 0; padding-inline-start: 1.25rem; }
.file-workspace-panel__favorites { margin-top: 1rem; }
@media (max-width: 640px) { .file-workspace-panel { padding: .75rem; } }
</style>
