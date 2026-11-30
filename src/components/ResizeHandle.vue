<!-- src/components/ResizeHandle.vue -->
<template>
  <div
    class="resize-handle"
    :class="[`resize-handle--${orientation}`, { 'resize-handle--active': dragging }]"
    role="separator"
    tabindex="0"
    :aria-orientation="orientation"
    :aria-label="label"
    :title="`${label} (drag; double-click resets)`"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
    @dblclick="emit('reset')"
    @keydown="onKeyDown"
  ></div>
</template>

<script setup>
// A draggable divider between two areas. It does not size anything itself: it reports
// how far it was dragged and the parent changes the sizes.
// - orientation "vertical": a vertical line between columns, dragged left/right
// - orientation "horizontal": a horizontal line between rows, dragged up/down
// Pointer drag (mouse, pen, touch), arrow keys (KEY_STEP px) and double-click (reset).
import { ref } from 'vue';
import { KEY_STEP } from '../utils/layout.js';

const props = defineProps({
  /** 'vertical' (between columns) or 'horizontal' (between rows). */
  orientation: { type: String, default: 'vertical' },
  /** Accessible name and tooltip, e.g. "Resize the table structure". */
  label: { type: String, default: 'Resize' },
});

/**
 * Events:
 * - start: a drag begins (the parent measures the current sizes)
 * - move(delta): px moved since start (x for vertical, y for horizontal handles)
 * - end: the drag ended (the parent saves the sizes)
 * - reset: double-click, back to the default size
 */
const emit = defineEmits(['start', 'move', 'end', 'reset']);

const dragging = ref(false);
let startPos = 0;

/** Position along the drag axis. */
const axisPos = (event) => (props.orientation === 'vertical' ? event.clientX : event.clientY);

/** Starts a drag; pointer capture keeps the events coming even over the editor. */
const onPointerDown = (event) => {
  if (event.button !== 0) return;
  event.preventDefault();
  event.currentTarget.setPointerCapture(event.pointerId);
  dragging.value = true;
  startPos = axisPos(event);
  document.body.classList.add(`is-resizing-${props.orientation}`);
  emit('start');
};

/** Reports the distance moved since the start of the drag. */
const onPointerMove = (event) => {
  if (dragging.value) emit('move', axisPos(event) - startPos);
};

/** Ends the drag. */
const onPointerUp = (event) => {
  if (!dragging.value) return;
  dragging.value = false;
  if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
    event.currentTarget.releasePointerCapture(event.pointerId);
  }
  document.body.classList.remove(`is-resizing-${props.orientation}`);
  emit('end');
};

/** Arrow keys move the divider by KEY_STEP px, as one short drag. */
const onKeyDown = (event) => {
  const keys = props.orientation === 'vertical'
    ? { ArrowLeft: -KEY_STEP, ArrowRight: KEY_STEP }
    : { ArrowUp: -KEY_STEP, ArrowDown: KEY_STEP };
  if (!(event.key in keys)) return;
  event.preventDefault();
  emit('start');
  emit('move', keys[event.key]);
  emit('end');
};
</script>
