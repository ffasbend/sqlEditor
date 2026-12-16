// src/composables/useQueryRunner.test.ts
// Tests of the query runner (live updates, Run SQL, parameters, messages) on a real
// sql.js database in Node; the editor text and the parameter question are plain functions.
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest'
import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js'
import { registerAccessFunctions } from '../utils/accessSql'
import { useQueryRunner, MESSAGES, type QueryRunnerOptions } from './useQueryRunner'

// Keep the test output quiet (the logger writes successful queries to the console).
vi.mock('../utils/logger', () => ({
  logger: { debug: vi.fn(), info: vi.fn(), success: vi.fn(), error: vi.fn() },
}))

const SCRIPT = `
  CREATE TABLE Client (Num INTEGER PRIMARY KEY, Nom TEXT, Ville TEXT);
  INSERT INTO Client VALUES (1, 'Muller', 'Lux'), (2, 'Schmit', 'Esch'), (3, 'Weber', 'Lux');
`

let SQL: SqlJsStatic

beforeAll(async () => {
  SQL = await initSqlJs()
})

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

/**
 * Creates a runner with an editor text that the test can change.
 * @param overrides - Options to replace (e.g. `askParameters`).
 * @returns The runner, a setter for the editor text and the database holder.
 */
const setup = (overrides: Partial<QueryRunnerOptions> = {}) => {
  let sql = ''
  let db: Database | null = null
  const runner = useQueryRunner({
    getSql: () => sql,
    getDatabase: () => db,
    openDatabase: async (script) => {
      db?.close()
      db = registerAccessFunctions(new SQL.Database())
      db.run(script)
      return db
    },
    askParameters: async () => null,
    liveDelayMs: 10,
    ...overrides,
  })
  /** Sets the editor text and lets the live update run. */
  const type = (text: string) => {
    sql = text
    runner.onQueryChange()
    vi.advanceTimersByTime(10)
  }
  return { runner, type, setSql: (text: string) => { sql = text }, getDb: () => db }
}

