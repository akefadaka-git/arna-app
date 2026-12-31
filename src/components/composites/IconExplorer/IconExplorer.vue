<template>
  <section class="icon-explorer" :aria-label="title" :aria-busy="loading" data-testid="icon-explorer">
    <header class="icon-explorer__header">
      <h2>{{ title }}</h2>
      <p class="icon-explorer__summary" aria-live="polite">
        {{ filteredIcons.length.toLocaleString() }} / {{ totalIcons.toLocaleString() }}
      </p>
    </header>

    <div class="icon-explorer__controls">
      <label class="icon-explorer__search">
        <span>{{ searchLabel }}</span>
        <input
          v-model="query"
          type="search"
          :placeholder="searchPlaceholder"
          autocomplete="off"
          data-testid="icon-explorer-search"
        />
      </label>
      <label class="icon-explorer__family">
        <span>{{ familyLabel }}</span>
        <select v-model="selectedFamily" data-testid="icon-explorer-family">
          <option value="all">{{ allFamiliesLabel }}</option>
          <option value="fluent">Fluent UI</option>
          <option value="tabler">Tabler</option>
        </select>
      </label>
    </div>

    <p v-if="loading" class="icon-explorer__status" role="status">{{ loadingLabel }}</p>
    <p v-else-if="error" class="icon-explorer__status" role="alert">{{ errorLabel }}</p>
    <p v-else-if="filteredIcons.length === 0" class="icon-explorer__status" data-testid="icon-explorer-empty">
      {{ emptyLabel }}
    </p>

    <div v-else class="icon-explorer__grid" data-testid="icon-explorer-grid">
      <button
        v-for="entry in visibleIcons"
        :key="entry.name"
        type="button"
        class="icon-explorer__item"
        :class="{ 'icon-explorer__item--selected': modelValue === entry.value }"
        :aria-label="entry.value"
        :aria-pressed="modelValue === entry.value"
        :title="entry.value"
        data-testid="icon-explorer-item"
        @click="selectIcon(entry.value)"
      >
        <ArnaIcon :name="entry.value" size="24px" />
        <span>{{ entry.name }}</span>
      </button>
    </div>

    <div class="icon-explorer__licensing" aria-label="Icon license and attribution">
      <p v-for="item in ICON_FAMILY_METADATA" :key="item.family">
        {{ item.label }} · {{ item.license }} · {{ item.attribution }} ·
        <a :href="item.licenseUrl" target="_blank" rel="noopener noreferrer">License</a>
      </p>
    </div>

    <footer v-if="visibleIcons.length < filteredIcons.length" class="icon-explorer__footer">
      <button type="button" class="icon-explorer__more" @click="showMore">
        {{ loadMoreLabel }} ({{ (filteredIcons.length - visibleIcons.length).toLocaleString() }})
      </button>
    </footer>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import ArnaIcon from '@/components/primitives/ArnaIcon';
import { ICON_FAMILY_METADATA, listIconNames, loadIconFamily, type IconFamily } from '@/icons/icon-catalogue';

interface IconEntry {
  name: string;
  family: IconFamily;
  value: string;
}

interface Props {
  modelValue?: string;
  title?: string;
  searchLabel?: string;
  searchPlaceholder?: string;
  familyLabel?: string;
  allFamiliesLabel?: string;
  loadingLabel?: string;
  errorLabel?: string;
  emptyLabel?: string;
  loadMoreLabel?: string;
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: undefined,
  title: 'የአዶ ማሰሻ',
  searchLabel: 'ፈልግ',
  searchPlaceholder: 'የአዶ ስም ያስገቡ…',
  familyLabel: 'የአዶ ቤተሰብ',
  allFamiliesLabel: 'ሁሉም',
  loadingLabel: 'አዶዎች በመጫን ላይ…',
  errorLabel: 'የአዶ ዝርዝር መጫን አልተቻለም።',
  emptyLabel: 'የተፈለገው አዶ አልተገኘም።',
  loadMoreLabel: 'ተጨማሪ አሳይ',
});

const emit = defineEmits<{
  (event: 'update:modelValue', value: string): void;
  (event: 'select', value: string): void;
}>();

const query = ref('');
const selectedFamily = ref<'all' | IconFamily>('all');
const loading = ref(true);
const error = ref(false);
const visibleLimit = ref(96);
const entries = ref<IconEntry[]>([]);

