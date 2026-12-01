// src/utils/exams.test.ts
// Checks the exam files in src/databases/exams/ as the app gets them (exams.ts, with the
// `?exam-title` import of vite.config.js): every file is listed, follows the naming rule,
// has the name of its first line, and loads with foreign keys enforced; a file that
// turns foreign keys off (e.g. `PRAGMA foreign_keys=OFF` from an export) fails.
import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import initSqlJs from 'sql.js'
import exams from './exams'
import { examDateKey, examTitle } from './examFiles'
import { CurrentDB } from '../classes/CurrentDB'

const EXAMS_DIR = fileURLToPath(new URL('../databases/exams/', import.meta.url))

/** The exam files on disk. */
const files = readdirSync(EXAMS_DIR).filter((name) => name.endsWith('.sql'))

describe('exam databases', async () => {
  // In Node, sql.js loads its wasm binary from node_modules by itself.
  const SQL = await initSqlJs()

  it('lists every file once, newest first', () => {
    expect(files.length).toBeGreaterThan(0)
    expect(exams.map((e) => e.file).sort()).toEqual([...files].sort())
    const keys = exams.map((e) => examDateKey(e.file) ?? 0)
    expect(keys).toEqual([...keys].sort((a, b) => b - a))
  })

  for (const file of files) {
    const sql = readFileSync(EXAMS_DIR + file, 'utf-8')

    describe(file, () => {
      it('follows the naming rule YYYY-MM-description.sql (or a month name)', () => {
        expect(examDateKey(file), `rename ${file}, e.g. 2025-09-hotel.sql`).not.toBeNull()
      })

      it('is listed with the name of its first line', () => {
        expect(exams.find((e) => e.file === file)?.name).toBe(examTitle(file, sql))
      })

      it('loads its SQL on demand, with all tables and foreign keys still enforced', async () => {
        const exam = exams.find((e) => e.file === file)
        expect(await exam?.load()).toBe(sql)

        const db = new SQL.Database()
        db.run('PRAGMA foreign_keys = ON;') // as in the app (database.ts)
        db.run(sql)
        expect(db.exec('PRAGMA foreign_key_check')).toEqual([])
        expect(db.exec('PRAGMA foreign_keys')[0].values[0][0], 'the file turns foreign keys off').toBe(1)
        expect(new CurrentDB(db).tables.length).toBeGreaterThan(0)
        db.close()
      })
    })
  }
})
