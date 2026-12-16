# sqlEditor

SQL online editor for 1GCG

This SQL Online Editor is developed with Vue 3 in Vite. The template uses Vue 3 `<script setup>` SFCs, check out the [script setup docs](https://v3.vuejs.org/api/sfc-script-setup.html#sfc-script-setup) to learn more.

Inspired from:

- https://www.programiz.com/sql/online-compiler/
- https://stackblitz.com/edit/vitejs-vite-kyqqef?file=README.md

Learn more about IDE Support for Vue in the [Vue Docs Scaling up Guide](https://vuejs.org/guide/scaling-up/tooling.html#ide-support).

Test live version on: https://ffasbend.github.io/sqlEditor/

# Howto

## General notes

- **First, use select box (on top) to select an existing database**.
- Old exams: choose **Exams…** (last entry of the select box), search by year or topic and click an exam
  (or press Enter for the first one listed); the select box then shows `Exam: <name>`. Cancel or Esc keeps
  the current database.
- SELECT queries have live updates (with error messages). Click the status indicator (🟢), or reach it with Tab and press
  Enter, to switch them off or on;
  on a phone it shows just **Live** / **Live off** (🔴 off for this query, ⚪ switched off by you).
- INSERT, UPDATE and DELETE queries must be executed with the button **RUN SQL**. Their syntax errors (and those of
  parameter queries and several queries separated by `;`) are shown at once while typing, without running them.
- Foreign keys are enforced as in MS Access (referential integrity): an INSERT or UPDATE that refers to a
  missing record, or a DELETE of a record that is still referred to, is refused with an explanation.
  After an error the button stays active, so a query (e.g. a parameter query) can be run again.
- Font size: open the settings (⚙) and choose **Small**, **Normal**, **Large** or **Extra large**; all text
  of the app, including the SQL editor, changes at once and the choice is remembered after a reload.
  To zoom only the SQL editor: Ctrl + mouse wheel over it (Mac: Cmd + mouse wheel or a trackpad pinch); a reload or
  a new font size undoes the zoom.
- Parameter queries (`[Born before]`) ask for all values in one dialog when you click **RUN SQL**;
  running the same query again fills in the last values (until the page is reloaded).
  A parameter name must not be a table or column name: `[Prix]` is the column, `[Prix minimum]` asks for a value
  (a blue note above the editor points out `Prix > [Prix]`).

## On PC (wide window)

- The left side bar shows info about all tables.
- The right side bar shows all tables and records.
- Drag the dividing lines to resize the side bars and the editor / output; double-click a
  line to reset it. The sizes are remembered in the browser. The arrow buttons hide or show
  the side bars.

## On iPad or Touchpad (smaller screen)

- The **Menu button** (top left) shows info about all tables.
- The **Output** tab shows the output from the current query.
- The **Available Tables** tab shows all tables and records.

## On Mobile (very small screen)

- Idem to touchpad, but limited usability.

# Development

Use the helper script from the project root (`./app.sh help` lists all commands):

| Command | What it does |
|---|---|
| `./app.sh devel setup` | New machine / fresh clone: `npm ci`, `dist/` as `gh-pages` worktree, tests, build |
| `./app.sh devel start` | Start the dev server **in the background** (installs dependencies if needed) and show its addresses (local and network, for phones); `--fg` runs it in the foreground |
| `./app.sh devel stop` | Stop the dev / preview server(s) of this project (other projects are not touched) |
| `./app.sh devel test` | Linter (ESLint), type check (vue-tsc), unit tests (Vitest) and a production build |
| `./app.sh devel preview` | Build and serve the production build in the background (also reachable from phones in the same network); `--fg` for the foreground |
| `./app.sh devel log` | Follow the dev server's output (`devel log preview`: the preview server's); Ctrl+C ends only the viewing |
| `./app.sh live status` | Local version vs GitHub vs the live site |
| `./app.sh live deploy` | Test, build, list the commits not yet pushed, ask, then tag `v<version>`, push `main` + tag, deploy to GitHub Pages (`--dry-run`, `--yes`) |

Requirements: Node `^22.13`, `^24` or `>=26` (recommended: Node 26, the Active LTS), git `>= 2.48` (Sourcetree: use System Git).

- Version: set it only in `package.json`; it is shown in the help section and must
  match the newest entry in `changelog.md` (checked by `src/version.test.ts`).
- Tests live next to the code as `src/**/*.test.{js,ts}`. Components are rendered in tests with
  `@vue/test-utils` in `happy-dom` (`// @vitest-environment happy-dom` at the top of the test file).
- Sample databases: one `.sql` file per database in `src/databases/`, listed (label and order) in
  `src/utils/dbs.ts`. To add one, add its file and one line there; `src/databases/templates/` is not offered.
- Exam databases: drop a `.sql` file into `src/databases/exams/` (no list to edit; the files are public, so
  old exams only). Name: `YYYY-MM-description.sql` or with a month name (`2025-sept-hotel.sql`; English or
  French, see `src/utils/examFiles.ts`), lower case; the list is sorted newest first by that date. Its first
  line `-- Exam: <name>` gives the name shown (else the file name). The tests (`src/utils/exams.test.ts`) check
  the name and load every exam with foreign keys enforced; a file that turns them off fails.
- Linter: `npm run lint` (ESLint with the recommended rules for JS, TypeScript and Vue,
  see `eslint.config.js`); only correctness rules, no formatting rules; `any` is not allowed.
- Licences: every dependency must be open source (checked by `src/licenses.test.ts`). PrimeVue was replaced
  by own components (PrimeVue 5 needs a commercial licence key).
- Type check: `npm run typecheck` (vue-tsc, strict, see `tsconfig.json`) checks the `.ts` files and
  `<script lang="ts">` components; `.js` files are not checked yet. Vite and Vitest only strip types.
- CI: GitHub Actions (`.github/workflows/ci.yml`) runs lint, type check, tests and build on every push
  to `main`; it does not deploy.
- Deployment: `dist/` is a git worktree of the `gh-pages` branch; GitHub Pages serves
  that branch. Tags do not deploy anything.
