<script setup lang="ts">
import { RouterLink } from 'vue-router';
import { aranaBrandLabels } from '@/router/shell-labels';
import ThemePreferenceControl from '@/layouts/ThemePreferenceControl.vue';
import CorporateApplicationLinks from './CorporateApplicationLinks.vue';
withDefaults(defineProps<{ locale: 'am' | 'en'; brandTitle?: string }>(), { brandTitle: aranaBrandLabels.corporateName });
defineEmits<{ (event: 'switch-locale'): void }>();
const copy = {
  am: { skip: 'ወደ ዋናው ይዘት ይሂዱ', home: 'መነሻ', footer: 'ይፋዊ የድርጅት ድረ ገጽ' },
  en: { skip: 'Skip to main content', home: 'Home', footer: 'Official corporate website' },
};
</script>

<template>
  <div class="corporate-site-layout" :lang="locale" data-testid="corporate-site-layout">
    <a class="corporate-site-layout__skip" href="#corporate-main">{{ copy[locale].skip }}</a>
    <header class="corporate-site-layout__header">
      <div class="corporate-site-layout__header-inner">
        <RouterLink class="corporate-site-layout__brand" :to="{ path: '/', query: locale === 'en' ? { locale: 'en' } : {} }" :aria-label="aranaBrandLabels.fullCorporateIdentity">
          <img src="/logo.png" alt="" width="44" height="44">
          <span><strong>{{ brandTitle }}</strong><small>{{ aranaBrandLabels.productName }}</small></span>
        </RouterLink>
        <slot name="navigation" />
        <div class="corporate-site-layout__actions">
          <CorporateApplicationLinks :locale="locale" />
          <ThemePreferenceControl />
          <button type="button" class="corporate-site-layout__locale" @click="$emit('switch-locale')">{{ locale === 'am' ? 'English' : 'አማርኛ' }}</button>
        </div>
      </div>
    </header>
    <main id="corporate-main" class="corporate-site-layout__main" tabindex="-1"><slot /></main>
    <footer class="corporate-site-layout__footer">
      <strong>{{ aranaBrandLabels.fullCorporateIdentity }}</strong>
      <small>{{ copy[locale].footer }} · © {{ new Date().getFullYear() }} {{ aranaBrandLabels.productName }}</small>
    </footer>
  </div>
</template>

<style scoped>
.corporate-site-layout { min-height:100vh; min-height:100dvh; display:flex; flex-direction:column; color:var(--arna-public-text-primary); background:var(--arna-public-page-surface); font-family:"Noto Sans Ethiopic","Abyssinica SIL",Inter,system-ui,sans-serif; }
.corporate-site-layout__header { position:sticky; top:0; z-index:20; background:var(--arna-public-surface-overlay); border-bottom:1px solid var(--arna-public-border-subtle); backdrop-filter:blur(12px); }
.corporate-site-layout__header-inner { width:min(100% - 2rem, 1440px); min-height:76px; margin-inline:auto; display:flex; align-items:center; gap:1rem; flex-wrap:wrap; padding-block:.65rem; }
.corporate-site-layout__brand { display:inline-flex; align-items:center; gap:.7rem; min-width:170px; color:inherit; text-decoration:none; }
.corporate-site-layout__brand img { width:2.75rem; height:2.75rem; object-fit:contain; flex:0 0 auto; }
.corporate-site-layout__brand span { display:grid; gap:.15rem; }
.corporate-site-layout__brand small { color:var(--arna-public-text-secondary); letter-spacing:.12em; font-size:.72rem; }
.corporate-site-layout__actions { display:flex; align-items:center; justify-content:flex-end; flex-wrap:wrap; gap:.65rem; margin-inline-start:auto; }
.corporate-site-layout__locale { min-height:2.5rem; padding:.5rem .85rem; border:1px solid var(--arna-public-border-strong); border-radius:999px; background:transparent; color:inherit; font:inherit; cursor:pointer; }
.corporate-site-layout__skip { position:absolute; z-index:100; inset-block-start:.5rem; inset-inline-start:.5rem; padding:.7rem 1rem; color:var(--arna-public-text-primary); background:var(--arna-public-surface); border:2px solid currentColor; border-radius:.5rem; transform:translateY(-180%); }
.corporate-site-layout__skip:focus { transform:translateY(0); }
.corporate-site-layout__main { flex:1; min-width:0; }
.corporate-site-layout__footer { margin-top:auto; padding:1.5rem clamp(1rem,4vw,3rem); display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:.75rem; border-top:1px solid var(--arna-public-border-subtle); color:var(--arna-public-text-secondary); }
.corporate-site-layout__footer strong { color:var(--arna-public-text-primary); }
.corporate-site-layout a:focus-visible,.corporate-site-layout button:focus-visible,.corporate-site-layout__main:focus-visible { outline:3px solid var(--arna-public-action); outline-offset:3px; }
@media(max-width:900px) { .corporate-site-layout__header-inner { align-items:flex-start; } .corporate-site-layout__actions { width:100%; justify-content:flex-start; margin-inline-start:0; } }
@media(max-width:560px) { .corporate-site-layout__header-inner { width:min(100% - 1.25rem,1440px); } .corporate-site-layout__footer { align-items:flex-start; flex-direction:column; } }
</style>
