// src/utils/accessSql.ts
// Translates MS Access SQL, as taught in class, into SQL that SQLite (sql.js) runs.
//
// All conversions work on a tokenized query, so they only touch the part of the
// query they are meant for: code, '…' / "…" text, [names] and comments are kept
// apart. Regexes over the whole query text used to rewrite text inside string
// literals, e.g. 'Day(1)' or '#1/5/2023#', and broke the query.
//
// Supported Access syntax:
// - "…" text literals (SQLite reads "…" as a column name) → '…'
// - date literals #m/d/yyyy#, #m-d-yyyy#, #yyyy-m-d#, with optional time
//   (#12/31/2024 14:30#, #1/5/2024 2:30 PM#) or time only (#14:30#); invalid dates
//   raise an AccessSqlError
// - LIKE: SQLite's like() is replaced (registerAccessFunctions), so LIKE keeps its
//   text but follows Access rules: MS Access * ? # or SQL % _ wildcards (not mixed
//   in one pattern), [a-c], [!a-c] / [^a-c], case-insensitive also for accents
// - YEAR(), MONTH(), DAY() (also nested, e.g. YEAR(MAX(d))), NOW(), DATE(), TIME()
//   (local time)
// - date arithmetic: date - date = days, date ± number = date (convertDateArithmetic)
// - YES / NO → 1 / 0
// - [Parameter] queries: detection, checking and formatting the answers, filling in
// Not supported yet: IIf, Nz, Left/Mid/Len, UCase/LCase, & concatenation, DateDiff, …

import type { Database, SqlValue } from 'sql.js';

/** Error for Access syntax that cannot be translated (e.g. an invalid date). */
export class AccessSqlError extends Error {
  /**
   * @param message - Message shown to the user.
   */
  constructor(message: string) {
    super(message);
    this.name = 'AccessSqlError';
  }
}

// ---------------------------------------------------------------------------
// Tokenizer
// ---------------------------------------------------------------------------

/** One piece of a query, see tokenize(). */
export interface Token {
  /** code: plain SQL; string: '…'; dstring: "…"; bracket: […]; comment: -- or block comment */
  type: 'code' | 'string' | 'dstring' | 'bracket' | 'comment';
  /** The exact source text, including delimiters. */
  text: string;
  /** For string/dstring/bracket/comment: whether the closing delimiter was found
   *  (false while the user is still typing). */
  closed?: boolean;
}

/**
 * Splits a SQL query into tokens. Joining all token texts gives back the input.
 * Quotes are escaped by doubling ('' and "") as in Access and SQLite.
 * @param sql - The SQL query.
 * @returns The tokens in source order.
 */
export const tokenize = (sql: string): Token[] => {
  const tokens: Token[] = [];
  let code = '';
  let i = 0;

  // Pushes the pending plain-code text as one token.
  const flushCode = () => {
    if (code) {
      tokens.push({ type: 'code', text: code });
      code = '';
    }
  };

  while (i < sql.length) {
    const c = sql[i];
    const next = sql[i + 1];

    if (c === "'" || c === '"') {
      flushCode();
      let j = i + 1;
      let closed = false;
      while (j < sql.length) {
        if (sql[j] === c) {
          if (sql[j + 1] === c) { j += 2; continue; } // doubled quote = escaped quote
          closed = true;
          break;
        }
        j++;
      }
      const end = closed ? j + 1 : sql.length;
      tokens.push({ type: c === "'" ? 'string' : 'dstring', text: sql.slice(i, end), closed });
      i = end;
    } else if (c === '[') {
      flushCode();
      const j = sql.indexOf(']', i + 1);
      const end = j < 0 ? sql.length : j + 1;
      tokens.push({ type: 'bracket', text: sql.slice(i, end), closed: j >= 0 });
      i = end;
    } else if (c === '-' && next === '-') {
      flushCode();
      const j = sql.indexOf('\n', i);
      const end = j < 0 ? sql.length : j; // the newline stays in the code
      tokens.push({ type: 'comment', text: sql.slice(i, end), closed: true });
      i = end;
    } else if (c === '/' && next === '*') {
      flushCode();
      const j = sql.indexOf('*/', i + 2);
      const end = j < 0 ? sql.length : j + 2;
      tokens.push({ type: 'comment', text: sql.slice(i, end), closed: j >= 0 });
      i = end;
    } else {
      code += c;
      i++;
    }
  }
  flushCode();
  return tokens;
};

/**
 * Joins tokens back into SQL text.
 * @param tokens - Tokens from tokenize().
 * @returns The SQL text.
 */
const join = (tokens: Token[]): string => tokens.map((t) => t.text).join('');

/**
 * Returns the query with everything except plain code replaced by \u0001, keeping
 * the length. Searching the mask finds only code; indexes match the original.
 * @param sql - The SQL query.
 * @returns The masked query.
 */
const maskNonCode = (sql: string): string =>
  tokenize(sql).map((t) => (t.type === 'code' ? t.text : '\u0001'.repeat(t.text.length))).join('');

/**
 * Removes -- and block comments, also when they are the only content of a line.
 * Text that only looks like a comment inside a string ('a--b') is kept.
 * @param sql - The SQL query.
 * @returns The query without comments.
 */
export const stripComments = (sql: string): string =>
  tokenize(sql)
    .map((t) => (t.type !== 'comment' ? t.text : t.text.startsWith('/*') ? ' ' : ''))
    .join('');

// ---------------------------------------------------------------------------
// Query classification (live updates)
// ---------------------------------------------------------------------------

/**
 * Checks whether the query contains at most one statement (a trailing ; is fine).
 * Live updates must never run a second statement such as "SELECT 1; DELETE FROM t".
 * @param sql - The SQL query.
 * @returns True for zero or one statement.
 */
export const isSingleStatement = (sql: string): boolean => {
  const mask = maskNonCode(stripComments(sql)).replace(/[\s;]+$/, '');
  return !mask.includes(';');
};

/**
 * Checks whether the query only reads data: it starts with SELECT, or with WITH
 * and contains no INSERT / UPDATE / DELETE / REPLACE.
 * @param sql - The SQL query.
 * @returns True for a read-only query.
 */
