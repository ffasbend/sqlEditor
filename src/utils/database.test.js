// src/utils/database.test.js
// Unit tests for the MS Access → SQLite conversion functions in database.js.
import { describe, it, expect } from 'vitest'
import {
  replaceMSAccessDateLiterals,
  convertMSAccessDateFunctions,
  convertAccessWildcardsToSQL,
  replaceYesNoInSQL,
  SQL_WASM_URL,
} from './database.js'

describe('replaceMSAccessDateLiterals', () => {
  it('converts #MM/DD/YYYY# to an ISO date string', () => {
    expect(replaceMSAccessDateLiterals('WHERE d = #1/5/2023#')).toBe("WHERE d = '2023-01-05'")
  })

  it('accepts - as separator', () => {
    expect(replaceMSAccessDateLiterals('#12-31-1999#')).toBe("'1999-12-31'")
  })

  it('maps 2-digit years < 50 to 20xx and >= 50 to 19xx', () => {
    expect(replaceMSAccessDateLiterals('#1/1/49#')).toBe("'2049-01-01'")
    expect(replaceMSAccessDateLiterals('#1/1/50#')).toBe("'1950-01-01'")
  })

  it('replaces every date literal in the query', () => {
    expect(replaceMSAccessDateLiterals('BETWEEN #1/1/2020# AND #2/1/2020#'))
      .toBe("BETWEEN '2020-01-01' AND '2020-02-01'")
  })

  it('leaves queries without date literals unchanged', () => {
    expect(replaceMSAccessDateLiterals('SELECT * FROM t')).toBe('SELECT * FROM t')
  })
})

describe('convertMSAccessDateFunctions', () => {
  it('converts YEAR, MONTH and DAY to integer strftime calls', () => {
    expect(convertMSAccessDateFunctions('SELECT YEAR(d), month(d), Day(d) FROM t')).toBe(
      "SELECT CAST(strftime('%Y', d) AS INTEGER), CAST(strftime('%m', d) AS INTEGER), CAST(strftime('%d', d) AS INTEGER) FROM t"
    )
  })

  it('converts NOW() to CURRENT_TIMESTAMP', () => {
    expect(convertMSAccessDateFunctions('SELECT NOW()')).toBe('SELECT CURRENT_TIMESTAMP')
  })

  it('does not touch identifiers that only contain the function name', () => {
    expect(convertMSAccessDateFunctions('SELECT birthday(x) FROM t')).toBe('SELECT birthday(x) FROM t')
  })
})

describe('convertAccessWildcardsToSQL', () => {
  it('replaces * with % and ? with _ inside LIKE patterns', () => {
    expect(convertAccessWildcardsToSQL("WHERE name LIKE 'A*b?'")).toBe("WHERE name LIKE 'A%b_'")
  })

  it('is case-insensitive for LIKE', () => {
    expect(convertAccessWildcardsToSQL("where name like '*x'")).toBe("where name like '%x'")
  })

  it('leaves * outside LIKE patterns unchanged', () => {
    expect(convertAccessWildcardsToSQL('SELECT * FROM t')).toBe('SELECT * FROM t')
  })
})

describe('replaceYesNoInSQL', () => {
  it('replaces YES/NO with 1/0 in WHERE clauses', () => {
    expect(replaceYesNoInSQL('SELECT * FROM t WHERE a = YES AND b = no'))
      .toBe('SELECT * FROM t WHERE a = 1 AND b = 0')
  })

  it('replaces YES/NO in SET and VALUES clauses', () => {
    expect(replaceYesNoInSQL('UPDATE t SET a = Yes')).toBe('UPDATE t SET a = 1')
    expect(replaceYesNoInSQL('INSERT INTO t VALUES (1, NO)')).toBe('INSERT INTO t VALUES (1, 0)')
  })

  it('does not change YES/NO inside string literals', () => {
    expect(replaceYesNoInSQL("SELECT * FROM t WHERE a = 'YES' AND b = NO"))
      .toBe("SELECT * FROM t WHERE a = 'YES' AND b = 0")
  })

  it('does not change YES/NO in the SELECT list', () => {
    expect(replaceYesNoInSQL('SELECT yes FROM t')).toBe('SELECT yes FROM t')
  })
})

describe('SQL_WASM_URL', () => {
  // Regression: a wasm binary from a CDN can belong to another sql.js version
  // (LinkError in the browser). It must come from the installed package.
  it('points to the bundled wasm of the installed sql.js, not to a CDN', () => {
    expect(SQL_WASM_URL).not.toMatch(/^https?:/)
    expect(SQL_WASM_URL).toMatch(/sql\.js\/dist\/sql-wasm-browser\.wasm$/)
  })
})
