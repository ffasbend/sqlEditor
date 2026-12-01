import type { Database, SqlValue } from "sql.js";
import { Table } from "./Table";
import { ForeignKey } from "./ForeignKey";
import { TableColumn } from "./TableColumn";


/**
 * Quotes a table or column name for use in SQL: wraps it in double quotes and
 * doubles any double quote inside, so names with quotes or spaces are safe
 * (e.g. O'Brien → "O'Brien", Say "hi" → "Say ""hi""").
 * @param name - The table or column name.
 * @returns The quoted name.
 */
export const quoteIdentifier = (name: string): string => `"${name.replace(/"/g, '""')}"`;

/**
 * Represents the current database and provides access to tables, columns, and foreign keys.
 */
export class CurrentDB {
  /** Reference to the database connection/object returned by getDatabase() */
  db: Database | null;

  /** Array of Table objects representing all tables in the database */
  tables: Table[];

  /** Set of all table names and column names in lowercase for quick lookup */
  allTableAndColumnNames: Set<string>;

  /**
   * Creates a new CurrentDB instance and loads the database tables and columns.
   */
  constructor(db: Database | null = null) {
    this.db = db;
    this.tables = []; // array of Table objects
    this.allTableAndColumnNames = new Set(); // create empty Set
    this.loadCurrentDatabase();
  }

  /**
   * Adds a Table object to the database.
   * @param table - Table instance to add
   */
  addTable(table: Table) {
    this.tables.push(table);
  }

  /**
   * Checks if a given name corresponds to a table or column in the current database.
   *
   * The check is case-insensitive and uses the internal `allTableAndColumnNames` set
   * which contains all table names and column names (in lowercase) loaded from the database.
   *
   * @param name - The name to check (table name or column name)
   * @returns `true` if the name exists as a table or column, `false` otherwise
   */
  isValidTableOrColumn(name: string): boolean {
    return this.allTableAndColumnNames.has(name.toLowerCase());
  }

  /**
   * Finds a table or column by name (case-insensitive) and gives its name as defined
   * in the database, e.g. for "[prix] is the column Prix".
   * @param name - The name as the user wrote it.
   * @returns Its kind and defined name, or null if no table or column has that name
   *   (a table wins over a column of the same name).
   */
  describeName(name: string): { kind: "table" | "column"; name: string } | null {
    const lower = name.toLowerCase();
    const table = this.tables.find((t) => t.tableName.toLowerCase() === lower);
    if (table) return { kind: "table", name: table.tableName };
    for (const t of this.tables) {
      const column = t.columns.find((c) => c.name.toLowerCase() === lower);
      if (column) return { kind: "column", name: column.name };
    }
    return null;
  }

  /**
   * Returns the database; only called while loading, when it is set.
   * @returns The sql.js database.
   * @throws {Error} If no database is set.
   */
  private database(): Database {
    if (!this.db) throw new Error("CurrentDB: no database");
    return this.db;
  }

  /**
   * Loads the current database, all tables, and their columns.
   * Populates the tables array and allTableAndColumnNames set.
   */
  loadCurrentDatabase() {
    if (!this.db) return;
    // Get list of all tables
    const resultTables = this.db.exec(
      "SELECT name FROM sqlite_master WHERE type='table';"
    );
    // sql.js returns no result set at all for a query without rows (no tables)
    for (const [name] of resultTables[0]?.values ?? []) {
      const tableName = text(name);
      this.allTableAndColumnNames.add(tableName.toLowerCase());
      this.loadTable(tableName);
    }
  }

  /**
   * Loads a single table with its columns and data.
   * @param tableName - Name of the table to load
   */
  loadTable(tableName: string) {
    const db = this.database();
    const table = new Table(tableName);

    // Column definitions, one row per column: [cid, name, type, notnull, dflt_value, pk]
    //   notnull = 1 if a NOT NULL constraint exists, 0 otherwise
    //   pk > 0 if part of the primary key, 0 otherwise; for composite (multi-column)
    //   primary keys it is the position in the key (1 = first column, 2 = second, …)
    const resultColumns = db.exec(`PRAGMA table_info(${quoteIdentifier(tableName)})`);

    // Foreign keys of this table, keyed by column name
    const foreignKeys = this.getForeignKeys(tableName);

    for (const [cid, name, type, notnull, dfltValue, pk] of resultColumns[0]?.values ?? []) {
      const columnName = text(name);
      const tableColumn = new TableColumn(
        Number(cid),
        columnName,
        text(type),
        notnull === 1,
        dfltValue,
        Number(pk) > 0
      );
      tableColumn.fk = foreignKeys[columnName] ?? null;
      table.addColumn(tableColumn);
      this.allTableAndColumnNames.add(columnName.toLowerCase());
    }

    // Load table rows
    // sql.js returns no result set at all (not an empty one) for an empty table
    const resultData = db.exec(`SELECT * FROM ${quoteIdentifier(tableName)};`);
    table.addValues(resultData.length > 0 ? resultData[0].values : []);

    this.addTable(table);
  }

  /**
   * Retrieves the foreign keys of a table.
   * @param tableName - Table to inspect
   * @returns ForeignKey objects, keyed by the column name in this table
   */
  getForeignKeys(tableName: string): Record<string, ForeignKey> {
    const db = this.database();
    const foreignKeys: Record<string, ForeignKey> = {};

    // One row per foreign key column: [id, seq, table, from, to, on_update, on_delete, match]
    //   table = referenced table, from = column in this table, to = referenced column
    //   (NULL when the key names no column: `REFERENCES Client` → the primary key of Client)
    const resultForeignKeys = db.exec(
      `PRAGMA foreign_key_list(${quoteIdentifier(tableName)})`
    );
    for (const [, , refTable, from, to, onUpdate, onDelete] of resultForeignKeys[0]?.values ?? []) {
      const referencedTable = text(refTable);
      foreignKeys[text(from)] = new ForeignKey(
        text(from),
        referencedTable,
        to === null ? this.primaryKeyOf(referencedTable) : text(to),
        text(onUpdate),
        text(onDelete)
      );
    }
    return foreignKeys;
  }

  /**
   * Names the primary key column(s) of a table, in key order.
   * @param tableName - The table.
   * @returns The column name, several joined with ", ", or "" if there is none.
   */
  primaryKeyOf(tableName: string): string {
    const result = this.database().exec(`PRAGMA table_info(${quoteIdentifier(tableName)})`);
    return (result[0]?.values ?? [])
      .filter((col) => Number(col[5]) > 0)
      .sort((a, b) => Number(a[5]) - Number(b[5]))
      .map((col) => text(col[1]))
      .join(", ");
  }
}

/**
 * Converts a value from a sql.js result to text (names, types and actions in
 * PRAGMA results are always text; NULL becomes "").
 * @param value - The value.
 * @returns The text.
 */
const text = (value: SqlValue): string => (value === null ? "" : String(value));
