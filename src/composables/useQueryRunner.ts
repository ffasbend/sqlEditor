// src/composables/useQueryRunner.ts
// State and logic of running the user's SQL (used by SqlExercise.vue):
// - live updates: a single SELECT without parameters runs while the user types
//   (debounced); anything else waits for "Run SQL"
// - MS Access → SQLite translation, parameter questions, affected rows
// - the status message above the editor and the coloured feedback below it
// - the current database (selection, reload after a change of the data)
// The database and the parameter question are passed in, so the logic can be tested
// in Node without a browser.
import { ref } from 'vue';
import type { Database, QueryExecResult } from 'sql.js';
import {
  stripComments,
  liveBlockReason,
  isSelectQuery,
  findParameters,
  askParameters,
  fillParameters,
  toSqlite,
} from '../utils/accessSql';
import { CurrentDB } from '../classes/CurrentDB';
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
  /** Asks the user for a parameter value; null = cancelled (in the app: window.prompt). */
  ask: (name: string) => string | null;
  /** Delay of live updates after the last edit, in ms (default 500). */
  liveDelayMs?: number;
}

/**
 * Creates the query runner state and actions.
 * @param options - Editor text, database access and parameter question.
 * @returns Reactive state for the template and the actions.
 */
export function useQueryRunner(options: QueryRunnerOptions) {
  const { getSql, getDatabase, openDatabase, ask, liveDelayMs = 500 } = options;

  /** Message below the editor ('' = hidden) and its colour. */
  const feedback = ref('');
  const feedbackKind = ref<FeedbackKind>('');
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
   * Executes the current SQL query safely: checks whether it may run live, asks for
   * parameters (Run SQL only), translates MS Access syntax, runs it and reports the
   * result, the affected rows or the error.
   * @param live - True when triggered by typing (live update), false for "Run SQL".
   */
  const runQuery = (live = false) => {
    const db = getDatabase();
    if (!db) {
      showFeedback('Database not initialized.', 'error');
      return;
    }

    // Comments removed ("--" inside text such as 'a--b' is kept), spaces trimmed
    let query = stripComments(getSql()).trim();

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
        // MS Access parameter query ([..]): ask for each parameter once
        const params = findParameters(query, knownNames());
        if (params.length > 0) {
          const values = askParameters(params, ask);
          if (values === null) {
            showFeedback('Query cancelled.', 'warning');
            return;
          }
          query = fillParameters(query, values, knownNames());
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
      showFeedback(error instanceof Error ? error.message : String(error), 'error');
      logger.error(query, error);
      userResult.value = null;
    }
  };

  /** Runs the query as a live update once the user stops typing. */
  const scheduleLiveRun = debounce(() => runQuery(true), liveDelayMs);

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
