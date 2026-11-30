// src/classes/CurrentDB.test.ts
// Builds a CurrentDB for every sample database in dbs.js, so a broken sample SQL
// script or a CurrentDB regression (empty table panels) is caught offline.
import { describe, it, expect } from 'vitest'
import initSqlJs from 'sql.js'
import dbs from '../utils/dbs'
import { CurrentDB } from './CurrentDB'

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
