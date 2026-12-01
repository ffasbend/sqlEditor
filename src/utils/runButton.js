// src/utils/runButton.js
// Rule for when the "Run SQL" button is enabled. Kept as a pure function so it can
// be unit-tested without mounting the Vue component.

/**
 * Tells whether the "Run SQL" button must be disabled.
 *
 * The button is only needed for queries that live updates do not run (non-SELECT,
 * parameter queries, several statements) or when the user switched live updates
 * off. A failed run does NOT disable it: the error may come from the parameter
 * values or from the data, so the same SQL must be runnable again.
 *
 * @param {boolean} liveDisabledByUser - Live updates switched off by the user.
 * @param {boolean} liveAutoDisabled - The current query cannot run live.
 * @returns {boolean} True if the button must be disabled.
 */
export const isRunSqlDisabled = (liveDisabledByUser, liveAutoDisabled) =>
  !liveDisabledByUser && !liveAutoDisabled
