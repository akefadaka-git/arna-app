<script lang="ts">
import type { IconName } from '@/components/primitives/BaseIcon';

export type LauncherGridState = 'loading' | 'error' | 'empty' | 'no-results' | 'ready';
export interface LauncherGridLabels {
  readonly loadingMessage: string;
  readonly emptyTitle: string;
  readonly emptyDescription: string;
  readonly errorMessage: string;
  readonly errorRetryLabel: string;
  readonly searchLabel: string;
  readonly searchPlaceholder: string;
  readonly categoryFilterLabel: string;
  readonly categoryAllLabel: string;
  readonly categoryLabels: Readonly<Record<string, string>>;
  readonly noResultsTitle: string;
  readonly noResultsDescription: string;
  readonly customizeLabel?: string;
  readonly pinnedLabel?: string;
  readonly preferencesHint?: string;
  readonly pinAppLabel?: string;
  readonly unpinAppLabel?: string;
}
export type { IconName };
</script>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useAuthStore } from '@/stores/auth';
import { useTenantStore } from '@/stores/tenant';
import { loadLauncherPreferences, saveLauncherPreferences } from '@/features/launcher/preferences';
import { useLauncherStore } from '@/stores/launcher';
import LauncherTile from '@/layouts/AppShell/LauncherTile';
import LoadingState from '@/components/composites/LoadingState';
import EmptyState from '@/components/composites/EmptyState';
import ErrorState from '@/components/composites/ErrorState';

interface Props {
  loading?: boolean;
  error?: unknown;
  labels: LauncherGridLabels;
  iconForSlug?: (slug: string) => IconName;
}
const props = withDefaults(defineProps<Props>(), {
  loading: false,
  error: undefined,
  iconForSlug: undefined,
});
const emit = defineEmits<{ (event: 'retry'): void }>();
const launcher = useLauncherStore();
const authStore = useAuthStore();
const tenantStore = useTenantStore();
const applications = computed(() => launcher.applications);
const pinnedSlugs = ref<string[]>([]);
const preferencesOpen = ref(false);

watch(
  () => [authStore.user?.id ?? null, tenantStore.effectiveTenantId] as const,
  ([userId, tenantId]) => {
    pinnedSlugs.value = [...loadLauncherPreferences(userId, tenantId).pinnedSlugs];
  },
  { immediate: true },
);

function isPinned(slug: string): boolean {
  return pinnedSlugs.value.includes(slug);
}

function onPreferenceChange(event: Event, slug: string): void {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) return;
  const next = target.checked
    ? [...pinnedSlugs.value.filter((item) => item !== slug), slug]
    : pinnedSlugs.value.filter((item) => item !== slug);
  pinnedSlugs.value = next;
  saveLauncherPreferences(authStore.user?.id ?? null, tenantStore.effectiveTenantId, { pinnedSlugs: next });
}
const searchQuery = ref('');
const selectedCategory = ref('all');

const categories = computed(() => [...new Set(
  applications.value
    .map((application) => application.category)
    .filter((category): category is string => typeof category === 'string' && category.trim() !== ''),
)]);
watch(categories, (available) => {
  if (selectedCategory.value !== 'all' && !available.includes(selectedCategory.value)) {
    selectedCategory.value = 'all';
  }
});

const filteredApplications = computed(() => {
  const query = searchQuery.value.trim().toLocaleLowerCase();
  return applications.value.filter((application) => {
    const categoryMatches = selectedCategory.value === 'all'
      || application.category === selectedCategory.value;
    if (!categoryMatches) return false;
    if (query === '') return true;
    return [
      application.slug,
      application.name_am,
      application.name_en,
      application.description_am,
      application.description_en,
      application.domain,
    ].some((value) => value?.toLocaleLowerCase().includes(query) ?? false);
  });
});

/* Groups preserve API display order: category order follows its first API
   occurrence and each group's applications retain their original order. */
const pinnedApplications = computed(() => pinnedSlugs.value
  .map((slug) => filteredApplications.value.find((application) => application.slug === slug))
  .filter((application): application is NonNullable<typeof application> => application !== undefined));
const unpinnedApplications = computed(() => filteredApplications.value.filter((application) => !isPinned(application.slug)));

const groupedApplications = computed(() => {
  const groups = new Map<string, typeof filteredApplications.value>();
  for (const application of unpinnedApplications.value) {
    const key = application.category?.trim() || 'platform';
    const group = groups.get(key) ?? [];
    group.push(application);
    groups.set(key, group);
  }
  return [...groups.entries()].map(([key, items]) => ({
    key,
    label: props.labels.categoryLabels[key] ?? key,
    applications: items,
  }));
});

