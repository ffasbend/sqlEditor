<template>
  <div 
    class="live-indicator"
    @click="handleClick"
    v-tooltip.bottom="
      isUserDisabled
        ? 'Click to re-enable live updates'
        : 'Click to disable live updates'
    "
  >
    <span class="live-indicator-symbol"> 
      {{ isUserDisabled ? '⚪' : isAutoDisabled ? '🔴' : '🟢' }}
    </span>
    <!-- Full state; on phones only for screen readers (see the style below) -->
    <span class="live-indicator-content live-indicator-content--full">{{ fullLabel }}</span>
    <!-- Short state for phones, where the full one makes the toolbar wrap; the dot's colour
         still tells "auto" (red) from "user" (white). Hidden from screen readers (said above). -->
    <span class="live-indicator-content live-indicator-content--short" aria-hidden="true">{{ shortLabel }}</span>
  </div>
</template>

<script setup lang="ts">
// Status indicator of the live updates (green: on; otherwise off, automatically
// for queries that cannot run live, or by the user). A click toggles them.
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

/** Forwards a click on the indicator. */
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
