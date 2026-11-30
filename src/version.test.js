// src/version.test.js
// Guards against version drift: package.json is the single source of truth for
// the app version, and changelog.md must document that same version on top.
// If this test fails, fix the versions, never the test.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'

/**
 * Reads a file relative to the project root.
 * @param {string} name - File name relative to the project root.
 * @returns {string} The file content as UTF-8 text.
 */
const readRootFile = (name) => readFileSync(new URL(`../${name}`, import.meta.url), 'utf-8')

describe('app version', () => {
  const pkgVersion = JSON.parse(readRootFile('package.json')).version

  it('is a semantic version in package.json', () => {
    expect(pkgVersion).toMatch(/^\d+\.\d+\.\d+$/)
  })

  it('matches the newest released version in changelog.md', () => {
    const match = readRootFile('changelog.md').match(/^## \[v(\d+\.\d+\.\d+)\]/m)
    expect(match?.[1]).toBe(pkgVersion)
  })

  it('is injected into the app as __APP_VERSION__', () => {
    expect(__APP_VERSION__).toBe(pkgVersion)
  })
})
