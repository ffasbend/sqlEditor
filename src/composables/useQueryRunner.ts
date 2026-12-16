// src/composables/useQueryRunner.ts
// State and logic of running the user's SQL (used by SqlExercise.vue):
// - live updates: a single SELECT without parameters runs while the user types
//   (debounced); anything else waits for "Run SQL", but its syntax errors are shown
//   at once (compiled, never run, see utils/syntaxCheck.ts)
// - MS Access → SQLite translation, parameter dialog (the last answers are offered
//   again for the same query, in memory only), affected rows
// - the status message above the editor and the coloured feedback below it
// - the current database (selection, reload after a change of the data)
// The database and the parameter dialog are passed in, so the logic can be tested
// in Node without a browser.
import { ref } from 'vue';
import type { Database, QueryExecResult } from 'sql.js';
import {
  stripComments,
  liveBlockReason,
  isSelectQuery,
  findParameters,
  columnNamesUsedAsValues,
  formatParameters,
  fillParameters,
  toSqlite,
  type ParameterInputs,
} from '../utils/accessSql';
import { CurrentDB } from '../classes/CurrentDB';
import { explainSqlError } from '../utils/sqlErrors';
import { findSyntaxError } from '../utils/syntaxCheck';
import debounce from '../utils/debounce';
import { logger } from '../utils/logger';

/** Colour of the feedback below the editor (styles .feedback--* in style.css). */
export type FeedbackKind = 'error' | 'warning' | 'success' | '';

/** Status messages shown above the editor. */
export const MESSAGES = {
  noDatabase: 'No Database selected',
  userDisabled: 'Live updates manually disabled by user. Click "Run SQL".',
  parameters: 'Live updates do not support parameter queries. Click "Run SQL".',
  multipleStatements: 'Live updates only run a single query. Click "Run SQL".',
  notSelect: 'Live updates only support SELECT queries. Click "Run SQL".',
} as const;

/** What the query runner needs from its surroundings. */
export interface QueryRunnerOptions {
  /** The current SQL text of the editor. */
  getSql: () => string;
  /** The current database, or null if none was created yet. */
  getDatabase: () => Database | null;
  /** Creates the database from a sample SQL script (closes the previous one). */
  openDatabase: (sql: string) => Promise<Database>;
  /**
   * Asks the user for all parameter values at once (in the app: ParameterDialog).
   * @param names - The parameter names, each once, in query order.
   * @param previous - The last answers for this same query, to fill in ({} if none).
   * @returns What the user typed per name, or null if cancelled.
   */
  askParameters: (names: string[], previous: ParameterInputs) => Promise<ParameterInputs | null>;
  /** Delay of live updates after the last edit, in ms (default 500). */
  liveDelayMs?: number;
}

/**
 * Creates the query runner state and actions.
 * @param options - Editor text, database access and parameter question.
 * @returns Reactive state for the template and the actions.
 */
