<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import type { RouteLocationRaw } from 'vue-router';
import type { ShellNavigationDestination } from './navigation';
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<{
  label: string;
  destination?: ShellNavigationDestination;
  to?: RouteLocationRaw;
  href?: string;
  tone?: 'authenticated' | 'public';
  ariaLabel?: string;
  target?: '_self' | '_blank';
}>(), {
  tone: 'authenticated',
  target: '_self',
});
defineSlots<{ default?(): unknown }>();
const routeTarget = computed(() => props.destination?.kind === 'route' ? props.destination.to : props.to);
const urlTarget = computed(() => props.destination?.kind === 'url' ? props.destination.href : props.href);
const linkTarget = computed(() => props.destination?.kind === 'url' ? (props.destination.target ?? props.target) : props.target);
</script>

<template>
  <RouterLink
    v-if="routeTarget"
    v-slot="{ href: resolvedHref, navigate, isActive, isExactActive }"
     :to="routeTarget"
    custom
  >
    <a
      v-bind="$attrs"
      :href="resolvedHref"
      :aria-label="ariaLabel"
      :aria-current="isExactActive ? 'page' : undefined"
      :class="['shell-navigation-link', `shell-navigation-link--${tone}`, { 'is-active': isActive, 'is-current': isExactActive }]"
      @click="navigate"
    >
      <slot>{{ label }}</slot>
    </a>
  </RouterLink>
  <a
    v-else-if="urlTarget"
    v-bind="$attrs"
     :href="urlTarget"
     :target="linkTarget"
    :rel="linkTarget === '_blank' ? 'noopener noreferrer' : undefined"
    :aria-label="ariaLabel"
    :class="['shell-navigation-link', `shell-navigation-link--${tone}`]"
  >
    <slot>{{ label }}</slot>
  </a>
</template>

<style>
.shell-navigation-link {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--arna-space-2, .5rem);
  min-width: 0;
  text-decoration: none;
  text-align: start;
  outline-offset: 3px;
}
.shell-navigation-link--authenticated {
  min-height: 2.5rem;
  padding: var(--arna-space-2, .5rem) var(--arna-space-3, .75rem);
  border-radius: var(--arna-radius-md, .5rem);
  color: var(--arna-color-text-primary);
}
.shell-navigation-link--authenticated.is-active {
  background: var(--arna-color-state-selected);
  color: var(--arna-color-text-primary);
  font-weight: var(--arna-font-weight-semibold, 600);
}
.shell-navigation-link--authenticated.is-current::before {
  position: absolute;
  inset-block: .35rem;
  inset-inline-start: 0;
  width: 3px;
  border-radius: 3px;
  background: var(--arna-color-state-selected-accent);
  content: '';
}
.shell-navigation-link--public {
  min-height: 2.6rem;
  padding: .35rem .55rem;
  border-radius: .55rem;
  color: var(--arna-public-text-primary);
}
.shell-navigation-link--public.is-active {
  background: color-mix(in srgb, var(--arna-public-action) 10%, transparent);
  color: var(--arna-public-action);
  font-weight: 700;
}
.shell-navigation-link--public.is-current {
  text-decoration: underline;
  text-decoration-color: var(--arna-public-action);
  text-decoration-thickness: 2px;
  text-underline-offset: .35em;
}
.shell-navigation-link:focus-visible {
  outline: 3px solid var(--arna-focus-ring-color, var(--arna-public-action));
  outline-offset: 3px;
}
@media (forced-colors: active) {
  .shell-navigation-link:focus-visible { outline-color: Highlight; }
  .shell-navigation-link--authenticated.is-current::before { background: Highlight; }
}
</style>
