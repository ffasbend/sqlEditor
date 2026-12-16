# App state — Online SQL Editor

## Version and date

- Version: **1.7.4** (source of truth: `package.json`)
- Last update: 2026-12-16

## What the app does

A browser-only SQL editor for students (1GCG). The student picks a sample
database and writes SQL (including MS Access syntax), which runs in an in-browser
SQLite database (`sql.js`). There is no backend; the app is static and hosted on
GitHub Pages: https://ffasbend.github.io/sqlEditor/

## Features

- **Database selection**: choose one of the sample databases from a select box (top bar).
- **Old exams**: "Exams…" (last entry of the select box) opens a searchable list of old exam databases,
  newest first; the chosen exam is downloaded, loaded and shown as "Exam: <name>" in the select box (and stays
  there as an entry until reload); Cancel / × / Esc keeps the current database.
- **SQL editor and live queries**: Monaco editor with SQL highlighting (Ctrl / Cmd + wheel zooms its text); SELECT queries
  run live (debounced) with error messages; other queries show their syntax errors while
  typing without running; live updates can be switched off manually;
  a status indicator and message show the live state.
- **Query execution and results**: INSERT / UPDATE / DELETE and parameter queries run
  with **Run SQL**; the number of affected rows is shown for INSERT / UPDATE / DELETE;
  after a failed run the editor shows "Query error" and **Run SQL** stays active (rerun with other parameters).
  The message below the editor is coloured: errors red, warnings (empty query, cancelled) orange,
  "row(s) affected" green.
- **Table info / table browser**: structure of all tables (primary keys bold and
  underlined, foreign keys red italic with a tooltip to the target table/column; without a named
  column the primary key of the target table) and
  the records of all tables.
