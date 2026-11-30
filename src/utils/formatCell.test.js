// src/utils/formatCell.test.js
// Unit tests for formatCell (display of result values).
import { describe, it, expect } from 'vitest'
import { formatCell } from './formatCell.js'

describe('formatCell', () => {
  it.each([
    [33 * 1.1, '36.3'],
    [0.1 + 0.2, '0.3'],
    [2.675, '2.675'],
    [1 / 3, '0.333333333333'],
    [33 * 1.1 ** 9, '77.812273803'],
    [Array(1000).fill(0.1).reduce((a, b) => a + b, 0), '100'],
    [1234567.12345678, '1234567.12346'],
    [-12.5, '-12.5'],
    [123456.789, '123456.789'],
  ])('shows %s as %s', (value, expected) => {
    expect(formatCell(value)).toBe(expected)
  })

  it.each([[42], [0], [-7], [9007199254740991], ['36.300000000000004'], [''], [null]])(
    'leaves %s unchanged', (value) => {
      expect(formatCell(value)).toBe(value)
    })
})
