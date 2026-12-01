// src/utils/sqlErrors.ts
// Explanations for SQLite error messages that say little to a student. The original
// message stays first (students can search for it); the explanation follows.

/** SQLite's message when a foreign key (referential integrity) is violated. */
const FOREIGN_KEY_FAILED = 'FOREIGN KEY constraint failed';

/** "UNIQUE constraint failed: T.C1, T.C2" (duplicate primary key or unique value). */
const UNIQUE_FAILED = /^UNIQUE constraint failed: (.+)$/;

/** "NOT NULL constraint failed: T.C" (a required value is missing). */
const NOT_NULL_FAILED = /^NOT NULL constraint failed: (.+)$/;

/**
 * Splits SQLite's column list "T.C1, T.C2" into the table and the column names.
 * Table names cannot contain a dot in the sample databases; the first dot separates.
 * @param list - The list as SQLite writes it.
 * @returns The table and the columns.
 */
const parseColumns = (list: string): { table: string; columns: string[] } => {
  const items = list.split(', ').map((item) => {
    const dot = item.indexOf('.');
    return dot < 0 ? { table: '', column: item } : { table: item.slice(0, dot), column: item.slice(dot + 1) };
  });
  return { table: items[0]?.table ?? '', columns: items.map((item) => item.column) };
};

/**
 * Joins names as "A", "A and B" or "A, B and C".
 * @param names - The names.
 * @returns The joined text.
 */
const joinNames = (names: string[]): string =>
  names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

/**
 * Adds an explanation to an SQLite error message where it helps: foreign keys (which the
 * app enforces as MS Access does, see initDatabase in database.ts), duplicate primary
 * keys / unique values, and missing required values.
 * @param message - The error message from SQLite.
 * @returns The message, with an explanation appended if one is known.
 */
export const explainSqlError = (message: string): string => {
  if (message.includes(FOREIGN_KEY_FAILED)) {
    return `${FOREIGN_KEY_FAILED}. A value refers to a record that does not exist in the related table, ` +
      'or a record cannot be deleted or changed because another table still refers to it ' +
      '(referential integrity, as in MS Access).';
  }
  const unique = UNIQUE_FAILED.exec(message);
  if (unique) {
    const { table, columns } = parseColumns(unique[1]);
    const what = columns.length > 1 ? `combination of ${joinNames(columns)}` : columns[0];
    return `${message}. A record with this ${what} already exists in ${table}: ` +
      'the primary key (or a unique field) must not repeat.';
  }
  const notNull = NOT_NULL_FAILED.exec(message);
  if (notNull) {
    const { table, columns } = parseColumns(notNull[1]);
    return `${message}. ${columns[0]} in ${table} must have a value.`;
  }
  return message;
};
