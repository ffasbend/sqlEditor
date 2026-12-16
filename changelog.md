# Change Log

All notable changes to this project will be documented in this file.

## [v1.7.4] - 2026-12-16

### Fixed

- The live updates indicator can be used with the keyboard (Tab, then Enter or Space) and is read as a button by
  screen readers; it looks the same as before, with a focus ring when reached with Tab

## [v1.7.3] - 2026-12-16

### Fixed

- Phone: the editor toolbar stays on one line, also at Extra large: the live indicator shows "Live" / "Live off"
  instead of the full sentence (screen readers still read it), and "Run SQL" no longer breaks over two lines

## [v1.7.2] - 2026-12-16

### Fixed

- Phone and tablet: the page fits the screen exactly (it was up to 58 px too tall on phones, hiding the last result
  rows); results scroll inside the output, and on a very short screen (phone in landscape) the page scrolls instead
  of cutting off the output

## [v1.7.1] - 2026-12-16

### Fixed

- Phone and tablet: no more empty grey band between the SQL editor and the output; the output now starts right
  below the editor and uses the rest of the screen

## [v1.7.0] - 2026-12-16

### Added

- Ctrl + mouse wheel (Mac: Cmd + mouse wheel or a trackpad pinch) over the SQL editor zooms its text; the zoom is
  undone by a reload or by choosing a font size in the settings

## [v1.6.0] - 2026-12-16

### Added

- Font size setting in the settings drawer (⚙): Small, Normal, Large or Extra large; it changes all text of
  the app, including the SQL editor, and is remembered after a reload

### Changed

- The settings drawer is now called "Settings" (it holds the font size and the log levels)

## [v1.5.0] - 2026-12-16

### Added

- Syntax errors are shown at once while typing, also for queries that do not run live (INSERT, UPDATE,
  DELETE, parameter queries, several queries separated by `;`), e.g. `SELECT ; * FROM Employé`;
  the query itself still runs only with **RUN SQL**

## [v1.4.1] - 2026-12-16

### Fixed

- The table Employé (database "Cours p. 80 ... 95 - Employé") now has a primary key (Numéro)

## [v1.4.0] - 2026-12-01

### Added

- "Exams…" at the end of the database select box: a searchable list of old exam databases, newest first;
  the chosen exam is loaded and shown as "Exam: <name>" (Cancel or Esc keeps the current database)
- Five exam databases: 2023 juin (restaurant), 2024 juin (cartes), 2024 sept (gym), 2025 juin (loisirs),
  2025 sept (hotel)

## [v1.3.2] - 2026-12-01

### Fixed

- The settings, help and table drawers no longer cut off their content on the right

### Changed

- The page loads faster: the first download is about a third smaller (PrimeVue is no longer needed)
- The parameter dialog's Cancel and × no longer depend on the closing animation to stop the query
- The help, settings and table structure panels are the browser's own dialogs (same look; also close with a click
  beside them); the ☰ button can be used with the keyboard and is announced by screen readers
- The parameter dialog is the browser's own dialog (same look; Esc, focus and the backdrop are handled by the browser)
- The Output / Available Tables tabs on phones and tablets use the app's font and mark the selected tab with a line
- Tooltips (foreign key target, live status) also show on keyboard focus, close with Esc and are read by screen readers
- The log level switches in the settings have a name for screen readers; clicking the label text toggles them too
- Development: components are tested by rendering them (`@vue/test-utils`, `happy-dom`), including the whole page
- Development: `./app.sh devel start` and `devel preview` run the server in the background and show its addresses
  (`--fg` for the foreground); `./app.sh devel log` follows its output; the preview is reachable from phones too

### Removed

