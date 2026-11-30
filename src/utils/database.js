// src/utils/database.js
// In-browser SQLite database (sql.js). The MS Access → SQLite query conversions
// are in accessSql.js.
import initSqlJs from 'sql.js';
// The wasm binary is bundled by Vite from the installed sql.js package, so it always
// matches the sql.js JavaScript code. Loading it from https://sql.js.org/dist/ broke
// the app: that CDN serves the newest release, whose wasm does not fit sql.js 1.13
// (LinkError on WebAssembly.instantiate → no database, empty table panels).
// In the browser, 'sql.js' resolves to dist/sql-wasm-browser.js (package "exports"),
// so the matching dist/sql-wasm-browser.wasm is bundled.
import sqlWasmUrl from 'sql.js/dist/sql-wasm-browser.wasm?url';
import { registerAccessFunctions } from './accessSql.js';

/** URL of the bundled sql.js wasm binary (exported for tests). */
export const SQL_WASM_URL = sqlWasmUrl;

let db = null;

/**
 * Creates a new in-memory SQLite database with the MS Access functions installed
 * (see registerAccessFunctions) and runs the given SQL script in it.
 * @param {string} sql - SQL script that creates and fills the tables.
 * @returns {Promise<object>} The sql.js Database object (also kept for getDatabase()).
 * @throws {Error} If sql.js cannot be loaded or the SQL script fails.
 */
export const initDatabase = async (sql) => {
  const SQL = await initSqlJs({
    locateFile: () => SQL_WASM_URL,
  });
  db = new SQL.Database();
  // MS Access rules for LIKE (wildcards * ? # or % _, [a-c], case-insensitive)
  registerAccessFunctions(db);

  // db.run('PRAGMA foreign_keys = ON;'); // make sure foreign key constraints are enabled
  db.run(sql);

  return db;
};

/**
 * Returns the current database.
 * @returns {object|null} The sql.js Database, or null if none was created yet.
 */
export const getDatabase = () => db;
