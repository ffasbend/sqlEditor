// src/utils/formatCell.js
// Formats a value from a query result for display in the result and table views.

/**
 * Formats a cell value for display. Decimal numbers are shown with at most 15
 * significant digits, like MS Access and the SQLite shell: binary floating point
 * cannot store 1.1 exactly, so 33 * 1.1 is 36.300000000000004 and is shown as 36.3.
 * Only the display changes; the stored value is not rounded.
 * @param {*} value - A value returned by sql.js (number, string, null, Uint8Array).
 * @returns {*} The value to display (unchanged unless it is a decimal number).
 */
export const formatCell = (value) => {
  if (typeof value !== 'number' || Number.isInteger(value) || !Number.isFinite(value)) return value;
  return String(Number(value.toPrecision(15)));
};
