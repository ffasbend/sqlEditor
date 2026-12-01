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

  // A duplicate primary key: SQLite names the column(s), students need the meaning.
  it('explains a duplicate primary key or unique value', () => {
    expect(explainSqlError('UNIQUE constraint failed: Commande.NumCommande')).toBe(
      'UNIQUE constraint failed: Commande.NumCommande. A record with this NumCommande already exists ' +
      'in Commande: the primary key (or a unique field) must not repeat.'
    )
  })

  it('explains a duplicate key of several columns', () => {
    expect(explainSqlError('UNIQUE constraint failed: Concerner.NumCommande, Concerner.NumArticle')).toBe(
      'UNIQUE constraint failed: Concerner.NumCommande, Concerner.NumArticle. A record with this ' +
      'combination of NumCommande and NumArticle already exists in Concerner: the primary key ' +
      '(or a unique field) must not repeat.'
    )
  })

  it('explains a missing required value', () => {
    expect(explainSqlError('NOT NULL constraint failed: Commande.NumCommande')).toBe(
      'NOT NULL constraint failed: Commande.NumCommande. NumCommande in Commande must have a value.'
    )
  })

  it('keeps names with spaces or accents', () => {
    expect(explainSqlError('NOT NULL constraint failed: Livre.Numéro')).toMatch(/Numéro in Livre must have a value\.$/)
  })

  it('leaves other messages unchanged', () => {
    expect(explainSqlError('no such table: Clients')).toBe('no such table: Clients')
  })
})
