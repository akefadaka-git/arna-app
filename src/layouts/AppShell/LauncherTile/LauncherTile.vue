<script lang="ts">
export type LauncherTileTarget = '_self' | '_blank';
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { useLocaleStore } from '@/stores/locale';
import type { LauncherApplication } from '@/stores/launcher';
import { getApplicationIdentity, isAuthenticatedApplicationIdentity } from '@/brand/application-identities';
import BaseIcon from '@/components/primitives/BaseIcon';
import type { IconName } from '@/components/primitives/BaseIcon';
import { resolvePlatformApplicationDestination } from '@/features/launcher/platform-destination';

interface Props {
  application: LauncherApplication;
  icon?: IconName;
  destinationTarget?: LauncherTileTarget;
}

const props = withDefaults(defineProps<Props>(), {
  icon: 'layout-grid',
  destinationTarget: '_self',
});
const locale = useLocaleStore();

const identity = computed(() => {
  const candidate = getApplicationIdentity(props.application.slug);
  return isAuthenticatedApplicationIdentity(candidate) ? candidate : undefined;
});
const displayName = computed<string>(() => {
  const am = props.application.name_am;
  const en = props.application.name_en;
  if (locale.locale === 'am') return am !== '' ? am : en;
  return en !== '' ? en : am;
});
const displayDescription = computed<string>(() => {
  const am = props.application.description_am;
  const en = props.application.description_en;
  if (locale.locale === 'am') return am !== '' ? am : en;
  return en !== '' ? en : am;
});
const isAvailable = computed<boolean>(
  () => props.application.is_active && props.application.is_frontend_ready
    && resolvePlatformApplicationDestination(props.application.domain) !== null,
);
const unavailableReason = computed<'inactive' | 'frontend-pending' | 'invalid-destination' | null>(() => {
  if (props.application.is_active === false) return 'inactive';
  if (props.application.is_frontend_ready === false) return 'frontend-pending';
  if (resolvePlatformApplicationDestination(props.application.domain) === null) return 'invalid-destination';
  return null;
});
function iconName(value: string): IconName {
  return value as IconName;
}
const resolvedIcon = computed<IconName>(() => {
  const key = props.application.icon_key;
  return key !== null && key !== '' ? iconName(key) : props.icon;
});
const destinationUrl = computed<string | null>(() => resolvePlatformApplicationDestination(props.application.domain));
const href = computed<string | null>(() => (isAvailable.value ? destinationUrl.value : null));
const rel = computed<string | null>(() => (
  isAvailable.value && props.destinationTarget === '_blank' ? 'noopener' : null
));
const target = computed<LauncherTileTarget | null>(() => (
  isAvailable.value ? props.destinationTarget : null
));
function onClick(event: MouseEvent): void {
  if (!isAvailable.value) event.preventDefault();
}
</script>

<template>
  <component
    :is="isAvailable ? 'a' : 'div'"
    class="launcher-tile"
    :href="href ?? undefined"
    :target="target ?? undefined"
    :rel="rel ?? undefined"
    :data-available="String(isAvailable)"
    :data-reason="unavailableReason ?? undefined"
    :data-slug="application.slug"
    :data-identity="identity?.surface ?? 'unbranded'"
    :style="identity ? { '--launcher-app-accent': `var(${identity.accentToken})` } : undefined"
    :aria-disabled="isAvailable ? undefined : 'true'"
    data-testid="launcher-tile-root"
    @click="onClick"
  >
    <span class="launcher-tile__icon-wrapper" :data-branded="Boolean(identity)">
      <img
        v-if="identity"
        class="launcher-tile__identity"
        :src="identity.icon"
        :alt="''"
        aria-hidden="true"
        width="64"
        height="64"
        loading="eager"
        decoding="async"
        data-testid="launcher-tile-identity"
      />
      <BaseIcon
        v-else
        :name="resolvedIcon"
        size="lg"
        class="launcher-tile__icon"
        data-testid="launcher-tile-icon"
      />
    </span>
    <span class="launcher-tile__content">
      <span class="launcher-tile__name" data-testid="launcher-tile-name">{{ displayName }}</span>
      <span
        v-if="displayDescription"
        class="launcher-tile__description"
        data-testid="launcher-tile-description"
      >{{ displayDescription }}</span>
    </span>
    <BaseIcon
      v-if="!isAvailable"
      name="lock"
      size="sm"
      class="launcher-tile__lock-icon"
      data-testid="launcher-tile-lock-icon"
    />
  </component>
