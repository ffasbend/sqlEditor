// src/utils/storage.test.ts
// Unit tests for the safe localStorage helpers.
import { describe, it, expect, vi, afterEach } from 'vitest'
import { browserStorage, readItem, writeItem } from './storage'
import { memoryStorage, throwingStorage } from './testStorage'

afterEach(() => vi.unstubAllGlobals())

describe('browserStorage', () => {
  it('returns window.localStorage when available', () => {
    const storage = memoryStorage()
    vi.stubGlobal('window', { localStorage: storage })
    expect(browserStorage()).toBe(storage)
  })

  it('returns undefined when accessing localStorage throws', () => {
    vi.stubGlobal('window', { get localStorage() { throw new Error('SecurityError') } })
    expect(browserStorage()).toBeUndefined()
  })

  it('returns undefined without a window (Node)', () => {
    vi.stubGlobal('window', undefined)
    expect(browserStorage()).toBeUndefined()
  })
})

describe('readItem / writeItem', () => {
  it('stores and reads a value', () => {
    const storage = memoryStorage()
    expect(writeItem('k', 'v', storage)).toBe(true)
    expect(readItem('k', storage)).toBe('v')
    expect(readItem('missing', storage)).toBeNull()
  })

  it('never throws on blocked or missing storage', () => {
    expect(writeItem('k', 'v', throwingStorage)).toBe(false)
    expect(readItem('k', throwingStorage)).toBeNull()
    expect(writeItem('k', 'v', undefined)).toBe(false)
    expect(readItem('k', undefined)).toBeNull()
  })
})
