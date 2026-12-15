<script setup lang="ts">
import ShellNavigationLink from '@/layouts/shared/ShellNavigationLink.vue';
import type { CorporateLocale, PublicLayoutLink } from '@/features/public-site/api';
import { resolvePublicNavigationHref } from '@/features/public-site/public-links';
import ShellAsideFrame from '@/layouts/shared/ShellAsideFrame.vue';
import { resolveShellNavigationLabel, type ShellNavigationDestination } from '@/layouts/shared/navigation';

type SidebarGroup = {
  readonly id: string;
  readonly title?: Partial<Record<CorporateLocale, string>>;
  readonly links: readonly PublicLayoutLink[];
};
const props = withDefaults(defineProps<{
  locale: CorporateLocale;
  enabled?: boolean;
  position?: 'start' | 'end';
  width?: 'narrow' | 'normal' | 'wide';
  groups?: readonly SidebarGroup[];
}>(), {
  enabled: false,
  position: 'start',
  width: 'normal',
  groups: () => [],
});
function label(value: Partial<Record<CorporateLocale, string>> | undefined): string {
  return resolveShellNavigationLabel(value ?? '', props.locale);
}
function publicHref(item: PublicLayoutLink): string { return resolvePublicNavigationHref(item.href); }
function isInternal(href: string): boolean {
  return (href.startsWith('/') && !href.startsWith('//')) || href.startsWith('#');
}
function navigationDestination(item: PublicLayoutLink): ShellNavigationDestination {
  const href = publicHref(item);
  return isInternal(href)
    ? { kind: 'route', to: href }
    : { kind: 'url', href, target: '_blank' };
}
</script>

<template>
  <ShellAsideFrame
    v-if="enabled && groups.length"
    class="public-site-layout__sidebar"
    :class="[`public-site-layout__sidebar--${width}`, `public-site-layout__sidebar--position-${position}`]"
    data-testid="public-site-sidebar"
  >
    <nav :aria-label="locale === 'am' ? 'የገጽ አሰሳ' : 'Section navigation'">
      <section v-for="group in groups" :key="group.id">
        <h2 v-if="label(group.title)">{{ label(group.title) }}</h2>
        <template v-for="item in group.links.filter((entry) => entry.visible !== false && Boolean(label(entry.label)) && Boolean(publicHref(entry)))" :key="item.id">
          <ShellNavigationLink :destination="navigationDestination(item)" :label="label(item.label)" tone="public" />
        </template>
      </section>
    </nav>
  </ShellAsideFrame>
</template>

<style scoped>
.public-site-layout__sidebar{flex:0 0 13rem;padding-block:2rem}
.public-site-layout__sidebar--narrow{flex-basis:10rem}.public-site-layout__sidebar--wide{flex-basis:18rem}
.public-site-layout__sidebar nav,.public-site-layout__sidebar section{display:grid;align-content:start;gap:.6rem}
.public-site-layout__sidebar section+section{margin-top:1.5rem}
.public-site-layout__sidebar h2{font-size:.9rem;margin:0 0 .25rem}
.public-site-layout__sidebar a{padding:.25rem 0;text-decoration:none;color:var(--arna-public-text-primary)}
.public-site-layout__sidebar a:hover{text-decoration:underline}
.public-site-layout__sidebar a:focus-visible{outline:3px solid var(--arna-public-action);outline-offset:3px}
@media(max-width:760px){.public-site-layout__sidebar{flex-basis:auto;padding-block:1rem;border-bottom:1px solid var(--arna-public-border-subtle)}.public-site-layout__sidebar nav{display:flex;flex-wrap:wrap;gap:1rem}.public-site-layout__sidebar section{display:flex;flex-wrap:wrap;gap:.65rem}.public-site-layout__sidebar section+section{margin-top:0}}
@media(forced-colors:active){.public-site-layout__sidebar a{color:LinkText}}
</style>