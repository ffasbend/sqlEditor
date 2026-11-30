// src/utils/accessSql.js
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
// - YEAR(), MONTH(), DAY() (also nested, e.g. YEAR(MAX(d))), NOW()
// - YES / NO → 1 / 0
// - [Parameter] prompts: detection, value formatting, filling in
// Not supported yet: IIf, Nz, Left/Mid/Len, UCase/LCase, & concatenation, DateDiff, …

/** Error for Access syntax that cannot be translated (e.g. an invalid date). */
export class AccessSqlError extends Error {
  /**
   * @param {string} message - Message shown to the user.
   */
  constructor(message) {
    super(message);
    this.name = 'AccessSqlError';
  }
}

// ---------------------------------------------------------------------------
// Tokenizer
// ---------------------------------------------------------------------------

/**
 * @typedef {object} Token
 * @property {'code'|'string'|'dstring'|'bracket'|'comment'} type
 *   code: plain SQL; string: '…'; dstring: "…"; bracket: […]; comment: -- or block comment
 * @property {string} text - The exact source text, including delimiters.
 * @property {boolean} [closed] - For string/dstring/bracket/comment: whether the
 *   closing delimiter was found (false while the user is still typing).
 */

/**
 * Splits a SQL query into tokens. Joining all token texts gives back the input.
 * Quotes are escaped by doubling ('' and "") as in Access and SQLite.
 * @param {string} sql - The SQL query.
 * @returns {Token[]} The tokens in source order.
 */
