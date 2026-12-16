// src/classes/CurrentDB.test.ts
// Builds a CurrentDB for every sample database in dbs.ts, so a broken sample SQL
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
      db.run('PRAGMA foreign_keys = ON;') // as in the app (database.ts): the data must be consistent
      db.run(value)
      expect(db.exec('PRAGMA foreign_key_check')).toEqual([])
      const tableCount = db.exec("SELECT count(*) FROM sqlite_master WHERE type='table'")[0].values[0][0]

      const current = new CurrentDB(db)

      expect(current.tables.length).toBe(tableCount)
      expect(current.tables.length).toBeGreaterThan(0)
    })

    it(`gives every table of "${label}" a primary key`, () => {
      const db = new SQL.Database()
      db.run(value)
      const tables = db.exec("SELECT name FROM sqlite_master WHERE type='table'")[0].values.map(([name]) => String(name))
      // PRAGMA table_info: column 5 ("pk") is > 0 for the columns of the primary key.
      const withoutKey = tables.filter((name) =>
        !(db.exec(`PRAGMA table_info(${quoteIdentifier(name)})`)[0]?.values ?? []).some((col) => Number(col[5]) > 0))
      expect(withoutKey).toEqual([])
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

describe('CurrentDB foreign keys', async () => {
  const SQL = await initSqlJs()

  // Bug before v1.1.2 (found by the type check): `REFERENCES Client` without a column
  // gave the referenced column NULL, so the tooltip showed "Client > null".
  it('uses the primary key when a foreign key names no column', () => {
    const db = new SQL.Database()
    db.run(`
      CREATE TABLE Client (NumClient INTEGER PRIMARY KEY, Nom TEXT);
      CREATE TABLE Pair (a INTEGER, b INTEGER, PRIMARY KEY (b, a));
      CREATE TABLE Compte (NumCompte INTEGER PRIMARY KEY, NumClient INTEGER,
        FOREIGN KEY (NumClient) REFERENCES Client);
      CREATE TABLE UsesPair (x INTEGER, y INTEGER, FOREIGN KEY (x, y) REFERENCES Pair);
    `)
    const current = new CurrentDB(db)
    const fk = (table: string, column: string) =>
      current.tables.find((t) => t.tableName === table)!.columns.find((c) => c.name === column)!.fk

    expect(fk('Compte', 'NumClient')).toMatchObject({ referencedTable: 'Client', referencedColumn: 'NumClient' })
    // composite key: all key columns in key order
    expect(fk('UsesPair', 'x')!.referencedColumn).toBe('b, a')
  })

  it('shows Client > NumClient in the sample database "Compte Banque"', () => {
    const sample = dbs.find(({ label }) => label.includes('Compte Banque'))!
    const db = new SQL.Database()
    db.run(sample.value)
    const compte = new CurrentDB(db).tables.find((t) => t.tableName === 'Compte')!
    const fk = compte.columns.find((c) => c.name === 'NumClient')!.fk!
    expect(`${fk.referencedTable} > ${fk.referencedColumn}`).toBe('Client > NumClient')
  })

  it('loads a database without tables', () => {
    expect(new CurrentDB(new SQL.Database()).tables).toEqual([])
  })
})

describe('CurrentDB.describeName', async () => {
  const SQL = await initSqlJs()
  const db = new SQL.Database()
  db.run('CREATE TABLE Livre (Titre TEXT, Prix REAL);')
  const current = new CurrentDB(db)

  it('finds a column or a table by its name in any case, as defined', () => {
    expect(current.describeName('prix')).toEqual({ kind: 'column', name: 'Prix' })
    expect(current.describeName('LIVRE')).toEqual({ kind: 'table', name: 'Livre' })
  })

  it('returns null for an unknown name', () => {
    expect(current.describeName('Prix minimum')).toBeNull()
  })
})
