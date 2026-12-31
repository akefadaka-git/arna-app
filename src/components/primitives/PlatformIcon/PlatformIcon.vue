<template>
  <ArnaIcon
    v-if="usesCatalogue"
    :name="name"
    :size="catalogueSize"
  />
  <BaseIcon
    v-else
    :name="legacyName"
    :size="size"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue';
import ArnaIcon from '@/components/primitives/ArnaIcon';
import BaseIcon, { type IconName, type IconSize } from '@/components/primitives/BaseIcon';
import { isIconFamily } from '@/icons/icon-catalogue';

interface Props {
  /** Namespaced Fluent/Tabler ID or a legacy BaseIcon registry name. */
  name: string;
  size?: IconSize;
}

const props = withDefaults(defineProps<Props>(), {
  size: 'md',
});
const separator = computed(() => props.name.indexOf(':'));
const usesCatalogue = computed(() => separator.value > 0 && isIconFamily(props.name.slice(0, separator.value)));
const legacyName = computed(() => props.name as IconName);
const SIZE_FALLBACKS: Readonly<Record<IconSize, number>> = {
  xs: 12, sm: 16, md: 20, lg: 24, xl: 32, '2xl': 48, '3xl': 64, '4xl': 96,
};
const catalogueSize = computed(() => 'var(--arna-icon-' + props.size + ', ' + SIZE_FALLBACKS[props.size] + 'px)');
</script>