export const tokenize = (sql) => {
  const tokens = [];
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
 * @param {Token[]} tokens - Tokens from tokenize().
 * @returns {string} The SQL text.
 */
const join = (tokens) => tokens.map((t) => t.text).join('');

/**
 * Returns the query with everything except plain code replaced by \u0001, keeping
 * the length. Searching the mask finds only code; indexes match the original.
 * @param {string} sql - The SQL query.
 * @returns {string} The masked query.
 */
const maskNonCode = (sql) =>
  tokenize(sql).map((t) => (t.type === 'code' ? t.text : '\u0001'.repeat(t.text.length))).join('');

/**
 * Removes -- and block comments, also when they are the only content of a line.
 * Text that only looks like a comment inside a string ('a--b') is kept.
 * @param {string} sql - The SQL query.
 * @returns {string} The query without comments.
 */
export const stripComments = (sql) =>
  tokenize(sql)
    .map((t) => (t.type !== 'comment' ? t.text : t.text.startsWith('/*') ? ' ' : ''))
    .join('');

// ---------------------------------------------------------------------------
// Query classification (live updates)
// ---------------------------------------------------------------------------

/**
 * Checks whether the query contains at most one statement (a trailing ; is fine).
 * Live updates must never run a second statement such as "SELECT 1; DELETE FROM t".
 * @param {string} sql - The SQL query.
 * @returns {boolean} True for zero or one statement.
 */
export const isSingleStatement = (sql) => {
  const mask = maskNonCode(stripComments(sql)).replace(/[\s;]+$/, '');
  return !mask.includes(';');
};

/**
 * Checks whether the query only reads data: it starts with SELECT, or with WITH
 * and contains no INSERT / UPDATE / DELETE / REPLACE.
 * @param {string} sql - The SQL query.
 * @returns {boolean} True for a read-only query.
 */
export const isSelectQuery = (sql) => {
  const mask = maskNonCode(stripComments(sql)).trim();
  if (/^\(*\s*SELECT\b/i.test(mask)) return true;
  return /^WITH\b/i.test(mask) && !/\b(INSERT|UPDATE|DELETE|REPLACE)\b/i.test(mask);
};

/**
 * Tells why a query must not run as a live update while the user types.
 * @param {string} sql - The SQL query.
 * @param {Set<string>} [knownNames] - Lowercase table and column names.
 * @returns {null|'multiple-statements'|'not-select'|'parameters'} null if the
 *   query may run live (an empty query may too: it does nothing).
 */
export const liveBlockReason = (sql, knownNames = new Set()) => {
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
const pad2 = (n) => String(n).padStart(2, '0');

/**
 * Returns the number of days of a month.
 * @param {number} year - Four-digit year.
 * @param {number} month - Month 1–12.
 * @returns {number} Days in that month.
 */
const daysInMonth = (year, month) => {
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
 * @param {string} literal - The literal including # delimiters, e.g. "#1/5/2023#".
 * @returns {string} 'YYYY-MM-DD', 'YYYY-MM-DD HH:MM:SS' or 'HH:MM:SS' (without quotes).
 * @throws {AccessSqlError} If the literal is not a valid date and/or time.
 */
export const parseAccessDate = (literal) => {
  const inner = literal.replace(/^#|#$/g, '').trim();
  const fail = (why) => {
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
    let year, month, day;
    let m = DATE_YMD.exec(datePart);
    if (m) {
      [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
    } else if ((m = DATE_MDY.exec(datePart))) {
      [month, day, year] = [Number(m[1]), Number(m[2]), Number(m[3])];
      if (m[3].length === 3 || m[3].length > 4) fail('the year must have 1, 2 or 4 digits');
      if (m[3].length <= 2) year += year < 50 ? 2000 : 1900;
    } else {
      fail('not a date');
    }
    if (month < 1 || month > 12) fail(`month ${month} does not exist (Access dates are month/day/year)`);
    if (day < 1 || day > daysInMonth(year, month)) fail(`day ${day} does not exist in month ${month} of ${year}`);
    date = `${year}-${pad2(month)}-${pad2(day)}`;
  }

  let time = '';
  if (timePart) {
    const t = TIME.exec(timePart);
    if (!t) fail('not a valid time');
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
 * @param {string} sql - The SQL query.
 * @returns {string} The converted query.
 * @throws {AccessSqlError} If a date literal is invalid.
 */
export const convertDateLiterals = (sql) =>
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
 * @param {string} sql - The SQL query.
 * @returns {string} The converted query.
 */
export const convertDoubleQuotedStrings = (sql) =>
  tokenize(sql)
    .map((t) => {
      if (t.type !== 'dstring' || !t.closed) return t.text;
      const value = t.text.slice(1, -1).replace(/""/g, '"');
      return `'${value.replace(/'/g, "''")}'`;
    })
    .join('');

/** Escapes a character for use in a RegExp (u flag), outside a character class. */
const escapeRegExp = (ch) => (/[\\^$.*+?()[\]{}|/]/.test(ch) ? `\\${ch}` : ch);

/** Escapes a character for use inside a RegExp character class (u flag). */
const escapeClassChar = (ch) => (/[\\\]\[^-]/.test(ch) ? `\\${ch}` : ch);

/**
 * Converts the inside of a character class ([a-c], [!a-c], [^a-c]) to RegExp syntax.
 * @param {string} body - Text between [ and ].
 * @returns {string} The RegExp class including brackets.
 */
const classToRegExp = (body) => {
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
 * @param {string} pattern - The LIKE pattern.
 * @returns {RegExp} The equivalent regular expression.
 * @throws {AccessSqlError} If the pattern mixes both styles or has an invalid range.
 */
export const likePatternToRegExp = (pattern) => {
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
const likeCache = new Map();

/**
 * Evaluates "value LIKE pattern" with the rules of likePatternToRegExp().
 * Used as SQLite's like() function, see registerAccessFunctions().
 * @param {string|null} pattern - The pattern (right side of LIKE).
 * @param {string|number|null} value - The value to test (left side of LIKE).
 * @returns {1|0|null} 1 if it matches, 0 if not, null if pattern or value is NULL.
 * @throws {AccessSqlError} If the pattern is invalid (see likePatternToRegExp()).
 */
export const accessLike = (pattern, value) => {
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
 * @param {object} db - A sql.js Database.
 * @returns {object} The same database.
 */
export const registerAccessFunctions = (db) => {
  db.create_function('like', (pattern, value) => accessLike(pattern, value));
  return db;
};

/**
 * Checks the LIKE patterns written as text right after LIKE, so a mixed or invalid
 * pattern is reported even when no row is compared (e.g. an empty table).
 * The query itself is not changed: LIKE is evaluated by registerAccessFunctions().
 * @param {string} sql - The SQL query ("…" literals already converted to '…').
 * @returns {string} The unchanged query.
 * @throws {AccessSqlError} If a pattern is invalid.
 */
export const checkLikePatterns = (sql) => {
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
 * @param {string} sql - The SQL query.
 * @returns {string} The converted query.
 */
export const convertYesNo = (sql) =>
  tokenize(sql)
    .map((t) =>
      t.type !== 'code'
        ? t.text
        : t.text.replace(/(?<![.\w])\b(YES|NO)\b(?!\s*\.)(?!\s+ACTION\b)/gi, (w) =>
            w.toUpperCase() === 'YES' ? '1' : '0'
          )
    )
    .join('');

const DATE_PARTS = { YEAR: '%Y', MONTH: '%m', DAY: '%d' };

/**
 * Converts YEAR(x), MONTH(x), DAY(x) to CAST(strftime(…, x) AS INTEGER) and NOW()
 * to the local date and time. Arguments may contain parentheses (YEAR(MAX(d))).
 * Calls without a closing parenthesis (still being typed) are left unchanged.
 * @param {string} sql - The SQL query.
 * @returns {string} The converted query.
 */
export const convertDateFunctions = (sql) => {
  let result = sql;
  // Innermost/last call first, so nested calls are handled; recompute after each edit.
  for (;;) {
    const mask = maskNonCode(result);
    const calls = [...mask.matchAll(/\b(YEAR|MONTH|DAY)\s*\(/gi)];
    let replaced = false;
    for (let k = calls.length - 1; k >= 0 && !replaced; k--) {
      const call = calls[k];
      const open = call.index + call[0].length - 1;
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

  const mask = maskNonCode(result);
  const nowCalls = [...mask.matchAll(/\bNOW\s*\(\s*\)/gi)].reverse();
  for (const m of nowCalls) {
    result = `${result.slice(0, m.index)}datetime('now', 'localtime')${result.slice(m.index + m[0].length)}`;
  }
  return result;
};

/**
 * Translates an MS Access query into SQLite SQL (parameters must be filled first).
 * Order: comments, "…" text, date literals, LIKE pattern check, YES/NO, date functions.
 * LIKE itself is evaluated by the function from registerAccessFunctions().
 * @param {string} sql - The Access query.
 * @returns {string} The SQLite query.
 * @throws {AccessSqlError} For an invalid date literal or a LIKE pattern that
 *   mixes Access and SQL wildcards.
 */
export const toSqlite = (sql) => {
  let q = stripComments(sql);
  q = convertDoubleQuotedStrings(q);
  q = convertDateLiterals(q);
  q = checkLikePatterns(q);
  q = convertYesNo(q);
  q = convertDateFunctions(q);
  return q;
};

// ---------------------------------------------------------------------------
// Parameter queries ([Enter a name])
// ---------------------------------------------------------------------------

/**
 * Finds the aliases a query defines (AS name, AS [name]), in lowercase.
 * @param {Token[]} tokens - Tokens of the query.
 * @returns {Set<string>} Alias names.
 */
const findAliases = (tokens) => {
  const aliases = new Set();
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
 * @param {Token[]} tokens - Tokens of the query.
 * @param {Set<string>} knownNames - Lowercase table and column names.
 * @returns {number[]} Token indexes.
 */
const parameterIndexes = (tokens, knownNames) => {
  const aliases = findAliases(tokens);
  const indexes = [];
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
 * @param {string} sql - The SQL query.
 * @param {Set<string>} [knownNames] - Lowercase table and column names.
 * @returns {string[]} Parameter names as written, without brackets.
 */
export const findParameters = (sql, knownNames = new Set()) => {
  const tokens = tokenize(stripComments(sql));
  const names = parameterIndexes(tokens, knownNames).map((i) => tokens[i].text.slice(1, -1));
  return [...new Set(names)];
};

/**
 * Converts what the user typed for a parameter into a SQL literal.
 * - empty → NULL
 * - number (123, -1.5, 12,5) → number, decimal comma becomes a dot
 * - date (#1/5/2024#, 1/5/2024, 2024-01-05, also with time) → '2024-01-05'
 * - anything else → text, apostrophes escaped ('O''Brien')
 * @param {string} input - The text the user typed.
 * @returns {string} The SQL literal.
 * @throws {AccessSqlError} If the input is written as a date (#…#) but invalid.
 */
export const formatParameterValue = (input) => {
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

/**
 * Asks the user for each parameter (once per name) and formats the answers.
 * @param {string[]} names - Parameter names from findParameters().
 * @param {(name: string) => (string|null)} ask - Asks for one value; null = cancelled
 *   (in the app: window.prompt).
 * @returns {Map<string, string>|null} Name → SQL literal, or null if the user cancelled.
 * @throws {AccessSqlError} If an answer is an invalid date literal.
 */
export const askParameters = (names, ask) => {
  const values = new Map();
  for (const name of names) {
    const input = ask(name);
    if (input === null || input === undefined) return null;
    values.set(name, formatParameterValue(input));
  }
  return values;
};

/**
 * Replaces the parameters of a query with their SQL literals.
 * @param {string} sql - The SQL query.
 * @param {Map<string, string>} values - Name → SQL literal (from askParameters()).
 * @param {Set<string>} [knownNames] - Lowercase table and column names.
 * @returns {string} The query with the parameters filled in.
 */
export const fillParameters = (sql, values, knownNames = new Set()) => {
  const tokens = tokenize(stripComments(sql));
  for (const i of parameterIndexes(tokens, knownNames)) {
    const name = tokens[i].text.slice(1, -1);
    if (values.has(name)) tokens[i].text = values.get(name);
  }
  return join(tokens);
};
