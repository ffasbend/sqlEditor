// src/classes/Logger.test.ts
// Unit tests for the Logger's stored log levels (localStorage may be blocked or broken).
import { describe, it, expect, vi, afterEach } from 'vitest'
import { Logger } from './Logger'

/** Minimal in-memory localStorage. */
const memoryStorage = (initial: Record<string, string> = {}) => {
  const data: Record<string, string> = { ...initial }
  return {
    getItem: (key: string) => (key in data ? data[key] : null),
    setItem: (key: string, value: string) => { data[key] = String(value) },
    data,
  }
}

/** A storage whose every access throws, like blocked site data. */
const throwingStorage = {
  getItem: () => { throw new Error('SecurityError') },
  setItem: () => { throw new Error('SecurityError') },
}

const DEFAULT_LEVELS = { success: true, error: false, info: false, debug: false }

afterEach(() => vi.unstubAllGlobals())

describe('Logger levels', () => {
  // Bug before v1.1.2: with blocked storage the Logger constructor threw, and since
  // the logger is created when the app loads, the whole app failed to start.
  it('starts with default levels when localStorage is blocked', () => {
    vi.stubGlobal('window', { localStorage: throwingStorage })
    vi.stubGlobal('localStorage', throwingStorage)
    const logger = new Logger()
    expect(logger.getLevels()).toEqual(DEFAULT_LEVELS)
    expect(() => logger.setLevel('debug', true)).not.toThrow()
    expect(logger.getLevels().debug).toBe(true)
  })

  it('reads and saves the levels', () => {
    const storage = memoryStorage({ loggerLevels: JSON.stringify({ ...DEFAULT_LEVELS, error: true }) })
    vi.stubGlobal('window', { localStorage: storage })
    const logger = new Logger()
    expect(logger.getLevels().error).toBe(true)
    logger.setLevel('info', true)
    expect(JSON.parse(storage.data.loggerLevels).info).toBe(true)
  })

  it('uses the defaults for broken or partial stored levels', () => {
    vi.stubGlobal('window', { localStorage: memoryStorage({ loggerLevels: '{broken' }) })
    expect(new Logger().getLevels()).toEqual(DEFAULT_LEVELS)

    vi.stubGlobal('window', { localStorage: memoryStorage({ loggerLevels: '{"debug":true,"x":1}' }) })
    expect(new Logger().getLevels()).toEqual({ ...DEFAULT_LEVELS, debug: true })
  })
})
