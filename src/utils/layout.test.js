// src/utils/layout.test.js
// Unit tests for the resizable layout sizes (limits and storage).
import { describe, it, expect } from 'vitest'
import {
  clampColumnWidth,
  clampEditorRatio,
  loadLayout,
  saveLayout,
  defaultLayout,
  LAYOUT_STORAGE_KEY,
  MIN_SIDE_WIDTH,
} from './layout.js'

/** Minimal in-memory localStorage. */
const memoryStorage = (initial = {}) => {
  const data = { ...initial }
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v) },
    data,
  }
}

/** A storage whose every access throws (blocked site data). */
const throwingStorage = {
  getItem: () => { throw new Error('blocked') },
  setItem: () => { throw new Error('blocked') },
}

describe('clampColumnWidth', () => {
  it.each([
    ['within limits', 250, 1400, 300, 250],
    ['below the minimum', 50, 1400, 300, MIN_SIDE_WIDTH],
    ['keeps 300 px for the middle', 1200, 1400, 300, 800],
    ['other side collapsed (40 px)', 2000, 1400, 40, 1060],
    ['rounds to whole px', 250.6, 1400, 300, 251],
    ['window too narrow: minimum', 400, 500, 300, MIN_SIDE_WIDTH],
  ])('%s', (_, width, container, other, expected) => {
    expect(clampColumnWidth(width, container, other)).toBe(expected)
  })
})

describe('clampEditorRatio', () => {
  it.each([[0.5, 0.5], [0.05, 0.15], [0.95, 0.85], [0.3333333, 0.333]])('%s → %s', (ratio, expected) => {
    expect(clampEditorRatio(ratio)).toBe(expected)
  })
})

describe('loadLayout / saveLayout', () => {
  it('returns the defaults when nothing is stored', () => {
    expect(loadLayout(memoryStorage())).toEqual(defaultLayout())
  })

  it('saves and loads the sizes', () => {
    const storage = memoryStorage()
    saveLayout(storage, { left: 260, right: null, editor: 0.4 })
    expect(loadLayout(storage)).toEqual({ left: 260, right: null, editor: 0.4 })
  })

  it('ignores invalid values', () => {
    const storage = memoryStorage({ [LAYOUT_STORAGE_KEY]: '{"left":"x","right":20,"editor":3}' })
    expect(loadLayout(storage)).toEqual({ left: null, right: null, editor: 0.85 })
  })

  it.each([
    ['broken JSON', memoryStorage({ [LAYOUT_STORAGE_KEY]: '{' })],
    ['blocked storage', throwingStorage],
    ['no storage', undefined],
  ])('falls back to the defaults: %s', (_, storage) => {
    expect(loadLayout(storage)).toEqual(defaultLayout())
    expect(() => saveLayout(storage, defaultLayout())).not.toThrow()
  })
})
