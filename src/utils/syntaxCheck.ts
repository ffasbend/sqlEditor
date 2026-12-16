// src/utils/syntaxCheck.ts
// Syntax check of a query that cannot run as a live update (several statements, not a
// SELECT, parameters): every statement is compiled by SQLite but never run, so a typo
// such as "SELECT ; * FROM t" or "DELET FROM t" is reported while the user types,
// without changing any data.
import type { Database } from 'sql.js';
import { AccessSqlError, isSingleStatement, toSqlite } from './accessSql';

/**
 * SQLite messages that are about the text itself. Other compile errors ("no such
 * table", "no such column", ...) are not reported here: a later statement may use a
 * table an earlier one would create, and a [parameter] looks like an unknown column.
 */
const SYNTAX_ERROR = /syntax error|incomplete input|unrecognized token/i;

/**
 * Compiles every statement of a query without running it and returns the first syntax
 * error. MS Access syntax is translated first, so its errors (invalid date literal,
 * mixed LIKE wildcards) are reported too.
 * @param db - The database to compile against; nothing is executed on it.
 * @param sql - The query (MS Access syntax allowed).
 * @returns The error message, prefixed with "Statement n: " when the query has several
 *   statements, or null if there is no syntax error.
 */
export const findSyntaxError = (db: Database, sql: string): string | null => {
  let sqlite: string;
  try {
    sqlite = toSqlite(sql);
  } catch (error) {
    if (error instanceof AccessSqlError) return error.message;
    throw error;
  }

  let compiled = 0;
  try {
    // iterateStatements prepares one statement at a time; it throws at the first one
    // SQLite cannot compile. Each statement is freed without ever being stepped (run).
    for (const statement of db.iterateStatements(sqlite)) {
      statement.free();
      compiled++;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (!SYNTAX_ERROR.test(message)) return null;
    return isSingleStatement(sqlite) ? message : `Statement ${compiled + 1}: ${message}`;
  }
  return null;
};
