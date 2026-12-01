// src/utils/accessSql.test.ts
// Unit tests for the MS Access → SQLite translation in accessSql.ts.
// Text-level tests check the converted SQL; the "on SQLite" tests run Access
// queries against a real sample database and compare them with plain SQLite SQL.
import { describe, it, expect, beforeAll } from 'vitest'
import initSqlJs, { type Database, type SqlJsStatic, type SqlValue } from 'sql.js'
import dbs from './dbs'
import {
  AccessSqlError,
  tokenize,
  stripComments,
  isSingleStatement,
  isSelectQuery,
  liveBlockReason,
  parseAccessDate,
  convertDateLiterals,
  convertDoubleQuotedStrings,
  likePatternToRegExp,
  accessLike,
  registerAccessFunctions,
  checkLikePatterns,
  convertYesNo,
  convertDateFunctions,
  parseDateValue,
  accessCalc,
  convertDateArithmetic,
  toSqlite,
  findParameters,
  columnNamesUsedAsValues,
  formatParameterValue,
  formatParameters,
  parameterErrors,
  fillParameters,
} from './accessSql'

/**
 * Returns the SQL script of a sample database.
 * @param match - Selects the database by its label.
 * @returns The SQL script.
 * @throws {Error} If no sample database matches (renamed in dbs.ts?).
 */
const sampleSql = (match: (label: string) => boolean): string => {
  const sample = dbs.find(({ label }) => match(label))
  if (!sample) throw new Error('sample database not found')
  return sample.value
}

// ---------------------------------------------------------------------------
// Tokenizer and comments
// ---------------------------------------------------------------------------

describe('tokenize', () => {
  it.each([
    "SELECT * FROM t WHERE a = 'x' AND b = \"y\" -- c\nORDER BY [Name] /* d */",
    "SELECT 'it''s', \"say \"\"hi\"\"\" FROM t",
    "SELECT 'unterminated",
    'SELECT [unterminated',
    '/* unterminated',
    '',
  ])('joins back to the input: %s', (sql) => {
    expect(tokenize(sql).map((t) => t.text).join('')).toBe(sql)
  })

  it('recognises code, strings, names and comments', () => {
    const types = tokenize("SELECT [A], 'b', \"c\" -- d\n/* e */").map((t) => t.type)
    expect(types).toEqual(['code', 'bracket', 'code', 'string', 'code', 'dstring', 'code', 'comment', 'code', 'comment'])
  })

  it('keeps doubled quotes inside one string token', () => {
    const tokens = tokenize("x = 'O''Brien' AND")
    expect(tokens[1]).toEqual({ type: 'string', text: "'O''Brien'", closed: true })
  })

  it('marks unterminated literals as not closed', () => {
    expect(tokenize("x = 'abc").at(-1)?.closed).toBe(false)
  })
})

describe('stripComments', () => {
  it('removes -- comments to the end of the line', () => {
    expect(stripComments('SELECT 1 -- comment\nFROM t')).toBe('SELECT 1 \nFROM t')
  })

  it('removes a -- comment on the last line', () => {
    expect(stripComments('SELECT 1 -- comment')).toBe('SELECT 1 ')
  })

  it('removes block comments', () => {
    expect(stripComments('SELECT /* all */ * FROM t')).toBe('SELECT   * FROM t')
  })

  it('keeps -- inside text (bug: \'a--b\' was cut off)', () => {
    expect(stripComments("SELECT * FROM t WHERE x = 'a--b'")).toBe("SELECT * FROM t WHERE x = 'a--b'")
  })
})

// ---------------------------------------------------------------------------
// Live updates
// ---------------------------------------------------------------------------

describe('isSingleStatement', () => {
  it.each([
    ['SELECT 1', true],
    ['SELECT 1;', true],
    ['SELECT 1;  \n', true],
    ["SELECT 'a;b'", true],
    ['SELECT 1 -- x; y', true],
    ['SELECT 1; DELETE FROM t', false],
    ['SELECT 1;SELECT 2;', false],
  ])('%s → %s', (sql, expected) => {
    expect(isSingleStatement(sql)).toBe(expected)
  })
})

describe('isSelectQuery', () => {
  it.each([
    ['SELECT * FROM t', true],
    ['  select * from t', true],
    ['(SELECT 1) UNION (SELECT 2)', true],
    ['-- comment\nSELECT 1', true],
    ['WITH x AS (SELECT 1) SELECT * FROM x', true],
    ['WITH x AS (SELECT 1) DELETE FROM t', false],
    ['INSERT INTO t VALUES (1)', false],
    ['UPDATE t SET a = 1', false],
    ["DELETE FROM t WHERE a = 'SELECT'", false],
  ])('%s → %s', (sql, expected) => {
    expect(isSelectQuery(sql)).toBe(expected)
  })
})

describe('liveBlockReason', () => {
  const known = new Set(['client', 'nom'])

  it('allows a single SELECT', () => {
    expect(liveBlockReason('SELECT [Nom] FROM Client', known)).toBeNull()
  })

  it('allows an empty query', () => {
    expect(liveBlockReason('  -- nothing yet\n', known)).toBeNull()
  })

  it('blocks a second statement (bug: typing "SELECT 1; DELETE FROM t" deleted all rows live)', () => {
    expect(liveBlockReason('SELECT 1; DELETE FROM Client', known)).toBe('multiple-statements')
  })

  it('blocks data changes', () => {
    expect(liveBlockReason('DELETE FROM Client', known)).toBe('not-select')
  })

  it('blocks parameter queries', () => {
    expect(liveBlockReason('SELECT * FROM Client WHERE Nom = [Enter a name]', known)).toBe('parameters')
  })
})

