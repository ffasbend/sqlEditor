// src/utils/database.test.js
// Unit tests for database.js (the MS Access conversions are tested in accessSql.test.js).
import { describe, it, expect } from 'vitest'
import { SQL_WASM_URL } from './database.js'

describe('SQL_WASM_URL', () => {
  // Regression: a wasm binary from a CDN can belong to another sql.js version
  // (LinkError in the browser). It must come from the installed package.
  it('points to the bundled wasm of the installed sql.js, not to a CDN', () => {
    expect(SQL_WASM_URL).not.toMatch(/^https?:/)
    expect(SQL_WASM_URL).toMatch(/sql\.js\/dist\/sql-wasm-browser\.wasm$/)
  })
})
