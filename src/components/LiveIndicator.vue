<template>
  <button
    type="button"
    class="live-indicator"
    @click="handleClick"
    v-tooltip.bottom="
      isUserDisabled
        ? 'Click or press Enter to re-enable live updates'
        : 'Click or press Enter to disable live updates'
    "
  >
    <!-- A real button: reachable with Tab, Enter / Space toggle it, read as "button"; its
         name is the state text, the tooltip says what a press does. (This comment is inside
         the button: one before it would make the component a fragment with two roots.) -->
    <!-- The dot only repeats the state for the eye (screen readers would say "green circle") -->
    <span class="live-indicator-symbol" aria-hidden="true">
      {{ isUserDisabled ? '⚪' : isAutoDisabled ? '🔴' : '🟢' }}
    </span>
    <!-- Full state; on phones only for screen readers (see the style below) -->
    <span class="live-indicator-content live-indicator-content--full">{{ fullLabel }}</span>
    <!-- Short state for phones, where the full one makes the toolbar wrap; the dot's colour
         still tells "auto" (red) from "user" (white). Hidden from screen readers (said above). -->
    <span class="live-indicator-content live-indicator-content--short" aria-hidden="true">{{ shortLabel }}</span>
  </button>
</template>

<script setup lang="ts">
// Status indicator of the live updates (green: on; otherwise off, automatically
// for queries that cannot run live, or by the user). A click, Enter or Space toggles them:
// it is a <button> drawn without the browser's button look (only a focus ring for the keyboard).
// On phones (below 760 px) it shows the short label "Live" / "Live off" instead of the
// full sentence, so the editor toolbar stays on one line.
import { computed } from 'vue';

const props = defineProps<{
  /** Live updates are automatically off (parameter query, non-SELECT, several statements). */
  isAutoDisabled: boolean;
  /** Live updates were switched off by the user. */
  isUserDisabled?: boolean;
}>();

const emit = defineEmits<{
  /** The user clicked the indicator (toggle live updates). */
  click: [];
}>();

/** The full state, e.g. "Auto-disabled live updates" (shown on wider screens, always read out). */
const fullLabel = computed(() => props.isUserDisabled
  ? 'User-disabled live updates'
  : props.isAutoDisabled ? 'Auto-disabled live updates' : 'Auto-enabled live updates');

/** The short state shown on phones: "Live" when on, "Live off" otherwise. */
const shortLabel = computed(() => (props.isUserDisabled || props.isAutoDisabled ? 'Live off' : 'Live'));

/** Forwards a click on the indicator (also Enter / Space: the browser turns them into a click). */
function handleClick() {
  emit('click');
}
</script>

<style scoped>
.live-indicator {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  cursor: pointer;
  /* no button look: same font (and font size setting), colour and spacing as the text it was */
  appearance: none;
  -webkit-appearance: none;
  background: none;
  border: 0;
  padding: 0;
  margin: 0;
  font: inherit;
  color: inherit;
  text-align: inherit;
  /* keeps the visually hidden full label (phones) inside the button */
  position: relative;
}

/* Keyboard focus only (not after a click or tap): the ring of the app's other buttons */
.live-indicator:focus-visible {
  outline: 2px solid #0556f3;
  outline-offset: 2px;
}

.live-indicator-content {
  white-space: nowrap;
}

.live-indicator-content--short {
  display: none;
}

/* Phones: the short label instead of the full one, which stays for screen readers
   (visually hidden, not display: none) */
@media screen and (max-width: 759px) {
  .live-indicator-content--short {
    display: inline;
  }

  .live-indicator-content--full {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
    border: 0;
  }
}

</style>
