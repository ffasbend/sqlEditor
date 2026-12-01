// src/utils/sqlErrors.test.ts
// Unit tests for the explanations added to SQLite error messages.
import { describe, it, expect } from 'vitest'
import { explainSqlError } from './sqlErrors'

describe('explainSqlError', () => {
  // SQLite only says "FOREIGN KEY constraint failed"; students need to know what it means.
  it('explains a foreign key error', () => {
    const text = explainSqlError('FOREIGN KEY constraint failed')
    expect(text).toMatch(/^FOREIGN KEY constraint failed\. /)
    expect(text).toMatch(/does not exist in the related table/)
    expect(text).toMatch(/still refers to it/)
  })

  it('leaves other messages unchanged', () => {
    expect(explainSqlError('no such table: Clients')).toBe('no such table: Clients')
  })
})
