// src/utils/formatCell.ts
// Formats a value from a query result for display in the result and table views.
import type { SqlValue } from 'sql.js';

/** Significant digits shown for decimal numbers. */
export const SIGNIFICANT_DIGITS = 12;

/**
 * Formats a cell value for display. Decimal numbers are shown with at most 12
 * significant digits: binary floating point cannot store 1.1 exactly, so 33 * 1.1 is
 * 36.300000000000004 and is shown as 36.3. 15 digits (MS Access, SQLite shell) was not
 * enough: errors add up with each calculation (33 * 1.1^9 showed 77.8122738030001,
 * 1000 × 0.1 showed 99.9999999999986); 12 digits leave a margin of about 3 digits.
 * Only the display changes; the stored value is not rounded.
 * @param value - A value returned by sql.js (number, string, null, Uint8Array).
 * @returns The value to display (unchanged unless it is a decimal number).
 */
export const formatCell = (value: SqlValue): SqlValue => {
  if (typeof value !== 'number' || Number.isInteger(value) || !Number.isFinite(value)) return value;
  return String(Number(value.toPrecision(SIGNIFICANT_DIGITS)));
};