describe('useQueryRunner', () => {
  it('reports a missing database', async () => {
    const { runner } = setup()
    await runner.runQuery(false)
    expect(runner.feedback.value).toBe('Database not initialized.')
    expect(runner.feedbackKind.value).toBe('error')
  })

  it('selects a database: table panels filled, no status message', async () => {
    const { runner } = setup()
    await runner.selectDatabase(SCRIPT)
    vi.advanceTimersByTime(10)
    expect(runner.isDbSelected.value).toBe(true)
    expect(runner.currentDb.value.tables.map((t) => t.tableName)).toEqual(['Client'])
    expect(runner.message.value).toBe('')
  })

  it('runs a SELECT live while typing', async () => {
    const { runner, type } = setup()
    await runner.selectDatabase(SCRIPT)
    type("SELECT Nom FROM Client WHERE Ville = 'Lux'")
    expect(runner.userResult.value?.[0].values).toEqual([['Muller'], ['Weber']])
    expect(runner.liveAutoDisabled.value).toBe(false)
    expect(runner.queryError.value).toBe(false)
  })

  it.each([
    ['DELETE FROM Client', MESSAGES.notSelect],
    ['SELECT 1; SELECT 2', MESSAGES.multipleStatements],
    ['SELECT Nom FROM Client WHERE Num = [Which number]', MESSAGES.parameters],
  ])('does not run %s live', async (sql, expected) => {
    const { runner, type, getDb } = setup()
    await runner.selectDatabase(SCRIPT)
    type(sql)
    expect(runner.liveAutoDisabled.value).toBe(true)
    expect(runner.message.value).toBe(expected)
    expect(getDb()?.exec('SELECT count(*) FROM Client')[0].values[0][0]).toBe(3) // nothing deleted
    expect(runner.feedback.value).toBe('') // no syntax error
    expect(runner.queryError.value).toBe(false)
  })

  it.each([
    ['SELECT ; * FROM Client', MESSAGES.multipleStatements, 'Statement 1: near ";": syntax error'],
    ['DELET FROM Client', MESSAGES.notSelect, 'near "DELET": syntax error'],
    ['SELECT Nom FORM Client WHERE Num = [Which number]', MESSAGES.parameters, 'near "Client": syntax error'], // FORM is read as an alias of Nom
  ])('shows the syntax error of %s at once, without running it', async (sql, status, error) => {
    const { runner, type, getDb } = setup()
    await runner.selectDatabase(SCRIPT)
    type(sql)
    expect(runner.message.value).toBe(status)
    expect(runner.feedback.value).toBe(error)
    expect(runner.feedbackKind.value).toBe('error')
    expect(runner.queryError.value).toBe(true)
    expect(runner.userResult.value).toBeNull()
    expect(getDb()?.exec('SELECT count(*) FROM Client')[0].values[0][0]).toBe(3)

    type('DELETE FROM Client') // fixed: the error goes away
    expect(runner.feedback.value).toBe('')
    expect(runner.queryError.value).toBe(false)
  })

  it('does not check the syntax when the user switched live updates off', async () => {
    const { runner, type } = setup()
    await runner.selectDatabase(SCRIPT)
    runner.toggleLiveUpdates()
    type('DELET FROM Client')
    expect(runner.message.value).toBe(MESSAGES.userDisabled)
    expect(runner.feedback.value).toBe('')
  })

  it('runs a non-SELECT with Run SQL, shows the affected rows and reloads the tables', async () => {
    const { runner, setSql } = setup()
    await runner.selectDatabase(SCRIPT)
    setSql("INSERT INTO Client VALUES (4, 'Klein', 'Lux')")
    await runner.runQuery(false)
    expect(runner.feedback.value).toBe('1 row(s) affected')
    expect(runner.feedbackKind.value).toBe('success')
    expect(runner.currentDb.value.tables[0].values).toHaveLength(4)
  })

  it('explains a duplicate primary key', async () => {
    const { runner, setSql } = setup()
    await runner.selectDatabase(SCRIPT)
    setSql("INSERT INTO Client VALUES (1, 'Klein', 'Lux')")
    await runner.runQuery(false)
    expect(runner.feedbackKind.value).toBe('error')
    expect(runner.feedback.value).toBe(
      'UNIQUE constraint failed: Client.Num. A record with this Num already exists in Client: ' +
      'the primary key (or a unique field) must not repeat.'
    )
  })

  it('warns about an empty query on Run SQL', async () => {
    const { runner, setSql } = setup()
    await runner.selectDatabase(SCRIPT)
    setSql('  -- only a comment\n')
    await runner.runQuery(false)
    expect(runner.feedback.value).toBe('Query is empty.')
    expect(runner.feedbackKind.value).toBe('warning')
  })

  it('asks all parameters at once, each name once, and runs the filled-in query', async () => {
    const asked: string[][] = []
    const { runner, setSql } = setup({
      askParameters: async (names) => { asked.push(names); return { Town: 'Lux' } },
    })
    await runner.selectDatabase(SCRIPT)
    setSql('SELECT Nom FROM Client WHERE Ville = [Town] OR Ville = [Town] ORDER BY Nom')
    await runner.runQuery(false)
    expect(asked).toEqual([['Town']])
    expect(runner.userResult.value?.[0].values).toEqual([['Muller'], ['Weber']])
  })

  it('stops a parameter query when the user cancels', async () => {
    const { runner, setSql } = setup({ askParameters: async () => null })
    await runner.selectDatabase(SCRIPT)
    setSql('SELECT Nom FROM Client WHERE Num = [Which number]')
    await runner.runQuery(false)
    expect(runner.feedback.value).toBe('Query cancelled.')
    expect(runner.feedbackKind.value).toBe('warning')
  })

  it('reports an error in red and can run the same query again with other values', async () => {
    let answer = '#13/40/2023#' // impossible date → AccessSqlError (the dialog normally catches it first)
    const { runner, setSql } = setup({ askParameters: async () => ({ 'Which number': answer }) })
    await runner.selectDatabase(SCRIPT)
    setSql('SELECT Nom FROM Client WHERE Num = [Which number]')
    await runner.runQuery(false)
    expect(runner.queryError.value).toBe(true)
    expect(runner.feedbackKind.value).toBe('error')
    expect(runner.feedback.value).toMatch(/Invalid date/)

    answer = '2'
    await runner.runQuery(false)
    expect(runner.queryError.value).toBe(false)
    expect(runner.userResult.value?.[0].values).toEqual([['Schmit']])
  })

  it('offers the last values again for the same query only, in memory', async () => {
    const previous: Record<string, string>[] = []
    const { runner, setSql } = setup({
      askParameters: async (_names, prev) => { previous.push(prev); return { Town: 'Esch' } },
    })
    await runner.selectDatabase(SCRIPT)
    setSql('SELECT Nom FROM Client WHERE Ville = [Town]')
    await runner.runQuery(false)
    // same query, other spacing and a comment: still the same query
    setSql('SELECT Nom  FROM Client\n-- my query\nWHERE Ville = [Town]')
    await runner.runQuery(false)
    // edited query: starts empty
    setSql('SELECT Num FROM Client WHERE Ville = [Town]')
    await runner.runQuery(false)
    expect(previous).toEqual([{}, { Town: 'Esch' }, {}])
  })

  it('notes when a column name is used as a value ([nom] is the column, not a parameter)', async () => {
    const { runner, type } = setup()
    await runner.selectDatabase(SCRIPT)
    type('SELECT * FROM Client WHERE Ville = [ville]')
    expect(runner.nameWarning.value).toBe(
      'Note: [ville] is the column Ville, not a parameter. If you want to enter a value, ' +
      'use a name that is not a table or column name, e.g. [Enter ville].'
    )
    type('SELECT * FROM Client WHERE Ville = [nom] OR Nom = [ville] OR Num = [num]')
    expect(runner.nameWarning.value).toMatch(/^Note: \[nom\] is the column Nom, .* \(also: \[ville\], \[num\]\)$/)
    type('SELECT * FROM Client WHERE Ville = [Town]')
    expect(runner.nameWarning.value).toBe('')
  })

  it('does not run live when the user switched live updates off; on runs again', async () => {
    const { runner, type } = setup()
    await runner.selectDatabase(SCRIPT)
    runner.toggleLiveUpdates()
    expect(runner.message.value).toBe(MESSAGES.userDisabled)
    type('SELECT Nom FROM Client WHERE Num = 1')
    expect(runner.userResult.value).toBeNull()

    runner.toggleLiveUpdates()
    vi.advanceTimersByTime(10)
    expect(runner.userResult.value?.[0].values).toEqual([['Muller']])
  })
})
