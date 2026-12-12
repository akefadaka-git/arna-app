<script setup lang="ts">
import { computed } from 'vue';
import type { LauncherApplication } from '@/stores/launcher';
import { platformAccessLabels } from '@/router/launcher-labels';

const props = defineProps<{
  applications: readonly LauncherApplication[];
  locale: 'am' | 'en';
  variant: 'header' | 'sidebar' | 'footer';
}>();

const copy = computed(() => ({
  heading: platformAccessLabels.heading[props.locale],
  trigger: platformAccessLabels.trigger[props.locale],
  navigationSidebar: platformAccessLabels.navigationSidebar[props.locale],
  navigationFooter: platformAccessLabels.navigationFooter[props.locale],
}));

function destination(application: LauncherApplication): string | null {
  const host = application.domain.trim().toLowerCase().replace(/\.$/, '');
  if (!/^[a-z0-9.-]+$/.test(host)) return null;
  if (!host.endsWith('.maalearna.com.et')) return null;
  if (host === 'www.maalearna.com.et' || host === 'api.maalearna.com.et') return null;
  return 'https://' + host;
}

const accessibleApplications = computed(() => props.applications.filter(
  (application) => application.is_active && application.is_frontend_ready && destination(application) !== null,
));

function displayName(application: LauncherApplication): string {
  const primary = props.locale === 'am' ? application.name_am : application.name_en;
  const fallback = props.locale === 'am' ? application.name_en : application.name_am;
  return primary.trim() || fallback.trim() || application.slug;
}
</script>

<template>
  <details v-if="variant === 'header' && accessibleApplications.length" class="platform-access platform-access--header" data-testid="platform-access-header">
    <summary>
      <span>{{ copy.trigger }}</span>
      <span class="platform-access__count">{{ accessibleApplications.length }}</span>
    </summary>
    <ul><li v-for="application in accessibleApplications" :key="application.slug"><a :href="destination(application) ?? undefined">{{ displayName(application) }}</a></li></ul>
  </details>
  <nav v-else-if="variant === 'sidebar' && accessibleApplications.length" class="platform-access platform-access--sidebar" :aria-label="copy.navigationSidebar" data-testid="platform-access-sidebar">
    <h2>{{ copy.heading }}</h2>
    <ul><li v-for="application in accessibleApplications" :key="application.slug"><a :href="destination(application) ?? undefined">{{ displayName(application) }}</a></li></ul>
  </nav>
  <nav v-else-if="variant === 'footer' && accessibleApplications.length" class="platform-access platform-access--footer" :aria-label="copy.navigationFooter" data-testid="platform-access-footer">
    <ul><li v-for="application in accessibleApplications" :key="application.slug"><a :href="destination(application) ?? undefined">{{ displayName(application) }}</a></li></ul>
  </nav>
</template>

<style scoped>
.platform-access { min-width: 0; color: var(--arna-color-text-secondary); font-size: var(--arna-font-size-body-sm); }
.platform-access ul { display: flex; flex-wrap: wrap; gap: var(--arna-space-2) var(--arna-space-3); margin: 0; padding: 0; list-style: none; }
.platform-access a { color: var(--arna-color-action-link); text-decoration: none; text-underline-offset: .2em; overflow-wrap: anywhere; }
.platform-access a:hover, .platform-access a:focus-visible { color: var(--arna-color-action-link-hover); text-decoration: underline; }
.platform-access a:focus-visible { outline: 2px solid var(--arna-color-state-focus-ring); outline-offset: 2px; border-radius: var(--arna-radius-sm); }
.platform-access--header { position: relative; flex: 0 0 auto; }
.platform-access--header summary { display: inline-flex; align-items: center; gap: var(--arna-space-2); min-height: 2.5rem; padding: var(--arna-space-2) var(--arna-space-3); border: 1px solid var(--arna-color-border-subtle); border-radius: var(--arna-radius-full); color: var(--arna-color-text-secondary); cursor: pointer; list-style: none; }
.platform-access--header summary::-webkit-details-marker { display: none; }
.platform-access__count { display: inline-grid; min-width: 1.25rem; height: 1.25rem; place-items: center; padding-inline: .25rem; border-radius: var(--arna-radius-full); background: var(--arna-color-surface-accent); color: var(--arna-color-text-accent); font-size: var(--arna-font-size-caption); }
.platform-access--header ul { position: absolute; z-index: var(--arna-z-dropdown); inset-block-start: calc(100% + var(--arna-space-2)); inset-inline-end: 0; display: grid; min-width: 13rem; padding: var(--arna-space-2); border: 1px solid var(--arna-color-border-subtle); border-radius: var(--arna-radius-md); background: var(--arna-color-surface-raised); box-shadow: var(--arna-shadow-elevation-2); }
.platform-access--header a { display: block; padding: var(--arna-space-2); border-radius: var(--arna-radius-sm); }
.platform-access--header a:hover { background: var(--arna-color-state-hover); }
.platform-access--sidebar { flex: 0 0 auto; max-height: 35%; overflow-y: auto; padding: var(--arna-space-3); border-block-start: 1px solid var(--arna-color-border-subtle); }
.platform-access--sidebar h2 { margin: 0 0 var(--arna-space-2); color: var(--arna-color-text-tertiary); font-size: var(--arna-font-size-caption); font-weight: var(--arna-font-weight-semibold); }
.platform-access--sidebar ul { display: grid; gap: var(--arna-space-1); }
.platform-access--sidebar a { display: block; padding-block: var(--arna-space-1); }
.platform-access--footer ul { justify-content: flex-end; }
@media (max-width: 639px) {
  .platform-access--header ul { position: static; min-width: 0; margin-block-start: var(--arna-space-2); box-shadow: none; }
}
@media (forced-colors: active) {
  .platform-access a { color: LinkText; text-decoration: underline; }
  .platform-access--header summary { border-color: ButtonText; color: ButtonText; }
  .platform-access__count { border: 1px solid ButtonText; color: ButtonText; background: Canvas; }
}
</style>
