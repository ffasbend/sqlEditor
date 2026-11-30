// src/source-sanity.test.js
// Static checks on the source files for mistakes that are valid JavaScript but
// silently break the app, e.g. a URL pasted over a statement: `https://x.y/z();`
// parses as the label `https:` followed by a `//` comment, so the call is lost
// without any error (this removed loadInitialTables() in v1.0.10).
import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const SRC_DIR = fileURLToPath(new URL('.', import.meta.url))

/**
 * Recursively lists all .js, .ts and .vue source files (tests excluded).
 * @param {string} dir - Directory to scan.
 * @returns {string[]} Absolute file paths.
 */
const listSourceFiles = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return listSourceFiles(path)
    return /\.(js|ts|vue)$/.test(name) && !/\.test\.(js|ts)$/.test(name) ? [path] : []
  })

describe('source sanity', () => {
  it('has no URL pasted as a statement (label + comment)', () => {
    const offenders = listSourceFiles(SRC_DIR).flatMap((file) =>
      readFileSync(file, 'utf-8')
        .split('\n')
        .map((line, i) => ({ file, line: i + 1, text: line.trim() }))
        .filter(({ text }) => /^https?:\/\//.test(text))
    )
    expect(offenders).toEqual([])
  })
})
