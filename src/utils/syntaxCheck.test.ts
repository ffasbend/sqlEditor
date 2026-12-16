// src/utils/syntaxCheck.test.ts
// Tests of findSyntaxError on a real sql.js database: syntax errors are found in any
// statement, other compile errors are not reported, and nothing is ever run.
import { describe, it, expect, beforeEach } from 'vitest'
import initSqlJs, { type Database } from 'sql.js'
import { findSyntaxError } from './syntaxCheck'

const SQL = await initSqlJs()
let db: Database

beforeEach(() => {
  db = new SQL.Database()
  db.run("CREATE TABLE Employé (Numéro int PRIMARY KEY, Nom text); INSERT INTO Employé VALUES (1, 'Muller')")
})

/** Number of rows of Employé, to check that nothing was run. */
const rowCount = (): unknown => db.exec('SELECT count(*) FROM Employé')[0].values[0][0]

describe('findSyntaxError', () => {
  it.each([
    ['SELECT ; * FROM Employé', 'Statement 1: near ";": syntax error'],
    ['SELECT * FORM Employé; SELECT 1', 'Statement 1: near "FORM": syntax error'],
    ['SELECT 1; SELEC 2', 'Statement 2: near "SELEC": syntax error'],
    ['DELET FROM Employé', 'near "DELET": syntax error'],
    ["UPDATE Employé SET Nom = 'x", "unrecognized token: \"'x\""],
    ['DELETE FROM Employé WHERE', 'incomplete input'],
  ])('reports %s', (sql, expected) => {
    expect(findSyntaxError(db, sql)).toBe(expected)
  })

  it('reports an MS Access conversion error', () => {
    expect(findSyntaxError(db, 'DELETE FROM Employé WHERE Nom = #13/45/2020#')).toMatch(/date/i)
  })

  it.each([
    'SELECT * FROM Employé; DELETE FROM Employé',
    'CREATE TABLE X (a int); INSERT INTO X VALUES (1)', // X does not exist yet: not a syntax error
    'SELECT * FROM Employé WHERE Nom = [Which name]', // a parameter looks like an unknown column
    'SELECT * FROM Missing; SELEC 2', // stops at the first compile error, which is not syntax
    '',
  ])('reports nothing for %s', (sql) => {
    expect(findSyntaxError(db, sql)).toBeNull()
  })

  it('never runs a statement', () => {
    findSyntaxError(db, 'DELETE FROM Employé; INSERT INTO Employé VALUES (2, "x"); DROP TABLE Employé')
    findSyntaxError(db, 'DELETE FROM Employé; SELEC 1')
    expect(rowCount()).toBe(1)
  })
})
