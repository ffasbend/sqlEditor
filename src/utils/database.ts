// src/utils/database.ts
// In-browser SQLite database (sql.js). The MS Access → SQLite query conversions
// are in accessSql.ts.
import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';
// The wasm binary is bundled by Vite from the installed sql.js package, so it always
// matches the sql.js JavaScript code. Loading it from https://sql.js.org/dist/ broke
// the app: that CDN serves the newest release, whose wasm does not fit sql.js 1.13
// (LinkError on WebAssembly.instantiate → no database, empty table panels).
// In the browser, 'sql.js' resolves to dist/sql-wasm-browser.js (package "exports"),
// so the matching dist/sql-wasm-browser.wasm is bundled.
import sqlWasmUrl from 'sql.js/dist/sql-wasm-browser.wasm?url';
import { registerAccessFunctions } from './accessSql';

/** URL of the bundled sql.js wasm binary (exported for tests). */
export const SQL_WASM_URL = sqlWasmUrl;

/** The current database (null until the first initDatabase). */
let db: Database | null = null;

/** Promise of the loaded sql.js module; created on first use, then reused. */
let sqlJsPromise: Promise<SqlJsStatic> | null = null;

/**
 * Loads sql.js (JavaScript + wasm) once and returns the same module afterwards.
 * Loading it again for every database would compile the wasm binary again each time.
 * A failed load is not kept, so the next call tries again.
 * @returns The sql.js module (with the Database class).
 * @throws {Error} If sql.js or its wasm binary cannot be loaded.
 */
const loadSqlJs = (): Promise<SqlJsStatic> => {
  sqlJsPromise ??= initSqlJs({ locateFile: () => SQL_WASM_URL }).catch((error) => {
    sqlJsPromise = null;
    throw error;
  });
  return sqlJsPromise;
};

/**
 * Creates a new in-memory SQLite database with the MS Access functions installed
 * (see registerAccessFunctions) and foreign keys enforced, and runs the given SQL script
 * in it. The previous database is closed, so its wasm memory is freed.
 * @param sql - SQL script that creates and fills the tables.
 * @returns The sql.js Database object (also kept for getDatabase()).
 * @throws {Error} If sql.js cannot be loaded or the SQL script fails (also when its
 *   data breaks a foreign key).
 */
export const initDatabase = async (sql: string): Promise<Database> => {
  const SQL = await loadSqlJs();
  // Free the previous database; nothing keeps using it (callers ask getDatabase()).
  db?.close();
  db = new SQL.Database();
  // MS Access rules for LIKE (wildcards * ? # or % _, [a-c], case-insensitive)
  registerAccessFunctions(db);

  // Referential integrity as in MS Access: a row may only refer to an existing record,
  // and a referenced record cannot be deleted. SQLite enforces foreign keys only when
  // asked; switched on before the script, so a sample script with inconsistent data
  // fails at once (and in the tests) instead of loading silently.
  db.run('PRAGMA foreign_keys = ON;');
  db.run(sql);

  return db;
};

/**
 * Returns the current database.
 * @returns The sql.js Database, or null if none was created yet.
 */
export const getDatabase = (): Database | null => db;