const totalIcons = computed(() => ICON_FAMILY_METADATA.reduce((total, item) => total + item.iconCount + item.aliasCount, 0));
const filteredIcons = computed(() => {
  const needle = query.value.trim().toLocaleLowerCase();
  return entries.value.filter((entry) => {
    if (selectedFamily.value !== 'all' && entry.family !== selectedFamily.value) return false;
    if (!needle) return true;
    return entry.name.toLocaleLowerCase().includes(needle)
      || entry.value.toLocaleLowerCase().includes(needle);
  });
});
const visibleIcons = computed(() => filteredIcons.value.slice(0, visibleLimit.value));

watch([query, selectedFamily], () => { visibleLimit.value = 96; });

onMounted(async () => {
  try {
    const sets = await Promise.all(ICON_FAMILY_METADATA.map((item) => loadIconFamily(item.family)));
    entries.value = sets.flatMap((set) => listIconNames(set).map((name) => ({
      name,
      family: set.prefix,
      value: set.prefix + ':' + name,
    })));
    loading.value = false;
  } catch {
    error.value = true;
    loading.value = false;
  }
});

function selectIcon(value: string): void {
  emit('update:modelValue', value);
  emit('select', value);
}

function showMore(): void {
  visibleLimit.value += 96;
}
</script>

<style scoped>
.icon-explorer {
  display: grid;
  gap: var(--arna-space-4, 16px);
  min-width: 0;
  color: var(--arna-color-text-primary, currentColor);
}
.icon-explorer__header,
.icon-explorer__controls {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: var(--arna-space-3, 12px);
  flex-wrap: wrap;
}
.icon-explorer__header h2 {
  margin: 0;
  font-size: var(--arna-font-size-lg, 1.125rem);
}
.icon-explorer__summary,
.icon-explorer__status {
  margin: 0;
  color: var(--arna-color-text-secondary, currentColor);
}
.icon-explorer__controls label {
  display: grid;
  gap: var(--arna-space-1, 4px);
  min-width: min(100%, 220px);
  flex: 1;
}
.icon-explorer__controls label span {
  font-size: var(--arna-font-size-sm, 0.875rem);
}
.icon-explorer input,
.icon-explorer select,
.icon-explorer__more {
  min-height: 40px;
  border: 1px solid var(--arna-color-border-default, currentColor);
  border-radius: var(--arna-radius-md, 8px);
  padding: 0 var(--arna-space-3, 12px);
  background: var(--arna-color-surface, transparent);
  color: inherit;
  font: inherit;
}
.icon-explorer__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(104px, 1fr));
  gap: var(--arna-space-2, 8px);
}
.icon-explorer__item {
  display: grid;
  place-items: center;
  gap: var(--arna-space-2, 8px);
  min-width: 0;
  min-height: 88px;
  padding: var(--arna-space-2, 8px);
  border: 1px solid var(--arna-color-border-subtle, currentColor);
  border-radius: var(--arna-radius-md, 8px);
  background: var(--arna-color-surface, transparent);
  color: inherit;
  cursor: pointer;
}
.icon-explorer__item span {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--arna-font-size-xs, 0.75rem);
}
.icon-explorer__item:hover,
.icon-explorer__item--selected {
  border-color: var(--arna-color-border-focus, currentColor);
  background: var(--arna-color-surface-raised, transparent);
}
.icon-explorer__item:focus-visible,
.icon-explorer__more:focus-visible,
.icon-explorer input:focus-visible,
.icon-explorer select:focus-visible {
  outline: 2px solid var(--arna-color-border-focus, currentColor);
  outline-offset: 2px;
}
.icon-explorer__licensing {
  color: var(--arna-color-text-secondary, currentColor);
  font-size: var(--arna-font-size-xs, 0.75rem);
}
.icon-explorer__licensing p { margin: 0; }
.icon-explorer__licensing a { color: inherit; text-decoration: underline; }
.icon-explorer__footer {
  display: flex;
  justify-content: center;
}
.icon-explorer__more {
  cursor: pointer;
}
@media (prefers-reduced-motion: reduce) {
  .icon-explorer__item {
    scroll-behavior: auto;
  }
}
</style>