export const isSelectQuery = (sql: string): boolean => {
  const mask = maskNonCode(stripComments(sql)).trim();
  if (/^\(*\s*SELECT\b/i.test(mask)) return true;
  return /^WITH\b/i.test(mask) && !/\b(INSERT|UPDATE|DELETE|REPLACE)\b/i.test(mask);
};

/**
 * Tells why a query must not run as a live update while the user types.
 * @param sql - The SQL query.
 * @param knownNames - Lowercase table and column names.
 * @returns null if the
 *   query may run live (an empty query may too: it does nothing).
 */
export const liveBlockReason = (sql: string, knownNames: Set<string> = new Set()): LiveBlockReason | null => {
  if (!stripComments(sql).trim()) return null;
  if (!isSingleStatement(sql)) return 'multiple-statements';
  if (!isSelectQuery(sql)) return 'not-select';
  if (findParameters(sql, knownNames).length > 0) return 'parameters';
  return null;
};

// ---------------------------------------------------------------------------
// Date literals
// ---------------------------------------------------------------------------

const DATE_YMD = /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/;
const DATE_MDY = /^(\d{1,2})[/-](\d{1,2})[/-](\d+)$/;
const TIME = /^(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*([AaPp][Mm]))?$/;

/** Pads a number to two digits. */
const pad2 = (n: number): string => String(n).padStart(2, '0');

/**
 * Returns the number of days of a month.
 * @param year - Four-digit year.
 * @param month - Month 1–12.
 * @returns Days in that month.
 */
const daysInMonth = (year: number, month: number): number => {
  if (month === 2) {
    const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    return leap ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
};

/**
 * Converts an Access date literal to the SQLite text format.
 * Accepts #m/d/y# and #m-d-y# (US order, like Access; 1-, 2- or 4-digit year,
 * 2-digit years < 50 → 20xx, ≥ 50 → 19xx), #yyyy-m-d# and #yyyy/m/d#, each with
 * an optional time (H:MM, H:MM:SS, optional AM/PM), or a time alone.
 * @param literal - The literal including # delimiters, e.g. "#1/5/2023#".
 * @returns 'YYYY-MM-DD', 'YYYY-MM-DD HH:MM:SS' or 'HH:MM:SS' (without quotes).
 * @throws {AccessSqlError} If the literal is not a valid date and/or time.
 */
export const parseAccessDate = (literal: string): string => {
  const inner = literal.replace(/^#|#$/g, '').trim();
  /** Throws the error for this literal; `never`, so the checks below narrow types. */
  const fail = (why: string): never => {
    throw new AccessSqlError(
      `Invalid date ${literal}: ${why}. Use #month/day/year#, e.g. #12/31/2024#, ` +
      'optionally with a time, e.g. #12/31/2024 14:30#.'
    );
  };

  const parts = inner.split(/\s+/).filter(Boolean);
  if (parts.length === 0) fail('it is empty');
  const hasDate = !parts[0].includes(':');
  const datePart = hasDate ? parts[0] : null;
  const timePart = (hasDate ? parts.slice(1) : parts).join(' ');

  let date = '';
  if (datePart) {
    let year: number, month: number, day: number;
    let m = DATE_YMD.exec(datePart);
    if (m) {
      [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
    } else if ((m = DATE_MDY.exec(datePart))) {
      [month, day, year] = [Number(m[1]), Number(m[2]), Number(m[3])];
      if (m[3].length === 3 || m[3].length > 4) fail('the year must have 1, 2 or 4 digits');
      if (m[3].length <= 2) year += year < 50 ? 2000 : 1900;
    } else {
      return fail('not a date');
    }
    if (month < 1 || month > 12) fail(`month ${month} does not exist (Access dates are month/day/year)`);
    if (day < 1 || day > daysInMonth(year, month)) fail(`day ${day} does not exist in month ${month} of ${year}`);
    date = `${year}-${pad2(month)}-${pad2(day)}`;
  }

  let time = '';
  if (timePart) {
    const t = TIME.exec(timePart);
    if (!t) return fail('not a valid time');
    let hour = Number(t[1]);
    const minute = Number(t[2]);
    const second = t[3] ? Number(t[3]) : 0;
    const ampm = t[4] ? t[4].toUpperCase() : null;
    if (ampm) {
      if (hour < 1 || hour > 12) fail('with AM/PM the hour must be 1–12');
      hour = (hour % 12) + (ampm === 'PM' ? 12 : 0);
    }
    if (hour > 23 || minute > 59 || second > 59) fail('not a valid time');
    time = `${pad2(hour)}:${pad2(minute)}:${pad2(second)}`;
  }

  return [date, time].filter(Boolean).join(' ');
};

/**
 * Replaces Access date literals (#…#) in plain code with SQLite text dates.
 * @param sql - The SQL query.
 * @returns The converted query.
 * @throws {AccessSqlError} If a date literal is invalid.
 */
export const convertDateLiterals = (sql: string): string =>
  tokenize(sql)
    .map((t) =>
      t.type !== 'code'
        ? t.text
        : t.text.replace(/#[^#\r\n]*#/g, (literal) => `'${parseAccessDate(literal)}'`)
    )
    .join('');

// ---------------------------------------------------------------------------
// Text literals and LIKE patterns
// ---------------------------------------------------------------------------

/**
 * Converts "…" text literals to '…' (in Access "…" is text, in SQLite a name).
 * @param sql - The SQL query.
 * @returns The converted query.
 */
export const convertDoubleQuotedStrings = (sql: string): string =>
  tokenize(sql)
    .map((t) => {
      if (t.type !== 'dstring' || !t.closed) return t.text;
      const value = t.text.slice(1, -1).replace(/""/g, '"');
      return `'${value.replace(/'/g, "''")}'`;
    })
    .join('');

/** Escapes a character for use in a RegExp (u flag), outside a character class. */
const escapeRegExp = (ch: string): string => (/[\\^$.*+?()[\]{}|/]/.test(ch) ? `\\${ch}` : ch);

/** Escapes a character for use inside a RegExp character class (u flag). */
// Escapes \ ] [ ^ - ; the [ needs no backslash inside the test class itself.
const escapeClassChar = (ch: string): string => (/[\\\][^-]/.test(ch) ? `\\${ch}` : ch);

/**
 * Converts the inside of a character class ([a-c], [!a-c], [^a-c]) to RegExp syntax.
 * @param body - Text between [ and ].
 * @returns The RegExp class including brackets.
 */
const classToRegExp = (body: string): string => {
  let negate = false;
  if (body.startsWith('!') || body.startsWith('^')) { // Access [!a-c], SQL [^a-c]
    negate = true;
    body = body.slice(1);
  }
  let items = '';
  for (let i = 0; i < body.length; i++) {
    if (body[i + 1] === '-' && i + 2 < body.length) {
      items += `${escapeClassChar(body[i])}-${escapeClassChar(body[i + 2])}`;
      i += 2;
    } else {
      items += escapeClassChar(body[i]);
    }
  }
  return `[${negate ? '^' : ''}${items}]`;
};

/**
 * Converts a LIKE pattern to a RegExp that matches the whole value, case-insensitive
 * (also for accented letters). Both wildcard styles are accepted, but not mixed in
 * one pattern:
 * - MS Access (ANSI-89): * any text, ? one character, # one digit
 * - SQL / Access ANSI-92: % any text, _ one character
 * In both styles: [a-c] one character in a range, [!a-c] or [^a-c] not in it,
 * [*] [?] [#] [%] [_] the literal character, [] nothing (zero-length).
 * @param pattern - The LIKE pattern.
 * @returns The equivalent regular expression.
 * @throws {AccessSqlError} If the pattern mixes both styles or has an invalid range.
 */
export const likePatternToRegExp = (pattern: string): RegExp => {
  // Characters inside [...] are literal or part of a class: they do not count.
  const outsideClasses = pattern.replace(/\[[^\]]*\]/g, '');
  if (/[*?#]/.test(outsideClasses) && /[%_]/.test(outsideClasses)) {
    throw new AccessSqlError(
      `Do not mix MS Access wildcards (* ? #) and SQL wildcards (% _) in one pattern: '${pattern}'. ` +
      'Use one style, e.g. \'A*\' or \'A%\'; write [%] or [*] for a literal character.'
    );
  }

  let source = '';
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i];
    if (ch === '*' || ch === '%') {
      source += '[\\s\\S]*';
    } else if (ch === '?' || ch === '_') {
      source += '[\\s\\S]';
    } else if (ch === '#') {
      source += '[0-9]';
    } else if (ch === '[') {
      const close = pattern.indexOf(']', i + 1);
      if (close < 0) {
        source += '\\['; // unclosed [ is a literal [
      } else {
        const body = pattern.slice(i + 1, close);
        source += body === '' ? '' : classToRegExp(body); // Access: [] = zero-length
        i = close;
      }
    } else {
      source += escapeRegExp(ch);
    }
  }

  try {
    return new RegExp(`^${source}$`, 'iu');
  } catch {
    throw new AccessSqlError(`Invalid LIKE pattern '${pattern}' (check the [ranges], e.g. [a-c], not [c-a]).`);
  }
};

/** Cache of converted patterns: LIKE is evaluated once per row. */
const likeCache = new Map<string, RegExp>();

/**
 * Evaluates "value LIKE pattern" with the rules of likePatternToRegExp().
 * Used as SQLite's like() function, see registerAccessFunctions().
 * @param pattern - The pattern (right side of LIKE).
 * @param value - The value to test (left side of LIKE).
 * @returns 1 if it matches, 0 if not, null if pattern or value is NULL.
 * @throws {AccessSqlError} If the pattern is invalid (see likePatternToRegExp()).
 */
export const accessLike = (pattern: SqlValue | undefined, value: SqlValue | undefined): 1 | 0 | null => {
  if (pattern === null || pattern === undefined || value === null || value === undefined) return null;
  const key = String(pattern);
  let regex = likeCache.get(key);
  if (!regex) {
    regex = likePatternToRegExp(key);
    if (likeCache.size > 500) likeCache.clear();
    likeCache.set(key, regex);
  }
  return regex.test(String(value)) ? 1 : 0;
};

/**
 * Installs the MS Access functions on a sql.js database. Currently replaces the
 * LIKE operator (SQLite calls like(pattern, value) for "value LIKE pattern"), so
 * queries keep their LIKE as typed. "LIKE … ESCAPE …" still uses SQLite's own LIKE.
 * Must be called for every new database.
 * @param db - A sql.js Database.
 * @returns The same database.
 */
export const registerAccessFunctions = (db: Database): Database => {
  db.create_function('like', (pattern: SqlValue, value: SqlValue) => accessLike(pattern, value));
  // acc_calc2 … acc_calc16 for date arithmetic (see convertDateArithmetic()).
  // sql.js has no variadic functions and replaces a function registered twice
  // under one name, so there is one name per number of values.
  for (let n = 2; n <= MAX_CHAIN_TERMS; n++) {
    const fn = (ops: string, ...values: SqlValue[]) => accessCalc(ops, ...values);
    Object.defineProperty(fn, 'length', { value: n + 1 }); // sql.js uses length as nArg
    db.create_function(`acc_calc${n}`, fn);
  }
  return db;
};

/**
 * Checks the LIKE patterns written as text right after LIKE, so a mixed or invalid
 * pattern is reported even when no row is compared (e.g. an empty table).
 * The query itself is not changed: LIKE is evaluated by registerAccessFunctions().
 * @param sql - The SQL query ("…" literals already converted to '…').
 * @returns The unchanged query.
 * @throws {AccessSqlError} If a pattern is invalid.
 */
export const checkLikePatterns = (sql: string): string => {
  const tokens = tokenize(sql);
  for (let i = 1; i < tokens.length; i++) {
    const prev = tokens[i - 1];
    const tok = tokens[i];
    if (tok.type === 'string' && tok.closed && prev.type === 'code' && /\bLIKE\s*$/i.test(prev.text)) {
      likePatternToRegExp(tok.text.slice(1, -1).replace(/''/g, "'"));
    }
  }
  return sql;
};

// ---------------------------------------------------------------------------
// YES / NO and functions
// ---------------------------------------------------------------------------

/**
 * Replaces the Access constants YES and NO with 1 and 0 in plain code.
 * Not replaced: text, [names], qualified names (t.No), NO ACTION, NoTel, ….
 * @param sql - The SQL query.
 * @returns The converted query.
 */
export const convertYesNo = (sql: string): string =>
  tokenize(sql)
    .map((t) =>
      t.type !== 'code'
        ? t.text
        : t.text.replace(/(?<![.\w])\b(YES|NO)\b(?!\s*\.)(?!\s+ACTION\b)/gi, (w) =>
            w.toUpperCase() === 'YES' ? '1' : '0'
          )
    )
    .join('');

/** strftime() formats of YEAR(), MONTH() and DAY(). */
const DATE_PARTS: Record<string, string> = { YEAR: '%Y', MONTH: '%m', DAY: '%d' };

/**
 * Converts YEAR(x), MONTH(x), DAY(x) to CAST(strftime(…, x) AS INTEGER) and NOW(),
 * DATE(), TIME() to the local date and time. Arguments may contain parentheses (YEAR(MAX(d))).
 * Calls without a closing parenthesis (still being typed) are left unchanged.
 * @param sql - The SQL query.
 * @returns The converted query.
 */
export const convertDateFunctions = (sql: string): string => {
  let result = sql;
  // Innermost/last call first, so nested calls are handled; recompute after each edit.
  for (;;) {
    const mask = maskNonCode(result);
    const calls = [...mask.matchAll(/\b(YEAR|MONTH|DAY)\s*\(/gi)];
    let replaced = false;
    for (let k = calls.length - 1; k >= 0 && !replaced; k--) {
      const call = calls[k];
      const open = (call.index ?? 0) + call[0].length - 1;
      let depth = 0;
      for (let j = open; j < mask.length; j++) {
        if (mask[j] === '(') depth++;
        else if (mask[j] === ')' && --depth === 0) {
          const arg = result.slice(open + 1, j).trim();
          const format = DATE_PARTS[call[1].toUpperCase()];
          result = `${result.slice(0, call.index)}CAST(strftime('${format}', ${arg}) AS INTEGER)${result.slice(j + 1)}`;
          replaced = true;
          break;
        }
      }
    }
    if (!replaced) break;
  }

  // NOW(), DATE() and TIME() without arguments: the current local date/time (SQLite's
  // date('now') would be UTC). date(x) and time(x) with arguments stay SQLite calls.
  const NO_ARG_CALLS: Record<string, string> = { NOW: "datetime('now', 'localtime')", DATE: "date('now', 'localtime')", TIME: "time('now', 'localtime')" };
  const mask = maskNonCode(result);
  const calls = [...mask.matchAll(/(?<![.\w])\b(NOW|DATE|TIME)\s*\(\s*\)/gi)].reverse();
  for (const m of calls) {
    const at = m.index ?? 0;
    result = `${result.slice(0, at)}${NO_ARG_CALLS[m[1].toUpperCase()]}${result.slice(at + m[0].length)}`;
  }
  return result;
};

// ---------------------------------------------------------------------------
// Date arithmetic
// ---------------------------------------------------------------------------
//
// In Access a date is a number (days since 12/30/1899, the time as a fraction), so
// DATE() - EntréeService gives days and DATE() - 15 gives a date. SQLite stores dates
// as text: '2026-11-30' - 15 would compute 2026 - 15. Every chain of + and - is
// therefore rewritten as
//   coalesce(acc_calcN('-+', t1, t2, t3), t1 - t2 + t3)
// acc_calcN (registerAccessFunctions) looks at the values while the query runs: if
// one of them is a date it computes like Access, otherwise it returns NULL and SQLite
// computes the original expression. The fallback is needed because sql.js passes
// 10.0 to JavaScript as 10, so JavaScript cannot reproduce SQLite's integer/real rules.

/** Most terms in one rewritten + / - chain (one function per term count). */
const MAX_CHAIN_TERMS = 16;

const DATE_TEXT = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?)?$/;
const TIME_TEXT = /^(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/;
const MS_PER_DAY = 86400000;

/**
 * Returns the UTC milliseconds of a date and time (also for years 0–99, which
 * Date.UTC would map to 1900–1999).
 */
const utcMs = (year: number, month: number, day: number, hour = 0, minute = 0, second = 0): number => {
  const d = new Date(0);
  d.setUTCFullYear(year, month - 1, day);
  d.setUTCHours(hour, minute, second, 0);
  return d.getTime();
};

/** Day 0 of Access dates: 12/30/1899 (a time alone is a time on that day). */
const ACCESS_EPOCH_MS = utcMs(1899, 12, 30);

/**
 * Recognizes a date/time value as SQLite stores it: 'YYYY-MM-DD', 'YYYY-MM-DD HH:MM[:SS]'
 * (also with T) or a time alone 'HH:MM[:SS]'.
 * @param value - A value passed from SQLite.
 * @returns The Access
 *   serial number (days since 12/30/1899, time as fraction), or null if not a date.
 */
export const parseDateValue = (value: unknown): DateValue | null => {
  if (typeof value !== 'string') return null;
  const v = value.trim();
  let m = DATE_TEXT.exec(v);
  if (m) {
    const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
    const [hour, minute, second] = [Number(m[4] ?? 0), Number(m[5] ?? 0), Number(m[6] ?? 0)];
    if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return null;
    if (hour > 23 || minute > 59 || second > 59) return null;
    const ms = utcMs(year, month, day, hour, minute, second);
    return { serial: (ms - ACCESS_EPOCH_MS) / MS_PER_DAY, hasTime: m[4] !== undefined, timeOnly: false };
  }
  m = TIME_TEXT.exec(v);
  if (m) {
    const [hour, minute, second] = [Number(m[1]), Number(m[2]), Number(m[3] ?? 0)];
    if (hour > 23 || minute > 59 || second > 59) return null;
    return { serial: (hour * 3600 + minute * 60 + second) / 86400, hasTime: true, timeOnly: true };
  }
  return null;
};

/**
 * Formats an Access serial number as SQLite date text.
 * @param serial - Days since 12/30/1899, time as fraction.
 * @param withTime - Always include the time.
 * @param timeOnly - Only the time when the date part is day 0.
 * @returns 'YYYY-MM-DD', 'YYYY-MM-DD HH:MM:SS' or 'HH:MM:SS'.
 */
const formatSerial = (serial: number, withTime: boolean, timeOnly: boolean): string => {
  const seconds = Math.round(serial * 86400); // round away float noise (0.1 day …)
  const d = new Date(ACCESS_EPOCH_MS + seconds * 1000);
  const time = `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}:${pad2(d.getUTCSeconds())}`;
  if (timeOnly && seconds >= 0 && seconds < 86400) return time;
  const date = `${String(d.getUTCFullYear()).padStart(4, '0')}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
  return withTime || seconds % 86400 !== 0 ? `${date} ${time}` : date;
};

/**
 * Converts a non-date value to a number like SQLite does in arithmetic:
 * numbers stay, text uses its leading number ('12abc' → 12, 'abc' → 0).
 */
const toNumber = (value: unknown): number => {
  if (typeof value === 'number') return value;
  const m = /^\s*[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(String(value));
  return m ? Number(m[0]) : 0;
};

/**
 * Computes a chain of + and - like Access when at least one value is a date.
 * Left to right: date - date → days (number), date ± number → date,
 * number + date → date, date + date → date (serials added, as in Access).
 * A date result includes the time when an operand had one or the result has a
 * fraction of a day; a time alone ('14:30:00') ± time stays a time.
 * @param ops - The operators between the values, e.g. '-+'.
 * @param values - The values from SQLite (one more than operators).
 * @returns The result, or null when a value is NULL or no
 *   value is a date (SQLite then computes the expression itself).
 */
export const accessCalc = (ops: string, ...values: unknown[]): string | number | null => {
  if (values.some((v) => v === null || v === undefined)) return null;
  const items = values.map((v) => {
    const date = parseDateValue(v);
    return date ? { ...date, isDate: true } : { serial: toNumber(v), isDate: false, hasTime: false, timeOnly: false };
  });
  const dates = items.filter((item) => item.isDate);
  if (dates.length === 0) return null;

  let { serial, isDate } = items[0];
  for (let k = 1; k < items.length; k++) {
    const b = items[k];
    if (ops[k - 1] === '+') {
      serial += b.serial;
      isDate = isDate || b.isDate;
    } else {
      serial -= b.serial;
      isDate = isDate && !b.isDate; // date - date = days
    }
  }
  if (!isDate) {
    // Dates have whole seconds: round to them, so 4 hours is exactly 1/6 day.
    return Math.round(serial * 86400) / 86400;
  }
  return formatSerial(serial, dates.some((d) => d.hasTime), dates.every((d) => d.timeOnly));
};

// --- Expression scanner for the rewrite -------------------------------------

/** Keywords that end an operand (they are never a value or a function name). */
const KEYWORDS = new Set(`
  ABORT ACTION ADD ALL ALTER ALWAYS AND AS ASC BETWEEN BY CASCADE CASE CHECK COLLATE
  COLUMN CONFLICT CONSTRAINT CREATE CROSS CURRENT DEFAULT DELETE DESC DISTINCT DO
  DROP ELSE END ESCAPE EXCEPT EXCLUDE EXISTS FAIL FILTER FIRST FOLLOWING FOR FOREIGN
  FROM FULL GLOB GROUP GROUPS HAVING IF IGNORE IN INDEX INNER INSERT INTERSECT INTO
  IS ISNULL JOIN KEY LAST LEFT LIKE LIMIT MATCH NATURAL NO NOT NOTHING NOTNULL NULLS
  OF OFFSET ON OR ORDER OTHERS OUTER OVER PARTITION PRECEDING PRIMARY RANGE RECURSIVE
  REFERENCES REGEXP REPLACE RESTRICT RETURNING RIGHT ROLLBACK ROW ROWS SELECT SET
  TABLE TEMP THEN TIES TO TOP TRIGGER UNBOUNDED UNION UNIQUE UPDATE USING VALUES
  VIEW WHEN WHERE WINDOW WITH WITHOUT
`.trim().split(/\s+/));

/** Keywords that are also function names when followed by "(". */
const CALL_KEYWORDS = new Set(['CAST', 'REPLACE', 'LEFT', 'RIGHT']);

/** Splits plain code into whitespace, numbers, names, operators and punctuation. */
const CODE_LEX = /\s+|0[xX][0-9a-fA-F]+|\d+(?:\.\d*)?(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?|[\p{L}_$][\p{L}\p{N}_$]*|`[^`]*`?|\|\||->>|->|<=|>=|<>|!=|==|<<|>>|[^]/gu;

/** A scanner token of the date arithmetic rewrite, see lexSql(). */
interface LexToken {
  /** ws: whitespace/comment; num; ident: word; name: [x], `x` or "x"; str: '…';
   *  op: operators and punctuation. */
  kind: 'ws' | 'num' | 'ident' | 'name' | 'str' | 'op';
  /** Source text. */
  text: string;
}

/** Why a query cannot run as a live update, see liveBlockReason(). */
export type LiveBlockReason = 'multiple-statements' | 'not-select' | 'parameters';

/** A date/time value as an Access serial number, see parseDateValue(). */
export interface DateValue {
  /** Days since 12/30/1899, the time as a fraction of a day. */
  serial: number;
  /** The value had a time part. */
  hasTime: boolean;
  /** The value was a time alone ('HH:MM[:SS]'). */
  timeOnly: boolean;
}

/** A piece of rewritten SQL and the token range it came from (ArithmeticRewriter). */
interface Span {
  /** First token. */
  start: number;
  /** End token (exclusive). */
  end: number;
  /** The (rewritten) text. */
  text: string;
}

/**
 * Splits a query into scanner tokens (strings and [names] stay one token).
 * @param sql - The SQL query (comments already removed).
 * @returns The tokens.
 */
const lexSql = (sql: string): LexToken[] => {
  const out: LexToken[] = [];
  for (const t of tokenize(sql)) {
    if (t.type === 'string') out.push({ kind: 'str', text: t.text });
    else if (t.type === 'bracket' || t.type === 'dstring') out.push({ kind: 'name', text: t.text });
    else if (t.type === 'comment') out.push({ kind: 'ws', text: t.text });
    else {
      for (const [text] of t.text.matchAll(CODE_LEX)) {
        const kind: LexToken['kind'] = /^\s/.test(text) ? 'ws'
          : /^(\d|\.\d)/.test(text) ? 'num'
          : /^[\p{L}_$]/u.test(text) ? 'ident'
          : text.startsWith('`') ? 'name'
          : 'op';
        out.push({ kind, text });
      }
    }
  }
  return out;
};

/**
 * Rewrites the + / - chains of a token list (see the section comment).
 * Precedence as in SQLite: || * / % bind tighter than + -, which bind tighter than
 * comparisons, AND, OR, commas and keywords. Anything the scanner does not
 * understand is copied unchanged.
 */
class ArithmeticRewriter {
  /** The tokens of the whole query. */
  private readonly T: LexToken[];

  /** @param tokens - The tokens of the whole query. */
  constructor(tokens: LexToken[]) {
    this.T = tokens;
  }

  /** Source text of tokens [a, b). */
  raw(a: number, b: number): string {
    return this.T.slice(a, b).map((t) => t.text).join('');
  }

  /** Index of the first non-whitespace token at or after i (hi if none). */
  skipWs(i: number, hi: number): number {
    while (i < hi && this.T[i].kind === 'ws') i++;
    return i;
  }

  /** Index of the ")" matching the "(" at i, or -1. */
  matchParen(i: number, hi: number): number {
    let depth = 0;
    for (let j = i; j < hi; j++) {
      if (this.T[j].kind !== 'op') continue;
      if (this.T[j].text === '(') depth++;
      else if (this.T[j].text === ')' && --depth === 0) return j;
    }
    return -1;
  }

  /** Index of the END matching the CASE at i, or -1. */
  matchEnd(i: number, hi: number): number {
    let depth = 0;
    for (let j = i; j < hi; j++) {
      if (this.T[j].kind !== 'ident') continue;
      const up = this.T[j].text.toUpperCase();
      if (up === 'CASE') depth++;
      else if (up === 'END' && --depth === 0) return j;
    }
    return -1;
  }

  /**
   * Reads a value: number, text, name (also t.c, t.*), function call (with
   * FILTER/OVER), (…) or CASE … END. Inner expressions are rewritten.
   * @returns null if no value starts at k.
   */
  readPrimary(k: number, hi: number): { end: number; text: string } | null {
    const t = this.T[k];
    if (!t || k >= hi) return null;
    if (t.kind === 'num' || t.kind === 'str') return { end: k + 1, text: t.text };
    if (t.kind === 'op' && t.text === '(') {
      const c = this.matchParen(k, hi);
      return c < 0 ? null : { end: c + 1, text: `(${this.rewrite(k + 1, c)})` };
    }
    if (t.kind !== 'ident' && t.kind !== 'name') return null;
    const upper = t.kind === 'ident' ? t.text.toUpperCase() : '';
    if (upper === 'CASE') {
      const e = this.matchEnd(k, hi);
      return e < 0 ? null : { end: e + 1, text: `${t.text}${this.rewrite(k + 1, e)}${this.T[e].text}` };
    }
    const n = this.skipWs(k + 1, hi);
    const isCall = n < hi && this.T[n].text === '(' && (!KEYWORDS.has(upper) || CALL_KEYWORDS.has(upper));
    if (isCall) {
      const c = this.matchParen(n, hi);
      if (c < 0) return null;
      let text = `${t.text}${this.raw(k + 1, n)}(${this.rewrite(n + 1, c)})`;
      let end = c + 1;
      // Aggregate/window suffixes belong to the call: SUM(x) FILTER (…) OVER (…).
      for (;;) {
        const w = this.skipWs(end, hi);
        const up = w < hi && this.T[w].kind === 'ident' ? this.T[w].text.toUpperCase() : '';
        if (up !== 'FILTER' && up !== 'OVER') break;
        const p = this.skipWs(w + 1, hi);
        if (p < hi && this.T[p].text === '(') {
          const c2 = this.matchParen(p, hi);
          if (c2 < 0) return null;
          text += `${this.raw(end, p)}(${this.rewrite(p + 1, c2)})`;
          end = c2 + 1;
        } else if (up === 'OVER' && p < hi && ['ident', 'name'].includes(this.T[p].kind)) {
          text += this.raw(end, p + 1); // OVER window_name
          end = p + 1;
        } else {
          return null;
        }
      }
      return { end, text };
    }
    if (KEYWORDS.has(upper) || upper === 'CAST') return null; // a keyword, not a value
    // Qualified name: t.c, [t].[c], t.*
    let end = k + 1;
    for (;;) {
      const d = this.skipWs(end, hi);
      if (d >= hi || this.T[d].text !== '.') break;
      const m = this.skipWs(d + 1, hi);
      if (m >= hi || !(['ident', 'name'].includes(this.T[m].kind) || this.T[m].text === '*')) break;
      end = m + 1;
    }
    return { end, text: this.raw(k, end) };
  }

  /** Reads a value with unary + - ~ signs in front. */
  readFactor(i: number, hi: number): Span | null {
    const start = this.skipWs(i, hi);
    let k = start;
    while (k < hi && this.T[k].kind === 'op' && ['+', '-', '~'].includes(this.T[k].text)) k = this.skipWs(k + 1, hi);
    const p = this.readPrimary(k, hi);
    return p ? { start, end: p.end, text: this.raw(start, k) + p.text } : null;
  }

  /**
   * Reads one operand of + / -: factors joined by || * / %.
   * @returns */
  readTerm(i: number, hi: number): Span | null {
    const first = this.readFactor(i, hi);
    if (!first) return null;
    let { end, text } = first;
    for (;;) {
      const o = this.skipWs(end, hi);
      if (o >= hi || this.T[o].kind !== 'op' || !['*', '/', '%', '||'].includes(this.T[o].text)) break;
      const next = this.readFactor(o + 1, hi);
      if (!next) break;
      text += this.raw(end, next.start) + next.text;
      end = next.end;
    }
    return { start: first.start, end, text };
  }

  /** True if tokens [a, b) contain only numbers and operators (e.g. 5 + 1). */
  isNumericOnly(a: number, b: number): boolean {
    return this.T.slice(a, b).every((t) => t.kind === 'ws' || t.kind === 'num' || t.kind === 'op');
  }

  /**
   * Rewrites tokens [lo, hi) and returns the new text.
   * @param lo - First token.
   * @param hi - End (exclusive).
   * @returns The rewritten text.
   */
  rewrite(lo: number, hi: number): string {
    let out = '';
    let i = lo;
    while (i < hi) {
      if (this.T[i].kind === 'ws') {
        out += this.T[i].text;
        i++;
        continue;
      }
      const first = this.readTerm(i, hi);
      if (!first) {
        out += this.T[i].text;
        i++;
        continue;
      }
      const terms = [first];
      const ops: string[] = [];
      let fallback = first.text;
      for (;;) {
        const prev = terms[terms.length - 1];
        const o = this.skipWs(prev.end, hi);
        if (o >= hi || this.T[o].kind !== 'op' || !['+', '-'].includes(this.T[o].text)) break;
        const next = this.readTerm(o + 1, hi);
        if (!next) break;
        ops.push(this.T[o].text);
        fallback += this.raw(prev.end, next.start) + next.text;
        terms.push(next);
      }
      const last = terms[terms.length - 1];
      if (terms.length < 2 || terms.length > MAX_CHAIN_TERMS || this.isNumericOnly(first.start, last.end)) {
        out += fallback;
      } else {
        const args = terms.map((t) => t.text.trim()).join(', ');
        out += `coalesce(acc_calc${terms.length}('${ops.join('')}', ${args}), ${fallback})`;
      }
      i = last.end;
    }
    return out;
  }
}

/**
 * Rewrites + and - so that date arithmetic works like in Access (see the section
 * comment). CREATE / ALTER / DROP statements are left unchanged (their CHECK and
 * DEFAULT expressions must not call app functions).
 * @param sql - The SQL query (after the other conversions).
 * @returns The rewritten query.
 */
export const convertDateArithmetic = (sql: string): string => {
  const tokens = lexSql(sql);
  const rw = new ArithmeticRewriter(tokens);
  let out = '';
  let start = 0;
  for (let i = 0; i <= tokens.length; i++) {
    if (i < tokens.length && !(tokens[i].kind === 'op' && tokens[i].text === ';')) continue;
    const firstWord = tokens.slice(start, i).find((t) => t.kind !== 'ws');
    const isDdl = firstWord && /^(CREATE|ALTER|DROP)$/i.test(firstWord.text);
    out += isDdl ? rw.raw(start, i) : rw.rewrite(start, i);
    if (i < tokens.length) out += ';';
    start = i + 1;
  }
  return out;
};

/**
 * Translates an MS Access query into SQLite SQL (parameters must be filled first).
 * Order: comments, "…" text, date literals, LIKE pattern check, YES/NO, date
 * functions, date arithmetic. LIKE and date arithmetic are evaluated by the functions
 * from registerAccessFunctions().
 * @param sql - The Access query.
 * @returns The SQLite query.
 * @throws {AccessSqlError} For an invalid date literal or a LIKE pattern that
 *   mixes Access and SQL wildcards.
 */
export const toSqlite = (sql: string): string => {
  let q = stripComments(sql);
  q = convertDoubleQuotedStrings(q);
  q = convertDateLiterals(q);
  q = checkLikePatterns(q);
  q = convertYesNo(q);
  q = convertDateFunctions(q);
  q = convertDateArithmetic(q);
  return q;
};

// ---------------------------------------------------------------------------
// Parameter queries ([Enter a name])
// ---------------------------------------------------------------------------

/**
 * Finds the aliases a query defines (AS name, AS [name]), in lowercase.
 * @param tokens - Tokens of the query.
 * @returns Alias names.
 */
const findAliases = (tokens: Token[]): Set<string> => {
  const aliases = new Set<string>();
  tokens.forEach((t, i) => {
    if (t.type === 'code') {
      for (const m of t.text.matchAll(/\bAS\s+([\p{L}\p{N}_]+)/giu)) aliases.add(m[1].toLowerCase());
    } else if (t.type === 'bracket' && t.closed && i > 0 && /\bAS\s*$/i.test(tokens[i - 1].text)) {
      aliases.add(t.text.slice(1, -1).toLowerCase());
    }
  });
  return aliases;
};

/**
 * Returns the indexes of the [bracket] tokens that are parameters, i.e. not a
 * table, column or alias name and not part of a qualified name ([t].[c]).
 * @param tokens - Tokens of the query.
 * @param knownNames - Lowercase table and column names.
 * @returns Token indexes.
 */
const parameterIndexes = (tokens: Token[], knownNames: Set<string>): number[] => {
  const aliases = findAliases(tokens);
  const indexes: number[] = [];
  tokens.forEach((t, i) => {
    if (t.type !== 'bracket' || !t.closed) return;
    const name = t.text.slice(1, -1).toLowerCase();
    const before = i > 0 ? tokens[i - 1].text : '';
    const after = i + 1 < tokens.length ? tokens[i + 1].text : '';
    if (knownNames.has(name) || aliases.has(name)) return;
    if (/\.\s*$/.test(before) || /^\s*\./.test(after)) return; // qualified name
    indexes.push(i);
  });
  return indexes;
};

/**
 * Lists the parameters of an Access parameter query, each name once, in order.
 * [Names] of tables, columns and aliases (case-insensitive) are not parameters.
 * @param sql - The SQL query.
 * @param knownNames - Lowercase table and column names.
 * @returns Parameter names as written, without brackets.
 */
export const findParameters = (sql: string, knownNames: Set<string> = new Set()): string[] => {
  const tokens = tokenize(stripComments(sql));
  const names = parameterIndexes(tokens, knownNames).map((i) => tokens[i].text.slice(1, -1));
  return [...new Set(names)];
};

// A value is expected right after these (the text before the [name], comments and
// non-code already masked): a comparison operator, LIKE / NOT LIKE, BETWEEN, the AND
// of a BETWEEN (no other AND in between), or an IN (…) list that is not a subquery.
const AFTER_COMPARISON = /(?:=|<>|!=|<|>|\bLIKE|\bBETWEEN)\s*$/i;
const AFTER_BETWEEN_AND = /\bBETWEEN\b(?:(?!\bAND\b)[^;])*\bAND\s*$/i;
const INSIDE_IN_LIST = /\bIN\s*\(([^()]*)$/i;

/**
 * Finds [names] that are a table or column but stand where a value is expected, e.g.
 * "Prix > [prix]" or "Titre = [prix]". Like MS Access, the app reads such a name as the
 * column, not as a parameter, so the query runs without asking and usually returns no
 * rows. Only unqualified names right after a comparison count ([Prix] > 10,
 * SELECT [Titre] and [Client].[NumClient] are normal Access-style names).
 * @param sql - The SQL query.
 * @param knownNames - Lowercase table and column names.
 * @returns The names as written (without brackets), each once (case-insensitive), in order.
 */
export const columnNamesUsedAsValues = (sql: string, knownNames: Set<string>): string[] => {
  const stripped = stripComments(sql);
  const tokens = tokenize(stripped);
  const mask = maskNonCode(stripped);
  const found = new Map<string, string>();
  let pos = 0;
  tokens.forEach((t, i) => {
    const start = pos;
    pos += t.text.length;
    if (t.type !== 'bracket' || !t.closed) return;
    const name = t.text.slice(1, -1);
    if (!knownNames.has(name.toLowerCase()) || found.has(name.toLowerCase())) return;
    const before = i > 0 ? tokens[i - 1].text : '';
    const after = i + 1 < tokens.length ? tokens[i + 1].text : '';
    if (/\.\s*$/.test(before) || /^\s*\./.test(after)) return; // qualified name
    const textBefore = mask.slice(0, start);
    const inList = INSIDE_IN_LIST.exec(textBefore);
    const isValuePosition =
      AFTER_COMPARISON.test(textBefore) ||
      AFTER_BETWEEN_AND.test(textBefore) ||
      (inList !== null && !/\bSELECT\b/i.test(inList[1]));
    if (isValuePosition) found.set(name.toLowerCase(), name);
  });
  return [...found.values()];
};

/**
 * Converts what the user typed for a parameter into a SQL literal.
 * - empty → NULL
 * - number (123, -1.5, 12,5) → number, decimal comma becomes a dot
 * - date (#1/5/2024#, 1/5/2024, 2024-01-05, also with time) → '2024-01-05'
 * - anything else → text, apostrophes escaped ('O''Brien')
 * @param input - The text the user typed.
 * @returns The SQL literal.
 * @throws {AccessSqlError} If the input is written as a date (#…#) but invalid.
 */
export const formatParameterValue = (input: string): string => {
  const value = input.trim();
  if (value === '') return 'NULL';
  if (/^-?\d+([.,]\d+)?$/.test(value)) return value.replace(',', '.');
  if (/^#.*#$/.test(value)) return `'${parseAccessDate(value)}'`;
  if (/^(\d{1,2}[/-]\d{1,2}[/-]\d{4}|\d{4}[/-]\d{1,2}[/-]\d{1,2})(\s+\d{1,2}:\d{2}.*)?$/.test(value)) {
    try {
      return `'${parseAccessDate(`#${value}#`)}'`;
    } catch {
      // not a valid date after all (e.g. 13/1/2024): treat it as text
    }
  }
  return `'${input.replace(/'/g, "''")}'`;
};

/** What the user typed per parameter name (from the parameter dialog). */
export type ParameterInputs = Record<string, string>;

/**
 * Formats the user's answers as SQL literals (see formatParameterValue()).
 * @param names - Parameter names from findParameters().
 * @param inputs - What the user typed per name; a missing answer counts as empty (NULL).
 * @returns Name → SQL literal, for fillParameters().
 * @throws {AccessSqlError} If an answer is an invalid date literal (check first
 *   with parameterErrors()).
 */
export const formatParameters = (names: string[], inputs: ParameterInputs): Map<string, string> =>
  new Map(names.map((name) => [name, formatParameterValue(inputs[name] ?? '')]));

/**
 * Checks the user's answers before the query runs, so the dialog can show each
 * problem under its field (currently: invalid date literals such as #13/40/2023#).
 * @param names - Parameter names from findParameters().
 * @param inputs - What the user typed per name.
 * @returns Error message per parameter name; empty when all answers are valid.
 */
export const parameterErrors = (names: string[], inputs: ParameterInputs): Record<string, string> => {
  const errors: Record<string, string> = {};
  for (const name of names) {
    try {
      formatParameterValue(inputs[name] ?? '');
    } catch (error) {
      if (!(error instanceof AccessSqlError)) throw error;
      errors[name] = error.message;
    }
  }
  return errors;
};

/**
 * Replaces the parameters of a query with their SQL literals.
 * @param sql - The SQL query.
 * @param values - Name → SQL literal (from formatParameters()).
 * @param knownNames - Lowercase table and column names.
 * @returns The query with the parameters filled in.
 */
export const fillParameters = (
  sql: string,
  values: Map<string, string>,
  knownNames: Set<string> = new Set()
): string => {
  const tokens = tokenize(stripComments(sql));
  for (const i of parameterIndexes(tokens, knownNames)) {
    const name = tokens[i].text.slice(1, -1);
    const value = values.get(name);
    if (value !== undefined) tokens[i].text = value;
  }
  return join(tokens);
};
