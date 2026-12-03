<script setup lang="ts">
withDefaults(defineProps<{ locale?: 'am' | 'en' }>(), { locale: 'am' });
</script>

<template>
  <nav class="corporate-application-links" :aria-label="locale === 'am' ? 'የተጠቃሚ መግቢያዎች' : 'Application access'">
    <a href="https://app.maalearna.com.et/">{{ locale === 'am' ? 'የድርጅት መግቢያ' : 'Workspace sign in' }}</a>
    <a href="https://admin.maalearna.com.et/">{{ locale === 'am' ? 'የአስተዳደር መግቢያ' : 'Administration sign in' }}</a>
    <a href="https://finance.maalearna.com.et/">{{ locale === 'am' ? 'የፋይናንስ መግቢያ' : 'Finance sign in' }}</a>
    <a href="https://portal.maalearna.com.et/">{{ locale === 'am' ? 'የባለአክሲዮን መግቢያ' : 'Shareholder sign in' }}</a>
  </nav>
</template>

<style scoped>
.corporate-application-links { display:flex; align-items:center; justify-content:center; flex-wrap:wrap; gap:.65rem; }
.corporate-application-links a { display:inline-flex; min-height:2.5rem; align-items:center; padding:.5rem .85rem; border:1px solid var(--arna-public-border-strong); border-radius:999px; color:var(--arna-public-text-primary); font-size:.875rem; text-decoration:none; }
.corporate-application-links a:hover, .corporate-application-links a:focus-visible { text-decoration:underline; outline:2px solid var(--arna-public-action); outline-offset:2px; }
</style>
