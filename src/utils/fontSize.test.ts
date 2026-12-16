// @vitest-environment happy-dom
// src/utils/fontSize.test.ts
// Unit tests for the font size setting: presets, stored value, the scale set on the page
// and the Monaco font size. (The stylesheet side is checked in src/fontSizeStyles.test.ts.)
import { describe, it, expect, afterEach } from 'vitest'
import {
  FONT_SIZE_PRESETS, FONT_SIZE_STORAGE_KEY, applyFontSize, editorFontSize, fontSizeId,
  fontSizePreset, loadFontSize, setFontSize,
} from './fontSize'
import { memoryStorage, throwingStorage } from './testStorage'

afterEach(() => {
  fontSizeId.value = 'normal'
  document.documentElement.style.removeProperty('--font-scale')
})

describe('font size presets', () => {
  it('offers four presets, smallest first, with normal = scale 1', () => {
    expect(FONT_SIZE_PRESETS.map((p) => p.id)).toEqual(['small', 'normal', 'large', 'xlarge'])
    const scales = FONT_SIZE_PRESETS.map((p) => p.scale)
    expect([...scales].sort((a, b) => a - b)).toEqual(scales)
    expect(fontSizePreset('normal').scale).toBe(1)
  })

  it('falls back to normal for missing or unknown ids', () => {
    expect(fontSizePreset(null).id).toBe('normal')
    expect(fontSizePreset('huge').id).toBe('normal')
  })

  it('keeps the editor at 14 px for normal and scales it for the others', () => {
    expect(editorFontSize('normal')).toBe(14)
    expect(editorFontSize('small')).toBe(12)
    expect(editorFontSize('large')).toBe(16)
    expect(editorFontSize('xlarge')).toBe(18)
  })
})

describe('stored font size', () => {
  it('reads the stored preset', () => {
    expect(loadFontSize(memoryStorage({ [FONT_SIZE_STORAGE_KEY]: 'large' }))).toBe('large')
  })

  it('gives normal when nothing, something unknown or nothing readable is stored', () => {
    expect(loadFontSize(memoryStorage())).toBe('normal')
    expect(loadFontSize(memoryStorage({ [FONT_SIZE_STORAGE_KEY]: '{broken' }))).toBe('normal')
    expect(loadFontSize(throwingStorage)).toBe('normal')
    expect(loadFontSize(undefined)).toBe('normal')
  })
})

describe('setFontSize', () => {
  it('saves the preset, updates the shared state and scales the page', () => {
    const storage = memoryStorage()
    setFontSize('xlarge', storage)
    expect(storage.data[FONT_SIZE_STORAGE_KEY]).toBe('xlarge')
    expect(fontSizeId.value).toBe('xlarge')
    expect(document.documentElement.style.getPropertyValue('--font-scale')).toBe('1.25')
  })

  it('still changes the size when the storage is blocked', () => {
    setFontSize('small', throwingStorage)
    expect(fontSizeId.value).toBe('small')
    expect(document.documentElement.style.getPropertyValue('--font-scale')).toBe('0.875')
  })

  it('applyFontSize sets the scale on the given element', () => {
    const element = document.createElement('div')
    applyFontSize('large', element)
    expect(element.style.getPropertyValue('--font-scale')).toBe('1.125')
  })
})