- Development: PrimeVue and its theme (all its pieces replaced by the browser's own elements and own components)

## [v1.3.1] - 2026-12-01

### Changed

- Development: `./app.sh live deploy` lists the commits not yet pushed and asks "Push these N commits and deploy vX.Y.Z?"
- Development: CI uses `actions/checkout` and `actions/setup-node` v6 (Node 24 runtime; v4 ran on the deprecated Node 20)

## [v1.3.0] - 2026-12-01

### Added

- Foreign keys are enforced as in MS Access (referential integrity): a value must refer to an existing record,
  and a record that is still referred to cannot be deleted; the error message explains this
- Error messages for a duplicate primary key (`UNIQUE constraint failed`) and a missing required value
  (`NOT NULL constraint failed`) explain what is wrong

### Fixed

- The ‹ › buttons that hide or show the side columns can be used with the keyboard (Tab, Enter / Space)
  and are announced by screen readers
- The database select box is no longer cut off at the right edge (desktop, tablets and phones)
- On iPhones, choosing a database no longer zooms the page in; the select box uses normal-sized text on phones

### Changed

- The page appears much sooner on slow connections: the SQL editor loads separately ("Loading editor…")
- Development: the sample databases are `.sql` files in `src/databases/` (same databases, same order)

## [v1.2.1] - 2026-12-01

### Changed

- The SQL editor is updated (Monaco 0.58); only the SQL language is loaded
- The database select box is updated (vue3-select-component 1.0) and has a name for screen readers
- Development: PrimeVue stays on 4.5 (MIT), as PrimeVue 5 is commercial (licence key); a test checks that all dependencies are open source
- Development: tests run on Vitest 5; development needs Node `^22.13`, `^24` or `>=26` (Node 20 is no longer supported)

## [v1.2.0] - 2026-12-01

### Added

- Parameter queries ask for all values in one dialog instead of one popup per value; Enter moves to the
  next field and runs the query from the last one, Cancel or Esc stops it
- An invalid date in a parameter value is shown under its field before the query runs
- Running the same parameter query again fills in the last values (until the page is reloaded)
- On tablets and phones the parameter dialog opens at the top of the screen, so the keyboard does not cover it
- A note above the editor when a table or column name in brackets stands where a value is expected
  (`Prix > [prix]` compares the column with itself; use a name like `[Prix minimum]` to be asked for a value)

## [v1.1.2] - 2026-12-01

### Fixed

- Switching databases no longer uses more and more memory (the previous database is closed, sql.js is loaded only once)
- The app also starts when the browser blocks site storage (the query and settings are then not remembered)
- Messages below the editor are coloured again: errors red, warnings orange, "row(s) affected" green (was meant to be red)
- Tables whose names contain quotes (e.g. `"O'Brien"`) are shown in the table panels instead of breaking them
- Creating an empty table (`CREATE TABLE …`) no longer shows a JavaScript error, and the table panels show the new table
- A foreign key without a target column (`REFERENCES Client`) shows the primary key in its tooltip
  ("Client > NumClient" instead of "Client > null")
- Dropping the last table no longer breaks the table panels

### Changed

- Development: the code is checked with ESLint (`npm run lint`, also in CI and `./app.sh devel test`);
  development needs Node `^20.19`, `^22.13` or `>=24`
- Development: TypeScript code is type-checked (`npm run typecheck`, strict; also in CI and `./app.sh devel test`)
- Development: all code is written in TypeScript; the query logic and the resizable layout moved out of the
  main page component into tested composables, the help text into its own component

### Removed

- Development: unused code, commented-out code and unused CSS rules (no visible change)

## [v1.1.1] - 2026-12-01

### Fixed

- **Run SQL** stays active after a query fails, so a parameter query can be run again with other values
  without changing the SQL

### Changed

- The editor shows "Query error" instead of "Invalid SQL syntax", since the error is not always a syntax error

## [v1.1.0] - 2026-11-30

### Added

- LIKE patterns: `#` (one digit), `[A-C]`, `[!A-C]` / `[^A-C]` ranges, `[*]` `[%]` … for literal characters
- LIKE patterns accept MS Access (`*` `?` `#`) or SQL (`%` `_`) wildcards; mixing both in one pattern is reported as an error
- MS Access text in double quotes (`"Muller"`)
- Date literals `#yyyy-mm-dd#`, with a time (`#12/31/2024 14:30#`, `2:30 PM`) or a time only
- Impossible dates (e.g. `#13/40/2023#`) are reported as an error instead of returning no rows
- Parameter queries: Cancel stops the query; each parameter is asked only once
- `./app.sh devel stop` stops the dev / preview server
- Date arithmetic as in MS Access: date − date gives days (`DATE() - EntréeService <= 15`),
  date ± number gives a date (`DATE() - 15`, `#12/31/2024# + 1`); also with times
- `DATE()` and `TIME()` (current local date / time)
- NULL is shown greyed out in result and table views, so it can be told apart from an empty text `''`
- PC layout: drag the dividing lines to resize the side columns and the editor / output; double-click
  resets, sizes are remembered; the editor now fills its area

### Changed

- Decimal numbers are shown with at most 12 significant digits (`33 * 1.1` shows 36.3, not 36.300000000000004)
- LIKE follows MS Access rules through a replacement of SQLite's LIKE function; queries keep LIKE as typed and
  any pattern works (text, column or parameter); case-insensitive also for accented letters
- `NOW()` returns the local time instead of UTC

### Fixed

- Live updates no longer run a second statement while typing (`SELECT …; DELETE FROM t` deleted rows)
- Date literals, `DAY(…)` or `[…]` inside text (e.g. `'#1/5/2023#'`, `'Day(1)'`, `'[x]'`) no longer break the query
- `YEAR(MAX(d))` and other nested calls in `YEAR()` / `MONTH()` / `DAY()`
- LIKE patterns in double quotes or with an apostrophe (`'O''Br*'`) are converted
- YES / NO also work in `JOIN … ON` and `CASE`; `t.No`, `[No]` and `NO ACTION` are left alone
- Parameter values: decimal comma (`12,5`), apostrophes (`O'Brien`), dates without `#`, empty value → NULL
- `--` inside text (`'a--b'`) is no longer removed as a comment
- `WITH … SELECT` queries are treated as SELECT (no "row(s) affected" message)

### Removed

- Unused, broken decimal-comma conversion of whole queries

## [v1.0.16] - 2026-11-30

### Added

- Helper script `./app.sh` (`devel setup|start|test|preview`, `live status|deploy`)
- GitHub Actions CI: unit tests and build on every push to `main` and on pull requests (Node 26 LTS)
- `app.sh` warns when Node is not an LTS release

### Changed

- Package name `vite-vue-starter` → `sqleditor`; required Node version declared (`engines`)

### Removed

- `CLAUDE_new_app.md` template (replaced by `CLAUDE.md`)

## [v1.0.15] - 2026-11-30

### Changed

- Build tools upgraded: Vite 8, @vitejs/plugin-vue 6, Vitest 4 (no known
  vulnerabilities left in `npm audit`; builds are about 4x faster)
- The SQLite engine uses the browser build of sql.js (`sql-wasm-browser.wasm`)

### Removed

- Unused dependency `@monaco-editor/loader`

## [v1.0.14] - 2026-11-30

### Changed

- Updated libraries: Vue 3.5.46, PrimeVue 4.5.5, sql.js 1.17.0 (SQLite 3.54.1),
  vite-plugin-monaco-editor-esm 2.0.3; security fixes from `npm audit fix`
- Replaced the deprecated `@primevue/themes` with `@primeuix/themes`
- `vue3-select-component` is now a regular (runtime) dependency
- `package-lock.json` is now committed, so installs use the same versions everywhere

## [v1.0.13] - 2026-11-30

### Fixed

- Databases load again: the SQLite engine (sql.js wasm) is now bundled with the app
  instead of being downloaded from sql.js.org, whose newer version no longer fitted
  (tables were not shown, errors in the browser console)

### Changed

- The app no longer needs sql.js.org; it works without that external download

## [v1.0.12] - 2026-11-30

### Fixed

- Tables are shown again in the left and right side panels after selecting a database
  (broken since v1.0.10)

## [v1.0.11] - 2026-11-30

### Changed

- The version shown in the help section now comes from `package.json` (single source of truth)

### Added

- Unit tests (Vitest) for the MS Access → SQLite conversions and for version consistency

## [v1.0.10] - 2026-04-19

### Fixed

- Escape all table names in CurrentDB.ts (else table named "Table" will not work)

## [v1.0.9] - 2026-01-26

### Added

- Add support for MS Access YES/NO boolean values

### Fixed

- Remove unnecessary text in parameter query window
- Modify datatype to boolean in sql databases (BonClient and AgentGénéral)

## [v1.0.8] - 2026-01-19

### Fixed

- Disable comma -> dot conversion for numbers as it breaks INSERT statements with multiple
  number values

## [v1.0.7] - 2025-12-15

### Added

- Add notice to SettingsDrawer (logs written to browser console)

### Fixed

- Set default log levels to None
- Replace TableDisplay.vue with ResultDisplay.vue on mobile (output area was empty)
- Update css for mobile devices

## [v1.0.6] - 2025-12-15

### Added

- Added new classes to represent current db: currentDB, Table, TableColumn, ForeignKey
- Modify code to use new classes
- Add separate view to display SQL results
- Display primary keys in bold and underlined
- Display foreign keys in red and italic
- Add tooltip with destination table and column to foreign keys
- Add scrollbars to the help section (PrimeVue component: Drawer)
- Reorder rows in Employé table (move record 14 to correct position)
- Add support for decimals with dot (".") or comma (",") as separator
- Add link to github repository in help section.
- Display number of affected rows for UPDATE, INSERT and DELETE queries.
- Add status message and status indicator for live updates
- Add possibility to manually disable live updates.
- Save and restore SQL editor content across page reloads using localStorage
- Add logger class and replace console.log calls with logger
- Add vue component 'SettingsDrawer' to configure log levels

### Fixed

- Unused css file 'sql_editor.css' removed from 'index.html'
- Make db and queries case-insensitive
- Remove preceding newlines from query to ensure live updates work
- Refactor runQuery and executeDebouncedQuery functions

## [v1.0.5] - 2025-12-09

### Added

- add support for MS Access date functions: YEAR(), MONTH(), DAY(), NOW()

## [v1.0.4] - 2025-12-09

### Added

- add support for MS Access dates with 1,2 or 4-digit years

### Fixed

- allow access dates in parameter queries

### Changed

- replace old vite plugin for monaco editor with new one \
  (https://www.npmjs.com/package/vite-plugin-monaco-editor-esm)
- npm uninstall vite-plugin-monaco-editor
- npm install --save-dev vite-plugin-monaco-editor-esm

## [v1.0.3] - 2025-04-01

### Added

- Support for MS Access wildcards (\* and ?) in pattern-matching queries (LIKE queries) was added.
- Help button and help text added.

### Fixed

- Use sql.js v1.13.0 to avoid problems while loading wasm from sql server
  (file is ./node_modules/sql.js/dist/sql-wasm.wasm after installing sql.js from npm)
- Error in db data was fixed (wrong town name).
- Smaller font-size for select box on small mobile devices.

### Changed

- Use Github Pages for live site
- Change to relative website path in vite
- Change favicon

## [v1.0.2] - 2025-02-26

### Fixed

- configure monaco editor to work with vite (use vite-plugin-monaco-editor)
- remove unused node packages

## [v1.0.1] - 2025-02-25

### Added

- MS Access date literals are now also accepted (and converted to SQL date format internally).
- MS Access parameter queries are now supported (values can be entered in popup window).

### Changed

- Current query is re-evaluated when the current database is changed.

### Fixed

- Dates in sample db's have been fixed (time part of date has been deleted).
- Times in sample db's have been fixed (date part of time has been deleted).
