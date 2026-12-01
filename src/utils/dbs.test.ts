// src/utils/dbs.test.ts
// Checks the list of sample databases against the .sql files in src/databases/.
// (Loading every database with foreign keys enforced is tested in CurrentDB.test.ts.)
import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import dbs from './dbs'

const DATABASES_DIR = fileURLToPath(new URL('../databases/', import.meta.url))
const DBS_SOURCE = readFileSync(fileURLToPath(new URL('./dbs.ts', import.meta.url)), 'utf-8')

/** The .sql files offered in the app (templates/ is not offered). */
const sqlFiles = readdirSync(DATABASES_DIR).filter((name) => name.endsWith('.sql'))

describe('sample databases', () => {
  it('has a file for every entry and an entry for every file', () => {
    expect(dbs).toHaveLength(sqlFiles.length)
    for (const file of sqlFiles) {
      expect(DBS_SOURCE).toContain(`'../databases/${file}?raw'`)
    }
  })

  it('has unique labels and no empty script', () => {
    expect(new Set(dbs.map((db) => db.label)).size).toBe(dbs.length)
    for (const { value } of dbs) expect(value.trim()).not.toBe('')
  })
})
