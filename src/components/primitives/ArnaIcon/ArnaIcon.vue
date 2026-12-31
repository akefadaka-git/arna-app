<template>
  <svg
    v-if="icon"
    :viewBox="viewBox"
    :width="dimension"
    :height="dimension"
    :style="svgStyle"
    :role="accessible ? 'img' : undefined"
    :aria-label="accessible ? (ariaLabel || title) : undefined"
    :aria-labelledby="accessible ? ariaLabelledBy : undefined"
    :aria-hidden="accessible ? undefined : 'true'"
    :focusable="false"
    :data-testid="testId"
    :data-icon-family="family"
    :data-icon-name="iconName"
    xmlns="http://www.w3.org/2000/svg"
  >
    <title v-if="accessible && title && !ariaLabel">{{ title }}</title>
    <g :transform="transform" v-html="icon.body"></g>
  </svg>
  <span
    v-else
    :style="placeholderStyle"
    :role="accessible ? 'img' : undefined"
    :aria-label="accessible ? (ariaLabel || title) : undefined"
    :aria-labelledby="accessible ? ariaLabelledBy : undefined"
    :aria-hidden="accessible ? undefined : 'true'"
    :title="title"
    :data-testid="testId + '-missing'"
    :data-icon-family="family || undefined"
    :data-icon-name="iconName || undefined"
  ></span>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { getIcon, isIconFamily, loadIconFamily, type IconFamily, type ResolvedIcon } from '@/icons/icon-catalogue';

interface Props {
  /** Fully-qualified icon name, e.g. fluent:home or tabler:settings. */
  name: string;
  size?: string | number;
  color?: string;
  title?: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  testId?: string;
}

const props = withDefaults(defineProps<Props>(), {
  size: '1em',
  color: 'currentColor',
  title: undefined,
  ariaLabel: undefined,
  ariaLabelledBy: undefined,
  testId: 'arna-icon',
});

const icon = ref<ResolvedIcon | null>(null);
const family = ref<IconFamily | null>(null);
const iconName = ref('');
let requestId = 0;

const accessible = computed(() => Boolean(props.ariaLabel || props.ariaLabelledBy || props.title));
const dimension = computed(() => typeof props.size === 'number' ? props.size + 'px' : props.size);
const svgStyle = computed(() => ({ width: dimension.value, height: dimension.value, color: props.color, display: 'inline-block', flex: 'none' }));
const placeholderStyle = computed(() => ({ width: dimension.value, height: dimension.value, display: 'inline-block', flex: 'none' }));
const viewBox = computed(() => icon.value
  ? [icon.value.left, icon.value.top, icon.value.width, icon.value.height].join(' ')
  : '0 0 24 24');

const transform = computed(() => {
  if (!icon.value) return undefined;
  const current = icon.value;
  const cx = current.left + current.width / 2;
  const cy = current.top + current.height / 2;
  const operations: string[] = [];
  if (current.rotate || current.hFlip || current.vFlip) {
    operations.push('translate(' + cx + ' ' + cy + ')');
    if (current.rotate) operations.push('rotate(' + (current.rotate * 90) + ')');
    if (current.hFlip || current.vFlip) {
      operations.push('scale(' + (current.hFlip ? -1 : 1) + ' ' + (current.vFlip ? -1 : 1) + ')');
    }
    operations.push('translate(' + -cx + ' ' + -cy + ')');
  }
  return operations.length ? operations.join(' ') : undefined;
});

watch(() => props.name, async (name) => {
  const currentRequest = ++requestId;
  icon.value = null;
  family.value = null;
  iconName.value = '';

  const separator = name.indexOf(':');
  if (separator <= 0 || separator === name.length - 1) return;
  const prefix = name.slice(0, separator);
  const localName = name.slice(separator + 1);
  if (!isIconFamily(prefix)) return;

  family.value = prefix;
  iconName.value = localName;
  try {
    const set = await loadIconFamily(prefix);
    if (currentRequest !== requestId) return;
    icon.value = getIcon(set, localName);
  } catch (error) {
    if (currentRequest === requestId && import.meta.env.DEV) {
      console.warn('[ArnaIcon] Unable to load icon family "' + prefix + '".', error);
    }
  }
}, { immediate: true });
</script>
