// src/utils/storage.js
// Safe access to the browser's localStorage. Reading or writing it can throw
// (blocked site data, some private windows, restricted school browsers) or it may
// not exist at all (Node tests); the app must keep working without it, it just
// forgets the query, the layout and the log levels after a reload.

/**
 * Returns window.localStorage, or undefined when it is missing or access is blocked.
 * @returns {Storage|undefined} The storage, if usable.
 */
export const browserStorage = () => {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
};

/**
 * Reads a value without ever throwing.
 * @param {string} key - The storage key.
 * @param {Storage|undefined} [storage] - Storage to use (default: browserStorage()).
 * @returns {string|null} The stored text, or null if missing or unreadable.
 */
export const readItem = (key, storage = browserStorage()) => {
  try {
    return storage?.getItem(key) ?? null;
  } catch {
    return null;
  }
};

/**
 * Stores a value without ever throwing; a failure (blocked storage, quota) is ignored.
 * @param {string} key - The storage key.
 * @param {string} value - The text to store.
 * @param {Storage|undefined} [storage] - Storage to use (default: browserStorage()).
 * @returns {boolean} True if the value was stored.
 */
export const writeItem = (key, value, storage = browserStorage()) => {
  try {
    if (!storage) return false;
    storage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
};