// ---------------------------------------------------------------------------
// Date literals
// ---------------------------------------------------------------------------

describe('parseAccessDate', () => {
  it.each([
    ['#1/5/2023#', '2023-01-05'],
    ['#01/05/2023#', '2023-01-05'],
    ['#12-31-1999#', '1999-12-31'],
    ['#2023-01-05#', '2023-01-05'],
    ['#2023/1/5#', '2023-01-05'],
    ['#1/1/49#', '2049-01-01'],
    ['#1/1/50#', '1950-01-01'],
    ['#1/1/5#', '2005-01-01'],
    ['#2/29/2024#', '2024-02-29'],
    ['#2/29/2000#', '2000-02-29'],
    ['# 1/5/2023 #', '2023-01-05'],
    ['#1/5/2023 10:30#', '2023-01-05 10:30:00'],
    ['#1/5/2023 10:30:15#', '2023-01-05 10:30:15'],
    ['#1/5/2023 2:30 PM#', '2023-01-05 14:30:00'],
    ['#1/5/2023 12:00 AM#', '2023-01-05 00:00:00'],
    ['#1/5/2023 12:00 pm#', '2023-01-05 12:00:00'],
    ['#2023-01-05 23:59#', '2023-01-05 23:59:00'],
    ['#14:30#', '14:30:00'],
  ])('%s → %s', (literal, expected) => {
    expect(parseAccessDate(literal)).toBe(expected)
  })

  it.each([
    ['#13/1/2023#', /month 13 does not exist/],
    ['#0/1/2023#', /month 0 does not exist/],
    ['#1/32/2023#', /day 32 does not exist/],
    ['#2/29/2023#', /day 29 does not exist in month 2 of 2023/],
    ['#2/29/1900#', /day 29 does not exist/],
    ['#4/31/2023#', /day 31 does not exist/],
    ['#13/40/2023#', /month 13/],
    ['#1/1/123#', /1, 2 or 4 digits/],
    ['#hello#', /not a date/],
    ['##', /empty/],
    ['#1/5/2023 25:00#', /not a valid time/],
    ['#1/5/2023 10:60#', /not a valid time/],
    ['#1/5/2023 13:00 PM#', /1–12/],
  ])('%s is rejected', (literal, message) => {
    expect(() => parseAccessDate(literal)).toThrow(AccessSqlError)
    expect(() => parseAccessDate(literal)).toThrow(message)
  })

  it('shows the expected format in the error message', () => {
    expect(() => parseAccessDate('#13/1/2023#')).toThrow(/#month\/day\/year#/)
  })
})

describe('convertDateLiterals', () => {
  it('replaces every literal in the query', () => {
    expect(convertDateLiterals('d BETWEEN #1/1/2020# AND #2/1/2020#'))
      .toBe("d BETWEEN '2020-01-01' AND '2020-02-01'")
  })

  it('leaves text that looks like a date alone (bug: \'#1/5/2023#\' broke the query)', () => {
    expect(convertDateLiterals("WHERE name = '#1/5/2023#'")).toBe("WHERE name = '#1/5/2023#'")
  })

  it('leaves an unfinished literal alone while typing', () => {
    expect(convertDateLiterals('WHERE d > #1/5/')).toBe('WHERE d > #1/5/')
  })

  it('throws for an invalid date', () => {
    expect(() => convertDateLiterals('WHERE d = #13/40/2023#')).toThrow(AccessSqlError)
  })
})

// ---------------------------------------------------------------------------
// Text literals and LIKE
// ---------------------------------------------------------------------------

describe('convertDoubleQuotedStrings', () => {
  it.each([
    ['WHERE Nom = "Muller"', "WHERE Nom = 'Muller'"],
    ['WHERE Nom = "O\'Brien"', "WHERE Nom = 'O''Brien'"],
    ['WHERE x = "say ""hi"""', "WHERE x = 'say \"hi\"'"],
    ["WHERE x = 'keep \"this\"'", "WHERE x = 'keep \"this\"'"],
    ['WHERE x = "', 'WHERE x = "'],
  ])('%s → %s', (sql, expected) => {
    expect(convertDoubleQuotedStrings(sql)).toBe(expected)
  })
})

describe('accessLike (replaces SQLite LIKE)', () => {
  it.each([
    // Access style
    ['M*', 'Muller', 1], ['M*', 'muller', 1], ['M*', 'Anna', 0],
    ['*er', 'Muller', 1], ['?b', 'ab', 1], ['?b', 'aab', 0],
    ['Ann#', 'Ann7', 1], ['Ann#', 'Anna', 0],
    // SQL style
    ['M%', 'Muller', 1], ['%er', 'Muller', 1], ['_b', 'ab', 1], ['_b', 'b', 0],
    // classes, both styles
    ['[A-C]*', 'berta', 1], ['[A-C]*', 'Dora', 0],
    ['[!A-C]*', 'Dora', 1], ['[!A-C]*', 'Anna', 0],
    ['[^A-C]%', 'Dora', 1], ['[xy]', 'Y', 1], ['[0-9]#', '42', 1],
    // literal wildcard characters
    ['50[%]', '50%', 1], ['50[%]', '500', 0], ['a[_]b', 'a_b', 1], ['a[_]b', 'axb', 0],
    ['[*]', '*', 1], ['[?]', 'x', 0], ['[#]1', '#1', 1],
    // plain text, case and accents
    ['muller', 'MULLER', 1], ['é*', 'Élodie', 1], ['ÉLO*', 'élodie', 1],
    ['O\'Br*', "O'Brien", 1], ['a.c', 'abc', 0], ['(x)', '(x)', 1],
    ['a[]b', 'ab', 1], ['[abc', '[abc', 1],
    // values that are not text
    ['1*', 12, 1], ['#.5', 2.5, 1],
    // multi-line text
    ['a*', 'a\nb', 1],
  ])('%s LIKE matches %s → %s', (pattern, value, expected) => {
    expect(accessLike(pattern, value)).toBe(expected)
  })

  it('returns NULL when pattern or value is NULL', () => {
    expect(accessLike('a*', null)).toBeNull()
    expect(accessLike(null, 'a')).toBeNull()
  })

  it.each([['A*_'], ['%x?'], ['Ann#%'], ['_*']])('rejects mixed wildcard styles: %s', (pattern) => {
    expect(() => accessLike(pattern, 'x')).toThrow(AccessSqlError)
    expect(() => accessLike(pattern, 'x')).toThrow(/Do not mix/)
  })

  it('accepts wildcard characters of the other style inside brackets', () => {
    expect(accessLike('A*[_]', 'Ab_')).toBe(1)
    expect(accessLike('[*]%', '*x')).toBe(1)
  })

  it('reports an invalid range', () => {
    expect(() => likePatternToRegExp('[c-a]')).toThrow(/Invalid LIKE pattern/)
  })
})

describe('checkLikePatterns', () => {
  it('leaves the query unchanged', () => {
    const sql = "SELECT * FROM t WHERE a LIKE 'x*' AND b NOT LIKE 'y%' AND c LIKE d"
    expect(checkLikePatterns(sql)).toBe(sql)
  })

  it('reports a mixed pattern, also for an empty table', () => {
    expect(() => checkLikePatterns("WHERE Nom LIKE 'M*_'")).toThrow(/Do not mix/)
  })

  it("ignores text that only looks like a pattern", () => {
    expect(() => checkLikePatterns("WHERE a = 'LIKE' AND b = 'x*_'")).not.toThrow()
  })
})

// ---------------------------------------------------------------------------
// YES / NO and functions
// ---------------------------------------------------------------------------

describe('convertYesNo', () => {
  it.each([
    ['WHERE a = YES AND b = no', 'WHERE a = 1 AND b = 0'],
    ['UPDATE t SET a = Yes', 'UPDATE t SET a = 1'],
    ['INSERT INTO t VALUES (1, NO)', 'INSERT INTO t VALUES (1, 0)'],
    ['JOIN t2 ON t1.flag = YES', 'JOIN t2 ON t1.flag = 1'],
    ['SELECT CASE WHEN a = YES THEN 1 END', 'SELECT CASE WHEN a = 1 THEN 1 END'],
    ['GROUP BY a HAVING MAX(b) = NO', 'GROUP BY a HAVING MAX(b) = 0'],
  ])('%s → %s', (sql, expected) => {
    expect(convertYesNo(sql)).toBe(expected)
  })

  it.each([
    ["WHERE a = 'YES'"],
    ['WHERE [No] = 7'],
    ['WHERE t.No = 7'],
    ['WHERE No.x = 7'],
    ['SELECT NoTel, NoFax FROM Client'],
    ['FOREIGN KEY (a) REFERENCES t (a) ON DELETE NO ACTION'],
    ['SELECT YesNoField FROM t'],
  ])('leaves %s alone', (sql) => {
    expect(convertYesNo(sql)).toBe(sql)
  })
})

describe('convertDateFunctions', () => {
  it('converts YEAR, MONTH and DAY to integers', () => {
    expect(convertDateFunctions('SELECT YEAR(d), month(d), Day(d) FROM t')).toBe(
      "SELECT CAST(strftime('%Y', d) AS INTEGER), CAST(strftime('%m', d) AS INTEGER), CAST(strftime('%d', d) AS INTEGER) FROM t"
    )
  })

  it('handles arguments with parentheses (bug: YEAR(MAX(d)) broke the query)', () => {
    expect(convertDateFunctions('SELECT YEAR(MAX(d)) FROM t'))
      .toBe("SELECT CAST(strftime('%Y', MAX(d)) AS INTEGER) FROM t")
  })

  it('handles nested calls', () => {
    expect(convertDateFunctions('YEAR(MAX(MONTH(d)))'))
      .toBe("CAST(strftime('%Y', MAX(CAST(strftime('%m', d) AS INTEGER))) AS INTEGER)")
  })

  it('handles a date literal as argument', () => {
    expect(convertDateFunctions("YEAR('2023-01-05')")).toBe("CAST(strftime('%Y', '2023-01-05') AS INTEGER)")
  })

  it('ignores parentheses inside text in the argument', () => {
    expect(convertDateFunctions("DAY(COALESCE(d, ':)'))")).toBe("CAST(strftime('%d', COALESCE(d, ':)')) AS INTEGER)")
  })

  it('converts NOW() to the local date and time', () => {
    expect(convertDateFunctions('SELECT NOW()')).toBe("SELECT datetime('now', 'localtime')")
  })

  it('converts DATE() and TIME() to the local date and time (SQLite would use UTC)', () => {
    expect(convertDateFunctions('SELECT Date(), TIME ( )')).toBe("SELECT date('now', 'localtime'), time('now', 'localtime')")
  })

  it('leaves date() and time() with arguments to SQLite', () => {
    expect(convertDateFunctions("SELECT date(d, '+1 day'), time(t), t.Date()")).toBe("SELECT date(d, '+1 day'), time(t), t.Date()")
  })

  it.each([
    ["WHERE name = 'Day(1)'"],
    ['SELECT Year FROM t'],
    ['SELECT birthday(x) FROM t'],
    ['SELECT YEAR(d FROM t'],
    ['SELECT [Year](x)'],
  ])('leaves %s alone', (sql) => {
    expect(convertDateFunctions(sql)).toBe(sql)
  })
})

describe('toSqlite', () => {
  it('applies all conversions', () => {
    expect(toSqlite('SELECT YEAR(DateNaiss) FROM Client -- c\nWHERE Nom LIKE "M*" AND DateNaiss < #1/1/1980# AND BonClient = YES'))
      .toBe("SELECT CAST(strftime('%Y', DateNaiss) AS INTEGER) FROM Client \nWHERE Nom LIKE 'M*' AND DateNaiss < '1980-01-01' AND BonClient = 1")
  })

  it('leaves plain SQLite queries unchanged', () => {
    const sql = "SELECT Nom, COUNT(*) FROM Client WHERE Localité = 'Luxembourg' GROUP BY Nom ORDER BY 2 DESC"
    expect(toSqlite(sql)).toBe(sql)
  })
})

// ---------------------------------------------------------------------------
// Parameter queries
// ---------------------------------------------------------------------------

describe('columnNamesUsedAsValues', () => {
  // Lowercase table and column names, as CurrentDB.allTableAndColumnNames has them
  const known = new Set(['livre', 'titre', 'prix', 'nom', 'date de naissance', 'commande', 'numclient', 'client'])

  // A [name] that is a column is the column, not a parameter (as in MS Access):
  // "prix > [prix]" silently compares Prix with itself. Warn when such a name stands
  // where a value is expected: right after a comparison, not qualified.
  it.each([
    ['WHERE prix > [prix]', ['prix']],
    ['WHERE Titre = [prix]', ['prix']],
    ['WHERE Nom LIKE [nom]', ['nom']],
    ['WHERE Nom NOT LIKE [Nom]', ['Nom']],
    ['WHERE Prix BETWEEN [prix] AND 50', ['prix']],
    ['WHERE Prix BETWEEN 10 AND [prix]', ['prix']],
    ["WHERE Titre IN ('A', [titre])", ['titre']],
    ['WHERE prix >= [Prix] OR prix <> [PRIX]', ['Prix']],
    ['WHERE Titre = [prix] AND Nom = [nom]', ['prix', 'nom']],
  ])('warns for %s', (where, expected) => {
    expect(columnNamesUsedAsValues(`SELECT * FROM Livre ${where}`, known)).toEqual(expected)
  })

  it.each([
    ['WHERE [Prix] > 10'],
    ['WHERE Prix > 10 AND [Prix] < 50'],
    ['WHERE Prix BETWEEN 1 AND 5 AND [Prix] > 3'],
    ['WHERE [Date de naissance] < #1/1/2000#'],
    ['WHERE Commande.NumClient = [Client].[NumClient]'],
    ['WHERE Commande.NumClient = Client.[NumClient]'],
    ['WHERE Prix > [Prix minimum]'],
    ["WHERE Titre = '[prix]'"],
    ['WHERE Prix > 10 -- = [prix]'],
    ['WHERE Titre IN (SELECT [Titre] FROM Livre)'],
  ])('does not warn for %s', (where) => {
    expect(columnNamesUsedAsValues(`SELECT [Titre], [Prix] FROM Livre ${where}`, known)).toEqual([])
  })
})

describe('findParameters', () => {
  const known = new Set(['client', 'nom', 'datenaiss'])

  it('finds parameters in order, each name once', () => {
    expect(findParameters('SELECT * FROM t WHERE a > [Min] AND a < [Max] OR b = [Min]', known))
      .toEqual(['Min', 'Max'])
  })

  it('ignores table and column names, case-insensitive', () => {
    expect(findParameters('SELECT [NOM] FROM [Client] WHERE [Nom] = [Name?]', known)).toEqual(['Name?'])
  })

  it('ignores aliases defined with AS, also where they are used later', () => {
    expect(findParameters('SELECT Nom AS [Full name] FROM Client ORDER BY [Full name]', known)).toEqual([])
    expect(findParameters('SELECT Nom AS  [x] FROM Client', known)).toEqual([])
    expect(findParameters('SELECT YEAR(d) AS Yr FROM t ORDER BY [Yr]', known)).toEqual([])
  })

  it('ignores qualified names', () => {
    expect(findParameters('SELECT [c].[x] FROM Client AS c', known)).toEqual([])
  })

  it('ignores [text] inside strings and comments (bug: it asked for a parameter)', () => {
    expect(findParameters("SELECT * FROM Client WHERE Nom = '[test]' -- [note]", known)).toEqual([])
  })
})

describe('formatParameterValue', () => {
  it.each([
    ['42', '42'],
    ['-3', '-3'],
    ['12.5', '12.5'],
    ['12,5', '12.5'],
    [' 7 ', '7'],
    ['#1/5/2024#', "'2024-01-05'"],
    ['1/5/2024', "'2024-01-05'"],
    ['2024-01-05', "'2024-01-05'"],
    ['1/5/2024 14:30', "'2024-01-05 14:30:00'"],
    ['13/1/2024', "'13/1/2024'"],
    ['Muller', "'Muller'"],
    ["O'Brien", "'O''Brien'"],
    ['', 'NULL'],
    ['   ', 'NULL'],
  ])('%s → %s', (input, expected) => {
    expect(formatParameterValue(input)).toBe(expected)
  })

  it('rejects an invalid #date#', () => {
    expect(() => formatParameterValue('#2/30/2024#')).toThrow(AccessSqlError)
  })
})

describe('formatParameters', () => {
  it('formats the answers by parameter name', () => {
    expect(formatParameters(['Min', 'Name'], { Min: '12,5', Name: "O'Brien" }))
      .toEqual(new Map([['Min', '12.5'], ['Name', "'O''Brien'"]]))
  })

  it('treats a missing answer as empty (NULL)', () => {
    expect(formatParameters(['A'], {})).toEqual(new Map([['A', 'NULL']]))
  })

  it('throws for an invalid date literal', () => {
    expect(() => formatParameters(['D'], { D: '#13/40/2023#' })).toThrow(AccessSqlError)
  })
})

describe('parameterErrors', () => {
  it('returns no errors for valid answers', () => {
    expect(parameterErrors(['N', 'D', 'T', 'E'], { N: '12,5', D: '1/5/2024', T: 's*', E: '' })).toEqual({})
  })

  // The dialog shows these under the field, so the user can fix the value before running.
  it('reports an invalid date literal under its parameter name', () => {
    const errors = parameterErrors(['Born before', 'Name'], { 'Born before': '#13/40/1980#', Name: 'x' })
    expect(Object.keys(errors)).toEqual(['Born before'])
    expect(errors['Born before']).toMatch(/Invalid date #13\/40\/1980#/)
  })
})

describe('fillParameters', () => {
  it('replaces every occurrence and keeps names', () => {
    const known = new Set(['prix'])
    const values = new Map([['Min', '12.5']])
    expect(fillParameters('SELECT [Prix] FROM t WHERE [Prix] > [Min] OR [Prix] = [Min]', values, known))
      .toBe('SELECT [Prix] FROM t WHERE [Prix] > 12.5 OR [Prix] = 12.5')
  })
})

// ---------------------------------------------------------------------------
// End to end on SQLite (sample database "Exercice 2 - Gestion des clients")
// ---------------------------------------------------------------------------

describe('on SQLite with the Client sample database', () => {
  let SQL: SqlJsStatic
  let db: Database

  beforeAll(async () => {
    SQL = await initSqlJs()
    db = registerAccessFunctions(new SQL.Database())
    db.run(sampleSql((label) => label.startsWith('Exercice 2')))
  })

  /** Runs a query and returns its rows (empty array if none). */
  const rows = (sql: string): SqlValue[][] => db.exec(sql)[0]?.values ?? []

  it.each([
    ['date literal', 'SELECT Numéro FROM Client WHERE DateNaiss < #1/1/1980#',
      "SELECT Numéro FROM Client WHERE DateNaiss < '1980-01-01'"],
    ['ISO date literal', 'SELECT Numéro FROM Client WHERE DateNaiss >= #1980-01-01#',
      "SELECT Numéro FROM Client WHERE DateNaiss >= '1980-01-01'"],
    ['BETWEEN dates', 'SELECT Numéro FROM Client WHERE DateNaiss BETWEEN #1/1/1980# AND #12/31/1989#',
      "SELECT Numéro FROM Client WHERE DateNaiss BETWEEN '1980-01-01' AND '1989-12-31'"],
    ['YEAR in WHERE', 'SELECT Numéro FROM Client WHERE YEAR(DateNaiss) = 1986',
      "SELECT Numéro FROM Client WHERE strftime('%Y', DateNaiss) = '1986'"],
    ['MONTH in SELECT', 'SELECT Numéro, MONTH(DateNaiss) AS m FROM Client',
      "SELECT Numéro, CAST(substr(DateNaiss, 6, 2) AS INTEGER) FROM Client"],
    ['YEAR(MAX())', 'SELECT YEAR(MAX(DateNaiss)) FROM Client',
      "SELECT CAST(substr(MAX(DateNaiss), 1, 4) AS INTEGER) FROM Client"],
    ['LIKE with * (case-insensitive)', 'SELECT Numéro FROM Client WHERE Nom LIKE "m*"',
      "SELECT Numéro FROM Client WHERE lower(substr(Nom, 1, 1)) = 'm'"],
    ['LIKE with SQL %', "SELECT Numéro FROM Client WHERE Nom LIKE 'm%'",
      "SELECT Numéro FROM Client WHERE lower(substr(Nom, 1, 1)) = 'm'"],
    ['LIKE with SQL _', "SELECT Numéro FROM Client WHERE Sexe LIKE '_'",
      "SELECT Numéro FROM Client WHERE length(Sexe) = 1"],
    ['LIKE with [^A-C]%', "SELECT Numéro FROM Client WHERE Nom LIKE '[^A-C]%'",
      "SELECT Numéro FROM Client WHERE NOT upper(substr(Nom, 1, 1)) BETWEEN 'A' AND 'C'"],
    ['NOT LIKE', "SELECT Numéro FROM Client WHERE Nom NOT LIKE 'M*'",
      "SELECT Numéro FROM Client WHERE lower(substr(Nom, 1, 1)) <> 'm'"],
    ['LIKE with a pattern from a column', "SELECT Numéro FROM Client WHERE Nom LIKE substr(Nom, 1, 1) || '*'",
      'SELECT Numéro FROM Client WHERE Nom IS NOT NULL'],
    ['LIKE with ?', "SELECT Numéro FROM Client WHERE Sexe LIKE '?'",
      "SELECT Numéro FROM Client WHERE length(Sexe) = 1"],
    ['LIKE with [A-C]', "SELECT Numéro FROM Client WHERE Nom LIKE '[A-C]*'",
      "SELECT Numéro FROM Client WHERE upper(substr(Nom, 1, 1)) BETWEEN 'A' AND 'C'"],
    ['LIKE with [!A-C]', "SELECT Numéro FROM Client WHERE Nom LIKE '[!A-C]*'",
      "SELECT Numéro FROM Client WHERE NOT upper(substr(Nom, 1, 1)) BETWEEN 'A' AND 'C'"],
    ['LIKE with # digit', "SELECT Numéro FROM Client WHERE Adresse LIKE '#*'",
      "SELECT Numéro FROM Client WHERE substr(Adresse, 1, 1) BETWEEN '0' AND '9'"],
    ['YES', 'SELECT Numéro FROM Client WHERE BonClient = YES',
      'SELECT Numéro FROM Client WHERE BonClient = 1'],
    ['NO with "…" text', 'SELECT Numéro FROM Client WHERE BonClient = NO AND Sexe = "F"',
      "SELECT Numéro FROM Client WHERE BonClient = 0 AND Sexe = 'F'"],
    ['YES in a JOIN … ON', 'SELECT a.Numéro FROM Client a JOIN Client b ON a.Numéro = b.Numéro AND b.BonClient = YES',
      'SELECT a.Numéro FROM Client a JOIN Client b ON a.Numéro = b.Numéro AND b.BonClient = 1'],
  ])('%s gives the same rows as plain SQLite', (_, accessSql, sqliteSql) => {
    const expected = rows(sqliteSql)
    expect(expected.length).toBeGreaterThan(0) // the case must actually match some rows
    expect(rows(toSqlite(accessSql))).toEqual(expected)
  })

  it('matches a literal % or _ written in brackets', () => {
    const t = registerAccessFunctions(new SQL.Database())
    t.run("CREATE TABLE t (v TEXT); INSERT INTO t VALUES ('50%'), ('500'), ('a_b'), ('axb')")
    const vals = (sql: string) => (t.exec(toSqlite(sql))[0]?.values ?? []).flat()
    expect(vals("SELECT v FROM t WHERE v LIKE '50[%]'")).toEqual(['50%'])
    expect(vals("SELECT v FROM t WHERE v LIKE '50%'")).toEqual(['50%', '500'])
    expect(vals("SELECT v FROM t WHERE v LIKE 'a[_]b'")).toEqual(['a_b'])
    expect(vals("SELECT v FROM t WHERE v LIKE 'a_b'")).toEqual(['a_b', 'axb'])
  })

  it('reports mixed wildcard styles as an error', () => {
    expect(() => toSqlite("SELECT * FROM Client WHERE Nom LIKE 'M*_'")).toThrow(/Do not mix/)
    // a pattern from a column is checked by SQLite while running the query
    expect(() => db.exec("SELECT * FROM Client WHERE Nom LIKE 'M*' || '_'")).toThrow(/Do not mix/)
  })

  it('keeps LIKE in the query as typed', () => {
    expect(toSqlite("SELECT Numéro FROM Client WHERE Nom LIKE 'M*'")).toBe("SELECT Numéro FROM Client WHERE Nom LIKE 'M*'")
  })

  it('matches accented letters in either case', () => {
    const t = registerAccessFunctions(new SQL.Database())
    t.run("CREATE TABLE t (v TEXT); INSERT INTO t VALUES ('Élodie'), ('élise'), ('Emma')")
    expect((t.exec("SELECT v FROM t WHERE v LIKE 'é*'")[0]?.values ?? []).flat()).toEqual(['Élodie', 'élise'])
  })

  it('leaves LIKE … ESCAPE to SQLite', () => {
    expect(rows("SELECT '10%' LIKE '10!%' ESCAPE '!', '100' LIKE '10!%' ESCAPE '!'")).toEqual([[1, 0]])
  })

  it('runs a filled-in parameter query', () => {
    const known = new Set(['client', 'nom', 'datenaiss', 'numéro'])
    const sql = 'SELECT [Numéro] FROM Client WHERE DateNaiss < [Born before] AND Nom LIKE [Name pattern]'
    const values = formatParameters(findParameters(sql, known), { 'Born before': '1/1/1980', 'Name pattern': 's*' })
    expect(rows(toSqlite(fillParameters(sql, values, known))))
      .toEqual(rows("SELECT Numéro FROM Client WHERE DateNaiss < '1980-01-01' AND lower(substr(Nom, 1, 1)) = 's'"))
  })
})

// ---------------------------------------------------------------------------
// Date arithmetic
// ---------------------------------------------------------------------------

describe('parseDateValue', () => {
  it.each([
    ['1899-12-30', 0, false],
    ['1899-12-31', 1, false],
    ['2026-11-30', 46356, false],
    ['2026-11-30 12:00:00', 46356.5, true],
    ['2026-11-30T06:00', 46356.25, true],
    ['18:00:00', 0.75, true],
    ['06:00', 0.25, true],
  ])('%s → serial %s', (text, serial, hasTime) => {
    const d = parseDateValue(text)
    expect(d?.serial).toBeCloseTo(serial, 9)
    expect(d?.hasTime).toBe(hasTime)
  })

  it.each([['2026-02-30'], ['2026-13-01'], ['25:00'], ['12'], ['abc'], [''], [46356], [null]])(
    'returns null for %s', (value) => {
      expect(parseDateValue(value)).toBeNull()
    })
})

describe('accessCalc', () => {
  it.each([
    ['date - date = days', '-', ['2026-11-30', '2026-11-15'], 15],
    ['date - earlier date = negative days', '-', ['2026-11-15', '2026-11-30'], -15],
    ['date - number = date', '-', ['2026-11-30', 15], '2026-11-15'],
    ['date + number = date', '+', ['2026-11-30', 2], '2026-12-02'],
    ['number + date = date', '+', [31, '2026-11-30'], '2026-12-31'],
    ['leap year', '+', ['2024-02-28', 1], '2024-02-29'],
    ['across years', '-', ['2027-01-01', 1], '2026-12-31'],
    ['fraction of a day gives a time', '+', ['2026-11-30', 0.5], '2026-11-30 12:00:00'],
    ['date with time stays date and time', '-', ['2026-11-30 08:30:00', 1], '2026-11-29 08:30:00'],
    ['datetime - datetime = fractional days', '-', ['2026-11-30 18:00:00', '2026-11-30 06:00:00'], 0.5],
    ['time - time = fraction of a day', '-', ['21:00:00', '19:00:00'], 1 / 12],
    ['time + time = time', '+', ['19:00:00', '02:30:00'], '21:30:00'],
    ['numeric text counts as number', '+', ['2026-11-30', '3'], '2026-12-03'],
    ['chain left to right', '-+', ['2026-11-30', '2026-11-15', 5], 20],
    ['chain number + number + date', '++', [1, 2, '2026-11-30'], '2026-12-03'],
  ])('%s', (_, ops, values, expected) => {
    const result = accessCalc(ops, ...values)
    if (typeof expected === 'number') expect(result).toBeCloseTo(expected, 9)
    else expect(result).toBe(expected)
  })

  it.each([
    ['no date: SQLite computes', '+', [1, 2]],
    ['text that is no date', '-', ['abc', 1]],
    ['NULL operand', '-', ['2026-11-30', null]],
    ['NULL date', '+', [null, 1]],
  ])('returns null: %s', (_, ops, values) => {
    expect(accessCalc(ops, ...values)).toBeNull()
  })
})

describe('convertDateArithmetic', () => {
  it('rewrites a subtraction', () => {
    expect(convertDateArithmetic('SELECT a - b FROM t'))
      .toBe("SELECT coalesce(acc_calc2('-', a, b), a - b) FROM t")
  })

  it('keeps * / % || inside the operands', () => {
    expect(convertDateArithmetic('SELECT a - b * 2 + c / 3 FROM t'))
      .toBe("SELECT coalesce(acc_calc3('-+', a, b * 2, c / 3), a - b * 2 + c / 3) FROM t")
  })

  it('stops at comparisons, AND, commas and keywords', () => {
    expect(convertDateArithmetic('WHERE d >= DATE()-15 AND x+1 < 3, y'))
      .toBe("WHERE d >= coalesce(acc_calc2('-', DATE(), 15), DATE()-15) AND coalesce(acc_calc2('+', x, 1), x+1) < 3, y")
  })

  it('handles qualified names, function calls, unary minus and parentheses', () => {
    expect(convertDateArithmetic('SELECT -(t.a - [b c].d) + max(x - 1)'))
      .toBe("SELECT coalesce(acc_calc2('+', -(coalesce(acc_calc2('-', t.a, [b c].d), t.a - [b c].d)), max(coalesce(acc_calc2('-', x, 1), x - 1))), -(coalesce(acc_calc2('-', t.a, [b c].d), t.a - [b c].d)) + max(coalesce(acc_calc2('-', x, 1), x - 1)))")
  })

  it('handles CASE and window functions as operands', () => {
    expect(convertDateArithmetic('SELECT CASE WHEN a THEN b END - SUM(x) OVER (ORDER BY y) FROM t'))
      .toBe("SELECT coalesce(acc_calc2('-', CASE WHEN a THEN b END, SUM(x) OVER (ORDER BY y)), CASE WHEN a THEN b END - SUM(x) OVER (ORDER BY y)) FROM t")
  })

  it.each([
    ['numbers only', 'SELECT 1 + 2 * (3 - 1) LIMIT 5 - 1'],
    ['unary minus alone', 'SELECT -x FROM t'],
    ['text containing operators', "SELECT 'a - b' FROM t"],
    ['names containing a dash', 'SELECT [a-b] FROM t'],
    ['SELECT *', 'SELECT * FROM t'],
    ['COUNT(*)', 'SELECT COUNT(*) FROM t'],
    ['an expression still being typed', 'SELECT a -'],
    ['CREATE TABLE', 'CREATE TABLE t (a INTEGER CHECK (a - 1 > 0))'],
  ])('leaves %s alone', (_, sql) => {
    expect(convertDateArithmetic(sql)).toBe(sql)
  })

  it('rewrites the statements after a CREATE TABLE', () => {
    expect(convertDateArithmetic('CREATE TABLE t (a DEFAULT (1 + x)); SELECT a - 1 FROM t'))
      .toBe("CREATE TABLE t (a DEFAULT (1 + x)); SELECT coalesce(acc_calc2('-', a, 1), a - 1) FROM t")
  })
})

describe('date arithmetic on SQLite', () => {
  let db: Database

  beforeAll(async () => {
    const SQL = await initSqlJs()
    db = registerAccessFunctions(new SQL.Database())
    db.run(sampleSql((label) => label.includes('Employé')))
    db.run(sampleSql((label) => label.startsWith('Exercice 3')))
    db.run('CREATE TABLE Nums (i INTEGER, r REAL, t TEXT); ' +
      "INSERT INTO Nums VALUES (7, 10.0, '12'), (-3, 2.5, 'abc'), (NULL, NULL, NULL), (0, 0.1, '1e2')")
  })

  /** Runs a query and returns its rows (empty array if none). */
  const rows = (sql: string): SqlValue[][] => db.exec(sql)[0]?.values ?? []

  it.each([
    ['(r + 1) / 4'],
    ['i + 1 - r'],
    ['i - -r * 2'],
    ['t + 1'],
    ['t - i'],
    ['i + NULL'],
    ["'x' || i + 1"],
    ['i * 2 + 3 % 2 - r / 2'],
    ['(i + 1) / 2'],
    ['CAST(i AS REAL) + 1'],
    ['CASE WHEN i > 0 THEN i ELSE r END - 1'],
    ['(SELECT MAX(i) FROM Nums) - i'],
    ['SUM(i) OVER (ORDER BY r) - 1'],
    ['9007199254740 + i'],
  ])('ordinary arithmetic %s gives the same values and types as SQLite', (expr) => {
    const plain = `SELECT ${expr}, typeof(${expr}) FROM Nums ORDER BY rowid`
    expect(rows(toSqlite(plain))).toEqual(rows(plain))
  })

  it('aggregates and GROUP BY expressions still work', () => {
    const plain = 'SELECT i + 1, COUNT(*) - 1 FROM Nums GROUP BY i + 1 ORDER BY 1'
    expect(rows(toSqlite(plain))).toEqual(rows(plain))
  })

  it('UPDATE with arithmetic works', () => {
    db.run(toSqlite('UPDATE Nums SET i = i + 1 WHERE r = 10'))
    expect(rows('SELECT i FROM Nums WHERE r = 10')).toEqual([[8]])
  })

  // Course p. 92, Exemple 2, with a fixed "today" instead of DATE()
  it('date - column = days (employees hired at most 15 days ago)', () => {
    const access = 'SELECT Numéro FROM Employé WHERE #11/30/2026# - EntréeService <= 15 ORDER BY Numéro'
    const plain = "SELECT Numéro FROM Employé WHERE julianday('2026-11-30') - julianday(EntréeService) <= 15 ORDER BY Numéro"
    expect(rows(toSqlite(access))).toEqual(rows(plain))
  })

  it('column >= date - number (the same, the other way round)', () => {
    const access = 'SELECT Numéro FROM Employé WHERE EntréeService >= #11/30/2026# - 15 ORDER BY Numéro'
    const plain = "SELECT Numéro FROM Employé WHERE EntréeService >= date('2026-11-30', '-15 days') ORDER BY Numéro"
    expect(rows(toSqlite(access))).toEqual(rows(plain))
  })

  it('DATE() - column gives whole days', () => {
    const [[access, plain]] = rows(toSqlite(
      "SELECT DATE() - EntréeService, julianday(date('now', 'localtime')) - julianday(EntréeService) FROM Employé LIMIT 1"))
    expect(access).toBe(plain)
    expect(Number.isInteger(access)).toBe(true)
  })

  it('date + number and number + date give dates', () => {
    expect(rows(toSqlite("SELECT #11/30/2026# + 2, 31 + #11/30/2026#, #2/28/2024# + 1"))).toEqual([['2026-12-02', '2026-12-31', '2024-02-29']])
  })

  it('NOW() - 0.5 gives date and time', () => {
    const [[value]] = rows(toSqlite('SELECT NOW() - 0.5'))
    expect(value).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/)
  })

  it('time - time gives a fraction of a day (concert length)', () => {
    expect(rows(toSqlite("SELECT (#23:00# - Début) * 24 FROM Concert WHERE Début = '19:00:00' LIMIT 1"))).toEqual([[4]])
  })

  it('NULL dates give NULL', () => {
    expect(rows(toSqlite('SELECT r - #1/1/2020# FROM Nums WHERE r IS NULL'))).toEqual([[null]])
  })
})
