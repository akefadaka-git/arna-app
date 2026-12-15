<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';

const props = defineProps<{
  open: boolean;
  label: string;
  closeLabel: string;
}>();
const emit = defineEmits<{
  (event: 'update:open', value: boolean): void;
  (event: 'close'): void;
}>();
const dialog = ref<HTMLDialogElement | null>(null);
const scrollbarGutter = ref(0);
let previousOverflow: string | null = null;

function updateScrollbarGutter(): void {
  scrollbarGutter.value = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
}

function lockScroll(): void {
  if (previousOverflow !== null) return;
  previousOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
}
function unlockScroll(): void {
  if (previousOverflow === null) return;
  document.body.style.overflow = previousOverflow;
  previousOverflow = null;
}
function sync(open: boolean): void {
  const element = dialog.value;
  if (!element) return;
  if (open && !element.open) {
    element.showModal();
    lockScroll();
  } else if (!open && element.open) {
    element.close();
    unlockScroll();
  }
}
function requestClose(): void {
  if (!props.open) return;
  emit('update:open', false);
  emit('close');
}
function onNativeClose(): void {
  unlockScroll();
  requestClose();
}
function onDialogClick(event: MouseEvent): void {
  if (event.target === dialog.value) requestClose();
}
watch(() => props.open, sync, { flush: 'post' });
watch(dialog, () => sync(props.open), { flush: 'post' });
onMounted(() => {
  updateScrollbarGutter();
  window.addEventListener('resize', updateScrollbarGutter, { passive: true });
});
onBeforeUnmount(() => {
  window.removeEventListener('resize', updateScrollbarGutter);
  unlockScroll();
});
</script>

<template>
  <Teleport to="body">
    <dialog
      id="public-site-mobile-drawer"
      ref="dialog"
      class="public-site-mobile-drawer"
      :aria-label="label"
      :style="{ '--public-site-scrollbar-gutter': `${scrollbarGutter}px` }"
      data-testid="public-site-mobile-drawer"
      @close="onNativeClose"
      @click="onDialogClick"
    >
      <div class="public-site-mobile-drawer__panel">
        <div class="public-site-mobile-drawer__header">
          <strong>{{ label }}</strong>
          <button type="button" :aria-label="closeLabel" @click="requestClose">×</button>
        </div>
        <div class="public-site-mobile-drawer__content"><slot /></div>
      </div>
    </dialog>
  </Teleport>
</template>

<style>
.public-site-mobile-drawer {
  position: fixed;
  inset-block: 0;
  left: auto;
  right: calc(var(--public-site-scrollbar-gutter, 0px) + env(safe-area-inset-right, 0px));
  box-sizing: border-box;
  width: min(28rem, 100vw);
  max-width: 100vw;
  height: 100vh;
  height: 100dvh;
  max-height: 100dvh;
  margin: 0;
  padding: 0;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-gutter: stable;
  border: 0;
  border-inline-start: 1px solid var(--arna-public-border-subtle);
  background: var(--arna-public-page-surface);
  color: var(--arna-public-text-primary);
  box-shadow: -18px 0 40px rgb(20 38 52 / 12%);
}
.public-site-mobile-drawer::backdrop { background: rgb(12 30 48 / 48%); }
.public-site-mobile-drawer__panel {
  box-sizing: border-box;
  min-width: 0;
  min-height: 100%;
  padding-block: calc(1rem + env(safe-area-inset-top, 0px)) calc(1rem + env(safe-area-inset-bottom, 0px));
  padding-inline: calc(1rem + env(safe-area-inset-left, 0px)) calc(1rem + env(safe-area-inset-right, 0px));
}
.public-site-mobile-drawer__header,
.public-site-mobile-drawer__content { min-width: 0; }
.public-site-mobile-drawer__header strong { min-width: 0; overflow-wrap: anywhere; }
.public-site-mobile-drawer__content { overflow-wrap: anywhere; }
@media (max-width: 360px) {
  .public-site-mobile-drawer__panel { padding-inline: calc(.75rem + env(safe-area-inset-left, 0px)) calc(.75rem + env(safe-area-inset-right, 0px)); }
  .public-site-mobile-drawer__header { gap: .5rem; }
}
.public-site-mobile-drawer__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding-block-end: 1rem;
  border-bottom: 1px solid var(--arna-public-border-subtle);
}
.public-site-mobile-drawer__header button {
  display: grid;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  border: 1px solid var(--arna-public-border-subtle);
  border-radius: .75rem;
  background: var(--arna-public-surface);
  color: inherit;
  font: inherit;
  font-size: 1.4rem;
  cursor: pointer;
}
.public-site-mobile-drawer__content { padding-block: 1rem; }
.public-site-mobile-drawer a { display: flex; min-height: 2.75rem; align-items: center; }
.public-site-mobile-drawer :focus-visible { outline: 3px solid var(--arna-public-action); outline-offset: 3px; }
@media (min-width: 981px) { .public-site-mobile-drawer { display: none; } }
@media (prefers-reduced-motion: no-preference) {
  /* Keep the drawer's measured viewport bounds stable while it enters. */
  .public-site-mobile-drawer[open] { animation: public-drawer-enter 160ms ease-out; }
  @keyframes public-drawer-enter { from { opacity: .8; } to { opacity: 1; } }
}
@media (forced-colors: active) {
  .public-site-mobile-drawer { border: 1px solid CanvasText; background: Canvas; color: CanvasText; }
  .public-site-mobile-drawer__header button { border-color: ButtonText; color: ButtonText; }
}
</style>
