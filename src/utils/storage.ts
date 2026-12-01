// src/utils/storage.ts
// Safe access to the browser's localStorage. Reading or writing it can throw
// (blocked site data, some private windows, restricted school browsers) or it may
// not exist at all (Node tests); the app must keep working without it, it just
// forgets the query, the layout and the log levels after a reload.

/** The part of the Web Storage API the app uses (window.localStorage or a test fake). */
export type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem'>;

/**
 * Returns window.localStorage, or undefined when it is missing or access is blocked.
 * @returns The storage, if usable.
 */
export const browserStorage = (): Storage | undefined => {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
};

/**
 * Reads a value without ever throwing.
 * @param key - The storage key.
 * @param storage - Storage to use (default: browserStorage()).
 * @returns The stored text, or null if missing or unreadable.
 */
export const readItem = (key: string, storage: KeyValueStorage | undefined = browserStorage()): string | null => {
  try {
    return storage?.getItem(key) ?? null;
  } catch {
    return null;
  }
};

/**
 * Stores a value without ever throwing; a failure (blocked storage, quota) is ignored.
 * @param key - The storage key.
 * @param value - The text to store.
 * @param storage - Storage to use (default: browserStorage()).
 * @returns True if the value was stored.
 */
export const writeItem = (
  key: string,
  value: string,
  storage: KeyValueStorage | undefined = browserStorage()
): boolean => {
  try {
    if (!storage) return false;
    storage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
};
