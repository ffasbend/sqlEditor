// src/utils/layout.ts
// Sizes of the resizable PC layout (left / right column width, editor height) and
// how they are limited and remembered. Pure functions, so they can be unit tested.
import type { KeyValueStorage } from './storage';

/** Smallest width of a side column (table structure, available tables), in px. */
export const MIN_SIDE_WIDTH = 150;
/** Smallest width of the middle column (editor and output), in px. */
export const MIN_MIDDLE_WIDTH = 300;
/** Smallest and largest share of the middle column's height used by the editor. */
export const MIN_EDITOR_RATIO = 0.15;
export const MAX_EDITOR_RATIO = 0.85;
/** Pixels moved per arrow key press on a resize handle. */
export const KEY_STEP = 20;
/** localStorage key of the remembered sizes. */
export const LAYOUT_STORAGE_KEY = 'layoutSizes';

/** Sizes of the resizable layout; null = the default size from the CSS. */
export interface LayoutSizes {
  /** Width of the left column in px. */
  left: number | null;
  /** Width of the right column in px. */
  right: number | null;
  /** Editor share of the middle height, 0–1 (default 50 %). */
  editor: number | null;
}

/** @returns The default sizes (everything as defined in the CSS). */
export const defaultLayout = (): LayoutSizes => ({ left: null, right: null, editor: null });

/**
 * Limits a side column width so that both side columns keep MIN_SIDE_WIDTH and the
 * middle column keeps MIN_MIDDLE_WIDTH.
 * @param width - Wanted width in px.
 * @param containerWidth - Width of the whole three-column area in px.
 * @param otherSideWidth - Current width of the other side column in px.
 * @returns The allowed width, rounded to whole px.
 */
export const clampColumnWidth = (width: number, containerWidth: number, otherSideWidth: number): number => {
  const max = containerWidth - otherSideWidth - MIN_MIDDLE_WIDTH;
  if (max <= MIN_SIDE_WIDTH) return MIN_SIDE_WIDTH; // window too narrow: keep the minimum
  return Math.round(Math.min(Math.max(width, MIN_SIDE_WIDTH), max));
};

/**
 * Limits the editor's share of the middle column height.
 * @param ratio - Wanted share, 0–1.
 * @returns The share between MIN_EDITOR_RATIO and MAX_EDITOR_RATIO
 *   (rounded to 0.1 %).
 */
export const clampEditorRatio = (ratio: number): number =>
  Math.round(Math.min(Math.max(ratio, MIN_EDITOR_RATIO), MAX_EDITOR_RATIO) * 1000) / 1000;

/**
 * Reads the remembered sizes. Missing, invalid or unreadable values give the default.
 * @param storage - Usually window.localStorage (may throw or be absent).
 * @returns The sizes.
 */
export const loadLayout = (storage: KeyValueStorage | undefined): LayoutSizes => {
  const sizes = defaultLayout();
  try {
    const saved = JSON.parse(storage?.getItem(LAYOUT_STORAGE_KEY) ?? 'null');
    if (!saved || typeof saved !== 'object') return sizes;
    for (const side of ['left', 'right'] as const) {
      const v = saved[side];
      if (Number.isFinite(v) && v >= MIN_SIDE_WIDTH) sizes[side] = Math.round(v);
    }
    if (Number.isFinite(saved.editor)) sizes.editor = clampEditorRatio(saved.editor);
  } catch {
    // private window, blocked storage or broken JSON: use the defaults
  }
  return sizes;
};

/**
 * Remembers the sizes. Errors (blocked storage) are ignored: resizing still works,
 * it is just not remembered.
 * @param storage - Usually window.localStorage.
 * @param sizes - The sizes to keep.
 */
export const saveLayout = (storage: KeyValueStorage | undefined, sizes: LayoutSizes): void => {
  try {
    storage?.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(sizes));
  } catch {
    // ignored, see above
  }
};
