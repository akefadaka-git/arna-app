<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import { resolveCorporateMediaUrl } from '@/features/public-site/api';

const props = withDefaults(defineProps<{
  href: string;
  label: string;
  variant?: 'primary' | 'secondary' | 'quiet';
  external?: boolean;
}>(), { variant: 'primary', external: false });
const safeHref = computed(() => /^#[A-Za-z][A-Za-z0-9_-]*$/.test(props.href.trim()) ? props.href.trim() : resolveCorporateMediaUrl(props.href));
const isInternal = computed(() => safeHref.value.startsWith('/') && !safeHref.value.startsWith('//'));
</script>

<template>
  <RouterLink v-if="safeHref && isInternal" class="corporate-action-button" :class="`corporate-action-button--${variant}`" :to="safeHref">
    {{ label }} <span aria-hidden="true">↗</span>
  </RouterLink>
  <a v-else-if="safeHref" class="corporate-action-button" :class="`corporate-action-button--${variant}`" :href="safeHref" :target="external || safeHref.startsWith('https://') ? '_blank' : undefined" :rel="external || safeHref.startsWith('https://') ? 'noopener noreferrer' : undefined">
    {{ label }} <span aria-hidden="true">↗</span>
  </a>
</template>

<style scoped>
.corporate-action-button{display:inline-flex;align-items:center;justify-content:center;gap:.8rem;min-height:3rem;padding:.8rem 1.25rem;border:1px solid transparent;border-radius:999px;font:inherit;font-weight:700;text-decoration:none;transition:transform 160ms ease,box-shadow 160ms ease,background 160ms ease}
.corporate-action-button:hover{transform:translateY(-2px)}
.corporate-action-button:focus-visible{outline:3px solid var(--arna-public-action);outline-offset:3px}
.corporate-action-button--primary{color:#fff!important;background:var(--arna-public-brand-anchor);box-shadow:0 12px 30px rgb(12 31 46 / 18%)}
.corporate-action-button--secondary{color:var(--arna-public-text-primary)!important;background:transparent;border-color:var(--arna-public-border-strong)}
.corporate-action-button--quiet{color:var(--arna-public-text-primary)!important;background:var(--arna-public-surface-soft)}
@media(prefers-reduced-motion:reduce){.corporate-action-button{transition:none}.corporate-action-button:hover{transform:none}}
</style>
