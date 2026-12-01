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

<script setup lang="ts">
// A draggable divider between two areas. It does not size anything itself: it reports
// how far it was dragged and the parent changes the sizes.
// - orientation "vertical": a vertical line between columns, dragged left/right
// - orientation "horizontal": a horizontal line between rows, dragged up/down
// Pointer drag (mouse, pen, touch), arrow keys (KEY_STEP px) and double-click (reset).
import { ref } from 'vue';
import { KEY_STEP } from '../utils/layout';

const props = withDefaults(defineProps<{
  /** 'vertical' (between columns) or 'horizontal' (between rows). */
  orientation?: 'vertical' | 'horizontal';
  /** Accessible name and tooltip, e.g. "Resize the table structure". */
  label?: string;
}>(), { orientation: 'vertical', label: 'Resize' });

const emit = defineEmits<{
  /** A drag begins (the parent measures the current sizes). */
  start: [];
  /** Px moved since start (x for vertical, y for horizontal handles). */
  move: [delta: number];
  /** The drag ended (the parent saves the sizes). */
  end: [];
  /** Double-click: back to the default size. */
  reset: [];
}>();

const dragging = ref(false);
let startPos = 0;

/** Position along the drag axis. */
const axisPos = (event: PointerEvent): number =>
  (props.orientation === 'vertical' ? event.clientX : event.clientY);

/** Starts a drag; pointer capture keeps the events coming even over the editor. */
const onPointerDown = (event: PointerEvent) => {
  if (event.button !== 0) return;
  event.preventDefault();
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  dragging.value = true;
  startPos = axisPos(event);
  document.body.classList.add(`is-resizing-${props.orientation}`);
  emit('start');
};

/** Reports the distance moved since the start of the drag. */
const onPointerMove = (event: PointerEvent) => {
  if (dragging.value) emit('move', axisPos(event) - startPos);
};

/** Ends the drag. */
const onPointerUp = (event: PointerEvent) => {
  if (!dragging.value) return;
  dragging.value = false;
  const target = event.currentTarget as HTMLElement;
  if (target.hasPointerCapture?.(event.pointerId)) {
    target.releasePointerCapture(event.pointerId);
  }
  document.body.classList.remove(`is-resizing-${props.orientation}`);
  emit('end');
};

/** Arrow keys move the divider by KEY_STEP px, as one short drag. */
const onKeyDown = (event: KeyboardEvent) => {
  const keys: Record<string, number> = props.orientation === 'vertical'
    ? { ArrowLeft: -KEY_STEP, ArrowRight: KEY_STEP }
    : { ArrowUp: -KEY_STEP, ArrowDown: KEY_STEP };
  if (!(event.key in keys)) return;
  event.preventDefault();
  emit('start');
  emit('move', keys[event.key]);
  emit('end');
};
</script>
