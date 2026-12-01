// src/utils/sqlErrors.ts
// Explanations for SQLite error messages that say little to a student.

/** SQLite's message when a foreign key (referential integrity) is violated. */
const FOREIGN_KEY_FAILED = 'FOREIGN KEY constraint failed';

/**
 * Adds an explanation to an SQLite error message where it helps, e.g. for foreign keys,
 * which the app enforces as MS Access does (see initDatabase in database.ts).
 * @param message - The error message from SQLite.
 * @returns The message, with an explanation appended if one is known.
 */
export const explainSqlError = (message: string): string => {
  if (message.includes(FOREIGN_KEY_FAILED)) {
    return `${FOREIGN_KEY_FAILED}. A value refers to a record that does not exist in the related table, ` +
      'or a record cannot be deleted or changed because another table still refers to it ' +
      '(referential integrity, as in MS Access).';
  }
  return message;
};