const state = computed<LauncherGridState>(() => {
  if (props.loading) return 'loading';
  if (props.error !== undefined && props.error !== null) return 'error';
  if (applications.value.length === 0) return 'empty';
  if (filteredApplications.value.length === 0) return 'no-results';
  return 'ready';
});
function resolveIcon(slug: string): IconName | undefined {
  return props.iconForSlug?.(slug);
}
function onRetry(): void {
  emit('retry');
}
</script>

<template>
  <div class="launcher-grid" :data-state="state" data-testid="launcher-grid-root">
    <LoadingState v-if="state === 'loading'" :message="labels.loadingMessage" />
    <ErrorState
      v-else-if="state === 'error'"
      :title="labels.errorMessage"
      :action-label="labels.errorRetryLabel"
      @action="onRetry"
    />
    <EmptyState
      v-else-if="state === 'empty'"
      :title="labels.emptyTitle"
      :description="labels.emptyDescription"
    />

    <div
      v-if="applications.length > 0 && state !== 'loading' && state !== 'error'"
      class="launcher-grid__controls"
    >
      <div class="launcher-grid__search">
        <label for="launcher-grid-search">{{ labels.searchLabel }}</label>
        <input
          id="launcher-grid-search"
          v-model="searchQuery"
          type="search"
          autocomplete="off"
          :placeholder="labels.searchPlaceholder"
          data-testid="launcher-grid-search"
        />
      </div>
      <div v-if="labels.customizeLabel" class="launcher-grid__preferences">
        <button
          type="button"
          class="launcher-grid__customize"
          :aria-expanded="preferencesOpen"
          @click="preferencesOpen = !preferencesOpen"
        >{{ labels.customizeLabel }}</button>
        <div v-if="preferencesOpen" class="launcher-grid__preference-panel">
          <p v-if="labels.preferencesHint">{{ labels.preferencesHint }}</p>
          <label v-for="app in applications" :key="app.slug" class="launcher-grid__preference-item">
            <input
              type="checkbox"
              :checked="isPinned(app.slug)"
              :aria-label="isPinned(app.slug) ? labels.unpinAppLabel : labels.pinAppLabel"
              @change="onPreferenceChange($event, app.slug)"
            />
            <span>{{ app.name_am || app.name_en }}</span>
          </label>
        </div>
      </div>
      <div
        v-if="categories.length > 0"
        class="launcher-grid__categories"
        role="group"
        :aria-label="labels.categoryFilterLabel"
        data-testid="launcher-grid-categories"
      >
        <button
          type="button"
          class="launcher-grid__category"
          :data-active="selectedCategory === 'all'"
          :aria-pressed="selectedCategory === 'all'"
          data-testid="launcher-grid-category"
          @click="selectedCategory = 'all'"
        >{{ labels.categoryAllLabel }}</button>
        <button
          v-for="category in categories"
          :key="category"
          type="button"
          class="launcher-grid__category"
          :data-active="selectedCategory === category"
          :aria-pressed="selectedCategory === category"
          data-testid="launcher-grid-category"
          @click="selectedCategory = category"
        >{{ labels.categoryLabels[category] ?? category }}</button>
      </div>
    </div>

    <EmptyState
      v-if="state === 'no-results'"
      :title="labels.noResultsTitle"
      :description="labels.noResultsDescription"
    />

    <div v-if="state === 'ready'" class="launcher-grid__groups" data-testid="launcher-grid-grid">
      <section v-if="pinnedApplications.length > 0" class="launcher-grid__group" data-testid="launcher-pinned-group">
        <h2 class="launcher-grid__group-title">{{ labels.pinnedLabel }}</h2>
        <ul class="launcher-grid__list">
          <li v-for="app in pinnedApplications" :key="app.slug" class="launcher-grid__item" data-testid="launcher-grid-item">
            <LauncherTile :application="app" :icon="resolveIcon(app.slug)" />
          </li>
        </ul>
      </section>
      <section
        v-for="group in groupedApplications"
        :key="group.key"
        class="launcher-grid__group"
        :aria-labelledby="'launcher-category-' + group.key"
        data-testid="launcher-grid-group"
      >
        <h2 :id="'launcher-category-' + group.key" class="launcher-grid__group-title">
          {{ group.label }}
        </h2>
        <ul class="launcher-grid__list">
          <li
            v-for="app in group.applications"
            :key="app.slug"
            class="launcher-grid__item"
            data-testid="launcher-grid-item"
          >
            <LauncherTile :application="app" :icon="resolveIcon(app.slug)" />
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>

