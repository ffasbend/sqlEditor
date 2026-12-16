// src/utils/fontSize.ts
// App-wide font size: four presets chosen in the settings drawer and kept in localStorage.
// All text in style.css is sized in rem, so scaling the root font size (the CSS variable
// --font-scale on <html>) scales the whole app; the Monaco editor ignores CSS and gets
// its pixel size from editorFontSize() instead (SqlEditor.vue watches fontSizeId).
import { ref } from 'vue';
import { readItem, writeItem, type KeyValueStorage, browserStorage } from './storage';

/** The ids of the font size presets. */
export type FontSizeId = 'small' | 'normal' | 'large' | 'xlarge';

/** One preset: its id, the label shown in the settings drawer and the scale factor. */
export interface FontSizePreset {
  id: FontSizeId;
  label: string;
  /** Factor applied to the browser's default font size (1 = as before). */
  scale: number;
}

/** The presets, smallest first (the order of the settings drawer). */
export const FONT_SIZE_PRESETS: readonly FontSizePreset[] = [
  { id: 'small', label: 'Small', scale: 0.875 },
  { id: 'normal', label: 'Normal', scale: 1 },
  { id: 'large', label: 'Large', scale: 1.125 },
  { id: 'xlarge', label: 'Extra large', scale: 1.25 },
];

/** The preset used when nothing (or something unknown) is stored. */
export const DEFAULT_FONT_SIZE: FontSizeId = 'normal';

/** localStorage key of the chosen preset. */
export const FONT_SIZE_STORAGE_KEY = 'fontSize';

/** Monaco's font size in px at the normal preset (the value used before v1.6.0). */
const EDITOR_BASE_FONT_SIZE = 14;

/**
 * Returns the preset with the given id, or the default preset for an unknown id.
 * @param id - A preset id, or any stored text.
 * @returns The matching preset.
 */
export const fontSizePreset = (id: string | null): FontSizePreset =>
  FONT_SIZE_PRESETS.find((preset) => preset.id === id)
  ?? FONT_SIZE_PRESETS.find((preset) => preset.id === DEFAULT_FONT_SIZE)
  ?? FONT_SIZE_PRESETS[1];

/**
 * Returns the Monaco editor font size for a preset, rounded to whole pixels.
 * @param id - The preset id.
 * @returns The font size in px (14 at the normal preset).
 */
export const editorFontSize = (id: FontSizeId): number =>
  Math.round(EDITOR_BASE_FONT_SIZE * fontSizePreset(id).scale);

/**
 * Reads the stored preset; missing, unknown or unreadable values give the default.
 * @param storage - Storage to read (default: the browser's localStorage, if usable).
 * @returns The stored preset id.
 */
export const loadFontSize = (storage: KeyValueStorage | undefined = browserStorage()): FontSizeId =>
  fontSizePreset(readItem(FONT_SIZE_STORAGE_KEY, storage)).id;

/** The current preset, shared by the settings drawer and the SQL editor. */
export const fontSizeId = ref<FontSizeId>(loadFontSize());

/**
 * Sets the root font scale on the page (the CSS variable --font-scale used by style.css).
 * @param id - The preset id.
 * @param root - The element to set it on (default: <html>; tests pass their own).
 */
export const applyFontSize = (id: FontSizeId, root: HTMLElement | undefined = globalThis.document?.documentElement): void => {
  root?.style.setProperty('--font-scale', String(fontSizePreset(id).scale));
};

/**
 * Chooses a preset: applies it to the page and the editor and saves it (a blocked
 * storage is ignored; the size is then forgotten after a reload).
 * @param id - The preset id.
 * @param storage - Storage to write (default: the browser's localStorage, if usable).
 */
export const setFontSize = (id: FontSizeId, storage: KeyValueStorage | undefined = browserStorage()): void => {
  fontSizeId.value = id;
  applyFontSize(id);
  writeItem(FONT_SIZE_STORAGE_KEY, id, storage);
};
