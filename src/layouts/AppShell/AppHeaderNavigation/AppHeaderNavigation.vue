<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import type { RouteLocationRaw } from 'vue-router';
import BaseButton from '@/components/primitives/BaseButton';
import BaseIcon from '@/components/primitives/BaseIcon';
import { useLocaleStore } from '@/stores/locale';
import { useAppTranslations } from '@/core/localization/useTranslations';
import { resolveNavigationLabel } from '@/core/localization/navigation';
import type { LauncherApplication } from '@/stores/launcher';
import { resolvePlatformApplicationDestination } from '@/features/launcher/platform-destination';

interface SearchNavItem {
  readonly id: string;
  readonly label: string;
  readonly to?: RouteLocationRaw;
  readonly visibleChildren?: ReadonlyArray<SearchNavItem>;
  readonly children?: ReadonlyArray<SearchNavItem>;
}

interface SearchResult {
  readonly id: string;
  readonly label: string;
  readonly kind: 'page' | 'application';
  readonly to?: RouteLocationRaw;
  readonly href?: string;
  readonly description?: string;
  readonly keywords: string;
}

interface Props {
  items: ReadonlyArray<SearchNavItem>;
  applications?: ReadonlyArray<LauncherApplication>;
  applicationCatalogueState?: 'loading' | 'error' | 'ready';
  mode?: 'all' | 'search' | 'breadcrumbs';
}
const props = withDefaults(defineProps<Props>(), {
  applications: () => [],
  applicationCatalogueState: 'loading',
  mode: 'all',
});
const route = useRoute();
const router = useRouter();
const localeStore = useLocaleStore();

const { t } = useAppTranslations();

function displayLabel(item: SearchNavItem): string {
  return resolveNavigationLabel(item.id, item.label, localeStore.locale, t);
}

const labels = computed(() => ({
  breadcrumb: t('shell.breadcrumb'),
  triggerText: t('shell.search'),
  title: t('shell.search.title'),
  description: t('shell.search.description'),
  close: t('shell.search.close'),
  input: t('shell.search.input'),
  placeholder: t('shell.search.placeholder'),
  empty: t('shell.search.empty'),
  hint: t('shell.search.hint'),
  applications: t('shell.search.applications'),
  pages: t('shell.search.pages'),
  loadingApplications: t('shell.search.loadingApplications'),
  unavailableApplications: t('shell.search.unavailableApplications'),
}));
const navigationRoot = ref<HTMLElement | null>(null);
const dialog = ref<HTMLDialogElement | null>(null);
const isSearchOpen = ref(false);
const query = ref('');
const activeResultIndex = ref(-1);

const searchItems = computed(() => props.items.flatMap((item) =>
  item.to ? [item] : [...(item.visibleChildren ?? item.children ?? [])],
));

function applicationLabel(application: LauncherApplication): string {
  const primary = localeStore.locale === 'am' ? application.name_am : application.name_en;
  const fallback = localeStore.locale === 'am' ? application.name_en : application.name_am;
  return primary.trim() || fallback.trim() || application.slug;
}

const results = computed<readonly SearchResult[]>(() => {
  const pages: SearchResult[] = searchItems.value
    .filter((item) => Boolean(item.to))
    .map((item) => ({
      id: `page:${item.id}`,
      label: displayLabel(item),
      kind: 'page',
      to: item.to,
      keywords: `${item.id} ${item.label}`,
    }));
  const applications: SearchResult[] = props.applications
    .filter((application) => application.is_active && application.is_frontend_ready)
    .flatMap((application) => {
      const href = resolvePlatformApplicationDestination(application.domain);
      if (!href) return [];
      const primary = applicationLabel(application);
      const description = localeStore.locale === 'am'
        ? (application.description_am || application.description_en)
        : (application.description_en || application.description_am);
      return [{
        id: `application:${application.slug}`,
        label: primary,
        kind: 'application' as const,
        href,
        description,
        keywords: `${application.slug} ${application.name_am} ${application.name_en} ${application.description_am} ${application.description_en}`,
      }];
    });
  const all = [...pages, ...applications];
  const term = query.value.trim().toLocaleLowerCase();
  return term
    ? all.filter((item) => `${item.label} ${item.keywords}`.toLocaleLowerCase().includes(term))
    : all;
});

