// src/composables/useResizableLayout.ts
// Resizable PC layout (used by SqlExercise.vue): left / right column width and editor
// height, dragged with the ResizeHandle dividers, limited and remembered with the pure
// functions of utils/layout.ts. The CSS uses the sizes only in the PC layout.
import { computed, ref } from 'vue';
import { clampColumnWidth, clampEditorRatio, loadLayout, saveLayout } from '../utils/layout';
import { browserStorage } from '../utils/storage';

/** A side column. */
export type Side = 'left' | 'right';

/** Sizes measured when a drag starts; moves are relative to them. */
interface DragStart {
  /** Size of the area being resized, in px. */
  size: number;
  /** Size of the container (whole width or middle column height), in px. */
  container: number;
  /** Width of the other side column, in px (column drags only). */
  other: number;
}

/**
 * Creates the layout state, the element refs the template binds with `ref="…"`
 * and the handlers for the ResizeHandle events.
 * @returns Refs, computed classes/style and drag handlers.
 */
export function useResizableLayout() {
  // Whether the left (table structure) / right (available tables) column is collapsed
  // with the ◀ / ▶ buttons. Collapsing keeps the dragged width for reopening.
  const leftCollapsed = ref(false);
  const rightCollapsed = ref(false);

  /** Dragged sizes; null = default size from the CSS. */
  const layout = ref(loadLayout(browserStorage()));

  // Elements measured when a drag starts (bound in the template)
  const sqlContentEl = ref<HTMLElement | null>(null);
  const leftSideEl = ref<HTMLElement | null>(null);
  const rightSideEl = ref<HTMLElement | null>(null);
  const middleEl = ref<HTMLElement | null>(null);
  const editorAreaEl = ref<HTMLElement | null>(null);

  /** Classes telling the CSS which sizes were set by dragging. */
  const layoutClasses = computed(() => ({
    'has-left-width': layout.value.left !== null,
    'has-right-width': layout.value.right !== null,
    'has-editor-height': layout.value.editor !== null,
  }));

  /** CSS variables with the dragged sizes. */
  const layoutStyle = computed(() => ({
    '--left-width': layout.value.left !== null ? `${layout.value.left}px` : undefined,
    '--right-width': layout.value.right !== null ? `${layout.value.right}px` : undefined,
    '--editor-height': layout.value.editor !== null ? `${layout.value.editor * 100}%` : undefined,
  }));

  let dragStart: DragStart | null = null;

  /**
   * Measures the columns when a column divider drag starts.
   * @param side - The column being resized.
   */
  const startColumnDrag = (side: Side) => {
    const own = side === 'left' ? leftSideEl.value : rightSideEl.value;
    const other = side === 'left' ? rightSideEl.value : leftSideEl.value;
    if (!own || !other || !sqlContentEl.value) return;
    dragStart = {
      size: own.getBoundingClientRect().width,
      other: other.getBoundingClientRect().width,
      container: sqlContentEl.value.getBoundingClientRect().width,
    };
  };

  /**
   * Resizes a column while its divider is dragged.
   * @param side - The column being resized.
   * @param delta - Px moved to the right since the drag started.
   */
  const moveColumn = (side: Side, delta: number) => {
    if (!dragStart) return;
    // The right column grows when its (left-hand) divider moves to the left.
    const wanted = side === 'left' ? dragStart.size + delta : dragStart.size - delta;
    layout.value = { ...layout.value, [side]: clampColumnWidth(wanted, dragStart.container, dragStart.other) };
  };

  /** Measures the editor and the middle column when the editor/output divider drag starts. */
  const startEditorDrag = () => {
    if (!editorAreaEl.value || !middleEl.value) return;
    dragStart = {
      size: editorAreaEl.value.getBoundingClientRect().height,
      container: middleEl.value.getBoundingClientRect().height,
      other: 0,
    };
  };

  /**
   * Resizes the editor (and the output below it) while the divider is dragged.
   * @param delta - Px moved down since the drag started.
   */
  const moveEditor = (delta: number) => {
    if (!dragStart || dragStart.container <= 0) return;
    layout.value = { ...layout.value, editor: clampEditorRatio((dragStart.size + delta) / dragStart.container) };
  };

  /** Remembers the sizes after a drag. */
  const persistLayout = () => {
    dragStart = null;
    saveLayout(browserStorage(), layout.value);
  };

  /**
   * Double-click on a divider: back to the default size.
   * @param part - The size to reset.
   */
  const resetLayout = (part: Side | 'editor') => {
    layout.value = { ...layout.value, [part]: null };
    saveLayout(browserStorage(), layout.value);
  };

  return {
    leftCollapsed,
    rightCollapsed,
    sqlContentEl,
    leftSideEl,
    rightSideEl,
    middleEl,
    editorAreaEl,
    layoutClasses,
    layoutStyle,
    startColumnDrag,
    moveColumn,
    startEditorDrag,
    moveEditor,
    persistLayout,
    resetLayout,
  };
}