<style scoped>
.launcher-grid {
  display: flex;
  flex-direction: column;
  width: 100%;
  min-width: 0;
}
.launcher-grid__controls {
  display: flex;
  flex-direction: column;
  gap: var(--arna-space-3);
  margin-block-end: var(--arna-space-6);
}
.launcher-grid__search {
  display: flex;
  flex-direction: column;
  gap: var(--arna-space-2);
  width: min(100%, 36rem);
}
.launcher-grid__search label {
  color: var(--arna-color-text-secondary);
  font-size: var(--arna-font-size-body-sm);
  font-weight: var(--arna-font-weight-medium);
}
.launcher-grid__search input {
  width: 100%;
  min-width: 0;
  min-height: 48px;
  padding-inline: var(--arna-space-3);
  border: 1px solid var(--arna-color-border-subtle);
  border-radius: var(--arna-radius-md);
  background: var(--arna-color-surface-page);
  color: var(--arna-color-text-primary);
  font: inherit;
}
.launcher-grid__search input:focus-visible,
.launcher-grid__category:focus-visible {
  outline: var(--arna-focus-ring-width) solid var(--arna-focus-ring-color);
  outline-offset: var(--arna-focus-ring-offset);
}
.launcher-grid__preferences { display: flex; flex-direction: column; align-items: flex-start; gap: var(--arna-space-2); }
.launcher-grid__customize { min-height: 40px; padding-inline: var(--arna-space-3); border: 1px solid var(--arna-color-border-subtle); border-radius: var(--arna-radius-md); background: var(--arna-color-surface-page); color: var(--arna-color-text-secondary); cursor: pointer; font: inherit; font-size: var(--arna-font-size-body-sm); }
.launcher-grid__preference-panel { display: grid; grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr)); gap: var(--arna-space-2); width: 100%; padding: var(--arna-space-3); border: 1px solid var(--arna-color-border-subtle); border-radius: var(--arna-radius-md); background: var(--arna-color-surface-page); }
.launcher-grid__preference-panel p { grid-column: 1 / -1; margin: 0; color: var(--arna-color-text-secondary); font-size: var(--arna-font-size-body-sm); }
.launcher-grid__preference-item { display: flex; align-items: center; gap: var(--arna-space-2); min-height: 40px; color: var(--arna-color-text-primary); font-size: var(--arna-font-size-body-sm); }
.launcher-grid__preference-item input { width: 18px; height: 18px; accent-color: var(--arna-color-accent); }
.launcher-grid__categories {
  display: flex;
  flex-wrap: wrap;
  gap: var(--arna-space-2);
}
.launcher-grid__category {
  min-height: 44px;
  padding-inline: var(--arna-space-3);
  border: 1px solid var(--arna-color-border-subtle);
  border-radius: var(--arna-radius-full);
  background: var(--arna-color-surface-page);
  color: var(--arna-color-text-secondary);
  cursor: pointer;
  font: inherit;
  font-size: var(--arna-font-size-body-sm);
}
.launcher-grid__category:hover {
  border-color: var(--arna-color-border-strong);
  color: var(--arna-color-text-primary);
}
.launcher-grid__category[data-active='true'] {
  border-color: var(--arna-color-border-strong);
  background: var(--arna-color-surface-accent);
  color: var(--arna-color-text-primary);
  font-weight: var(--arna-font-weight-semibold);
}
.launcher-grid__groups {
  display: flex;
  flex-direction: column;
  gap: var(--arna-space-7);
  width: 100%;
  min-width: 0;
}
.launcher-grid__group {
  min-width: 0;
}
.launcher-grid__group-title {
  margin: 0 0 var(--arna-space-3);
  color: var(--arna-color-text-primary);
  font-size: var(--arna-font-size-heading-6);
  font-weight: var(--arna-font-weight-semibold);
  line-height: var(--arna-line-height-heading-6);
  overflow-wrap: anywhere;
}
.launcher-grid__list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 248px), 1fr));
  gap: var(--arna-space-4);
  list-style: none;
  margin: 0;
  padding: 0;
  width: 100%;
}
.launcher-grid__item {
  display: flex;
  min-width: 0;
}
.launcher-grid__item > :deep(.launcher-tile) {
  flex: 1 1 auto;
}
@media (max-width: 360px) {
  .launcher-grid__list { grid-template-columns: minmax(0, 1fr); }
}
@media (prefers-reduced-motion: reduce) {
  .launcher-grid__category { scroll-behavior: auto; }
}
</style>