watch(results, () => {
  activeResultIndex.value = -1;
});

function onSearchKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    event.preventDefault();
    closeSearch();
    return;
  }
  if (!results.value.length) return;

  if (event.key === 'ArrowDown') {
    event.preventDefault();
    activeResultIndex.value = activeResultIndex.value < results.value.length - 1
      ? activeResultIndex.value + 1
      : 0;
  } else if (event.key === 'ArrowUp') {
    event.preventDefault();
    activeResultIndex.value = activeResultIndex.value > 0
      ? activeResultIndex.value - 1
      : results.value.length - 1;
  } else if (event.key === 'Enter' && activeResultIndex.value >= 0) {
    event.preventDefault();
    const selected = results.value[activeResultIndex.value];
    if (selected) navigate(selected);
  }
}

function targetPath(item: SearchNavItem): string {
  if (typeof item.to === 'string') return item.to;
  if (item.to && typeof item.to === 'object' && 'path' in item.to && typeof item.to.path === 'string') return item.to.path;
  if (item.to) return router.resolve(item.to).path;
  return '';
}

const navigationBreadcrumbs = computed(() => {
  const matches: Array<{ depth: number; chain: Array<{ label: string; path: string }> }> = [];
  const visit = (items: ReadonlyArray<SearchNavItem>, parents: Array<{ label: string; path: string }>) => {
    for (const item of items) {
      const path = targetPath(item);
      const chain = path ? [...parents, { label: displayLabel(item), path }] : parents;
      const normalized = path === '/' ? '' : path.replace(/\/$/, '');
      if (path && (route.path === normalized || route.path.startsWith(normalized + '/'))) {
        matches.push({ depth: normalized.length, chain });
      }
      const children = item.visibleChildren ?? item.children ?? [];
      if (children.length) visit(children, chain);
    }
  };
  visit(props.items, []);
  return matches.sort((a, b) => b.depth - a.depth)[0]?.chain ?? [];
});

const breadcrumbs = computed(() => {
  const fromNavigation = navigationBreadcrumbs.value;
  const fromMeta = route.matched
    .map((record) => {
      const meta = record.meta as Record<string, unknown>;
      const localized = localeStore.locale === 'am'
        ? (meta.breadcrumbAm ?? meta.titleAm ?? meta.breadcrumb ?? meta.title)
        : (meta.breadcrumbEn ?? meta.titleEn ?? meta.breadcrumb ?? meta.title);
      if (typeof localized !== 'string') return null;
      const containsEthiopic = /[\u1200-\u137F]/.test(localized);
      if ((localeStore.locale === 'am' && !containsEthiopic) || (localeStore.locale === 'en' && containsEthiopic)) return null;
      return { label: localized, path: record.path };
    })
    .filter((item): item is { label: string; path: string } => item !== null);

  if (fromNavigation.length) {
    const lastNavigationPath = fromNavigation[fromNavigation.length - 1]?.path;
    const currentPage = fromMeta[fromMeta.length - 1];
    return currentPage && currentPage.path !== lastNavigationPath
      ? [...fromNavigation, currentPage]
      : fromNavigation;
  }
  if (fromMeta.length) return fromMeta;

  const segments = route.path.split('/').filter(Boolean);
  if (!segments.length) {
    return [{ label: localeStore.locale === 'am' ? 'ዋና ገጽ' : 'Home', path: '/' }];
  }
  return segments.map((segment, index) => ({
    label: resolveNavigationLabel(segment, segment, localeStore.locale, t),
    path: '/' + segments.slice(0, index + 1).join('/'),
  }));
});

function openSearch(): void {
  if (!dialog.value || dialog.value.open) return;
  query.value = '';
  activeResultIndex.value = -1;
  dialog.value.showModal();
  isSearchOpen.value = dialog.value.open;
}

