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
    <span class="live-indicator-content">
      {{ isUserDisabled ? 
          'User-disabled live updates': 
          isAutoDisabled ? 'Auto-disabled live updates' : 'Auto-enabled live updates' }}
    </span>
  </div>
</template>

<script setup lang="ts">
// Status indicator of the live updates (green: on; otherwise off, automatically
// for queries that cannot run live, or by the user). A click toggles them.
defineProps<{
  /** Live updates are automatically off (parameter query, non-SELECT, several statements). */
  isAutoDisabled: boolean;
  /** Live updates were switched off by the user. */
  isUserDisabled?: boolean;
}>();

const emit = defineEmits<{
  /** The user clicked the indicator (toggle live updates). */
  click: [];
}>();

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

</style>