export function useQueryRunner(options: QueryRunnerOptions) {
  const { getSql, getDatabase, openDatabase, askParameters, liveDelayMs = 500 } = options;

  /** The last parameter answers and the query they were given for (memory only). */
  let rememberedParameters: { query: string; inputs: ParameterInputs } | null = null;

  /** Message below the editor ('' = hidden) and its colour. */
  const feedback = ref('');
  const feedbackKind = ref<FeedbackKind>('');
  /** Note above the editor when a table/column [name] stands where a value is
   *  expected, e.g. "Prix > [prix]" ('' = hidden). */
  const nameWarning = ref('');
  /** Status message above the editor ('' = hidden). */
  const message = ref<string>(MESSAGES.noDatabase);
  /** Result sets of the last successful query (one per SELECT), or null. */
  const userResult = ref<QueryExecResult[] | null>(null);
  /** The last run failed (any error, not only syntax); marks the editor, does not
   *  disable "Run SQL" (see utils/runButton.ts). */
  const queryError = ref(false);
  /** Live updates are off because the query cannot run live. */
  const liveAutoDisabled = ref(false);
  /** Live updates were switched off by the user. */
  const liveDisabledByUser = ref(false);
  /** The user has selected a database. */
  const isDbSelected = ref(false);
  /** Schema and records of the current database (table panels). */
  const currentDb = ref(new CurrentDB());

  /**
   * Shows a message below the editor.
   * @param text - The message ('' hides it).
   * @param kind - Its colour.
   */
  const showFeedback = (text: string, kind: FeedbackKind) => {
    feedback.value = text;
    feedbackKind.value = kind;
  };

  /**
   * Lowercase names of all tables and columns of the current database; [names] in
   * this set are not parameters.
   * @returns The names.
   */
  const knownNames = (): Set<string> => currentDb.value.allTableAndColumnNames;

  /**
   * Builds the note for [names] that are a table or column but stand where a value is
   * expected (they are read as the column, not as a parameter, as in MS Access).
   * @param query - The query (comments removed).
   * @returns The note, or '' if there is nothing to say.
   */
  const buildNameWarning = (query: string): string => {
    const names = columnNamesUsedAsValues(query, knownNames());
    if (names.length === 0) return '';
    const [first, ...others] = names;
    const what = currentDb.value.describeName(first);
    const kind = what ? `the ${what.kind} ${what.name}` : 'a table or column name';
    const also = others.length > 0 ? ` (also: ${others.map((n) => `[${n}]`).join(', ')})` : '';
    return `Note: [${first}] is ${kind}, not a parameter. If you want to enter a value, ` +
      `use a name that is not a table or column name, e.g. [Enter ${first}].${also}`;
  };

  /**
   * Executes the current SQL query safely: checks whether it may run live, asks for
   * parameters (Run SQL only), translates MS Access syntax, runs it and reports the
   * result, the affected rows or the error. A live update never waits for anything,
   * so it runs to the end at once.
   * @param live - True when triggered by typing (live update), false for "Run SQL".
   * @returns Resolves when the query has run (after the parameter dialog, if any).
   */
  const runQuery = async (live = false): Promise<void> => {
    const db = getDatabase();
    if (!db) {
      showFeedback('Database not initialized.', 'error');
      return;
    }

    // Comments removed ("--" inside text such as 'a--b' is kept), spaces trimmed
    let query = stripComments(getSql()).trim();
    nameWarning.value = buildNameWarning(query);

    if (!live && !query) {
      showFeedback('Query is empty.', 'warning');
      return;
    }

    // Live updates only run a single SELECT without parameters
    if (live) {
      const blockReason = liveBlockReason(query, knownNames());
      if (blockReason) {
        logger.debug(`Live updates auto-disabled (${blockReason}).`, query);
        liveAutoDisabled.value = true;
        userResult.value = null;
        queryError.value = false;
        if (liveDisabledByUser.value) message.value = MESSAGES.userDisabled;
        else if (blockReason === 'parameters') message.value = MESSAGES.parameters;
        else if (blockReason === 'multiple-statements') message.value = MESSAGES.multipleStatements;
        else message.value = MESSAGES.notSelect;
        // It does not run, but a syntax error is shown at once (compiled, never run)
        const syntaxError = liveDisabledByUser.value ? null : findSyntaxError(db, query);
        if (syntaxError) {
          queryError.value = true;
          showFeedback(syntaxError, 'error');
        }
        return;
      }

      // The query could run live: clear the automatic block, but stop here if the
      // user switched live updates off
      liveAutoDisabled.value = false;
      message.value = '';
      if (liveDisabledByUser.value) {
        message.value = MESSAGES.userDisabled;
        return;
      } else if (!isDbSelected.value) {
        message.value = MESSAGES.noDatabase;
      }
    }

    try {
      if (!live) {
        // MS Access parameter query ([..]): ask for all parameters at once, each name
        // once; the last answers are offered again for the same query (spacing ignored)
        const params = findParameters(query, knownNames());
        if (params.length > 0) {
          const queryKey = query.replace(/\s+/g, ' ');
          const previous = rememberedParameters?.query === queryKey ? rememberedParameters.inputs : {};
          const inputs = await askParameters(params, previous);
          if (inputs === null) {
            showFeedback('Query cancelled.', 'warning');
            return;
          }
          rememberedParameters = { query: queryKey, inputs };
          query = fillParameters(query, formatParameters(params, inputs), knownNames());
        }
      }

      // Convert query from MS Access format to SQLite (may throw AccessSqlError)
      query = toSqlite(query);

      const result = db.exec(query);
      logger.success(query);
      logger.debug('Query result', result);
      userResult.value = result;
      queryError.value = false;
      if (!isSelectQuery(query)) {
        // show number of affected rows; the data changed, so reload the table panels
        showFeedback(`${db.getRowsModified()} row(s) affected`, 'success');
        reloadTables();
      } else {
        showFeedback('', '');
      }
    } catch (error) {
      queryError.value = true;
      showFeedback(explainSqlError(error instanceof Error ? error.message : String(error)), 'error');
      logger.error(query, error);
      userResult.value = null;
    }
  };

  /** Runs the query as a live update once the user stops typing. */
  const scheduleLiveRun = debounce(() => void runQuery(true), liveDelayMs);

  /** Rebuilds the table panels from the database and re-evaluates the query. */
  const reloadTables = () => {
    const db = getDatabase();
    if (db) currentDb.value = new CurrentDB(db);
    scheduleLiveRun();
  };

  /**
   * Selects a sample database: creates it and fills the table panels.
   * @param sql - The SQL script of the sample database.
   */
  const selectDatabase = async (sql: string) => {
    await openDatabase(sql);
    isDbSelected.value = true;
    reloadTables();
    showFeedback('', '');
  };

  /** The editor text changed: clear the feedback and schedule a live update. */
  const onQueryChange = () => {
    showFeedback('', '');
    logger.debug('Query changed, executing debounced query...');
    scheduleLiveRun();
  };

  /** Switches live updates on or off (status indicator); on runs the query again. */
  const toggleLiveUpdates = () => {
    liveDisabledByUser.value = !liveDisabledByUser.value;
    if (!liveDisabledByUser.value) scheduleLiveRun();
    else message.value = MESSAGES.userDisabled;
    logger.info('Toggle live updates requested: ' + liveDisabledByUser.value);
  };

  return {
    feedback,
    feedbackKind,
    message,
    nameWarning,
    userResult,
    queryError,
    liveAutoDisabled,
    liveDisabledByUser,
    isDbSelected,
    currentDb,
    showFeedback,
    runQuery,
    selectDatabase,
    onQueryChange,
    toggleLiveUpdates,
  };
}