function onGlobalKeydown(event: KeyboardEvent): void {
  const target = event.target;
  const isEditableTarget = target instanceof HTMLElement && (
    target.isContentEditable
    || target.closest('[contenteditable="true"], input, textarea, select') !== null
  );
  if (event.isComposing || isEditableTarget) return;

  if ((event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    openSearch();
  }
}

onMounted(() => window.addEventListener('keydown', onGlobalKeydown));
onBeforeUnmount(() => window.removeEventListener('keydown', onGlobalKeydown));

function restoreSearchFocus(): void {
  navigationRoot.value?.querySelector<HTMLButtonElement>('[data-testid="app-header-search-trigger"]')?.focus();
}

function closeSearch(): void {
  if (!dialog.value?.open) return;
  dialog.value.close();
  isSearchOpen.value = false;
}

function onSearchDialogClose(): void {
  // Native Escape/cancel closure is outside Vue's reactive state system.
  // Synchronize the state used by aria-expanded for every close path.
  isSearchOpen.value = false;
  restoreSearchFocus();
}

function navigate(item: SearchResult): void {
  if (item.kind === 'application') {
    if (!item.href) return;
    window.location.assign(item.href);
  } else if (item.to) {
    void router.push(item.to);
  }
  closeSearch();
}
</script>

<template>
  <div ref="navigationRoot" class="app-header-navigation" :class="`app-header-navigation--${props.mode}`" data-testid="app-header-navigation">
    <nav
      v-if="props.mode !== 'search' && breadcrumbs.length"
      :aria-label="labels.breadcrumb"
      class="app-header-navigation__breadcrumbs"
      data-testid="app-header-breadcrumbs"
    >
      <ol>
        <li v-for="(crumb, index) in breadcrumbs" :key="`${crumb.path}-${index}`">
          <span
            :aria-current="index === breadcrumbs.length - 1 ? 'page' : undefined"
            :data-testid="index === breadcrumbs.length - 1 ? 'app-header-breadcrumb-current' : undefined"
          >{{ crumb.label }}</span>
          <BaseIcon v-if="index < breadcrumbs.length - 1" name="chevron-right" size="xs" aria-hidden="true" />
        </li>
      </ol>
    </nav>

    <div v-if="props.mode !== 'breadcrumbs'" class="app-header-navigation__search-control">
      <BaseButton
        type="button"
        variant="ghost"
        size="sm"
        class="app-header-navigation__search-trigger"
        :title="labels.triggerText"
        :data-tooltip="labels.triggerText"
        id="app-header-search-trigger"
        data-testid="app-header-search-trigger"
        aria-haspopup="dialog"
        :aria-expanded="isSearchOpen"
        aria-controls="app-header-search-dialog"
        aria-keyshortcuts="Control+K Meta+K"
        @click="openSearch"
      >
        <BaseIcon name="search" size="sm" />
        <span class="app-header-navigation__search-label">{{ labels.triggerText }}</span>
        <kbd class="app-header-navigation__search-shortcut" aria-hidden="true">Ctrl K</kbd>
      </BaseButton>
    </div>

    <dialog
      v-if="props.mode !== 'breadcrumbs'"
      id="app-header-search-dialog"
      ref="dialog"
      class="app-header-navigation__dialog"
      aria-labelledby="app-header-search-title"
      @close="onSearchDialogClose"
    >
      <form method="dialog" class="app-header-navigation__dialog-head">
        <div>
          <h2 id="app-header-search-title">{{ labels.title }}</h2>
          <p>{{ labels.description }}</p>
        </div>
        <BaseButton type="button" variant="ghost" size="sm" :aria-label="labels.close" :title="labels.close" @click="closeSearch">
          <BaseIcon name="close" size="md" />
        </BaseButton>
      </form>
      <label class="app-header-navigation__input-wrap">
        <BaseIcon name="search" size="sm" />
        <input
          v-model="query"
          autofocus
          type="search"
          role="combobox"
          aria-autocomplete="list"
          :aria-label="labels.input"
          aria-controls="app-header-search-results"
          :aria-expanded="isSearchOpen ? 'true' : 'false'"
          :aria-activedescendant="activeResultIndex >= 0 ? `app-header-search-option-${activeResultIndex}` : undefined"
          :placeholder="labels.placeholder"
          @keydown="onSearchKeydown"
        />
      </label>
      <ul id="app-header-search-results" class="app-header-navigation__results" role="listbox" :aria-label="labels.input" aria-live="polite" aria-relevant="additions text">
        <li v-for="(item, index) in results" :key="item.id" role="presentation">
          <button
            :id="`app-header-search-option-${index}`"
            type="button"
            role="option"
            tabindex="-1"
            :aria-selected="activeResultIndex === index"
            :class="{ 'is-active': activeResultIndex === index }"
            @click="navigate(item)"
            @mouseenter="activeResultIndex = index"
          >
            <span class="app-header-navigation__result-copy">
              <span>{{ item.label }}</span>
              <small v-if="item.description">{{ item.description }}</small>
            </span>
            <span class="app-header-navigation__result-kind">{{ item.kind === 'application' ? labels.applications : labels.pages }}</span>
            <BaseIcon name="arrow-up-right" size="sm" />
          </button>
        </li>
        <li v-if="!results.length && props.applicationCatalogueState === 'loading'" class="app-header-navigation__empty">{{ labels.loadingApplications }}</li>
        <li v-else-if="!results.length && props.applicationCatalogueState === 'error'" class="app-header-navigation__empty">{{ labels.unavailableApplications }}</li>
        <li v-else-if="!results.length" class="app-header-navigation__empty">{{ labels.empty }}</li>
      </ul>
      <p
        v-if="results.length && props.applicationCatalogueState === 'loading'"
        class="app-header-navigation__hint"
        role="status"
      >{{ labels.loadingApplications }}</p>
      <p
        v-else-if="results.length && props.applicationCatalogueState === 'error'"
        class="app-header-navigation__hint"
        role="status"
      >{{ labels.unavailableApplications }}</p>
      <p class="app-header-navigation__hint">{{ labels.hint }}</p>
    </dialog>
  </div>
</template>

<style scoped>
.app-header-navigation {
  display: flex;
  align-items: center;
  gap: var(--arna-space-3);
  min-width: 0;
  width: 100%;
  justify-content: space-between;
}
.app-header-navigation--search {
  justify-content: stretch;
  width: 100%;
}
.app-header-navigation--breadcrumbs {
  justify-content: flex-start;
}
.app-header-navigation__breadcrumbs {
  min-width: 0;
  overflow: hidden;
}
.app-header-navigation__breadcrumbs ol {
  display: flex;
  align-items: center;
  gap: var(--arna-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
  white-space: nowrap;
  overflow: hidden;
}
.app-header-navigation__breadcrumbs li {
  display: inline-flex;
  align-items: center;
  gap: var(--arna-space-2);
  min-width: 0;
  color: var(--arna-color-text-secondary);
  font-size: var(--arna-font-size-caption);
}
.app-header-navigation__breadcrumbs [aria-current="page"] {
  color: var(--arna-color-text-primary);
  font-weight: var(--arna-font-weight-semibold);
  padding-block-end: 2px;
  border-block-end: 2px solid color-mix(in srgb, var(--arna-color-gold) 62%, transparent);
  overflow: hidden;
  text-overflow: ellipsis;
}
.app-header-navigation__search-control {
  display: flex;
  align-items: center;
  gap: var(--arna-space-2);
  width: 100%;
  min-width: 0;
  margin-inline-start: 0;
  flex: 1 1 auto;
}
.app-header-navigation__search-trigger {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: var(--arna-space-3);
  width: 100%;
  min-height: 2.65rem;
  padding-inline: var(--arna-space-3);
  flex: 1 1 auto;
  border: 1px solid var(--arna-color-border-subtle);
  border-radius: var(--arna-radius-lg);
  background: color-mix(in srgb, var(--arna-color-surface-page) 78%, var(--arna-color-gold));
  color: var(--arna-color-text-secondary);
  box-shadow: inset 0 1px 0 color-mix(in srgb, white 38%, transparent);
  text-align: start;
}
.app-header-navigation__search-label {
  display: inline;
  overflow: hidden;
  min-width: 0;
  flex: 1 1 auto;
  color: var(--arna-color-text-secondary);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.app-header-navigation__search-shortcut {
  flex: 0 0 auto;
  padding: 2px 7px;
  border: 1px solid var(--arna-color-border-subtle);
  border-radius: var(--arna-radius-sm);
  background: var(--arna-color-surface-raised);
  color: var(--arna-color-text-tertiary);
  font-family: inherit;
  font-size: var(--arna-font-size-caption);
  line-height: 1.3;
}
.app-header-navigation__dialog {
  width: min(42rem, calc(100vw - 2rem));
  max-height: min(80dvh, 42rem);
  margin: auto;
  padding: var(--arna-space-5);
  border: 1px solid var(--arna-color-border-subtle);
  border-radius: var(--arna-radius-xl);
  background: var(--arna-color-surface-raised);
  color: var(--arna-color-text-primary);
  box-shadow: var(--arna-shadow-elevation-4);
}
.app-header-navigation__dialog::backdrop {
  background: var(--arna-color-overlay-scrim);
}
.app-header-navigation__dialog-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--arna-space-3);
  margin-bottom: var(--arna-space-4);
}
.app-header-navigation__dialog-head h2 {
  margin: 0;
  font-size: var(--arna-font-size-heading-md);
}
.app-header-navigation__dialog-head p,
.app-header-navigation__hint {
  margin: var(--arna-space-1) 0 0;
  color: var(--arna-color-text-secondary);
  font-size: var(--arna-font-size-caption);
}
.app-header-navigation__input-wrap {
  display: flex;
  align-items: center;
  gap: var(--arna-space-2);
  padding: var(--arna-space-3);
  border: 1px solid var(--arna-color-border-default);
  border-radius: var(--arna-radius-md);
  background: var(--arna-color-surface-page);
}
.app-header-navigation__input-wrap input {
  width: 100%;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: inherit;
  font: inherit;
}
.app-header-navigation__results {
  display: grid;
  gap: var(--arna-space-1);
  max-height: 42dvh;
  overflow: auto;
  margin: var(--arna-space-3) 0;
  padding: 0;
  list-style: none;
}
.app-header-navigation__results button {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: var(--arna-space-3);
  border: 0;
  border-radius: var(--arna-radius-md);
  background: transparent;
  color: inherit;
  text-align: start;
  cursor: pointer;
}
 .app-header-navigation__results button:hover,
.app-header-navigation__results button:focus-visible,
.app-header-navigation__results button.is-active {
  background: var(--arna-color-state-hover);
}
.app-header-navigation__result-copy { display: grid; min-width: 0; gap: var(--arna-space-1); }
.app-header-navigation__result-copy small { color: var(--arna-color-text-secondary); font-size: var(--arna-font-size-caption); }
.app-header-navigation__result-kind { flex: 0 0 auto; color: var(--arna-color-text-tertiary); font-size: var(--arna-font-size-caption); }
.app-header-navigation__empty {
  padding: var(--arna-space-4);
  color: var(--arna-color-text-secondary);
  text-align: center;
}
@media (max-width: 767px) {
  .app-header-navigation__breadcrumbs {
    overflow-x: auto;
  }
}

@media (max-width: 420px) {
  .app-header-navigation__search-shortcut { display: none; }
  .app-header-navigation__search-trigger { min-height: 2.4rem; }
}

@media (forced-colors: active) {
  .app-header-navigation__dialog {
    border: 1px solid CanvasText;
    background: Canvas;
    color: CanvasText;
  }
}

@media (max-width: 359px) {
  .app-header-navigation__search-trigger {
    gap: var(--arna-space-2);
    padding-inline: var(--arna-space-2);
  }
  .app-header-navigation__search-shortcut {
    display: none;
  }
}
</style>
