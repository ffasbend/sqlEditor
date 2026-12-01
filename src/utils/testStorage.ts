// src/utils/testStorage.ts
// Test helpers (used only by *.test.ts files): fake localStorage objects, so tests
// run in Node without a browser.
import type { KeyValueStorage } from './storage'

/** An in-memory storage; `data` exposes the stored texts for checks. */
export type MemoryStorage = KeyValueStorage & { data: Record<string, string> }

/**
 * Creates an in-memory storage.
 * @param initial - Values stored from the start.
 * @returns The storage.
 */
export const memoryStorage = (initial: Record<string, string> = {}): MemoryStorage => {
  const data: Record<string, string> = { ...initial }
  return {
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => { data[key] = String(value) },
    data,
  }
}

/** A storage whose every access throws, like blocked site data. */
export const throwingStorage: KeyValueStorage = {
  getItem: () => { throw new Error('SecurityError') },
  setItem: () => { throw new Error('SecurityError') },
}
