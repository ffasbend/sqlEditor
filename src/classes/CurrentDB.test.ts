// src/classes/CurrentDB.test.ts
// Builds a CurrentDB for every sample database in dbs.js, so a broken sample SQL
// script or a CurrentDB regression (empty table panels) is caught offline.
import { describe, it, expect } from 'vitest'
import initSqlJs from 'sql.js'
import dbs from '../utils/dbs'
import { CurrentDB, quoteIdentifier } from './CurrentDB'

describe('CurrentDB with sample databases', async () => {
  // In Node, sql.js loads its wasm binary from node_modules by itself.
  const SQL = await initSqlJs()

  for (const { label, value } of dbs) {
    it(`loads all tables of "${label}"`, () => {
      const db = new SQL.Database()
      db.run(value)
      const tableCount = db.exec("SELECT count(*) FROM sqlite_master WHERE type='table'")[0].values[0][0]

      const current = new CurrentDB(db)

      expect(current.tables.length).toBe(tableCount)
      expect(current.tables.length).toBeGreaterThan(0)
    })
  }
})

describe('CurrentDB with unusual tables', async () => {
  const SQL = await initSqlJs()

  /**
   * Builds a CurrentDB from a SQL script.
   * @param sql - Script creating the tables.
   * @returns The loaded CurrentDB.
   */
  const load = (sql: string) => {
    const db = new SQL.Database()
    db.run(sql)
    return new CurrentDB(db)
  }

  // Bug before v1.1.2: table names were put into SQL as '<name>', so a quote in
  // a table name (e.g. created by a student) broke the table panels.
  it('loads tables whose names contain quotes', () => {
    const current = load(`
      CREATE TABLE "O'Brien" (id INTEGER PRIMARY KEY, name TEXT);
      INSERT INTO "O'Brien" VALUES (1, 'x');
      CREATE TABLE "Say ""hi""" (id INTEGER, ref INTEGER REFERENCES "O'Brien"(id));
      INSERT INTO "Say ""hi""" VALUES (7, 1);
    `)
    const names = current.tables.map((t) => t.tableName).sort()
    expect(names).toEqual(['O\'Brien', 'Say "hi"'])
    const say = current.tables.find((t) => t.tableName === 'Say "hi"')!
    expect(say.values).toEqual([[7, 1]])
    expect(say.columns.find((c) => c.name === 'ref')!.fk?.referencedTable).toBe("O'Brien")
  })

  it('loads an empty table', () => {
    const current = load('CREATE TABLE empty (a INTEGER, b TEXT);')
    expect(current.tables.map((t) => t.tableName)).toEqual(['empty'])
    expect(current.tables[0].columns.map((c) => c.name)).toEqual(['a', 'b'])
    expect(current.tables[0].values).toEqual([])
  })
})

describe('quoteIdentifier', () => {
  it('wraps a name in double quotes and doubles inner double quotes', () => {
    expect(quoteIdentifier('employees')).toBe('"employees"')
    expect(quoteIdentifier("O'Brien")).toBe('"O\'Brien"')
    expect(quoteIdentifier('Say "hi"')).toBe('"Say ""hi"""')
  })
})
