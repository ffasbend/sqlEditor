// src/utils/database.test.ts
// Unit tests for database.ts (the MS Access conversions are tested in accessSql.test.ts).
import { describe, it, expect, vi } from 'vitest'

// Wraps the real sql.js loader to count how often it is called. In Node, sql.js
// finds its wasm binary by itself, so the browser locateFile option is dropped.
const loader = vi.hoisted(() => ({ calls: 0 }))
vi.mock('sql.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('sql.js')>()
  return {
    default: () => {
      loader.calls++
      return actual.default()
    },
  }
})

const { SQL_WASM_URL, initDatabase, getDatabase } = await import('./database')

describe('SQL_WASM_URL', () => {
  // Regression: a wasm binary from a CDN can belong to another sql.js version
  // (LinkError in the browser). It must come from the installed package.
  it('points to the bundled wasm of the installed sql.js, not to a CDN', () => {
    expect(SQL_WASM_URL).not.toMatch(/^https?:/)
    expect(SQL_WASM_URL).toMatch(/sql\.js\/dist\/sql-wasm-browser\.wasm$/)
  })
})

describe('initDatabase', () => {
  it('creates the database from the SQL script and makes it current', async () => {
    const db = await initDatabase('CREATE TABLE t (a); INSERT INTO t VALUES (1);')
    expect(getDatabase()).toBe(db)
    expect(db.exec('SELECT a FROM t')[0].values).toEqual([[1]])
  })

  // Bug before v1.1.2: every database switch loaded sql.js again and left the
  // previous database open, so its wasm memory was never freed.
  // Referential integrity as in MS Access: a row may only refer to an existing record,
  // and a referenced record cannot be deleted. SQLite does not enforce foreign keys
  // unless asked to.
  it('enforces foreign keys', async () => {
    const db = await initDatabase(`
      CREATE TABLE Client (Num INTEGER PRIMARY KEY);
      CREATE TABLE Compte (Nr INTEGER PRIMARY KEY, Num INTEGER REFERENCES Client(Num));
      INSERT INTO Client VALUES (1); INSERT INTO Compte VALUES (10, 1);
    `)
    expect(db.exec('PRAGMA foreign_keys')[0].values).toEqual([[1]])
    expect(() => db.run('INSERT INTO Compte VALUES (11, 99)')).toThrow(/FOREIGN KEY constraint failed/)
    expect(() => db.run('DELETE FROM Client WHERE Num = 1')).toThrow(/FOREIGN KEY constraint failed/)
    expect(() => db.run('INSERT INTO Compte VALUES (12, NULL)')).not.toThrow() // no reference: allowed
  })

  it('refuses a SQL script whose data breaks a foreign key', async () => {
    await expect(initDatabase(`
      CREATE TABLE Client (Num INTEGER PRIMARY KEY);
      CREATE TABLE Compte (Nr INTEGER PRIMARY KEY, Num INTEGER REFERENCES Client(Num));
      INSERT INTO Compte VALUES (10, 99);
    `)).rejects.toThrow(/FOREIGN KEY constraint failed/)
  })

  it('loads sql.js only once and closes the previous database', async () => {
    const first = await initDatabase('CREATE TABLE t (a);')
    const callsAfterFirst = loader.calls
    const second = await initDatabase('CREATE TABLE u (b);')

    expect(loader.calls).toBe(callsAfterFirst)
    expect(loader.calls).toBe(1)
    expect(getDatabase()).toBe(second)
    // sql.js throws "Database closed" on a closed database
    expect(() => first.exec('SELECT 1')).toThrow(/closed/i)
    expect(second.exec("SELECT name FROM sqlite_master")[0].values).toEqual([['u']])
  })
})
