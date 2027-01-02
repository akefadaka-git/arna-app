<script setup lang="ts">
withDefaults(defineProps<{id:string;message:string;state?:'error'|'success'|'warning'|'info'}>(),{state:'error'});
</script>
<template><p :id="id" class="inline-validation" :data-state="state" :role="state==='error'?'alert':'status'" data-testid="inline-validation">{{message}}</p></template>
<style scoped>.inline-validation{margin:.3rem 0 0;font-size:.82rem;color:var(--arna-color-text-secondary)}.inline-validation[data-state=error]{color:var(--arna-color-text-danger)}.inline-validation[data-state=success]{color:var(--arna-color-text-success)}.inline-validation[data-state=warning]{color:var(--arna-color-text-warning)}</style>