</template>

<style scoped>
.launcher-tile {
  display: flex;
  flex-direction: column;
  gap: var(--arna-space-3);
  position: relative;
  min-height: 164px;
  min-width: 0;
  padding-block: var(--arna-space-5);
  padding-inline: var(--arna-space-5);
  border: 1px solid var(--arna-color-border-subtle);
  border-radius: var(--arna-radius-lg);
  background-color: var(--arna-color-surface-page);
  color: var(--arna-color-text-primary);
  text-decoration: none;
  font-family: inherit;
  transition:
    background-color var(--arna-duration-fast) var(--arna-easing-standard),
    border-color var(--arna-duration-fast) var(--arna-easing-standard),
    box-shadow var(--arna-duration-fast) var(--arna-easing-standard),
    transform var(--arna-duration-fast) var(--arna-easing-standard);
}
.launcher-tile[data-available='true'] {
  cursor: pointer;
  border-block-start: 3px solid var(--launcher-app-accent, var(--arna-color-border-subtle));
}
.launcher-tile[data-available='true']:hover {
  border-color: var(--launcher-app-accent, var(--arna-color-border-strong));
  box-shadow: var(--arna-shadow-elevation-2);
  transform: translateY(-1px);
}
.launcher-tile[data-available='true']:focus-visible {
  outline: var(--arna-focus-ring-width) solid var(--arna-focus-ring-color);
  outline-offset: var(--arna-focus-ring-offset);
}
.launcher-tile[data-available='false'] {
  background-color: var(--arna-color-surface-sunken);
  color: var(--arna-color-text-tertiary);
  cursor: not-allowed;
  opacity: 0.7;
}
.launcher-tile__icon-wrapper {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  border-radius: var(--arna-radius-md);
  background-color: var(--arna-color-surface-accent);
  color: var(--arna-color-icon-accent);
  flex-shrink: 0;
  overflow: hidden;
}
.launcher-tile__icon { /* BaseIcon owns glyph geometry. */ }
.launcher-tile__identity {
  display: block;
  width: 64px;
  height: 64px;
  object-fit: contain;
}
.launcher-tile__content {
  display: flex;
  flex-direction: column;
  gap: var(--arna-space-1);
  min-width: 0;
}
.launcher-tile__name {
  font-size: var(--arna-font-size-body);
  line-height: var(--arna-line-height-body);
  font-weight: var(--arna-font-weight-semibold);
  overflow-wrap: anywhere;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.launcher-tile__description {
  font-size: var(--arna-font-size-body-sm);
  line-height: var(--arna-line-height-body-sm);
  font-weight: var(--arna-font-weight-regular);
  color: var(--arna-color-text-secondary);
  overflow-wrap: anywhere;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.launcher-tile[data-available='false'] .launcher-tile__description {
  color: var(--arna-color-text-tertiary);
}
.launcher-tile__lock-icon {
  position: absolute;
  inset-block-start: var(--arna-space-3);
  inset-inline-end: var(--arna-space-3);
  color: var(--arna-color-icon-secondary);
}
@media (forced-colors: active) {
  .launcher-tile[data-available='false'] {
    border-color: GrayText;
    background-color: Canvas;
    color: GrayText;
    opacity: 1;
  }
  .launcher-tile[data-available='false'] .launcher-tile__description,
  .launcher-tile[data-available='false'] .launcher-tile__lock-icon {
    color: GrayText;
  }
  .launcher-tile[data-available='true']:focus-visible { outline-color: Highlight; }
}
@media (prefers-reduced-motion: reduce) {
  .launcher-tile { transition: none; }
  .launcher-tile[data-available='true']:hover { transform: none; }
}
</style>
