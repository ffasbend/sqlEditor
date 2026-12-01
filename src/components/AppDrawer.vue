<!-- src/components/AppDrawer.vue -->
<template>
  <!-- The browser's own modal dialog (showModal), placed at an edge of the screen:
       backdrop, Esc and focus kept inside come from the browser -->
  <dialog
    ref="dialogEl"
    class="app-drawer"
    :class="`app-drawer--${position}`"
    :aria-labelledby="titleId"
    @close="visible = false"
    @click="closeOnBackdrop"
  >
    <div class="app-drawer__header">
      <h2 :id="titleId" class="app-drawer__title">{{ header }}</h2>
      <button type="button" class="app-drawer__close" aria-label="Close" @click="visible = false">
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
          <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
        </svg>
      </button>
    </div>
    <div class="app-drawer__content">
      <slot />
    </div>
  </dialog>
</template>

<script setup lang="ts">
// A panel that slides in from an edge of the screen (help at the top, settings on the
// right, table structure on the left on phones). Replaces PrimeVue's Drawer (option C):
// - v-model:visible opens and closes it
// - closes with the × button, Esc (the browser) and a click on the dark backdrop
// - when it opens, the browser focuses its first button (×), as PrimeVue did
// Styles: .app-drawer in style.css.
import { onMounted, ref, useId, watch } from 'vue';

withDefaults(defineProps<{
  /** Title shown in the header (also the drawer's name for screen readers). */
  header: string;
  /** The edge it slides in from. */
  position?: 'top' | 'left' | 'right';
}>(), { position: 'left' });

/** Whether the drawer is open (v-model:visible). */
const visible = defineModel<boolean>('visible', { default: false });

const dialogEl = ref<HTMLDialogElement | null>(null);
const titleId = `app-drawer-title-${useId()}`;

/**
 * Opens or closes the <dialog> to match `visible`.
 * @param open - Whether it should be open.
 */
const sync = (open: boolean) => {
  const dialog = dialogEl.value;
  if (!dialog) return;
  if (open && !dialog.open) dialog.showModal();
  else if (!open && dialog.open) dialog.close();
};

watch(visible, sync);
onMounted(() => sync(visible.value));

/**
 * A click on the backdrop lands on the <dialog> element itself (its content fills it
 * completely), so that closes the drawer; clicks on the content do not.
 * @param event - The click.
 */
const closeOnBackdrop = (event: MouseEvent) => {
  if (event.target === dialogEl.value) visible.value = false;
};

</script>