- **MS Access compatibility** ([src/utils/accessSql.ts](../src/utils/accessSql.ts)):
  `"…"` text; date literals `#m/d/yyyy#`, `#yyyy-m-d#`, with time or time only, invalid
  dates reported; `YEAR()`, `MONTH()`, `DAY()` (also nested), `NOW()`, `DATE()`, `TIME()` (local time);
  date arithmetic (date − date = days, date ± number = date, also with times);
  LIKE with Access `*` `?` `#` or SQL `%` `_` wildcards (not mixed), `[a-c]` `[!a-c]` `[^a-c]`
  (case-insensitive incl. accents; SQLite's like() replaced, query text unchanged); YES/NO; `[...]`
  parameter queries (one dialog for all values, each name once; Cancel / Esc stops the query); case-insensitive
  queries. Not yet: IIf, Nz, Left/Mid/Len, UCase/LCase, `&`, DateDiff, DateAdd, DateSerial.
- **Help**: help drawer with usage notes, link to the GitHub repo and the app version.
- **Settings and logging**: settings drawer with the font size of the whole app (Small / Normal / Large /
  Extra large, also the Monaco editor; [fontSize.ts](../src/utils/fontSize.ts)) and switches to turn log levels
  (success, error, info, debug) on or off; logs go to the browser console.
- **Persistence**: the editor content survives page reloads (`localStorage`).
- **Layouts**: PC (side bars), tablet (menu button + Output / Available Tables tabs),
  mobile (*partial*: works, but limited usability).

## Data model

Sample databases (one SQL script per database in [src/databases/](../src/databases/), listed in order in
[src/utils/dbs.ts](../src/utils/dbs.ts) and built into the app with Vite's `?raw` import; `src/databases/templates/`
holds scripts that are not offered, e.g. `demo.sql`), created in
an in-memory SQLite DB on selection; no migrations:

- Exercice 0 - Supermarché: Produit
- Exercice 1 - Gestion de livres: Livre
- Exercice 2 - Gestion des clients: Client
- Exercice 3 - Gestion de concerts: Concert
- Exercice 4 - Assurance bagages: Agent, Client, Contrat
- Exercice 5 - Commandes: Article, Client, Commande, Concerner
- Exercice 6 - Bibliothèque: Auteur, Livre, Exemplaire, AuteurLivre, Membre, Prêt
- Cours p. 80 ... 95 - Employé: Employé (primary key Numéro)
- Cours p. 96 ... 109 - Livre: Livre
- Cours p. 131 ... 135 - Compte Banque: Client, Compte
- Cours p. 136 ... 149 - Agence: Agence, Client, Compte

Exam databases: every `.sql` file in [src/databases/exams/](../src/databases/exams/), found by
[exams.ts](../src/utils/exams.ts) (`import.meta.glob`, no list to edit; each exam its own file in the build,
downloaded when chosen; names read at build time by the `?exam-title` plugin in `vite.config.js`). Exams:

- 2025 GCG sept (hotel) (`2025-sept-hotel.sql`): Chambres, Clients, Réservations, Paiements
- 2025 GCG juin (loisirs) (`2025-juin-loisirs.sql`): Lieu, Employé, Activité, inscrire
- 2024 GCG sept (gym) (`2024-sept-gym.sql`): Workout, Equipement, Exercice, Composer
- 2024 GCG juin (cartes) (`2024-juin-cartes.sql`): Élève, TypeSalle, Carte, Salle, Accéder
- 2023 GCG juin (restaurant) (`2023-juin-restaurant.sql`): Client, Catégorie, Réservation, Plat, Commander

Classes in [src/classes/](../src/classes/):

- `CurrentDB`: the selected database and its schema (tables, columns, keys); names are quoted with `quoteIdentifier`, so any table name works, also empty tables; typed with the sql.js types (`Database`, `SqlValue`).
- `Table`: one table with its columns and foreign keys.
- `TableColumn`: one column (name, type, primary key flag).
- `ForeignKey`: a foreign key from a column to a target table/column.
- `Logger`: level-based console logger, levels stored in `localStorage` (`loggerLevels`).

## User interface

- **Top bar**: app title, database select box, help button, settings button.
- **Left side bar (PC) / menu drawer (tablet, mobile)**: table structures.
- **Centre**: SQL editor, **Run SQL** button, live indicator (a `<button>` drawn as text: Tab + Enter / Space toggle
  it, focus ring on keyboard focus; on phones only "Live" / "Live off", the full text stays for screen readers) and status message, query output
  ([SqlExercise.vue](../src/components/SqlExercise.vue); logic in [useQueryRunner](../src/composables/useQueryRunner.ts),
  dividers in [useResizableLayout](../src/composables/useResizableLayout.ts)).
- **Right side bar (PC) / Available Tables tab (tablet, mobile)**: all tables with records.
- **Drawers** ([AppDrawer.vue](../src/components/AppDrawer.vue), the browser's `<dialog>` at an edge; close with ×, Esc or a
  click on the backdrop): help ([HelpDrawer.vue](../src/components/HelpDrawer.vue), top: usage notes, GitHub link, version),
  settings (right), table structure on phones / tablets (left, ☰ button).
- **Parameter dialog** ([ParameterDialog.vue](../src/components/ParameterDialog.vue), the browser's `<dialog>`): opened by **Run SQL** for a
  parameter query; one field per parameter, the cursor in the first field (text selected, so a remembered
  value is replaced by typing), invalid dates shown under the field, Run query / Cancel (Esc);
  keyboard Enter = next field, "go" on the last. PC: centred; below 1120 px (tablet, mobile): at the top of
  the screen, so the on-screen keyboard does not cover it.
- **Exam dialog** ([ExamDialog.vue](../src/components/ExamDialog.vue), the browser's `<dialog>`, styled with the
  parameter dialog's classes): opened by "Exams…" in the select box; title "Exams", search field (cursor in it,
  narrows the list while typing, Enter = first exam, ↓ / ↑ move through the list), count ("3 exams" /
  "No exam found."), list of exams (name and file name; the list scrolls, max 360 px), "Loading …" while
  downloading, a red message if the download fails (dialog stays open), Cancel / × / Esc. PC: centred; below
  1120 px: at the top of the screen.
- **Name note** (blue, above the editor, does not block): a table/column `[name]` used as a value, e.g.
  "Note: [prix] is the column Prix, not a parameter. … e.g. [Enter prix]." (more names: "(also: …)").
- **PC dividers** ([ResizeHandle.vue](../src/components/ResizeHandle.vue), [layout.ts](../src/utils/layout.ts)):
  drag the lines left/right of the editor (side column width, min 150 px, middle min 300 px) and
  between editor and output (editor 15–85 % of the height); arrow keys move a focused line by 20 px,
  double-click resets; ‹ › buttons collapse the side columns (dragged width kept; real `<button>`s with
  `aria-expanded` / `aria-controls`, reachable with Tab, focus ring on keyboard focus). Only ≥ 1120 px;
  there the Monaco editor fills its area (180 px fixed on tablet / mobile). Below 1120 px the editor area takes only
  the height it needs and the Output / Available Tables tabs fill the rest (at least 200 px). The page is a flex column
  exactly one screen tall (`.app-root`, `100dvh`, fallback `100vh`), so the header may wrap; results scroll inside the
  output panel; on a too short screen (phone in landscape) the page scrolls.
- Result and table cells ([DataTable.vue](../src/components/DataTable.vue), one component for both) show NULL as a greyed-out italic *NULL*; an empty text `''` is an empty cell;
  decimal numbers are shown with at most 12 significant digits ([formatCell.ts](../src/utils/formatCell.ts)), values are not rounded.
- **Settings drawer** ("Settings", ⚙ button): font size (four buttons in a row, native radios) and log level toggles.
  Side drawers are 20rem wide (320 px at Normal), so they grow with the font size.

## Configuration

- No environment variables.
- `localStorage` keys: `sqlQuery` (editor content), `loggerLevels` (log levels, default: only
  successful queries), `layoutSizes` (dragged PC sizes), `fontSize` (`small` / `normal` / `large` / `xlarge`,
  default `normal`). All access goes through
  [storage.ts](../src/utils/storage.ts): blocked storage or broken values are ignored, the app still starts.
- The `sql.js` WebAssembly file (`dist/sql-wasm-browser.wasm`) is bundled by Vite from
  `node_modules/sql.js` (no CDN).
- Monaco editor 0.58: only the editor core, its features and the SQL language are loaded
  ([SqlEditor.vue](../src/components/SqlEditor.vue)); its one web worker (editor worker) is bundled by Vite
  with a `?worker` import ([monacoWorker.ts](../src/utils/monacoWorker.ts)), no Vite plugin.
- sql.js is loaded once per page; selecting a database closes the previous one
  ([database.ts](../src/utils/database.ts)).
- Helper script `./app.sh`: `devel setup|start|stop|log|test|preview`, `live status|deploy`; `devel start` and
  `devel preview` run the server in the background (no second server of the same kind; log in `.dev-server.log` /
  `.preview-server.log`, shown with `devel log [preview]`; `--fg` for the foreground)
  (see README); `devel test` and deploy run lint + type check + tests + build. Plain npm: `npm install`, `npm run dev`,
  `npm run build`, `npm test`, `npm run lint` (ESLint, [eslint.config.js](../eslint.config.js), no `any`),
  `npm run typecheck` (vue-tsc, [tsconfig.json](../tsconfig.json), strict); all sources are TypeScript.
- Requirements: Node `^22.13`, `^24` or `>=26` (`engines`; Vitest 5 excludes 20 and 25, ESLint 10 excludes 22.12 and 23), git >= 2.48.
- CI: GitHub Actions (Node 26; `actions/checkout@v6`, `actions/setup-node@v6`) runs lint + type check + tests + build on push to `main` / pull requests (no deploy).
- Deployment: manual with `./app.sh live deploy` (tests, build, lists the commits not yet pushed and asks
  "Push these N commits and deploy vX.Y.Z?" (`--yes` skips the question), tag, push `main`,
  commit + push `gh-pages` from the `dist/` worktree). Tags and CI do not deploy.

## Business rules

- Foreign keys are enforced (`PRAGMA foreign_keys = ON` in [database.ts](../src/utils/database.ts), set before
  the sample script runs, so a script with inconsistent data fails to load). The SQLite message
  "FOREIGN KEY constraint failed" gets an explanation ([sqlErrors.ts](../src/utils/sqlErrors.ts)), as do
  "UNIQUE constraint failed: T.C[, T.C2]" (duplicate primary key / unique value) and "NOT NULL constraint
  failed: T.C" (missing required value); the original SQLite message stays first. All sample
  databases pass `PRAGMA foreign_key_check` (tested). Decided by the user on 2026-12-01.

- Exam files ([examFiles.ts](../src/utils/examFiles.ts)): name from the first line `-- Exam: <name>` (any case,
  byte order mark allowed), else the file name; file names `YYYY-MM-description.sql` or with an English / French
  month name (`2025-sept-hotel.sql`; month names because the user names files that way, decided 2026-12-01),
  lower case, letters / digits / hyphens; sorted newest first by that date (same month: by file name). Search:
  every word in the name or file name, any case, accents ignored. Exam files are public (old exams only);
  generator comments and `PRAGMA` lines in them are harmless and stay, but a file that turns foreign keys off
  fails the tests.
- Only a single SELECT (or WITH … SELECT) without parameters runs live; everything
  else, including several statements, needs **Run SQL**. While typing, such a query is only compiled
  (never run) and only real syntax errors are shown ("syntax error", "incomplete input", "unrecognized token",
  MS Access conversion errors; "Statement n:" with several statements), not "no such table/column",
  which may come from an earlier statement or a parameter ([syntaxCheck.ts](../src/utils/syntaxCheck.ts));
  not done when live updates are switched off.
- **Run SQL** is enabled when the query cannot run live or live updates are off; the result of
  the last run (error or not) never disables it ([runButton.ts](../src/utils/runButton.ts)).
- All Access conversions only touch plain code: never text, [names] or comments.
- Date literals are US order (month/day/year) as in Access; 2-digit years < 50 → 20xx,
  >= 50 → 19xx; impossible dates raise an error.
- LIKE is evaluated by a JavaScript function that replaces SQLite's `like()` on every
  database (`registerAccessFunctions` in `initDatabase`); queries keep LIKE as typed, any
  pattern works (text, column, parameter). Text patterns right after LIKE are also checked
  before running, so errors show even for empty tables. `LIKE … ESCAPE` uses SQLite's LIKE.
- LIKE wildcards: `*`/`%` any text, `?`/`_` one character, `#` one digit; a pattern
  may use the Access style (`*?#`) or the SQL style (`%_`), mixing raises an error;
  `[…]` content does not count (`[%]` = literal %). Before v1.1.0 `%`/`_` also worked.
- Date arithmetic: every chain of `+`/`-` outside CREATE/ALTER/DROP is rewritten to
  `coalesce(acc_calcN('ops', t1, …), original)`. The JS function computes only when an
  operand is date text ('YYYY-MM-DD[ HH:MM[:SS]]' or 'HH:MM[:SS]') using Access serials
  (days since 1899-12-30) and returns NULL otherwise, so SQLite keeps its own integer/real
  rules (sql.js passes 10.0 to JS as 10). Operands are evaluated twice for non-date rows.
  Chains of numbers only and chains of more than 16 terms are not rewritten.
- YES/NO → 1/0 anywhere in code, except `t.No`, `[No]`, `NO ACTION`.
- A `[name]` that is a table or column is that name, not a parameter (as in MS Access). The note is shown
  only for unqualified names right after `=` `<>` `!=` `<` `>` `<=` `>=` `LIKE`, `BETWEEN … AND …` or
  inside `IN (…)` (not a subquery) ([columnNamesUsedAsValues](../src/utils/accessSql.ts)); `[Prix] > 10`,
  `SELECT [Titre]` and `[Client].[NumClient]` get none. A comparison of two columns written as
  `a < [b]` also gets the note (rare, the wording allows for it).
- Parameter answers are remembered in memory for the same query only (comments and spacing
  ignored); an edited query or a page reload starts with empty fields.
- Parameter values: number (decimal comma allowed) → number, date (with or without #)
  → 'YYYY-MM-DD', empty → NULL, other → text with escaped apostrophes.
- Decimal commas inside queries are not converted (would break `VALUES (1,5)`).
- Font size: all text sizes in [style.css](../src/style.css) are in rem; `html` is `100% × --font-scale`
  (0.875 / 1 / 1.125 / 1.25, set on `<html>` before mounting). Monaco ignores CSS and gets 14 px × scale
  (12 / 14 / 16 / 18 px). Ctrl + wheel (Mac: Cmd + wheel / pinch) zooms the editor on top of that (Monaco
  `mouseWheelZoom`, about 10 % per step, in memory only); choosing a preset resets it (`editor.action.fontZoomReset`). Text fields (dialog inputs, select box) stay ≥ 16 px (`max(16px, 1rem)`), else iOS Safari zooms in.
  The PC title gets 15.625rem next to the select box.
- The version is set only in `package.json`; it is injected as `__APP_VERSION__`
  at build time and must match the top entry of `changelog.md` (checked by a test).

## Tests

- Last run 2026-12-16 (v1.7.4): lint OK (ESLint 10.16.0, no warnings); type check OK (vue-tsc 3.3.14,
  TypeScript 6.0.3, strict, all sources); 560 tests, OK (16 of them for the 5 exam files) (Vitest 5.1.2, Vite 8.4.0, Node 26.13.1);
  build OK. Nothing skipped.
- Covered: `syntaxCheck.ts` (syntax errors per statement, other compile errors ignored, nothing run).
- Covered: [fontSize.ts](../src/utils/fontSize.ts) (presets, stored value incl. blocked/broken storage, scale on `<html>`,
  Monaco size) and [fontSizeStyles.test.ts](../src/fontSizeStyles.test.ts) (no px font sizes in style.css, text fields ≥ 16 px).
  The font sizes were checked once in headless Chrome (PC 1366 px and phone 390 px at Small / Normal / Extra large,
  settings drawer at Extra large): no horizontal overflow, header fits. Editor zoom checked there too (v1.7.0):
  2 × Ctrl + wheel 14 → 16.8 px, plain wheel no zoom, choosing Large / Normal gives 16 / 14 px.
- Covered: phone / tablet layout block in style.css ([mobileLayout.test.ts](../src/components/mobileLayout.test.ts));
  checked in headless Chrome (v1.7.2) with a loaded database and 73 result rows: 390 × 844 and 820 × 1180 page exactly
  the screen height, output from the editor's bottom edge to the screen's, rows scroll inside it; 844 × 390 output
  200 px and the page scrolls; PC (1366 px) unchanged. Phone toolbar (v1.7.3) at 320 / 360 / 390 px, all four font
  sizes, live on and off: one line (48 px) everywhere except 320 px + Extra large + "Live off" (wraps to 2 rows, no
  overflow); [LiveIndicator.test.ts](../src/components/LiveIndicator.test.ts) checks the labels and the button (v1.7.4:
  role, name without the dot, focusable, text look). The button was checked in headless Chrome: toolbar screenshots
  byte-identical to the `div` version (390 / 1366 px, Normal / Extra large, on / off, also right after a mouse click);
  Tab reaches it, focus ring, tooltip, Enter and Space toggle.
- Covered: [SqlEditor.test.ts](../src/components/SqlEditor.test.ts) with a fake Monaco (start size from the setting,
  `mouseWheelZoom` on, a new preset resizes and resets the zoom).
- Covered: `accessSql.ts` (tokenizer, comments, live checks, dates, Access LIKE (unit + on SQLite), YES/NO,
  date functions, date arithmetic (incl. parity with plain SQLite arithmetic and the Employé DB), parameters, column names used as values; end-to-end on the "Exercice 2" sample DB), local wasm URL, version
  consistency, `formatCell` (display of decimals), `layout.ts` (size limits, storage), `runButton.ts` (Run SQL enabled rule, not tied to errors), source sanity (no URL pasted as a statement), `initDatabase` (sql.js loaded once, previous DB closed), `storage.ts` and `Logger` levels (blocked/broken storage), dependency licences (open source), sample database list vs. `.sql` files, collapse buttons (button, ARIA, focus ring), lazy-loaded editor (async component, Monaco imported only by the editor), select box wiring and box-sizing containment, feedback styles (no Bootstrap classes, a style per kind), `CurrentDB` loading every
  sample database (with foreign keys enforced, no violations; every table has a primary key), tables with quotes in their names, empty tables, a database without tables and
  foreign keys without a target column, `describeName`.
- Covered: exam files ([examFiles.ts](../src/utils/examFiles.ts): name, naming rule, order, search;
  [exams.ts](../src/utils/exams.ts): every file in `src/databases/exams/` listed with its first-line name, following
  the naming rule, downloaded on demand and loaded with foreign keys enforced and still on afterwards).
- No automated browser tests. The resizable layout was checked once in headless Chromium (Playwright, from the
  scratchpad, not part of the project): dragging, limits, reload, collapse/reopen, double-click reset,
  no overlap, tablet/mobile unchanged, no console errors.
- Covered: [useQueryRunner](../src/composables/useQueryRunner.ts) on a real sql.js database (live vs Run SQL,
  blocked live queries and their immediate syntax errors (nothing run), affected rows + table reload, empty query, parameters asked once, cancel, error and rerun,
  last answers offered for the same query only, name note,
  live updates switched off/on).
- Component tests (`@vue/test-utils` in `happy-dom`, file header `// @vitest-environment happy-dom`, the app's
  globals (v-tooltip) via [src/test/mountOptions.ts](../src/test/mountOptions.ts)): DataTable (columns, NULL, decimals, key styles),
  ParameterDialog (modal, named by its title, fields, remembered values, invalid date under the field, Run query,
  Cancel, ×, Esc, Enter), ExamDialog (modal, list order, search, click, Enter, arrow keys, failed download,
  Cancel, ×, Esc, empty search on reopening),
  SettingsDrawer (font size buttons show and save the preset, switches reflect and save the log levels, label as accessible name, line), v-tooltip
  (foreign key and live indicator hints on hover, empty value, Esc, `aria-describedby`, removal),
  SqlExercise page with a textarea instead of Monaco and real sql.js (collapse buttons, Run SQL enabled state,
  affected rows, explained errors, choosing a database in the select box, "Exams…" (last entry, loads a real exam
  as "Exam: <name>", Cancel keeps the database), output tabs with mouse and arrow
  keys, the three drawers (open, close with × / Esc / backdrop, name, ☰ button)).
- Not covered by rendering: CSS / layout (headless Chrome checks), the browser's real keys and focus for `<dialog>` (test-utils
  replaces transitions; Esc and the focus after opening are checked in the browser and by source checks).

## Work in progress

- None.

## Open decisions and known issues

- Live site runs v1.4.0 (tag `v1.4.0` at ae4ee2c, deployed 2026-12-01; CI green). v1.2.1 was never released on its own.
- PrimeVue removed (v1.3.2, option C, decided 2026-12-01 after PrimeVue 5 / themes 3 moved to the commercial
  "PrimeUI License"): its pieces were replaced one at a time with tests, measurements and browser checks by the
  user — Divider → `<hr>`, ToggleSwitch → native checkbox `role="switch"` with `<label>`, Tooltip → own directive
  [tooltip.ts](../src/directives/tooltip.ts), Tabs → own `tablist` markup in SqlExercise.vue, Dialog → the browser's
  `<dialog>` in ParameterDialog.vue, Drawer → [AppDrawer.vue](../src/components/AppDrawer.vue) (`<dialog>` at an edge);
  finally the plugin and Aura theme setup and both packages. Six views (PC page, help, settings, dialog; phone page,
  drawer) were pixel-identical before and after the final removal; checked by the user in the browser. [licenses.test.ts](../src/licenses.test.ts) keeps
  failing for any direct dependency that is not open source.
- Remaining package update: typescript 7 waits for typescript-eslint support.
- Font size (v1.6.0) and editor zoom (v1.7.0): not yet checked by the user in a real browser. Fixed px heights and widths (buttons,
  side columns, editor 180 px on tablet / mobile) do not grow with the text.
- Postponed by the user on 2026-12-01 (to do later, in this order of preference): missing MS Access functions
  (`&` — today silently a bit operation giving 0 —, `Nz`, `Len`, `UCase`/`LCase`, `Mid`, `Left`/`Right`, `Int`;
  then `DateDiff`, `DateAdd`, `DateSerial`); mobile layout improvements (needs the user's input).
- Exam dialog: checked by the user in the browser on 2026-12-01 ("all ok"). The
  column `Étage` (hotel) and the table `Élève` (cartes) only match with the capital É (SQLite ignores case
  only for plain ASCII letters). Each exam file's `-- Source:` comment shows the teacher's folder name (public).
- vue3-select-component 1.0 (database select box): its stylesheet sets `box-sizing: border-box` on every
  element; `style.css` restores `content-box` for the app and keeps `border-box` inside the select box and
  its menu ([selectStyles.test.ts](../src/components/selectStyles.test.ts)). Checked by the user in the
  browser on 2026-12-01: look, selecting a database, mobile font size, no layout shift. The selected value is the database label (`getOptionValue`), not its
  SQL script, which the component wrote into the page as a `modelvalue` attribute.
- The select's menu (Reka UI popover) is hidden before the library moves the focus back to the select box,
  which made Chrome log "Blocked aria-hidden on an element because its descendant retained focus". The
  page now takes the focus out of the menu on `menu-closed` ([focus.ts](../src/utils/focus.ts)), before the
  menu is hidden; confirmed by the user on 2026-12-01: the warning is gone. Console errors from browser
  extensions (Adobe Acrobat `ShowOneChild.js`, M-Files `page.js`) are not from the app.
- CI green on GitHub with checkout/setup-node v6 and no annotations (no Node 20 warning), checked
  2026-12-01 for v1.3.1 (ae0d4fa) and v1.3.2 (e9776a0, first run without PrimeVue). The "Node.js 20 is
  deprecated … actions/upload-artifact@v4" warning of the job `build` comes from GitHub's own "pages build and
  deployment" workflow (seen again for v1.3.1), not from this repository; it cannot be fixed here.
- `npm audit`: 0 vulnerabilities. `package.json` `overrides` lift `glob` (^15) and `editorconfig` (^4) inside
  `js-beautify` (pulled in by `@vue/test-utils`; only its HTML formatter is used), which otherwise brought
  `minimatch` < 11.0.1 (GHSA-g3hv-75wg-m249) and `glob` ≤ 14.0.5 (GHSA-qxr8-q827-836c).
- The SQL editor (Monaco) is loaded as its own file after the page appears (`defineAsyncComponent` in
  SqlExercise.vue, placeholder EditorLoading.vue, error EditorLoadError.vue): main JavaScript 377 kB / 122 kB
  gzipped with the exam dialog (v1.4.0; 372 kB / 120 kB after PrimeVue's removal, was 673 kB / 178 kB), each
  exam 7–12 kB / 1–2 kB gzipped, downloaded when chosen; editor 4,013 kB / 1,026 kB gzipped. Measured on a simulated slow 4G phone (150 ms, 1.6 Mbit/s,
  CPU 4× slower, no cache, median of 3): page visible after 1.5 s (was 8.4 s), editor ready after 9.0 s
  (was 8.4 s). Checked by the user in the browser on 2026-12-01 (PC and phone). The build still warns about
  the editor file being larger than 500 kB.
- Mobile layout has limited usability.
- Layout measured on 2026-12-01 in headless Chrome (DevTools protocol, scratchpad script) at 375×667, 390×844,
  820×1180 and 1280×800, before and after selecting a database: the page is exactly as wide as the screen;
  wide result tables scroll inside their panel. `header` and `.flex-item-fill-space` use `border-box`, as do the drawers (`.app-drawer *`, their content
  stuck out 40 px with content-box); the
  select box keeps 16 px text on phones (iOS Safari zooms in on text fields under 16 px). Confirmed by the
  user on 2026-12-01: desktop select box complete, no zoom on the iPhone after choosing a database.
- Checked by the user in the browser on 2026-12-01 (v1.3.2): the parameter dialog closes and cancels the query
  with Cancel, × and Esc (since then rebuilt on the browser's `<dialog>` and checked again).
- Checked by the user in the browser on 2026-12-01: the MS Access conversions of v1.1.0 (date literals, LIKE
  wildcards, date arithmetic), foreign keys (refused INSERT with a missing reference and
  DELETE of a referenced row, with the explanation; duplicate key message),
  the parameter dialog (incl. keyboard on a phone),
  the name note, the v1.1.2 components (DataTable, HelpDrawer, composables) and Monaco 0.58 (dev server
  and production build, no "Could not create web worker" warning).
