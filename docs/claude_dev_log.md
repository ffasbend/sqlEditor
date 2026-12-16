# Claude Development Log

## 2026-11-30 — Vitest setup and package.json as single version source

### Context

The user chose `sqlEditor` (over `sqlEditor copy`) as the working project, asked for a
`CLAUDE.md` adapted from `CLAUDE_new_app.md`, and then decided: add a test framework,
and make `package.json` the single source of truth for the version.

### Analysis

- The version was hard-coded in the help drawer header in `SqlExercise.vue`
  (`v1.0.10`); `package.json` said `0.0.0`.
- There was no test framework. The pure MS Access → SQLite conversion functions in
  `src/utils/database.js` are easy to test offline.
- Approach: inject the version with Vite `define` (`__APP_VERSION__`), add Vitest
  (shares the Vite config), add a version-drift test.

### Justification

- Vite `define` replaces the constant at build time, so no JSON import ships in the
  bundle, and the same value is available in tests.
- Vitest uses the existing Vite config and needs no extra transform setup.

### Delta

| File | Change |
|---|---|
| `CLAUDE.md` | Created from template; adapted to this project; TODOs for tests and version resolved |
| `package.json` | version `0.0.0` → `1.0.11`; `test` script; `vitest` dev dependency |
| `vite.config.js` | Header comment; reads `package.json`, defines `__APP_VERSION__`; `test` config |
| `src/components/SqlExercise.vue` | Help header uses `appVersion` (from `__APP_VERSION__`) |
| `src/utils/database.test.js` | New: 15 tests for the MS Access conversion functions |
| `src/version.test.js` | New: 3 tests for version consistency |
| `changelog.md` | Added v1.0.11 |
| `README.md` | Added "Development" section |
| `docs/app_state.md` | Created |
| `docs/claude_dev_log.md` | Created |

### Versioning

`1.0.10 → 1.0.11`

### Content Record

- Tests: 18 tests, OK (`npm test`); `npm run build` OK; bundle contains `"1.0.11"`.
- `CHANGELOG`: `changelog.md` updated. `docs/app_state.md` created.
- Caveat: `package-lock.json` is git-ignored, so the Vitest version is only pinned by
  the `^3.2.7` range in `package.json`.

### VCS

```
CHORE: add Vitest and use package.json as single version source (v1.0.11)

- Add Vitest with tests for the MS Access → SQLite conversions and a version-drift test
- Inject the app version from package.json via Vite define (__APP_VERSION__)
- Show the injected version in the help drawer instead of a hard-coded string
- Add CLAUDE.md, docs/app_state.md, docs/claude_dev_log.md and a README development section
```

## 2026-11-30 — Auto-commit rule in CLAUDE.md

### Context

The user asked that Claude commits its work automatically instead of only
proposing a commit message.

### Analysis

- The "Commits" and "Git repository" sections of `CLAUDE.md` forbade running git
  commands; "Current state file", "Changelog" and the dev log VCS item referred to
  "proposing" the commit message.

### Justification

- Commits stay local and reversible; pushing and deploying (which publish to
  GitHub / GitHub Pages) stay with the user.
- Staging files by name avoids committing unrelated user changes or secrets.

### Delta

| File | Change |
|---|---|
| `CLAUDE.md` | "Commits": auto-commit rules; "Git repository": committing by Claude, push by user; wording "before committing" |
| `docs/claude_dev_log.md` | This entry |

### Versioning

No version change (documentation only). `changelog.md` and `docs/app_state.md` unchanged.

### Content Record

- Claude commits each finished piece of work on `main`, only after tests and build
  pass, staging files by name; never amends, rebases, resets, force-pushes or pushes.

### VCS

```
DOCS: let Claude commit finished work automatically (v1.0.11)

- CLAUDE.md: Claude commits each finished piece of work after tests and build pass
- Files are staged by name; no amend/rebase/reset; pushing stays with the user

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## 2026-11-30 — Fix: tables not shown in the side panels after selecting a database

### Context

On a large window, selecting a database in the top bar no longer showed the tables
in the left (table info) and right (available tables) panels; earlier versions did.

### Analysis

- Both panels render `currentDb.tables`; `currentDb` is only rebuilt by
  `loadInitialTables()`.
- `git log -S` showed that commit `f4efc73` ("update to v1.0.10") replaced the call
  `loadInitialTables();` in `handleValueChange` with `https://web.dev/articles/read-files();`
  (an accidental paste).
- That line is valid JavaScript: `https:` is a statement label and the rest is a
  `//` comment, so there was no error, but the call was gone.

### Justification

- Restoring the single call is the minimal fix.
- A component test would need `@vue/test-utils` and jsdom; instead a cheap static
  test scans all sources for lines that start with a URL, which catches this
  class of silent paste error.

### Delta

| File | Change |
|---|---|
| `src/components/SqlExercise.vue` | `handleValueChange` calls `loadInitialTables()` again |
| `src/source-sanity.test.js` | New: fails if a source line starts with `http(s)://` |
| `package.json` | Version bump |
| `changelog.md` | Added v1.0.12 |
| `docs/app_state.md` | Version and test result updated |

### Versioning

`1.0.11 → 1.0.12`

### Content Record

- The new test failed before the fix (reporting the pasted line) and passes after it.
- Tests: 19 tests, OK; build OK. `changelog.md` and `docs/app_state.md` updated.

### VCS

```
FIX: show tables in side panels after selecting a database (v1.0.12)

- Restore loadInitialTables() in handleValueChange; v1.0.10 replaced it by an
  accidentally pasted URL, which JS parsed as a label + comment (no error)
- Add a source sanity test that fails on lines starting with a URL

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## 2026-11-30 — Fix: sql.js wasm from CDN no longer matches (databases fail to load)

### Context

After the v1.0.12 fix the user reported the tables were still not shown, with
errors in the browser console.

### Analysis

- New test `CurrentDB.test.ts` builds `CurrentDB` for all 11 sample databases in
  Node: all pass, so the problem is browser-specific.
- `initDatabase` loaded the wasm binary via `locateFile` from
  `https://sql.js.org/dist/`, which serves the latest sql.js release; the installed
  package is sql.js 1.13.0. The CDN wasm is 688 280 bytes, the local one 659 806.
- Reproduced in Node: sql.js 1.13.0 JS + CDN wasm →
  `LinkError: WebAssembly.instantiate(): Import #38 "a" "M": function import requires a callable`;
  + local wasm → OK (SQLite 3.49.1).
- So no code change broke it; the CDN moved to a newer release. The live site is affected too.

### Justification

- Bundling the wasm with Vite (`sql.js/dist/sql-wasm.wasm?url`) guarantees that JS
  and wasm come from the same installed version and removes the external
  dependency. Alternative (pinning a versioned CDN URL) would still need an
  external host and manual sync with `package.json`.

### Delta

| File | Change |
|---|---|
| `src/utils/database.js` | Header comment; wasm imported via `?url`, exported as `SQL_WASM_URL`; JSDoc for `initDatabase` / `getDatabase` |
| `src/utils/database.test.js` | Test: `SQL_WASM_URL` is the bundled package file, not a CDN |
| `src/classes/CurrentDB.test.ts` | New: `CurrentDB` loads all tables of every sample database |
| `package.json` | Version bump |
| `changelog.md` | Added v1.0.13 |
| `docs/app_state.md` | Version, configuration, tests, known issues updated |

### Versioning

`1.0.12 → 1.0.13`

### Content Record

- Tests: 31 tests, OK; build OK (bundles `sql-wasm-*.wasm`, 659.81 kB).
- Caveat: not verified in a real browser by Claude; user asked to reload and check.
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
FIX: bundle sql.js wasm instead of loading it from sql.js.org (v1.0.13)

- sql.js.org now serves a newer wasm that does not fit sql.js 1.13.0
  (LinkError in the browser), so no database could be opened
- Import the wasm from the installed package via Vite ?url
- Add tests: bundled wasm URL, CurrentDB loads every sample database

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## 2026-11-30 — Dependency updates within semver ranges (v1.0.14)

### Context

The user asked to check package and include versions; agreed plan: in-range updates,
fix dependency declarations and commit `package-lock.json` now; major tool upgrades
(vite, vitest, plugin-vue) in a separate commit.

### Analysis

- `npm outdated` / `npm audit`: 11 vulnerabilities (2 critical), all in dev tooling
  except `vue` ≤ 3.5.41 (via `@vue/server-renderer`).
- `src/main.js` imports `@primeuix/themes`, which was only present as a dependency of
  the deprecated `@primevue/themes`.
- `vue3-select-component` is used at runtime but was a devDependency.
- `package-lock.json` was git-ignored, so versions were not reproducible.
- External include: Euclid Circular A font from fonts.cdnfonts.com (reachable, unversioned).

### Justification

- In-range updates and `npm audit fix` are low-risk and remove all runtime findings.
- sql.js could be updated safely because its wasm is now bundled with the same version.

### Delta

| File | Change |
|---|---|
| `package.json` | `@primevue/themes` → `@primeuix/themes` ^2.0.3; `vue3-select-component` moved to dependencies; ranges raised (vue ^3.5.46, primevue ^4.5.5, sql.js ^1.17.0, vite-plugin-monaco-editor-esm ^2.0.3); version bump |
| `package-lock.json` | Now tracked in git |
| `.gitignore` | Removed `package-lock.json` |
| `changelog.md` | Added v1.0.14 |
| `docs/app_state.md` | Version, tests, known issues updated |

### Versioning

`1.0.13 → 1.0.14`

### Content Record

- `npm audit --omit=dev`: 0 vulnerabilities. Remaining 5 (2 moderate, 1 high, 2 critical)
  are in vite 5 / esbuild and vitest 3 / tinypool.
- sql.js 1.17.0 + bundled wasm verified in Node (SQLite 3.54.1); built wasm 688.28 kB.
- Tests: 31 tests, OK; build OK. `changelog.md` and `docs/app_state.md` updated.

### VCS

```
CHORE: update dependencies within semver ranges, commit lockfile (v1.0.14)

- vue 3.5.46, primevue 4.5.5, sql.js 1.17.0, monaco plugin 2.0.3, npm audit fix
- Replace deprecated @primevue/themes with @primeuix/themes (imported in main.js)
- Move vue3-select-component to dependencies (used at runtime)
- Track package-lock.json for reproducible installs

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## 2026-11-30 — Major build-tool upgrade: Vite 8, plugin-vue 6, Vitest 4 (v1.0.15)

### Context

Second step of the agreed dependency plan: remove the remaining dev-tooling
vulnerabilities (vite 5 / esbuild, vitest 3 / tinypool) with the major upgrades.

### Analysis

- After `npm install -D vite@^8 @vitejs/plugin-vue@^6 vitest@^4`, config loading failed:
  `vite-plugin-monaco-editor-esm` imports `buildSync` from `esbuild` (to bundle the
  Monaco workers) but lists `esbuild` only as its own devDependency; Vite 8 no longer
  ships esbuild.
- `SqlEditor.vue` imports `monaco-editor` directly, so the plugin is still needed;
  `@monaco-editor/loader` is unused (only a commented-out import).
- sql.js 1.17 has `exports` with a `browser` condition → `dist/sql-wasm-browser.js`.
  Its wasm is identical to `dist/sql-wasm.wasm` today, but not guaranteed in future.

### Justification

- Declaring `esbuild` explicitly is the smallest fix for the plugin's missing
  dependency; replacing the plugin with Vite's native `?worker` imports would
  need editor code changes.
- Importing `sql-wasm-browser.wasm` makes JS and wasm match by construction.

### Delta

| File | Change |
|---|---|
| `package.json` / `package-lock.json` | vite ^8.4.0, @vitejs/plugin-vue ^6.0.11, vitest ^4.1.12, esbuild ^0.28.2 (dev); removed @monaco-editor/loader; version bump |
| `src/utils/database.js` | Bundle `sql.js/dist/sql-wasm-browser.wasm` |
| `src/utils/database.test.js` | Expect the browser wasm path |
| `changelog.md` | Added v1.0.15 |
| `docs/app_state.md` | Version, configuration, tests, known issues updated |

### Versioning

`1.0.14 → 1.0.15`

### Content Record

- `npm audit`: 0 vulnerabilities.
- Tests: 31 tests, OK; build OK in ~1 s (was ~4.5 s); dist contains
  `sql-wasm-browser-*.wasm` and the Monaco worker bundles.
- Dev server (Vite 8) checked with curl: page, modules, wasm (`application/wasm`) and
  `/monacoeditorwork/editor.worker.bundle.js` return 200. Not checked in a real browser.
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
CHORE: upgrade to Vite 8, plugin-vue 6 and Vitest 4 (v1.0.15)

- Clears all remaining npm audit findings (dev tooling)
- Add esbuild as devDependency: the Monaco plugin imports it, Vite 8 no longer ships it
- Bundle sql-wasm-browser.wasm, matching the browser build of sql.js
- Remove unused @monaco-editor/loader

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## 2026-11-30 — Relink dist/ as a relative gh-pages worktree

### Context

The user asked whether GitHub builds a new version on a new tag, then asked to fix
the `dist/` link using relative paths so the project folder can be moved.

### Analysis

- No `.github/workflows`; `gh-pages` history shows manual "Deploy build vX" commits,
  and v1.0.9 / v1.0.10 were deployed without tags → tags do not deploy.
- `dist/.git` pointed to `/Users/frank/projects/OnlineSqlEditor/sqlEditor/.git/worktrees/dist`
  (another copy of the project, still at v1.0.10, its gh-pages worktree at v1.0.6);
  this repo's `.git/worktrees/dist/gitdir` pointed to that copy's `dist/` too.
- Local `gh-pages` = `origin/gh-pages` = `d2423cc`, so nothing unpublished was at risk.

### Justification

- Git ≥ 2.48 supports relative worktree links (`--relative-paths`,
  `worktree.useRelativePaths`); git here is 2.54.0. This keeps the
  existing manual deploy flow and survives moving the folder.

### Delta

| Item | Change |
|---|---|
| `dist/` | Deleted and re-created with `git worktree add --relative-paths dist gh-pages` |
| `.git/worktrees/dist` | Stale entry (pointing to the other copy) removed, re-created relative |
| `.git/config` (local, not committed) | `worktree.useRelativePaths = true`, sets `extensions.relativeWorktrees` |
| `CLAUDE.md` | "Git repository": dist worktree and manual deploy described |
| `docs/app_state.md` | Deployment line updated |

### Versioning

No version change (repository setup and docs only).

### Content Record

- Links now: `dist/.git` → `../.git/worktrees/dist`; metadata gitdir → `../../../dist/.git`.
- Verified: copy of the project in another folder resolves both worktrees; `npm run build`
  keeps `dist/.git`. `dist/` now holds the uncommitted v1.0.15 build (not deployed).
- Caveat: git < 2.48 cannot open this repo (relativeWorktrees extension). The other copy
  in `/Users/frank/projects/...` was not modified.
- `docs/app_state.md` updated; `changelog.md` unchanged (no user-facing change).

### VCS

```
DOCS: describe dist/ gh-pages worktree with relative paths

- dist/ is a gh-pages worktree linked with relative paths (folder can be moved)
- Deploy is manual (commit in dist/, push gh-pages); tags do not deploy

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## 2026-11-30 — Sourcetree and relative worktrees

### Context

Sourcetree showed an error on the repository after `dist/` was relinked with relative paths.

### Analysis

- Sourcetree's bundled git is 2.46.0 (`Sourcetree.app/Contents/Resources/git_local/bin/git`);
  it fails with `fatal: unknown repository extension found: relativeworktrees`.
- System git `/usr/bin/git` is 2.54.0 and works.

### Justification

- The user chose to switch Sourcetree to System Git (keeps relative paths, folder stays
  movable) instead of reverting to absolute worktree paths.

### Delta

| File | Change |
|---|---|
| `CLAUDE.md` | "Git repository": git ≥ 2.48 required; Sourcetree uses System Git |

### Versioning

No version change (documentation only).

### Content Record

- Sourcetree → Settings → Git → Use System Git (`/usr/bin/git`).

### VCS

```
DOCS: note that Sourcetree must use System Git for relative worktrees

- Sourcetree's bundled git 2.46 cannot read the relativeWorktrees extension

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## 2026-11-30 — Remote switched to SSH

### Context

The user asked to use SSH for GitHub again (as in the previous project copy) instead of HTTPS.

### Analysis

- `ssh -T git@github.com` authenticates as `ffasbend`.
- `git remote set-url origin git@github.com:ffasbend/sqlEditor.git`; `git ls-remote` over
  SSH lists `main` and `gh-pages`. The `dist/` worktree shares this remote.

### Justification

- Matches the user's previous setup and their SSH key; no HTTPS credentials needed.

### Delta

| Item | Change |
|---|---|
| `.git/config` (local, not committed) | `origin` URL → `git@github.com:ffasbend/sqlEditor.git` |
| `CLAUDE.md` | Remote URL updated |

### Versioning

No version change (configuration and documentation only).

### Content Record

- Fetch over SSH verified; nothing pushed.

### VCS

```
DOCS: origin remote uses SSH

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## 2026-11-30 — CI workflow, tidy-up and helper script app.sh (v1.0.16)

### Context

The user asked for a CI workflow, the tidy-up (package name, template file) and a
script for the routine steps, e.g. `<script> live deploy` and `<script> devel start`.

### Analysis

- No CI existed; GitHub never ran tests. Deploying took several manual git steps
  in `dist/`, easy to get wrong (wrong worktree, forgotten tag).
- macOS ships bash 3.2, so the script avoids bash 4 features.
- Vite 8 requires Node ^20.19 or >=22.12; this was not declared.

### Justification

- CI only tests and builds; deploying stays an explicit user action, as agreed in CLAUDE.md.
- One script with `devel` / `live` areas matches the requested command style and
  bundles the safety checks: clean `main`, not behind `origin`, tag not on another
  commit, `dist/` really is this repo's `gh-pages` worktree, tests and build pass,
  confirmation before pushing, `--dry-run`.

### Delta

| File | Change |
|---|---|
| `app.sh` | New helper script (devel setup/start/test/preview, live status/deploy) |
| `.github/workflows/ci.yml` | New: npm ci, npm test, npm run build on Node 24 |
| `package.json` / `package-lock.json` | name `sqleditor`, `engines.node`, version bump |
| `CLAUDE_new_app.md` | Removed |
| `README.md` | "Development" section rewritten around `app.sh` |
| `CLAUDE.md` | Overview: script (Claude never runs a real `live deploy`) and CI |
| `changelog.md` | Added v1.0.16 |
| `docs/app_state.md` | Version, configuration, deployment, known issues updated |

### Versioning

`1.0.15 → 1.0.16`

### Content Record

- `bash -n` OK; `help`, unknown command (exit 1), `live status`, `devel test` checked.
- `live status` showed: main 0 ahead (the user had pushed), latest tag v1.0.8, last deploy
  v1.0.10, live site = gh-pages.
- Tests: 31 tests, OK; build OK. CI not yet run on GitHub (needs a push).
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
CHORE: add CI workflow, app.sh helper script and tidy up (v1.0.16)

- GitHub Actions: tests and build on push to main and pull requests (no deploy)
- app.sh: devel setup/start/test/preview, live status/deploy with safety checks
- Rename package to sqleditor, declare required Node version, remove template file

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## 2026-11-30 — CI on Node 26 (Active LTS), non-LTS warning in app.sh

### Context

The user asked whether Node 25 is an LTS version.

### Analysis

- Official schedule (nodejs.org / nodejs/Release `schedule.json`): Node 25 was never LTS
  and is end-of-life since 2026-06-01; Node 26 "Lithium" is Active LTS since 2026-10-28
  (end 2029-04-30); Node 24 "Krypton" is Maintenance LTS since 2026-10-20.
- The previous session statement "Node 24 is the current LTS" was outdated.
- Local Node is 25.2.1 from Homebrew; Volta is not installed.

### Justification

- CI should test on the Active LTS; a warning in `app.sh` makes a non-LTS local Node visible
  without blocking work. v1.0.16 is not released yet, so its changelog entry was extended
  instead of bumping the version.

### Delta

| File | Change |
|---|---|
| `.github/workflows/ci.yml` | `node-version: 24` → `26` |
| `app.sh` | `check_node` warns on odd (non-LTS) major versions |
| `CLAUDE.md`, `README.md` | Node 26 mentioned as CI / recommended version |
| `changelog.md` | v1.0.16 entry extended (unreleased) |
| `docs/app_state.md` | CI Node version; known issue: local Node 25 is EOL |

### Versioning

No version change (v1.0.16 not yet released).

### Content Record

- Recommendation to the user: install Node 26 locally (e.g. `brew install node@26`), user's choice.
- Tests: 31 tests, OK; build OK (with the new non-LTS warning on Node 25.2.1).

### VCS

```
CHORE: run CI on Node 26 LTS, warn about non-LTS Node in app.sh (v1.0.16)

- Node 25 is end-of-life; Node 26 is the Active LTS since 2026-10-28
- app.sh warns when the local Node major version is odd (never LTS)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## 2026-11-30 — app.sh devel stop

### Context

The user asked for a command to stop the dev server.

### Analysis

- Vite servers run as `node …/vite` processes; `pgrep -f vite` also matched another
  project's shell (`myCards.lu`), so matching must be narrowed.
- Selecting `node .*vite` processes whose working directory (via `lsof -d cwd`) is the
  project root stops only this project's dev and preview servers.

### Justification

- The working directory identifies the project reliably without PID files, also for
  servers started outside `app.sh`. SIGTERM first, SIGKILL only after 5 s.

### Delta

| File | Change |
|---|---|
| `app.sh` | `devel stop` (`project_vite_pids`, `listen_ports`, `devel_stop`); usage text |
| `README.md`, `CLAUDE.md`, `docs/app_state.md` | `devel stop` listed |
| `changelog.md` | v1.0.16 entry (unreleased) lists `devel stop` |
| `docs/app_state.md` | Local Node now 26.13.1 (user upgraded); EOL note removed |

### Versioning

No version change (v1.0.16 not yet released).

### Content Record

- Tested: `devel stop` stopped the running server (PID 51225, port 5174); second call
  reports none running; `devel start` started it again (HTTP 200 on port 5174).
- The user had upgraded Node to 26.13.1; the non-LTS warning correctly no longer appears.
- Tests: 31 tests, OK.

### VCS

```
ADD: app.sh devel stop stops this project's dev/preview servers (v1.0.16)

- Finds node vite processes by working directory, other projects untouched
- SIGTERM, then SIGKILL after 5 s if needed

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## 2026-11-30 — MS Access translation rewritten on a tokenizer, 147 new tests (v1.1.0)

### Context

The user asked to check the code and add unit tests, especially for the MS Access
conversions. After a discussion of the findings they decided: tests and fixes; "…" is
text as in Access; accept more date formats and reject invalid dates; further Access
functions (IIf, Nz, …) later.

### Analysis

Probing the old regex conversions against real SQLite showed: `#yyyy-mm-dd#` and dates
with a time gave syntax errors; `#13/40/2023#` ran silently; date literals and `Day(…)`
inside text were rewritten (syntax error); `YEAR(MAX(d))` broke (`[^)]+`); LIKE patterns
in "…" or with `''` were not converted; `[A-C]`, `#` unsupported; YES/NO not converted in
`ON`; `t.No` / "No" replaced. Code reading: parameter values `12,5` and `O'Brien` produced
broken SQL; `[text]` in strings prompted; Cancel left `[x]` in the query; `--` inside
text was stripped; `WITH` queries got "row(s) affected". Serious: live updates checked
only the first keyword, and `db.exec` runs every statement, so typing
`SELECT …; DELETE FROM t WHERE …` deleted rows before the WHERE was typed.

### Justification

- Most bugs share one cause: regexes over the whole query. A tokenizer (code, '…', "…",
  […], comments) lets each conversion touch only plain code; a same-length mask allows
  bracket-aware scanning (nested function calls) with original indexes.
- LIKE → GLOB with both letter cases spelled out supports Access classes and `#`, keeps
  Access semantics (`%` `_` literal) and stays case-insensitive (GLOB ignores NOCASE).
- Parameter, comment and live-check logic moved out of `SqlExercise.vue` into the pure
  module, so it is unit-testable (prompt and known names are passed in).

### Delta

| File | Change |
|---|---|
| `src/utils/accessSql.js` | New: tokenizer, stripComments, isSingleStatement, isSelectQuery, liveBlockReason, parseAccessDate, date literals, "…" text, LIKE → GLOB, YES/NO, date functions, toSqlite, parameters |
| `src/utils/accessSql.test.js` | New: 175 tests incl. 16 end-to-end on the "Exercice 2" sample DB |
| `src/utils/database.js` | Old conversion functions removed (incl. unused convertDecimalCommaToDot) |
| `src/utils/database.test.js` | Conversion tests moved to accessSql.test.js |
| `src/components/SqlExercise.vue` | Uses accessSql.js; live block reasons incl. multiple statements; parameters asked once, Cancel → "Query cancelled."; conversion errors shown; help text updated |
| `package.json` | Version bump |
| `changelog.md` | v1.1.0; `devel stop` moved out of the released v1.0.16 entry (tag v1.0.16 = ebd9f0b, before that commit) |
| `docs/app_state.md` | Version, features, business rules, tests updated |

### Versioning

`1.0.16 → 1.1.0`

### Content Record

- Tests: 178 tests, OK (was 31); build OK. The regression tests fail with the old
  functions (checked against the previous `database.js`) and pass with the new module.
- Not tried in a real browser yet.
- `changelog.md` and `docs/app_state.md` updated.
- docs/todo.md (outside this repo): "Catch Cancel button in parameter queries",
  "MS Access dates can be 1-4 digits" and the YEAR regex item are covered.

### VCS

```
ADD: rewrite MS Access translation on a tokenizer, add 147 tests (v1.1.0)

- New src/utils/accessSql.js: conversions only touch code, never text/[names]/comments
- LIKE → case-insensitive GLOB with * ? # [a-c] [!a-c]; "…" text; more date formats,
  invalid dates reported; nested YEAR/MONTH/DAY; NOW() local time
- Fix: live updates ran a second statement (SELECT …; DELETE …) while typing
- Parameters: asked once, Cancel stops the query, 12,5 / O'Brien / dates handled
- Tests: 31 → 178, incl. end-to-end on a sample database

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## 2026-11-30 — LIKE: accept Access and SQL wildcards, reject mixing (v1.1.0, unreleased)

### Context

The user pointed out that `%` and `_` act as placeholders in Access LIKE (ANSI-92 mode /
ALIKE), while the v1.1.0 change had made them literal characters. Decision: both styles
must work in the app; mixing them in one pattern should not be allowed.

### Analysis

- Access ANSI-89 (default) uses `* ? #`, ANSI-92 (option, ADO) and `ALIKE` use `% _`.
- Before v1.1.0, `*` was converted to `%`, so `%`/`_` worked too; v1.1.0 broke `LIKE 'A%'`
  (silently no rows) – a regression for students using standard SQL wildcards.
- No LIKE examples in the repo's course material to tell which style is used.

### Justification

- Accepting both styles keeps the pre-1.1.0 behaviour for students; rejecting mixed
  patterns avoids ambiguous patterns and gives a clear message. `[…]` classes work in
  both styles; brackets give literal wildcard characters, as in Access. `[^a-c]`
  (SQL negation) accepted besides `[!a-c]`. v1.1.0 is not deployed, so the fix is
  folded into it.

### Delta

| File | Change |
|---|---|
| `src/utils/accessSql.js` | `accessPatternToGlob`: `%`→`*`, `_`→`?`, mixing check (AccessSqlError), `[^…]` negation |
| `src/utils/accessSql.test.js` | Pattern cases updated; mixing rejected; % / _ / [^A-C]% on the sample DB; literal [%] / [_] on SQLite |
| `src/components/SqlExercise.vue` | Help text: both wildcard styles, no mixing, literal characters |
| `changelog.md` | v1.1.0 entry adjusted (unreleased) |
| `docs/app_state.md` | Features, business rules, tests updated |

### Versioning

No version change (v1.1.0 not yet released).

### Content Record

- Rules: `*`/`%` any text, `?`/`_` one character, `#` one digit (Access style); styles
  not mixed in one pattern; `[…]` neutral; `[%]` `[_]` `[*]` `[?]` `[#]` literal.
- Tests: 195 tests, OK; build OK. `changelog.md` and `docs/app_state.md` updated.

### VCS

```
FIX: accept Access (* ? #) and SQL (% _) LIKE wildcards, reject mixing (v1.1.0)

- % and _ act as placeholders again (Access ANSI-92 / standard SQL), as before v1.1.0
- Mixing both styles in one pattern raises a clear error
- [^a-c] accepted as negation; [%] [_] match the literal character

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## 2026-11-30 — LIKE: replace SQLite's like() instead of rewriting to GLOB (v1.1.0, unreleased)

### Context

The user asked why LIKE had become GLOB. After discussing the trade-offs they chose
to replace SQLite's LIKE function instead.

### Analysis

- GLOB was chosen because SQLite LIKE lacks `[a-c]` classes, `#`, bracket literals and
  Unicode case-insensitivity. Drawbacks: the executed query differs from what was typed
  (`Nom GLOB '[mM]*'`), letters must be doubled because GLOB ignores COLLATE NOCASE, and
  only text patterns right after LIKE can be converted.
- SQLite lets an application override `like(pattern, value)`; sql.js supports it via
  `create_function`. Checked: NOT LIKE and NULL work, a thrown error reaches the user with
  its own message, and `LIKE … ESCAPE` (3 arguments) keeps SQLite's built-in function.

### Justification

- The query runs as typed, any pattern expression works (columns, parameters, later `&`),
  and the rules live in one JavaScript function (RegExp with `iu` flags: Unicode
  case-insensitive). Cost: a JS call per compared row (irrelevant for the sample DBs) and
  registration on every new database (one place: `initDatabase`).

### Delta

| File | Change |
|---|---|
| `src/utils/accessSql.js` | GLOB conversion removed; `likePatternToRegExp`, `accessLike` (cached), `registerAccessFunctions`, `checkLikePatterns` (early error for text patterns) |
| `src/utils/database.js` | `initDatabase` registers the Access functions |
| `src/utils/accessSql.test.js` | Pattern tests now check matches; reference queries use substr/lower (LIKE is overridden); new: query unchanged, column pattern, accents, ESCAPE, runtime mixing error |
| `changelog.md` | v1.1.0 "Changed" entry for LIKE |
| `docs/app_state.md` | Features, business rules, tests updated |

### Versioning

No version change (v1.1.0 not yet released).

### Content Record

- Tests: 212 tests, OK; build OK. Not yet tried in a real browser.
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
REFACTOR: evaluate LIKE with an Access-compatible like() instead of GLOB (v1.1.0)

- Replace SQLite's like() on each database: queries keep LIKE as typed
- Same rules (* ? # or % _, no mixing, [a-c] [!a-c] [^a-c], [%] literal),
  case-insensitive incl. accents, works for column and parameter patterns
- Text patterns are still checked before running (errors on empty tables)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## 2026-11-30 — Access date arithmetic, DATE() / TIME()

### Context

The user asked whether date arithmetic could be added. Course p. 92 (Exemple 2:
`DATE()-EntréeService <= 15`, `EntréeService >= DATE()-15`) silently gave wrong results:
SQLite stores dates as text, so `'2026-11-30' - '2026-11-15'` = 0. `DATE()` was SQLite's
UTC date. The user chose option B (runtime) with `DATE()` in local time.

### Analysis

- Access: date − date = days, date ± number = date, number + date = date, fractions = time.
- sql.js passes 10.0 to JavaScript as 10 and has no variadic functions (checked), so JS
  cannot reproduce SQLite's integer/real arithmetic. Hence a fallback:
  `coalesce(acc_calcN('ops', t1, …, tN), t1 op … tN)`; the JS function returns NULL unless
  an operand is date text, and SQLite then computes the original expression.
- A small expression scanner finds operands with SQLite precedence (`|| * / %` inside an
  operand; comparisons, AND/OR, commas, keywords end it), handles names, t.c, t.*,
  function calls with FILTER/OVER, (…), CASE … END and unary signs; anything it does not
  understand is copied unchanged. CREATE/ALTER/DROP statements are skipped; number-only
  chains are not rewritten.

### Justification

- Option A (column types from the schema) fails for aliases, subqueries and computed
  columns; option B needs no schema and works for any expression.
- Cost: non-date operands are evaluated twice (coalesce fallback); irrelevant for the
  sample DBs.

### Delta

| File | Change |
|---|---|
| `src/utils/accessSql.js` | `DATE()`/`TIME()` → local; new section: `parseDateValue`, `accessCalc`, `lexSql`, `ArithmeticRewriter`, `convertDateArithmetic`; `registerAccessFunctions` registers `acc_calc2…16`; `toSqlite` runs the rewrite last |
| `src/utils/accessSql.test.js` | 73 new tests: serial parsing, Access semantics, rewrite text, parity with plain SQLite (values and typeof), UPDATE, Employé DB p. 92, concert times |
| `src/components/SqlExercise.vue` | Help: DATE()/TIME(), date arithmetic |
| `changelog.md` | v1.1.0 Added entries |
| `docs/app_state.md` | Features, business rules, tests updated |

### Versioning

No version change (v1.1.0 not yet released).

### Content Record

- Tests: 285 tests, OK; build OK. All 258 course queries converted: 8 use + / −; the
  SQL of each runs (3 code blocks contain trailing course prose and fail with and
  without the rewrite).
- Not included: DateDiff, DateAdd, DateSerial (later, with IIf, Nz, …).
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
ADD: MS Access date arithmetic, DATE() and TIME() in local time (v1.1.0)

- date - date gives days, date +/- number gives a date, also with times
  (course p. 92: DATE()-EntréeService <= 15 now works)
- + / - chains become coalesce(acc_calcN(...), original): JS computes only
  for date values, otherwise SQLite keeps its own integer/real arithmetic
- DATE() and TIME() return the local date / time instead of UTC

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## 2026-11-30 — Show NULL greyed out in result and table views

### Context

The user asked whether a text value entered as `''` showing up when asked for NULL was
normal. It is not, and the engine behaves correctly (checked: `WHERE x IS NULL` returns
only real NULLs; `""` → `''`, not NULL). The confusion came from the views: NULL and `''`
were both shown as an empty cell. The user chose to show NULL greyed out.

### Analysis

- `ResultDisplay.vue` and `TableDisplay.vue` rendered `{{ cell }}`; null renders as empty.

### Justification

- A visible, greyed-out *NULL* label (as in most SQL tools) separates "no value" from an
  empty text without changing the data or the queries.

### Delta

| File | Change |
|---|---|
| `src/components/ResultDisplay.vue` | NULL cells render `<span class="null-value">NULL</span>`; header comment fixed (said TableDisplay), script comment |
| `src/components/TableDisplay.vue` | Same NULL rendering, script comment |
| `src/style.css` | `.null-value` (opacity 0.45, italic: readable in light and dark mode) |
| `src/components/SqlExercise.vue` | Help: NULL vs empty text |
| `changelog.md` | v1.1.0 Added entry |
| `docs/app_state.md` | User interface: NULL display |

### Versioning

No version change (v1.1.0 not yet released).

### Content Record

- Tests: 285 tests, OK; build OK. No component test (no Vue test setup); not yet checked in a browser.
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
ADD: show NULL greyed out in result and table views (v1.1.0)

- NULL and an empty text '' both looked like an empty cell
- NULL cells now show a greyed-out italic NULL; help text explains it

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## 2026-11-30 — Show decimal numbers with at most 15 significant digits

### Context

The user reported that multiplying a field by 1.1 showed results like 36.30000000000004.

### Analysis

- Binary floating point cannot store 1.1 exactly; SQLite returns 36.300000000000004 and
  the views printed the full JavaScript number. MS Access and the SQLite shell show at
  most 15 significant digits.

### Justification

- Formatting only the display (not ROUND in the query) keeps values and calculations
  exact and needs no change by the user; 15 digits is what Access shows for a Double.

### Delta

| File | Change |
|---|---|
| `src/utils/formatCell.js` | New: `formatCell` (non-integer numbers → `toPrecision(15)`, trailing zeros removed) |
| `src/utils/formatCell.test.js` | New: 13 tests |
| `src/components/ResultDisplay.vue`, `src/components/TableDisplay.vue` | Cells use `formatCell` |
| `src/components/SqlExercise.vue` | Help: decimal display |
| `changelog.md` | v1.1.0 Changed entry |
| `docs/app_state.md` | User interface, tests |

### Versioning

No version change (v1.1.0 not yet released).

### Content Record

- Tests: 298 tests, OK; build OK. Not yet checked in a browser.
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
FIX: show decimal numbers with at most 15 significant digits (v1.1.0)

- 33 * 1.1 showed 36.300000000000004 (binary floating point)
- result and table views now show 36.3, like MS Access; values are not rounded

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## 2026-11-30 — Decimal display: 12 instead of 15 significant digits

### Context

The user noticed that after several multiplications float noise showed again with 15
significant digits.

### Analysis

- Errors add up per calculation: 33 * 1.1^9 showed 77.8122738030001, 1000 × 0.1 showed
  99.9999999999986. Options discussed: A 12 significant digits, B fixed max decimals,
  C exact decimal arithmetic (no decimal extension in sql.js, every operator rewritten),
  D ROUND() in queries. The user chose A; ROUND(x, 2) is mentioned in the help as a tip.

### Justification

- 12 digits leave about 3 digits of margin (thousands of operations), keep all real digits
  for the course data, and leave integers untouched; B hides small values, C is too costly.

### Delta

| File | Change |
|---|---|
| `src/utils/formatCell.js` | `SIGNIFICANT_DIGITS = 12`, doc explains why not 15 |
| `src/utils/formatCell.test.js` | 1/3 at 12 digits; new: 33 × 1.1^9, 1000 × 0.1, 1234567.12345678 |
| `src/components/ResultDisplay.vue`, `src/components/TableDisplay.vue` | Comments: 12 digits |
| `src/components/SqlExercise.vue` | Help: 12 digits, value not rounded, ROUND(x, 2) tip |
| `changelog.md` | v1.1.0 entry: 12 digits |
| `docs/app_state.md` | User interface, tests |

### Versioning

No version change (v1.1.0 not yet released).

### Content Record

- Tests: 301 tests, OK; build OK. Not yet checked in a browser.
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
FIX: show decimal numbers with 12 significant digits (v1.1.0)

- 15 digits was not enough: float errors add up over several calculations
  (33 * 1.1^9 showed 77.8122738030001), 12 digits show 77.812273803
- help mentions ROUND(x, 2) for a fixed number of decimals

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## 2026-11-30 — Resizable PC layout (column and editor/output dividers)

### Context

The user asked whether the vertical lines separating the three PC areas could be dragged to
resize them. Options discussed: A PrimeVue Splitter (percent sizes, DOM/CSS rebuild, collapse
buttons and tablet/mobile to adapt) or B own drag handles on the existing lines. The user
chose B, plus a divider between editor and output (idea of the old `sqlEditor_with_splitter_test`).

### Analysis

- PC layout (≥ 1120 px) is a flex row: left column (min 203 px), middle 50 % + grow, right
  `calc(50% - 203px)`; ◀/▶ buttons collapsed columns by swapping classes through the DOM.
- The Monaco editor had a fixed 180 px height, so a taller editor area only added grey space,
  and the old input-area height formula ignored the message bar.
- Headless Chromium check found the grab area covering the ◀ button (same line): fixed with
  a higher z-index for `.shrink-btn`.

### Justification

- Zero-width handles with an 8 px transparent grab area keep the look and the existing
  borders; sizes travel as CSS variables used only inside the PC media query, so tablet and
  mobile are untouched. Pixel widths for the side columns (not percent) keep their size when
  the window changes; the middle column takes the rest.

### Delta

| File | Change |
|---|---|
| `src/components/ResizeHandle.vue` | New: separator with pointer capture drag, arrow keys (20 px), double-click reset, events start/move/end/reset |
| `src/utils/layout.js` | New: limits (`clampColumnWidth`, `clampEditorRatio`), `loadLayout` / `saveLayout` (`layoutSizes`, errors ignored) |
| `src/utils/layout.test.js` | New: 16 tests |
| `src/components/SqlExercise.vue` | Three handles; layout state, classes and CSS variables; collapse buttons now Vue state (`leftCollapsed`, `rightCollapsed`) instead of DOM class swapping, with descriptive titles; help text |
| `src/style.css` | Handle styles, PC rules for dragged sizes, Monaco fills its area on PC (flex column), `.shrink-btn` above the grab area |
| `README.md` | Howto: dividers |
| `changelog.md` | v1.1.0 Added entry |
| `docs/app_state.md` | User interface, configuration (`layoutSizes`), tests |

### Versioning

No version change (v1.1.0 not yet released).

### Content Record

- Tests: 317 tests, OK; build OK.
- Headless Chromium (Playwright from the scratchpad): left +120 → 323 px, right wider → 617 px,
  editor 32 %, left dragged far left → 150 px minimum, sizes survive reload, collapse → 40 px
  and reopen → 150 px, double-click → default 203 px, editor no longer overlaps "Output",
  tablet/mobile: no handles, editor 180 px; no console errors.
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
ADD: resizable PC layout with draggable dividers (v1.1.0)

- drag the lines left/right of the editor to resize the side columns and
  the line between editor and output to resize their heights
- double-click resets, arrow keys move a focused line, sizes are remembered
- the editor now fills its area on PC; collapse buttons use Vue state

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Run SQL stays active after an error (v1.1.1)

### Context

For queries that do not run live (non-SELECT, parameter queries, several statements), a failed
**Run SQL** disabled the button until the SQL was edited. A correct parameter query run with wrong
values could therefore not be run again with other values without changing the SQL.

### Analysis

- The button's `:disabled` was `!areLiveUpdatesDisabledByUser && (syntaxError || !areLiveUpdatesAutoDisabled)`;
  the `catch` in `runQuery` set `syntaxError = true` for every error, and only an edit (live check) reset it.
- `syntaxError` was set for every error (constraint violations, bad parameter values, invalid dates), not only syntax.
- The lock was inconsistent (not applied with live updates switched off) and protected little: a
  successful INSERT can be run twice anyway, and a space in the editor re-enabled the button.
- Options discussed: (A) ignore the error state for the button, (B) ignore it only for parameter
  queries, (C) keep the lock with a hint. The user chose A plus a neutral editor label.

### Justification

Option A is the simplest consistent rule: the button depends only on whether the query can run live
and whether the user switched live updates off. The rule moved into a pure function so it can be
unit-tested without mounting the component (no Vue component tests exist).

### Delta

| File | Change |
|---|---|
| `src/utils/runButton.js` | New: `isRunSqlDisabled(liveDisabledByUser, liveAutoDisabled)` |
| `src/utils/runButton.test.js` | New: rule tests + check that the button binding uses it and not the error state |
| `src/components/SqlExercise.vue` | Button uses `isRunSqlDisabled`; `syntaxError` → `queryError`; label "Query error"; help text |
| `README.md` | Howto: Run SQL stays active after an error |
| `package.json` | Version bump |
| `changelog.md` | v1.1.1 section (Fixed, Changed) |
| `docs/app_state.md` | Version, features, business rules, tests |

### Versioning

1.1.0 → 1.1.1

### Content Record

- After a failed run the editor shows "Query error" (was "Invalid SQL syntax") and **Run SQL** stays active.
- Live SELECT queries are unchanged: their button stays disabled, since typing runs them.
- Caveat: with several statements, sql.js keeps the changes of the statements before the failing one;
  running again repeats them (as after a successful run).
- Tests: 321 tests, OK; build OK (Node 26.13.1). The new source test failed before the fix.
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
FIX: keep Run SQL active after a query error (v1.1.1)

- a failed run disabled Run SQL until the SQL was edited, so a parameter
  query could not be rerun with other values; the button now depends only
  on whether the query runs live and on the live updates switch
- the editor shows "Query error" instead of "Invalid SQL syntax", since
  runtime and parameter errors are not syntax errors

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Close the previous database, load sql.js once (v1.1.2)

### Context

First of four fixes from the code review discussion: every database switch called `initSqlJs`
again (wasm compiled again) and never closed the previous sql.js database, so its wasm memory
stayed in use until the page was reloaded.

### Analysis

- `initDatabase` in `src/utils/database.js` created a new sql.js module and a new `Database`
  on every call; the old `db` was dropped without `close()`.
- Old databases are only used inside the `CurrentDB` constructor; all other code asks
  `getDatabase()` each time, so closing is safe.
- Test: `vi.mock('sql.js')` wraps the real loader to count calls (the browser `locateFile`
  is dropped, Node finds the wasm itself); it failed before the fix (3 loads instead of 1).

### Justification

A cached promise is the smallest change; a failed load is not cached so the next selection
can retry. Closing in `initDatabase` keeps the lifetime in one place.

### Delta

| File | Change |
|---|---|
| `src/utils/database.js` | `loadSqlJs()` caches the sql.js module; `initDatabase` closes the previous database |
| `src/utils/database.test.js` | Tests for `initDatabase` (current DB, single load, previous DB closed) |
| `package.json` | Version bump |
| `changelog.md` | v1.1.2 section |
| `docs/app_state.md` | Version, configuration note, tests |

### Versioning

1.1.1 → 1.1.2

### Content Record

- Tests: 323 tests, OK; build OK (Node 26.13.1). The new test failed before the fix.
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
FIX: close the previous database and load sql.js once (v1.1.2)

- every database switch loaded and compiled sql.js again and left the
  previous database open, so memory grew until the page was reloaded
- sql.js is now loaded once; the previous database is closed

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Safe localStorage access (v1.1.2)

### Context

Second of four fixes from the code review discussion: `localStorage` was used without protection in
`SqlExercise.vue` (saved query) and `Logger.ts` (log levels). With blocked site storage the logger,
created when the app loads, threw and the app did not start.

### Analysis

- `layout.js` already guarded its storage access; the query and the logger did not.
- `Logger` also crashed on broken JSON and accepted any stored object (missing levels became `undefined`).
- The unused `LEVELS` constant in `Logger.ts` became `DEFAULT_LEVELS` (success on, others off).
- The Logger test stubs `window` / `localStorage` with a throwing storage; it failed before the fix.

### Justification

One small helper module (`browserStorage`, `readItem`, `writeItem`) instead of try/catch at every call
site; `layout.js` keeps taking the storage as a parameter (testable), fed by `browserStorage()`.

### Delta

| File | Change |
|---|---|
| `src/utils/storage.js` | New: `browserStorage`, `readItem`, `writeItem` (never throw) |
| `src/utils/storage.test.js` | New tests for the helpers |
| `src/classes/Logger.ts` | Header, safe read/write, broken/partial levels → defaults, `DEFAULT_LEVELS`, docs |
| `src/classes/Logger.test.ts` | New: blocked storage, read/save, broken/partial levels |
| `src/components/SqlExercise.vue` | Saved query via `readItem`/`writeItem`; local `browserStorage` copy removed |
| `changelog.md` | v1.1.2 Fixed entry |
| `docs/app_state.md` | Configuration (storage keys, default log levels corrected), tests |

### Versioning

No version change (v1.1.2, not yet released).

### Content Record

- Tests: 331 tests, OK; build OK (Node 26.13.1). The Logger tests failed before the fix.
- Corrected in `docs/app_state.md`: default log levels are "only successful queries", not "all off".
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
FIX: start the app even when localStorage is blocked (v1.1.2)

- the logger read localStorage without protection when the app loaded,
  so blocked site storage stopped the app from starting
- all storage access goes through utils/storage.js, which never throws;
  broken or partial stored log levels fall back to the defaults

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Coloured messages below the editor (v1.1.2)

### Context

Third of four fixes from the code review discussion: the message below the editor used Bootstrap
classes (`alert alert-danger`, `alert-warning`, `d-block`, `mt-2`) although Bootstrap is not installed,
so it had no colour; "row(s) affected" was set to red, and a query error set no class at all
(it kept the previous one).

### Analysis

- None of these classes exist in `style.css` or in PrimeVue.
- Every place that set `feedback` + `feedbackClass` now calls `showFeedback(text, kind)` with
  `kind` = `error` | `warning` | `success` | `''`.
- The test reads the sources (no component tests exist): no Bootstrap classes, a `.feedback--<kind>`
  rule for every kind used, affected rows → success, errors → error. It failed before the fix.

### Justification

Own small CSS classes instead of adding Bootstrap for four rules. One helper keeps text and colour
set together, so a message can no longer keep the colour of the previous one.

### Delta

| File | Change |
|---|---|
| `src/components/SqlExercise.vue` | `feedbackClass` → `feedbackKind` + `showFeedback()`; error → red, affected rows → green |
| `src/components/SqlEditor.vue` | Header comment; Bootstrap utility classes removed; red error label |
| `src/style.css` | `.feedback`, `.feedback--error`, `--warning`, `--success` |
| `src/components/feedbackStyles.test.js` | New source test |
| `changelog.md` | v1.1.2 Fixed entry |
| `docs/app_state.md` | Features, tests |

### Versioning

No version change (v1.1.2, not yet released).

### Content Record

- Tests: 334 tests, OK; build OK (Node 26.13.1). Colours not checked in a real browser.
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
FIX: colour the messages below the editor (v1.1.2)

- the messages used Bootstrap classes, but Bootstrap is not installed,
  so errors and warnings had no colour and query errors kept the
  colour of the previous message
- own styles: errors red, warnings orange, "row(s) affected" green

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Quote table names, load empty tables (v1.1.2)

### Context

Fourth of four fixes from the code review discussion: `CurrentDB` put table names into SQL as
`'<name>'`, so a table name containing a quote broke the table panels. While writing the test,
a second bug showed up: an empty table also broke `CurrentDB`.

### Analysis

- `PRAGMA table_info('…')`, `SELECT * FROM '…'` and `PRAGMA foreign_key_list('…')` used the raw name
  in single quotes → `near "Brien": syntax error` for `O'Brien`.
- sql.js returns no result set (`[]`) for a SELECT without rows, so `resultData[0].values` threw
  `Cannot read properties of undefined`. In the app, `CREATE TABLE …` with **Run SQL** created the
  table, but `loadInitialTables()` threw inside `runQuery`'s `try`: a JavaScript error was shown and
  the table panels were not refreshed.
- Tests (CurrentDB.test.ts): names with `'` and `"`, foreign key to such a table, empty table,
  `quoteIdentifier`; all failed before the fix.

### Justification

Standard SQL identifier quoting (`"…"`, inner `"` doubled) works for every name SQLite accepts; the
empty-table fix is one line in the same function, so it went into the same commit.

### Delta

| File | Change |
|---|---|
| `src/classes/CurrentDB.ts` | `quoteIdentifier()` (exported); used in the three queries; empty table → no rows |
| `src/classes/CurrentDB.test.ts` | Tests for quoted names, empty table, `quoteIdentifier` |
| `changelog.md` | v1.1.2 Fixed entries |
| `docs/app_state.md` | Data model (`CurrentDB`), tests |

### Versioning

No version change (v1.1.2, not yet released).

### Content Record

- Tests: 337 tests, OK; build OK (Node 26.13.1). The new tests failed before the fix.
- Extra bug found and fixed: empty tables broke `CurrentDB` (e.g. right after `CREATE TABLE`).
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
FIX: quote table names and load empty tables in CurrentDB (v1.1.2)

- table names were put into SQL as '<name>', so a quote in a name broke
  the table panels; names are now quoted as SQL identifiers
- an empty table (e.g. right after CREATE TABLE) threw a JavaScript error
  because sql.js returns no result set for it; it now loads with no rows

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## ESLint (v1.1.2)

### Context

From the code review discussion: add a linter, then clean up dead code. This entry covers the
linter and the fixes for what it reported; the remaining dead code follows in its own commit.

### Analysis

- Flat config with `@eslint/js`, `typescript-eslint` and `eslint-plugin-vue` recommended rules;
  template formatting rules of the Vue preset switched off (style, not correctness).
- `no-labels` added: it catches a URL pasted as a statement (`source-sanity.test.js` stays as well).
- `typescript-eslint` 8.74 needs TypeScript < 6.1 → `typescript@~6.0.3` (TS 7.0.2 is newer).
- ESLint 10 needs Node `^20.19 || ^22.13 || >=24` → `engines`, `app.sh check_node`, README updated.
- First run: 28 problems (20 errors, 8 warnings), all fixed:
  unused imports/variables (`getDatabase` in CurrentDB, `ref` in dbs.js, `TableDisplay` and
  `resetState` in SqlExercise, `levelKeys` + `computed` in SettingsDrawer, `hasObject` in Logger,
  six unused `const props =`), `prefer-const`, missing `:key` in two `v-for`, a useless `\[` escape
  in `escapeClassChar` (same characters matched), template spacing.

### Justification

ESLint is the standard for Vue projects and replaces hand-written source checks over time. Only
correctness rules, so the diff stays small; formatting (Prettier) would touch every file and was left out.

### Delta

| File | Change |
|---|---|
| `eslint.config.js` | New ESLint flat config |
| `package.json`, `package-lock.json` | `lint` script; devDependencies eslint, @eslint/js, eslint-plugin-vue, vue-eslint-parser, typescript-eslint, typescript, globals; `engines` |
| `.github/workflows/ci.yml` | Lint step |
| `app.sh` | Lint in `run_tests_and_build`; Node check for ESLint 10 |
| `README.md` | Linter, requirements |
| `src/classes/CurrentDB.ts`, `Logger.ts` | Unused import / variable removed, `const` |
| `src/components/*.vue` (8 files) | Unused `props` / imports / functions removed, `:key`, spacing |
| `src/utils/accessSql.js`, `dbs.js` | Useless escape (with comment), unused import |
| `changelog.md` | v1.1.2 Changed entry |
| `docs/app_state.md` | Configuration, tests |

### Versioning

No version change (v1.1.2, not yet released).

### Content Record

- Lint OK (no warnings); 337 tests, OK; build OK (Node 26.13.1) via `./app.sh devel test`.
- Prettier not added (would reformat every file); can be done separately if wanted.
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
CHORE: add ESLint and fix its findings (v1.1.2)

- ESLint with the recommended JS, TypeScript and Vue rules (no formatting
  rules); runs in CI and in ./app.sh devel test
- fixed the 28 findings: unused imports, variables and functions, missing
  v-for keys, let -> const, a useless regex escape
- development now needs Node ^20.19, ^22.13 or >=24 (ESLint 10)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Dead code cleanup (v1.1.2)

### Context

Second part of "linter and dead code cleanup" from the code review discussion: remove the dead
code ESLint cannot see (commented-out code, values written but never read, unused CSS).

### Analysis

- Commented-out code: old theme imports (`main.js`), Monaco webpack/loader lines (`SqlEditor.vue`),
  `console.log` lines and an old `currentTableAndColumnNames` block (`CurrentDB.ts`, plus the `keys`
  array that only fed a commented log), `defineModel` line (`TablesDisplay.vue`), a commented
  "more options" button with its SVG (`SqlExercise.vue`).
- `lastValidResult` in `SqlExercise.vue` was written but never read.
- CSS: every class in `style.css` checked against `src/`, `index.html` and the libraries
  (PrimeVue, vue3-select-component) and classes built at runtime (`feedback--*`,
  `is-resizing-*`, `resize-handle--*`); 15 unused classes, their rules removed (146 lines),
  shared selector lists kept for the used part (`.editor-btn__wrapper`, `.shrink-btn`).
  `.file-name` removed from `SqlEditor.vue`.
- Kept on purpose: the commented sample databases in `dbs.js` (content, not code), the empty
  `editor-header` div (it gives the editor its small top gap), the `PRAGMA foreign_keys` line,
  now a comment naming the open decision.
- `docs/app_state.md` corrected: the live site runs v1.1.0, not v1.0.10 (`./app.sh live status`).

### Justification

Only code with no effect was removed, so there is no visible change; content and open decisions stay.

### Delta

| File | Change |
|---|---|
| `src/main.js`, `src/components/SqlEditor.vue`, `TablesDisplay.vue`, `SqlExercise.vue` | Commented-out code removed; `lastValidResult` removed; `.file-name` CSS removed |
| `src/classes/CurrentDB.ts` | Commented logs and unused `keys` array removed |
| `src/utils/database.js` | `PRAGMA foreign_keys` comment → note on the open decision |
| `src/style.css` | Rules of 15 unused classes removed |
| `changelog.md` | v1.1.2 Removed entry |
| `docs/app_state.md` | Open decisions (foreign keys, dbs.js templates), live version corrected |

### Versioning

No version change (v1.1.2, not yet released).

### Content Record

- Lint OK; 337 tests, OK; build OK (Node 26.13.1). `npm audit`: 0 vulnerabilities.
- No visible change intended; not checked in a real browser.
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
REFACTOR: remove dead code and unused CSS (v1.1.2)

- removed commented-out code, a result kept but never read and the
  rules of 15 CSS classes used nowhere (no visible change)
- the foreign keys PRAGMA is now a note on the open decision; the
  commented sample databases in dbs.js are kept as content

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Lint in the CLAUDE.md rules

### Context

The user asked to add the linter (added in the previous session part) to the rules in `CLAUDE.md`.

### Analysis

`CLAUDE.md` mentioned only `npm test` and `npm run build` in the project overview (CI, commands),
the "Unit tests" section and the "Commits" section.

### Justification

Lint now runs in CI and `./app.sh devel test`; the local rules must match, or a commit could
pass locally and fail in CI.

### Delta

| File | Change |
|---|---|
| `CLAUDE.md` | CI and commands list `npm run lint`; lint must pass (no errors or warnings) before reporting done and before committing; lint result in the dev log; lint rules change only with the user's OK |

### Versioning

No version change (documentation only).

### Content Record

- Lint OK; 337 tests, OK; build OK (unchanged code).
- `changelog.md` and `docs/app_state.md` not changed (no app change).

### VCS

```
DOCS: require lint in the CLAUDE.md rules

- lint must pass, like tests and build, before work is reported done
  and before committing; the dev log records the lint result
- eslint.config.js changes only with the user's OK

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Type check, TypeScript step 1 (v1.1.2)

### Context

Step 1 of the TypeScript plan (option A, discussed earlier): add `tsconfig.json` and a type check
(vue-tsc) to the scripts and CI, and fix what it finds in the existing `.ts` files. Strict mode,
as recommended (the user did not choose otherwise).

### Analysis

- `tsconfig.json` extends `@vue/tsconfig/tsconfig.dom.json` (strict, bundler resolution);
  `allowJs` without `checkJs`, because `.ts` files import `.js` modules (converted in step 2);
  `types: ["vite/client"]`; `src/env.d.ts` declares `__APP_VERSION__`.
- Checked with a deliberate error that `.ts` files are really checked.
- First run: 1 error (value import of the type `LogLevel` in SettingsDrawer.vue). The classes used
  `any` for everything from sql.js, so almost nothing was checked; with `@types/sql.js`
  (`Database`, `SqlValue`) the check reported 18 errors in `CurrentDB.ts`: values not narrowed,
  `this.db` possibly null, `getForeignKeys` declared as an array but used as a map.
- Bugs found that way (tests first, failing before the fix):
  - `FOREIGN KEY (NumClient) REFERENCES Client` (sample DB "Cours p. 131 … Compte Banque") has
    `to` = NULL in `PRAGMA foreign_key_list` → tooltip "Client > null"; now the referenced table's
    primary key (composite keys joined with ", ").
  - A database without tables crashed `loadCurrentDatabase` (`resultTables[0]` undefined), e.g.
    after dropping the last table with Run SQL.
- Versions: vue-tsc 3.3.14, @vue/tsconfig 0.9.1, @types/sql.js 1.16.1, @types/node 26.6.11,
  TypeScript 6.0.3 (from the ESLint step).

### Justification

Typing the sql.js boundary is what makes the check useful; without it the TS classes are `any`.
`.js` files stay unchecked until step 2 converts them, so this step stays small.

### Delta

| File | Change |
|---|---|
| `tsconfig.json`, `src/env.d.ts` | New: type check config, global `__APP_VERSION__` |
| `package.json`, `package-lock.json` | `typecheck` script; devDependencies vue-tsc, @vue/tsconfig, @types/sql.js, @types/node |
| `src/classes/CurrentDB.ts` | sql.js types; `database()`, `primaryKeyOf()`, `text()`; FK map typed; no tables / FK without column handled |
| `src/classes/Table.ts`, `TableColumn.ts` | `SqlValue` instead of `any` |
| `src/components/SettingsDrawer.vue` | `import { type LogLevel }` |
| `src/classes/CurrentDB.test.ts` | Tests: FK without column (incl. composite and the sample DB), DB without tables |
| `.github/workflows/ci.yml`, `app.sh` | Type check step |
| `README.md`, `CLAUDE.md` | Type check documented; CLAUDE.md rules require it (no `any` / `@ts-ignore` / `!` shortcuts) |
| `changelog.md` | v1.1.2 Fixed (2) and Changed entries |
| `docs/app_state.md` | Features, data model, configuration, tests |

### Versioning

No version change (v1.1.2, not yet released).

### Content Record

- Lint OK; typecheck OK; 340 tests, OK; build OK (Node 26.13.1) via `./app.sh devel test`.
- Two bugs found by the type check and fixed (FK tooltip "Client > null", crash without tables).
- `.js` files are not type-checked yet (step 2: convert utils, step 3: components).
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
CHORE: add a strict type check (vue-tsc) and fix its findings (v1.1.2)

- tsconfig.json (strict) and npm run typecheck, also in CI and
  ./app.sh devel test; .js files are allowed but not checked yet
- CurrentDB typed with the sql.js types; this found two bugs: a foreign
  key without a target column showed "Client > null", and a database
  without tables broke the table panels

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## TypeScript step 2a: small utils (v1.1.2)

### Context

Step 2 of the TypeScript plan: convert the utils and their tests. Done in two commits; this one
covers the small modules, `accessSql.js` (1,034 lines) follows separately.

### Analysis

- Renamed with `git mv` (history kept): `debounce`, `formatCell`, `runButton`, `storage`, `layout`,
  `database`, `dbs` and the tests of `formatCell`, `layout`, `runButton`, `storage`, `database`.
- Imports without the `.js` extension; JSDoc types moved into TypeScript signatures
  (`@param` text kept, types removed).
- New types: `KeyValueStorage` (`getItem`/`setItem` of the Web Storage API, so test fakes fit
  without casts), `LayoutSizes` (interface), `SampleDatabase`, sql.js `Database` / `SqlJsStatic` /
  `SqlValue`; `debounce` is generic over the arguments.
- The three copies of the in-memory test storage (layout, storage, Logger tests) were merged into
  `src/utils/testStorage.ts`.
- `tsconfig.json` `types` gets `node` (tests read files with `node:fs`).
- `CLAUDE.md` said the MS Access conversion is in `database.js`; it is in `accessSql.js` (corrected).
- Type check: 0 errors after the conversion; no runtime change.

### Justification

Small modules first keep the diff reviewable and give `accessSql` typed imports (`Database`).

### Delta

| File | Change |
|---|---|
| `src/utils/{debounce,formatCell,runButton,storage,layout,database,dbs}.js` → `.ts` | Typed |
| `src/utils/{formatCell,layout,runButton,storage,database}.test.js` → `.test.ts` | Typed; shared storage fakes |
| `src/utils/testStorage.ts` | New: `memoryStorage`, `throwingStorage` |
| `src/classes/Logger.test.ts` | Uses `testStorage` |
| `tsconfig.json` | `node` types |
| `src/**` comments, `src/style.css` | File names `.js` → `.ts` |
| `CLAUDE.md` | File names; MS Access conversion is in `accessSql.js` |
| `changelog.md` | v1.1.2 Changed entry |
| `docs/app_state.md` | File links, what is not type-checked yet |

### Versioning

No version change (v1.1.2, not yet released).

### Content Record

- Lint OK; typecheck OK; 340 tests, OK; build OK (Node 26.13.1).
- Not type-checked yet: `accessSql.js`, `main.js`, `.js` tests outside `src/utils`, components without `lang="ts"`.
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
REFACTOR: convert the small utils and their tests to TypeScript (v1.1.2)

- debounce, formatCell, runButton, storage, layout, database and dbs
  are TypeScript now, with their tests; no change in behaviour
- shared test storage fakes in utils/testStorage.ts
- CLAUDE.md: the MS Access conversion is in accessSql.js, not database.js

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Fix-up: component imports of the TS utils (v1.1.2)

### Context

Commit 421aae8 (TypeScript step 2a) left three components unstaged whose imports had been changed
from `../utils/layout.js` / `../utils/formatCell.js` to the extensionless form. On its own, that
commit imports files that no longer exist (build fails at 421aae8); the working tree was correct,
so lint, typecheck, tests and build had passed before committing.

### Analysis

Staging was done by directory for `src/utils` plus a list of other files; the three components were
missing from the list. CLAUDE.md forbids amending, so this is a follow-up commit.

### Delta

| File | Change |
|---|---|
| `src/components/ResizeHandle.vue` | `import { KEY_STEP } from '../utils/layout'` |
| `src/components/ResultDisplay.vue`, `TableDisplay.vue` | `import { formatCell } from '../utils/formatCell'` |

### Versioning

No version change (v1.1.2, not yet released).

### Content Record

- Lint OK; typecheck OK; 340 tests, OK; build OK (same tree as checked before 421aae8).
- Lesson: check `git status` for unstaged changes before committing.

### VCS

```
FIX: commit the component imports missing from 421aae8 (v1.1.2)

- ResizeHandle, ResultDisplay and TableDisplay still imported the old
  .js util files in that commit, so it did not build on its own

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## TypeScript step 2b: accessSql (v1.1.2)

### Context

Second part of TypeScript step 2: convert `src/utils/accessSql.js` (MS Access → SQLite translation,
1,034 lines) and its test (747 lines) to TypeScript.

### Analysis

- Renamed with `git mv`; first type check: 146 errors (122 in the module, 24 in the test), almost
  all untyped parameters.
- JSDoc `@typedef`s became interfaces: `Token`, `LexToken`; new types `LiveBlockReason`,
  `DateValue`, `Span` (ArithmeticRewriter results). sql.js `Database` / `SqlValue` for
  `registerAccessFunctions`, `accessLike` and the SQL functions.
- `parseAccessDate`: the local `fail()` is typed `never` and called with `return` where the
  compiler must know the code stops (no behaviour change: it always threw).
- `matchAll` indexes (`index ?? 0`, always set for matchAll) and `Map.get` without `!`.
- JSDoc `{type}` annotations removed from `@param` / `@returns` (descriptions kept).
- Test: `sampleSql()` helper instead of `dbs.find(…).value`; the sql.js module kept in a variable
  instead of `new db.constructor()`; a cancelled `askParameters` throws in the test.
- No logic change; the 340 tests are the same and pass.

### Justification

Types on the token and scanner structures document the rewrite better than JSDoc and are now
checked; the existing end-to-end tests on SQLite guard the behaviour.

### Delta

| File | Change |
|---|---|
| `src/utils/accessSql.js` → `.ts` | Typed (interfaces, signatures, `never` for `fail`) |
| `src/utils/accessSql.test.js` → `.test.ts` | Typed; `sampleSql()` helper |
| `src/utils/database.ts`, `database.test.ts` | Import / comments |
| `CLAUDE.md` | File name `accessSql.ts` |
| `changelog.md` | v1.1.2 Changed entry extended |
| `docs/app_state.md` | File links, what is not type-checked yet |

### Versioning

No version change (v1.1.2, not yet released).

### Content Record

- Lint OK; typecheck OK; 340 tests, OK; build OK (Node 26.13.1).
- All of `src/utils` and `src/classes` is TypeScript now. Not type-checked yet: `main.js`,
  `version.test.js`, `source-sanity.test.js`, `components/feedbackStyles.test.js` and the
  components without `lang="ts"` (step 3).
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
REFACTOR: convert accessSql and its tests to TypeScript (v1.1.2)

- the MS Access -> SQLite translation is TypeScript now: interfaces for
  the tokens and scanner results, sql.js types for the SQL functions
- no change in behaviour; the existing tests are typed as well

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## TypeScript step 3a: entry point, small components, remaining tests (v1.1.2)

### Context

Step 3 of the TypeScript plan: the components. Done in three commits: (a) entry point, the small
components and the remaining `.js` tests; (b) splitting and converting `SqlExercise.vue`;
(c) merging the two table components.

### Analysis

- `<script setup lang="ts">` with type-based `defineProps<…>()` / `defineEmits<…>()` in TableInfo,
  TablesInfo, TableDisplay, TablesDisplay, ResultDisplay, ResizeHandle, SqlEditor, App;
  LiveIndicator (already TS) switched to the same style. Props typed with the real types
  (`Table`, `TableColumn`, sql.js `QueryExecResult`), DOM events (`PointerEvent`, `KeyboardEvent`),
  Monaco `IStandaloneCodeEditor`.
- `main.js` → `main.ts` (`index.html` updated); `version`, `source-sanity`, `feedbackStyles`
  tests → `.ts`.
- Type check findings: the FK tooltips used `col.isForeignKey() ? col.fk.…`, which TypeScript cannot
  narrow → `col.fk ? …` (same result). Monaco `autoClosingBrackets: true` is not a valid value
  (Monaco fell back to its default `'languageDefined'`) → set to `'languageDefined'` explicitly
  (no change in behaviour).
- A browser smoke test (Playwright in the scratchpad) was not possible: installing Playwright was
  denied by the permission system in this session.

### Justification

Type-based props are checked in the templates (vue-tsc), runtime `type: Array` props were not.

### Delta

| File | Change |
|---|---|
| `src/components/{TableInfo,TablesInfo,TableDisplay,TablesDisplay,ResultDisplay,ResizeHandle,SqlEditor,LiveIndicator}.vue`, `src/App.vue` | `lang="ts"`, typed props/emits, header comments |
| `src/main.js` → `src/main.ts`, `index.html` | Entry point in TS, header comment |
| `src/{version,source-sanity}.test.js`, `src/components/feedbackStyles.test.js` → `.ts` | Typed |
| `CLAUDE.md`, `README.md`, `eslint.config.js` | File names |
| `changelog.md` | v1.1.2 Changed entry extended |
| `docs/app_state.md` | What is not type-checked yet |

### Versioning

No version change (v1.1.2, not yet released).

### Content Record

- Lint OK; typecheck OK; 340 tests, OK; build OK (Node 26.13.1).
- Not checked in a real browser (Playwright install denied); worth a manual look: editor, FK tooltips,
  resize handles.
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
REFACTOR: convert the entry point, small components and tests to TypeScript (v1.1.2)

- main.ts, App and all components except SqlExercise use lang="ts" with
  typed props and emits; the remaining tests are TypeScript
- the type check found a non-narrowing FK tooltip check and an invalid
  Monaco option value (true); both fixed without a change in behaviour

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

## TypeScript step 3b: split and convert SqlExercise.vue (v1.1.2)

### Context

Second part of step 3: `SqlExercise.vue` (about 800 lines: header, help, query logic, drag code)
was the last component without TypeScript. As planned in the code review discussion, it was split
while converting, so it is converted only once and its logic becomes testable.

### Analysis

- `src/components/HelpDrawer.vue`: the help text and version (moved unchanged), `defineModel('visible')`.
- `src/composables/useQueryRunner.ts`: all query state and logic (`runQuery`, live updates,
  status messages as `MESSAGES` constants instead of three copies of the same text, parameters,
  affected rows, table reload, database selection, live toggle). The editor text, the database,
  `openDatabase` and the parameter question are passed in, so it runs in Node tests.
- `src/composables/useResizableLayout.ts`: the drag code, moved; element refs typed, a drag does
  nothing if an element is missing (was a crash on `null`).
- `SqlExercise.vue`: template and wiring only, `lang="ts"`; template names follow the composable
  (`liveAutoDisabled`, `liveDisabledByUser`, `toggleLiveUpdates`, `selectDatabase`).
- Type check finding: `SampleDatabase` was an interface, which cannot be assigned to the select box's
  `Option<string>` (index signature) → type alias.
- `feedbackStyles.test.ts` now reads the composable (where the messages are set); patterns loosened
  for a template literal and `error instanceof Error`.
- New `useQueryRunner.test.ts` (12 tests, fake timers for the debounce, logger mocked).
- No browser check (Playwright install was denied earlier in this session).

### Justification

The query logic was the central untested part of the app; as a composable with injected
dependencies it is tested against a real sql.js database without a browser.

### Delta

| File | Change |
|---|---|
| `src/components/SqlExercise.vue` | `lang="ts"`; logic moved out; help block replaced by `<HelpDrawer>` |
| `src/components/HelpDrawer.vue` | New |
| `src/composables/useQueryRunner.ts`, `useQueryRunner.test.ts` | New |
| `src/composables/useResizableLayout.ts` | New |
| `src/utils/dbs.ts` | `SampleDatabase` as type alias |
| `src/components/feedbackStyles.test.ts` | Reads the composable |
| `CLAUDE.md` | Source is TypeScript; help drawer in `HelpDrawer.vue` |
| `changelog.md` | v1.1.2 Changed entry |
| `docs/app_state.md` | User interface, configuration, tests |

### Versioning

No version change (v1.1.2, not yet released).

### Content Record

- Lint OK; typecheck OK (all sources); 352 tests, OK; build OK (Node 26.13.1).
- Not checked in a real browser: worth a manual check of select database, live query, Run SQL,
  parameter prompt, help and settings drawers, resize handles.
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
REFACTOR: split SqlExercise into composables and convert it to TypeScript (v1.1.2)

- query logic in composables/useQueryRunner.ts (now tested on a real
  sql.js database), drag code in useResizableLayout.ts, help text in
  HelpDrawer.vue; SqlExercise.vue keeps the template and the wiring
- all sources are type-checked now; no change in behaviour

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## TypeScript step 3c: one table component (v1.1.2)

### Context

Last part of step 3 (from the code review discussion): `ResultDisplay.vue` and `TableDisplay.vue`
rendered almost the same table (NULL greyed out, `formatCell`), once with plain column names and
once with key columns.

### Analysis

- New `DataTable.vue`: props `columns: (string | TableColumn)[]` and `rows: SqlValue[][]`; a text
  column is shown as is, a `TableColumn` with the key classes and the FK tooltip.
- `ResultDisplay.vue` renders one `DataTable` per result set; `TablesDisplay.vue` one per table;
  `TableDisplay.vue` removed. The two wrapper `div`s of `TableDisplay` were dropped: no CSS
  depends on them (`style.css` only targets `.table-data` and `.output-table__table`).

### Justification

One place for the cell display rules (NULL, decimals), so they cannot drift apart again.

### Delta

| File | Change |
|---|---|
| `src/components/DataTable.vue` | New shared table |
| `src/components/ResultDisplay.vue` | Uses `DataTable` |
| `src/components/TablesDisplay.vue` | Uses `DataTable` |
| `src/components/TableDisplay.vue` | Removed |
| `docs/app_state.md` | User interface |

### Versioning

No version change (v1.1.2, not yet released).

### Content Record

- Lint OK; typecheck OK; 352 tests, OK; build OK (Node 26.13.1).
- No component rendering test and no browser check (Playwright install denied): result table and
  table panels (key styles, FK tooltip, NULL) are worth a manual look.
- `changelog.md` not changed (covered by the existing "Development" entry); `docs/app_state.md` updated.

### VCS

```
REFACTOR: one DataTable component for results and table records (v1.1.2)

- ResultDisplay and TablesDisplay both render DataTable; TableDisplay
  removed, so the NULL and decimal display rules live in one place

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## ESLint: no-explicit-any (v1.1.2)

### Context

All sources are TypeScript now; the user agreed to switch on `@typescript-eslint/no-explicit-any`
(off since the ESLint setup, with an outdated comment "no @types/sql.js yet").

### Analysis

- Rule set to `error`, comment updated.
- 4 findings, all in `Logger.ts`: `debug/info/success/error(...args: any[])` → `unknown[]` (they
  only pass the values on to `log()`, which already took `unknown[]`).
- Doc comments added to the undocumented Logger methods touched (`log`, `setLevel`, `getLevels`,
  the four level methods).

### Justification

`unknown` keeps the logger accepting any value while forcing a check before use.

### Delta

| File | Change |
|---|---|
| `eslint.config.js` | `no-explicit-any: error` |
| `src/classes/Logger.ts` | `any[]` → `unknown[]`; doc comments |
| `README.md`, `docs/app_state.md` | No `any` allowed |

### Versioning

No version change (v1.1.2, not yet released).

### Content Record

- Lint OK; typecheck OK; 352 tests, OK; build OK (Node 26.13.1). No `any` left in `src/`.
- `changelog.md` not changed (development only); `docs/app_state.md` updated.

### VCS

```
CHORE: forbid any in TypeScript (ESLint no-explicit-any) (v1.1.2)

- the rule was off while the code was untyped; all code is typed now
- the Logger methods take unknown[] instead of any[]

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Parameter dialog (v1.2.0)

### Context

The user asked for a dialog for MS Access parameter queries instead of one `prompt()` per value.
A clickable mockup was made first (Claude Design canvas, not part of the project). Decisions:
no per-field hint line; remember the last answers only for the same query; not across page
reloads. Discussion: a bottom sheet on a phone is covered by the on-screen keyboard (iOS Safari
does not shrink the layout; Chrome Android since v108 neither by default, and its
`interactive-widget` setting is ignored by Safari) → option A: dialog at the top of the screen
below the PC layout, plus `enterkeyhint` "next" / "go".

### Analysis

- `accessSql.ts`: the synchronous `askParameters(names, ask)` (one prompt per name) was replaced
  by pure `formatParameters(names, inputs)` and `parameterErrors(names, inputs)` (invalid dates
  per field), plus the type `ParameterInputs`.
- `useQueryRunner`: option `askParameters(names, previous) → Promise<inputs | null>`;
  `runQuery` is async (a live update never awaits, so it still runs at once). The last answers
  are kept in memory with the query text as key (comments stripped, spacing collapsed) and
  passed as `previous` only for the same query.
- `ParameterDialog.vue`: PrimeVue `Dialog`, `open(names, previous)` via `defineExpose`, resolves
  once (Run query → answers; Cancel / Esc / close / a new open → null). Errors from
  `parameterErrors` under each field (`aria-invalid`, `aria-describedby`), focus on the first
  invalid field. Fields found by id (refs in a `v-for` do not keep the list order); text is
  selected on focus so a remembered value is replaced by typing. Position `top` when
  `(max-width: 1119px)` (the tablet/mobile layout), else centred. Input font 16 px so iOS Safari
  does not zoom in.
- Styles in `style.css` (the dialog is rendered at the end of `<body>`, outside the scoped styles).
- Not tried in a real browser (Playwright install was denied earlier in this session).

### Justification

One dialog shows all parameters together and lets a student fix a value without starting over;
validating in the dialog keeps the error next to the field. Top position + Enter key hints avoid
the keyboard problem without fragile `visualViewport` code.

### Delta

| File | Change |
|---|---|
| `src/components/ParameterDialog.vue` | New dialog |
| `src/components/SqlExercise.vue` | Uses the dialog instead of `prompt()` |
| `src/composables/useQueryRunner.ts`, `.test.ts` | Async parameter dialog, remembered answers per query; tests |
| `src/utils/accessSql.ts`, `.test.ts` | `formatParameters`, `parameterErrors`, `ParameterInputs`; `askParameters` removed |
| `src/style.css` | Dialog styles |
| `src/components/HelpDrawer.vue`, `README.md` | Help text for the dialog |
| `package.json` | Version bump |
| `changelog.md` | v1.2.0 section |
| `docs/app_state.md` | Version, features, UI, business rules, tests, open items |

### Versioning

1.1.2 → 1.2.0 (new feature; 1.1.2 was never released, its section stays).

### Content Record

- Lint OK; typecheck OK; 356 tests, OK; build OK (Node 26.13.1) via `./app.sh devel test`.
- Not checked in a browser: open the dialog on PC and on a phone (keyboard, Enter / "go", Esc,
  invalid date, remembered values after a second Run SQL).
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
ADD: parameter dialog for MS Access parameter queries (v1.2.0)

- Run SQL asks for all parameters in one dialog instead of one prompt
  per value; invalid dates are shown under their field
- the last values are filled in again for the same query (memory only)
- on tablets and phones the dialog opens at the top of the screen, and
  the keyboard's Enter key moves to the next field / runs the query

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Note for column names used as parameter values (v1.2.0)

### Context

The user reported that `SELECT * from LIvre where prix > [prix]` is not recognised as a parameter
query. Reproduced on "Exercice 1 - Gestion de livres": `Livre` has a column `Prix`, so `[prix]`
is the column (case-insensitive), no parameter is found, the query runs live as `Prix > Prix` and
returns 0 rows without an error. This matches MS Access (a bracketed name that is a field of the
query's tables is the field). Discussed: a note for every bracketed column would fire on normal
Access-style queries (`SELECT [Titre]`, `[Date de naissance]`, designer output `[Livre].[Prix]`);
the user chose the rule "unqualified, right side of a comparison".

### Analysis

- `columnNamesUsedAsValues(sql, knownNames)` in `accessSql.ts`: closed `[name]` tokens that are a
  known table/column, not qualified, and preceded (on the masked code, comments stripped) by
  `= <> != < > <= >=`, `LIKE`, `BETWEEN`, the `AND` of a `BETWEEN` (no other AND in between) or an
  `IN (` list without `SELECT`. Names once each (case-insensitive), as written.
- `CurrentDB.describeName(name)`: kind (table/column) and the name as defined, for the message.
- `useQueryRunner`: `nameWarning` is rebuilt on every run (live and Run SQL, also when live updates
  are blocked or switched off); message "Note: [prix] is the column Prix, not a parameter. If you
  want to enter a value, use a name that is not a table or column name, e.g. [Enter prix]."
  plus "(also: [a], [b])".
- Shown as a blue `.name-warning` line under the status message (does not block).
- Tests: 18 detection cases (9 warn, 10 no warning incl. qualified names, text, comments, IN subquery,
  AND after BETWEEN), `describeName`, composable message; all failed before the change.

### Justification

Keeps the MS Access rule (teaches the real behaviour) and explains the silent 0-row result where it
happens; the narrow rule avoids notes on correct Access-style queries.

### Delta

| File | Change |
|---|---|
| `src/utils/accessSql.ts`, `.test.ts` | `columnNamesUsedAsValues`; tests |
| `src/classes/CurrentDB.ts`, `.test.ts` | `describeName`; tests |
| `src/composables/useQueryRunner.ts`, `.test.ts` | `nameWarning`; test |
| `src/components/SqlExercise.vue`, `src/style.css` | Blue note above the editor |
| `src/components/HelpDrawer.vue`, `README.md` | Help line |
| `changelog.md` | v1.2.0 Added entry |
| `docs/app_state.md` | UI, business rules, tests |

### Versioning

No version change (v1.2.0, not yet released).

### Content Record

- Lint OK; typecheck OK; 378 tests, OK; build OK (Node 26.13.1) via `./app.sh devel test`.
- Known limit: a comparison of two columns written `a < [b]` also gets the note (wording allows for it).
- Not checked in a browser.
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
ADD: note when a column name in brackets is used as a value (v1.2.0)

- "Prix > [prix]" compares the column with itself (as in MS Access) and
  silently returns no rows; a blue note above the editor now explains
  that [prix] is the column, not a parameter
- only for unqualified names right after a comparison, so Access-style
  names like SELECT [Titre] or [Client].[NumClient] get no note

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

## Fix: parameter dialog loses the focus (v1.2.0)

### Context

The user reported that when the parameter dialog opens, the cursor is in the first field for a
short moment, then the focus is lost.

### Analysis

PrimeVue 4.5.5 `Dialog` (node_modules/primevue/dialog/index.mjs): `show` is emitted in `onEnter`,
when the open animation starts; `onAfterEnter` (animation end) calls its `focus()`, which looks for
`[autofocus]` in the content and, finding none, focuses its close button (×). The dialog focused the
first field on `@show`, so the focus jumped to × when the animation ended.

Fix: `:autofocus="i === 0"` on the fields (PrimeVue then focuses the first field itself at the end
of the animation), `@show` handler removed, text selection moved to the fields' `focus` event
(`selectText`), so it also works for the PrimeVue focus and for Enter → next field.

Test: a source check (no component mounting in the tests) that the first field has `autofocus`,
that nothing focuses on `@show`, and that `@focus` selects the text; it failed before the fix.

### Justification

Using PrimeVue's own autofocus hook avoids a race with its animation (a timeout would depend on the
animation duration).

### Delta

| File | Change |
|---|---|
| `src/components/ParameterDialog.vue` | `autofocus` on the first field, `selectText` on focus, no `@show` |
| `src/components/parameterDialogFocus.test.ts` | New source test |
| `docs/app_state.md` | Parameter dialog line, tests |

### Versioning

No version change (v1.2.0, not yet released; the dialog never shipped, so no changelog entry).

### Content Record

- Lint OK; typecheck OK; 381 tests, OK; build OK (Node 26.13.1) via `./app.sh devel test`.
- Not checked in a browser.
- `changelog.md` not changed (bug in an unreleased feature); `docs/app_state.md` updated.

### VCS

```
FIX: keep the cursor in the first field of the parameter dialog (v1.2.0)

- the field was focused when the open animation started; at its end
  PrimeVue's Dialog moved the focus to its close button
- the first field is now marked autofocus, which PrimeVue focuses itself

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Vitest 5 (v1.2.0)

### Context

The user asked which packages need updates (`npm outdated`: all at "Wanted", six major updates
open; `npm audit`: 0 vulnerabilities) and chose to start with Vitest 5, the only update fully
checked by the tests.

### Analysis

- `npm install -D vitest@^5.1.2`: 381 tests pass unchanged; no deprecation warnings; lint, type
  check and build OK (the tests' Vitest types still fit).
- Vitest 5 engines: Node `^22.12 || ^24 || >=26` (drops Node 20 and 25). Combined with Vite 8
  (`^20.19 || >=22.12`) and ESLint 10 (`^20.19 || ^22.13 || >=24`): `^22.13 || ^24 || >=26`.
  Updated `engines`, `app.sh check_node` (now also rejects 20 and 25), README, app_state.
  Node 20 reached end of life in April 2026; CI and the local setup use Node 26.

### Justification

Dev-only update, verified completely by the test run; the Node range follows the tools' own requirements.

### Delta

| File | Change |
|---|---|
| `package.json`, `package-lock.json` | vitest ^5.1.2; `engines` |
| `app.sh` | Node check: ^22.13, ^24 or >=26 |
| `README.md` | Requirements |
| `changelog.md` | v1.2.0 Changed entry |
| `docs/app_state.md` | Requirements, tests (Vitest 5.1.2) |

### Versioning

No version change (v1.2.0, not yet released).

### Content Record

- Lint OK; typecheck OK; 381 tests, OK (Vitest 5.1.2); build OK (Node 26.13.1).
- Remaining major updates: monaco-editor 0.58, primevue 5 + @primeuix/themes 3, vue3-select-component 1.0
  (each needs a browser check); typescript 7 blocked by typescript-eslint (< 6.1).
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
CHORE: update Vitest to 5.1.2 (v1.2.0)

- all tests pass unchanged
- Vitest 5 needs Node ^22.12, ^24 or >=26: the project now requires
  Node ^22.13, ^24 or >=26 (Node 20 is end of life)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Monaco editor 0.58 (v1.2.0)

### Context

Next step of the package updates: monaco-editor 0.47.0 → 0.58.0. The user chose option A
(update, accepting a larger download) after the size comparison.

### Analysis

- Changelog 0.48–0.58: 0.53 deprecates the AMD build; 0.55 moves `languages.css/json/…` namespaces;
  0.56 reorganizes the ESM entry points (`exports` map `./*` → `./esm/vs/*.js`). The app's API use
  (`editor.create`, `getValue`/`setValue`, `onDidChangeModelContent`, `dispose`) is unchanged.
- Build failed: `vite-plugin-monaco-editor-esm` 2.0.3 (its newest) resolves
  `monaco-editor/esm/vs/editor/editor.worker`, which the new `exports` map no longer allows.
- Fix: plugin and `esbuild` (only needed by the plugin) removed; `src/utils/monacoWorker.ts` sets
  `MonacoEnvironment.getWorker` with Vite's `?worker` import of `monaco-editor/editor/editor.worker`
  (0.58 still honours `getWorker`, see `StandaloneWebWorkerService`). The editor worker is returned for
  every label (only SQL is used; returning nothing for other labels would need a type cast).
- `SqlEditor.vue` imports `monaco-editor/editor`, `features/register.all` and
  `languages/definitions/sql/register` instead of the full `monaco-editor` (which also emitted the
  CSS/HTML/JSON/TS workers: `dist` 15 MB → 5.8 MB).
- Sizes: main JS 3,695 kB (943 kB gzip) with 0.47 → 4,582 kB (1,169 kB gzip) with 0.58; editor
  worker 110 → 99 kB gzip. Measured by building both versions; during that comparison a stash pop
  was refused because `npm install` had rewritten `package-lock.json`; the one stray line (the old
  Node range of the committed lockfile) was reset and the stash restored, nothing lost.
- The committed `package-lock.json` still had the old `engines` range from the Vitest commit; this
  commit's lockfile has the current one.

### Justification

The plugin is not maintained for Monaco ≥ 0.56, so staying on it would freeze Monaco at 0.47; Vite's
own worker bundling is the documented approach. Loading only SQL limits the size growth.

### Delta

| File | Change |
|---|---|
| `package.json`, `package-lock.json` | monaco-editor ^0.58.0; vite-plugin-monaco-editor-esm and esbuild removed |
| `vite.config.js` | Plugin removed |
| `src/utils/monacoWorker.ts` | New: `MonacoEnvironment.getWorker` with the editor worker |
| `src/components/SqlEditor.vue` | Slim Monaco imports (editor, features, SQL) + worker setup |
| `changelog.md` | v1.2.0 Changed entry |
| `docs/app_state.md` | Configuration, known issues (bundle size), open browser checks |

### Versioning

No version change (v1.2.0, not yet released).

### Content Record

- Lint OK; typecheck OK; 381 tests, OK; build OK (Node 26.13.1) via `./app.sh devel test`.
- Download grows by about 226 kB gzipped; possible follow-up: load the editor lazily.
- Not checked in a browser: typing, SQL highlighting, the error label, no worker error in the console.
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
CHORE: update the Monaco editor to 0.58 (v1.2.0)

- Monaco 0.56 changed its module paths, which broke the unmaintained
  vite-plugin-monaco-editor-esm; the plugin and esbuild are removed and
  Vite bundles the editor worker itself (utils/monacoWorker.ts)
- only the editor, its features and the SQL language are loaded
- main bundle 943 -> 1,169 kB gzipped; dist 15 -> 5.8 MB

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Version fix: Vitest 5 and Monaco 0.58 are v1.2.1

### Context

After committing the Monaco update, a check showed that v1.2.0 had already been tagged and deployed
by the user at 4ab049b (`gh-pages`: "Deploy build v1.2.0"). The two later commits (643bf6e Vitest 5,
0b7a48d Monaco 0.58) were labelled v1.2.0 and added their changelog lines to the released v1.2.0
section, against the CLAUDE.md rule not to rewrite released versions.

### Analysis

- Should have run `./app.sh live status` (or checked the tags) before continuing under v1.2.0.
- Fix: version 1.2.1 (patch: dependency updates), the two changelog lines moved from v1.2.0 to a new
  v1.2.1 section; `git diff v1.2.0 -- changelog.md` shows the released section unchanged again.
  The subjects of 643bf6e and 0b7a48d keep "(v1.2.0)" (no amending allowed).

### Delta

| File | Change |
|---|---|
| `package.json`, `package-lock.json` | 1.2.0 → 1.2.1 |
| `changelog.md` | v1.2.1 section; v1.2.0 section back to its released text |
| `docs/app_state.md` | Version, live site line |

### Versioning

1.2.0 → 1.2.1

### Content Record

- Lint OK; typecheck OK; 381 tests, OK; build OK (Node 26.13.1).
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
CHORE: Vitest 5 and Monaco 0.58 belong to v1.2.1 (v1.2.1)

- v1.2.0 was already released at 4ab049b; the two dependency updates
  after it had added their entries to the released v1.2.0 section
- version 1.2.1, entries moved to their own changelog section

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Browser check of Monaco 0.58

### Context

The user asked when the "Could not create web worker" message would appear. Answer: never if the
worker setup works; Monaco 0.58 logs it (`console.warn`, base/common/worker/webWorker.js) together
with "Failed to load worker script for label: editorWorkerService …" when the worker cannot be
started (404 for the worker file, `file://`, blocked workers), and then runs the worker code in the
page, so the editor still works but may freeze. Check: console in `./app.sh devel start` and
`./app.sh devel preview`, Network tab `editor.worker-….js` with status 200.
The user checked and reported "all ok".

### Delta

| File | Change |
|---|---|
| `docs/app_state.md` | Monaco 0.58 recorded as checked in the browser; remaining open checks listed |

### Versioning

No version change (v1.2.1, not yet released; documentation only).

### Content Record

- No code change; lint, tests and build not affected (last run: lint OK; typecheck OK; 381 tests, OK; build OK).
- `docs/app_state.md` updated; `changelog.md` not changed.

### VCS

```
DOCS: record the browser check of Monaco 0.58 (v1.2.1)

- the user confirmed in dev and production builds that the editor
  worker loads without warnings

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Browser check of v1.1.2 / v1.2.0 features

### Context

The user confirmed that the remaining items listed as not checked in a browser all work: the
parameter dialog (incl. keyboard on a phone), the name note, the v1.1.2 component refactoring
(DataTable, HelpDrawer, composables).

### Delta

| File | Change |
|---|---|
| `docs/app_state.md` | Open browser checks replaced by the confirmed list |

### Versioning

No version change (v1.2.1, not yet released; documentation only).

### Content Record

- No code change (last run: lint OK; typecheck OK; 381 tests, OK; build OK).
- The older note "The new Access conversions were not yet tried in a real browser" (v1.1.0) stays:
  it was not part of this check.
- `docs/app_state.md` updated; `changelog.md` not changed.

### VCS

```
DOCS: record the browser check of the v1.1.2 and v1.2.0 features (v1.2.1)

- the user confirmed the parameter dialog, the name note and the
  refactored components work in the browser

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## PrimeVue stays on 4.5 (licence), licence test (v1.2.1)

### Context

Next package update: primevue 4.5.5 → 5.0.6 with @primeuix/themes 2.0.3 → 3.1.1. No migration guide
exists (primevue.org/guides/migration/v5 redirects to primevue.dev and returns 404; the GitHub
changelog and releases end at 4.5.5; v5 is developed in `primevue-nextchapter`).

### Analysis

- `npm view`: primevue 5 depends on `@primeui/license-manager`; licence fields: primevue 4.5.5 MIT,
  5.0.6 "SEE LICENSE IN LICENSE.md"; the same for `@primeuix/themes` 3, `@primeuix/styles` 3,
  `@primevue/core` 5.
- `LICENSE.md` of primevue@5.0.6 and @primeui/license-manager@1.1.0 (downloaded with `npm pack` to the
  scratchpad, not installed): commercial "PrimeUI License"; free Community License for individuals,
  students, non-profits, non-commercial open source and small organisations, with annual renewal;
  "A valid license key is required … A missing, invalid, or expired key may cause the software to
  display a license notice"; compiled package, no reverse engineering. Full terms (primeui.dev) not read.
- Options presented: A stay on 4.5.5 (pin), B v5 with a Community key, C replace PrimeVue later.
  The user chose A and put C on the list.
- Pins: `primevue ~4.5.5`, `@primeuix/themes ~2.0.3` (the caret already excluded v5; the tilde also
  excludes a later 4.x / 2.x). New `src/licenses.test.ts`: every direct dependency must have an
  open-source licence (MIT, Apache-2.0, BSD, ISC, 0BSD) and the two pins must stay; the pin test failed
  before the change.

### Justification

The app is public and free for students; a licence key in a public bundle, yearly renewal and a
possible licence notice are not worth it for 6 simple components. A test keeps the decision from
being undone by an unchecked update.

### Delta

| File | Change |
|---|---|
| `package.json`, `package-lock.json` | `primevue ~4.5.5`, `@primeuix/themes ~2.0.3` |
| `src/licenses.test.ts` | New: open-source licences, PrimeVue pins |
| `README.md` | Licences note |
| `changelog.md` | v1.2.1 Changed entry |
| `docs/app_state.md` | Decision, planned option C, remaining updates, tests |

### Versioning

No version change (v1.2.1, not yet released).

### Content Record

- Lint OK; typecheck OK; 402 tests, OK; build OK (Node 26.13.1) via `./app.sh devel test`.
- Planned (C): replace Dialog, Drawer, Tabs, ToggleSwitch, Divider, Tooltip and the Aura theme, one at a
  time (native `<dialog>` / own components / Reka UI, MIT).
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
CHORE: keep PrimeVue on 4.5 (MIT) and check dependency licences (v1.2.1)

- PrimeVue 5 and @primeuix/themes 3 use a commercial licence with a
  licence key; pin primevue ~4.5.5 and @primeuix/themes ~2.0.3
- new licenses.test.ts: every direct dependency must be open source
  and the pins must stay
- replacing PrimeVue is noted as planned work in app_state.md

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## vue3-select-component 1.0 (v1.2.1)

### Context

Last package update on the list: vue3-select-component 0.9.1 → 1.0.1 (MIT, rebuilt on Reka UI).

### Analysis

- 0.9.1 → 1.0.1 passes 0.10–0.16 and a rebuild; read from the package (`npm pack` to the scratchpad):
  no default export (named `Select`), separate stylesheet (`styles.css`), option type renamed,
  `inputId` prop removed; `id` and `aria-*` attributes are forwarded to the input; `v-model`,
  `options`, `placeholder` and the `optionSelected` event stay.
- Its `styles.css` starts with `*,:before,:after{box-sizing:border-box}`: a global rule (0.9 applied
  it only inside the component). The app never set box-sizing globally, so every padded/bordered element
  would change size. Contained in `style.css`: `html *` (+ pseudo-elements) `content-box` (outranks `*`
  regardless of load order; it is the browser default, so nothing changes for the app) and
  `border-box` for `[data-assembled-select]` / `[data-select-popover]` and their descendants.
- Mobile font rule `.select-db .search-input/.single-value` (0.9 class names) → `--vs-font-size: 9pt`
  on `.select-db [data-assembled-select]` (the component sets its defaults on itself, so the variable
  must be set on that element, not on `.select-db`).
- `inputId` → `id="select-db-input"`; new `aria-label="Select a database"`.
- TypeScript 6 checks side-effect imports: `vue3-select-component/styles` has no types →
  `vue3-select-component/styles.css` (typed by `vite/client` as CSS).
- Test `selectStyles.test.ts` (source checks: containment rules, mobile variable, import and attributes);
  failed before the change.

### Justification

Containing the global rule keeps the app's layout as it is without copying the component's CSS.

### Delta

| File | Change |
|---|---|
| `package.json`, `package-lock.json` | vue3-select-component ^1.0.1 |
| `src/components/SqlExercise.vue` | `Select` import, stylesheet import, `id`, `aria-label` |
| `src/style.css` | box-sizing containment; mobile font via `--vs-font-size` |
| `src/components/selectStyles.test.ts` | New source test |
| `changelog.md` | v1.2.1 Changed entry |
| `docs/app_state.md` | Known issues (browser check), tests, live line |

### Versioning

No version change (v1.2.1, not yet released).

### Content Record

- Lint OK; typecheck OK; 406 tests, OK; build OK (Node 26.13.1) via `./app.sh devel test`.
- Needs a browser check: look of the select box, selecting a database, mobile font size, no layout
  shift elsewhere.
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
CHORE: update vue3-select-component to 1.0 (v1.2.1)

- new API: named Select export, separate stylesheet, id / aria-label
  attributes instead of inputId; the select box now has an accessible name
- its stylesheet sets border-box on every element; style.css restores
  the default for the app and keeps border-box inside the select box

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Select box: label as value; console messages explained (v1.2.1)

### Context

The user sent the browser console after the vue3-select-component 1.0 update.

### Analysis

- `ShowOneChild.js`, `GmailAcrobatFteCoachmark`, `ch-content-script-dend.js`, `content-script-idle.js`,
  `dom-utils.js`, `page.js` (M-Files): browser extension content scripts, not the app.
- "Blocked aria-hidden … Element with focus: <div#v1-select-1-listbox> … Ancestor with aria-hidden:
  <div#reka-popover-content-v-0>": the select's menu (Reka UI popover) gets `aria-hidden` when it closes
  while the listbox still has focus; the component's `onCloseAutoFocus` moves the focus back to the
  trigger afterwards. Library-internal order; Chrome blocks the `aria-hidden`, no effect for users. Left
  as is, recorded as a known issue.
- The same element carried `modelvalue="DROP TABLE IF EXISTS Livre ; …"`: the option values were the
  whole SQL scripts and the component renders the model value as an attribute. Fix: `:get-option-value=
  "(option) => option.label"`, so the model value is the label; `optionSelected` still passes the whole
  option, so `selectDatabase(option.value)` gets the script as before.
- The logged query "SELECT * from LIvrewhere prix > 12" ran successfully, so the line break was there;
  copying the console line dropped it.
- Test: `selectStyles.test.ts` checks the `get-option-value` binding; failed before the fix.

### Delta

| File | Change |
|---|---|
| `src/components/SqlExercise.vue` | `get-option-value` → label; comment on `selected` |
| `src/components/selectStyles.test.ts` | New check |
| `docs/app_state.md` | Known issues (aria-hidden warning, extensions), tests |

### Versioning

No version change (v1.2.1, not yet released; no changelog entry, the update is unreleased).

### Content Record

- Lint OK; typecheck OK; 407 tests, OK; build OK (Node 26.13.1) via `./app.sh devel test`.
- `docs/app_state.md` updated.

### VCS

```
FIX: use the database label as the select box value (v1.2.1)

- the option values were the whole SQL scripts, which vue3-select 1.0
  writes into the page as a modelvalue attribute; the value is now the
  label, selecting still loads the script

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Avoid the aria-hidden warning of the select box (v1.2.1)

### Context

The user asked whether the Chrome warning "Blocked aria-hidden on an element because its descendant
retained focus" (select box menu, vue3-select-component 1.0) can be avoided.

### Analysis

- Library code (`dist/primitives-*.js`): closing (`T()`) sets the open state to false and then
  synchronously calls `onMenuClosed`; Vue applies the DOM update (menu `hidden` + `aria-hidden`) later.
  The focus is moved back to the trigger only in `onCloseAutoFocus`, after the menu is hidden.
- So a `@menu-closed` handler runs while the menu is still visible: `releaseFocusInside(
  '[data-select-popover]')` blurs the focused element if it is inside the menu. When the menu gets
  `aria-hidden`, nothing in it is focused; the library then focuses the select box as before.
  `menuClosed` fires for every way of closing (choose with mouse / Enter, Esc, click outside).
- `src/utils/focus.ts` with unit tests on fake elements (Node, no DOM); `selectStyles.test.ts` checks the
  binding and now cuts out the `<VueSelect … />` tag (a `[^>]*` pattern stopped at the `=>` of an
  attribute). The binding check failed before the change.

### Justification

A handler on the component's own event avoids patching the library; the focus ends on the select box
as before, so keyboard use is unchanged.

### Delta

| File | Change |
|---|---|
| `src/utils/focus.ts`, `focus.test.ts` | New: `releaseFocusInside` |
| `src/components/SqlExercise.vue` | `@menu-closed` handler |
| `src/components/selectStyles.test.ts` | Binding check; tag cut out instead of `[^>]*` patterns |
| `docs/app_state.md` | Known issue updated, tests |

### Versioning

No version change (v1.2.1, not yet released).

### Content Record

- Lint OK; typecheck OK; 411 tests, OK; build OK (Node 26.13.1) via `./app.sh devel test`.
- Needs a browser check: no aria-hidden warning after choosing a database (mouse, keyboard, Esc), focus
  on the select box afterwards.
- `docs/app_state.md` updated; `changelog.md` not changed (part of the unreleased select box update).

### VCS

```
FIX: avoid Chrome's aria-hidden warning when the select box closes (v1.2.1)

- the menu was hidden while its list still had the focus; the focus is
  now taken out of the menu on menu-closed, before it is hidden, and the
  component still moves it back to the select box

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Browser check of the select box update

### Context

The user confirmed in the browser: the vue3-select-component 1.0 select box works (look, selecting,
mobile font, no layout shift) and the "Blocked aria-hidden" warning is gone.

### Delta

| File | Change |
|---|---|
| `docs/app_state.md` | Select box and aria-hidden fix recorded as checked |

### Versioning

No version change (v1.2.1, not yet released; documentation only).

### Content Record

- No code change (last run: lint OK; typecheck OK; 411 tests, OK; build OK).
- `docs/app_state.md` updated; `changelog.md` not changed.

### VCS

```
DOCS: record the browser check of the select box update (v1.2.1)

- the user confirmed the vue3-select 1.0 select box and that the
  aria-hidden warning is gone

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Enforce foreign keys (v1.3.0)

### Context

Open decision from the code review: enforce foreign keys as MS Access does. The user chose to do it.

### Analysis

- Probe of all 11 sample databases: 13 foreign key columns in 5 databases, 0 violations
  (`PRAGMA foreign_key_check`), and every script also loads with enforcement switched on first.
- `initDatabase`: `PRAGMA foreign_keys = ON` before the script, so a sample script with inconsistent data
  fails at once (and in `CurrentDB.test.ts`, which now loads every sample with enforcement on and checks
  `foreign_key_check`).
- `explainSqlError` (new `src/utils/sqlErrors.ts`) appends an explanation to "FOREIGN KEY constraint
  failed" (missing related record, or a record still referred to); used by `useQueryRunner` for errors.
- Tests (failed before): enforcement in `initDatabase` (orphan insert, delete of a referenced row, NULL
  reference allowed), a script with broken data is refused, the explanation, and the query runner message
  with the table panels unchanged after a refused DELETE.
- A first `./app.sh devel test` run hung (no output for 400 s); not reproducible: the tests (415), lint,
  type check, build and a full `./app.sh devel test` all finished normally afterwards. (A diagnosis attempt
  used `timeout`, which macOS does not have; `perl -e 'alarm N; exec @ARGV'` was used instead.)

### Justification

Matches MS Access, which students learn; enforcing before the script keeps the sample data verifiably
consistent.

### Delta

| File | Change |
|---|---|
| `src/utils/database.ts`, `database.test.ts` | `PRAGMA foreign_keys = ON`; tests |
| `src/utils/sqlErrors.ts`, `sqlErrors.test.ts` | New: `explainSqlError` |
| `src/composables/useQueryRunner.ts`, `.test.ts` | Explained error message; test |
| `src/classes/CurrentDB.test.ts` | Samples loaded with enforcement, `foreign_key_check` |
| `src/components/HelpDrawer.vue`, `README.md` | Help text |
| `package.json`, `package-lock.json` | Version bump |
| `changelog.md` | v1.3.0 section |
| `docs/app_state.md` | Business rule, open decision removed, version, tests |

### Versioning

1.2.1 → 1.3.0 (new behaviour for students; 1.2.1 was never released, its section stays).

### Content Record

- Lint OK; typecheck OK; 415 tests, OK; build OK (Node 26.13.1) via `./app.sh devel test`.
- Not checked in a browser: e.g. on "Exercice 5 - Commandes", INSERT with a missing reference and DELETE of
  a referenced row show the explained error.
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
ADD: enforce foreign keys as in MS Access (v1.3.0)

- PRAGMA foreign_keys = ON for every database, before the sample script,
  so inconsistent sample data fails to load (all samples are consistent)
- "FOREIGN KEY constraint failed" now explains the missing or still
  referenced record

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Explain duplicate key and missing value errors (v1.3.0)

### Context

Testing the foreign keys, the user got "UNIQUE constraint failed: Commande.NumCommande": an INSERT with an
existing primary key (correct behaviour, also refused by MS Access), not a foreign key error. Test queries
for the foreign keys on "Exercice 5 - Commandes" were given. The user asked to explain such messages too.

### Analysis

- `explainSqlError` now also handles "UNIQUE constraint failed: T.C[, T.C2 …]" ("A record with this C /
  combination of C1 and C2 already exists in T: the primary key (or a unique field) must not repeat.") and
  "NOT NULL constraint failed: T.C" ("C in T must have a value."); the SQLite message stays first.
- Real SQLite messages checked with a throwaway test: `Ma table.a`, `Ma table.b c`, `K.x, K.y`; the column
  list is split at ", " and each item at its first dot.
- Tests: single and composite keys, NOT NULL, accented names, other messages unchanged; query runner with a
  duplicate primary key. The four new `sqlErrors` tests failed before.

### Delta

| File | Change |
|---|---|
| `src/utils/sqlErrors.ts`, `.test.ts` | UNIQUE and NOT NULL explanations; tests |
| `src/composables/useQueryRunner.test.ts` | Duplicate primary key message |
| `changelog.md` | v1.3.0 Added entry |
| `docs/app_state.md` | Business rule, tests |

### Versioning

No version change (v1.3.0, not yet released).

### Content Record

- Lint OK; typecheck OK; 420 tests, OK; build OK (Node 26.13.1) via `./app.sh devel test`.
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
ADD: explain duplicate key and missing value errors (v1.3.0)

- "UNIQUE constraint failed" now says that a record with this key
  already exists (also for keys of several columns)
- "NOT NULL constraint failed" says which column needs a value

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Sample databases as .sql files (v1.3.0)

### Context

Item 9 of the "anything else" list. Options: A `src/databases/*.sql` built in with `?raw`, B
`public/databases/*.sql` fetched on selection (downloadable). Sizes: the scripts are about 60 kB,
10 kB gzipped (vs. 1,169 kB for the app), so download size was no argument for B. The user chose A
without a download button.

### Analysis

- The 11 scripts were written to files by a throwaway Vitest script that imported the old `dbs` (the exact
  runtime strings; no backslashes or `${` in the template literals), file names from the labels (lower case,
  accents removed, other characters → `-`).
- The commented-out Demo database → `src/databases/templates/demo.sql` (not offered, as before); the three
  commented-out empty templates (label only, empty script) were dropped.
- `dbs.ts`: 11 `?raw` imports and the list (label + script) in the old order; `SampleDatabase` unchanged.
- Check: `JSON.stringify(dbs)` after the change is byte-identical to before (throwaway test).
- New `dbs.test.ts`: every `.sql` file (outside `templates/`) has an entry and vice versa, unique labels, no
  empty script. CLAUDE.md, README and app_state updated.

### Justification

Same app behaviour (scripts in memory, instant selection, no fetch errors), with the SQL in real `.sql` files.

### Delta

| File | Change |
|---|---|
| `src/databases/*.sql` (11), `src/databases/templates/demo.sql` | New: the sample scripts |
| `src/utils/dbs.ts` | `?raw` imports and the list only |
| `src/utils/dbs.test.ts` | New: list vs. files |
| `CLAUDE.md`, `README.md` | Where the sample databases are |
| `changelog.md` | v1.3.0 Changed entry |
| `docs/app_state.md` | Data model, known issues (commented entries gone), tests |

### Versioning

No version change (v1.3.0, not yet released).

### Content Record

- Lint OK; typecheck OK; 422 tests, OK; build OK (Node 26.13.1) via `./app.sh devel test`.
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
REFACTOR: sample databases as .sql files in src/databases (v1.3.0)

- one .sql file per sample database, built into the app with ?raw;
  dbs.ts keeps only the list (same databases, same order, same text)
- the commented-out Demo DB is now templates/demo.sql; the empty
  templates are gone; a test checks the list against the files

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Collapse buttons as real buttons (v1.3.0)

### Context

Item 6 of the "anything else" list: the ‹ › buttons that hide / show the side columns (PC layout) were
`<a @click>` without `href`, so Tab skipped them and screen readers did not see a button.

### Analysis

- `SqlExercise.vue`: `<button type="button">` with `:aria-label` (same text as the tooltip),
  `:aria-expanded="!leftCollapsed"` / `!rightCollapsed` and `aria-controls="left-side"` / `"right-side"`.
- `style.css` `.shrink-btn`: button defaults reset to the old link's box (the global `a` rule gave
  `font-size: 14px`, `display: inline-block`, colour): margin 0, inherited font, 14px, normal line height;
  `:focus-visible` outline (keyboard only).
- Test `collapseButtons.test.ts` (source: button, type, ARIA, no `<a @click>` left, focus ring); failed before.

### Delta

| File | Change |
|---|---|
| `src/components/SqlExercise.vue` | Two `<a>` → `<button>` with ARIA |
| `src/style.css` | `.shrink-btn` button reset, focus ring |
| `src/components/collapseButtons.test.ts` | New source test |
| `changelog.md` | v1.3.0 Fixed entry |
| `docs/app_state.md` | User interface, tests |

### Versioning

No version change (v1.3.0, not yet released).

### Content Record

- Lint OK; typecheck OK; 426 tests, OK; build OK (Node 26.13.1) via `./app.sh devel test`.
- Not checked in a browser: same look and position as before, Tab reaches both buttons, Enter / Space
  toggle, focus ring only with the keyboard.
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
FIX: make the side column collapse buttons keyboard accessible (v1.3.0)

- the ‹ › buttons were <a> elements without href, skipped by Tab;
  now buttons with aria-expanded / aria-controls and a focus ring
- same look and position as before

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Fix: collapse buttons shown on phones (v1.3.0)

### Context

The user reported that on phones the collapse buttons are visible and there is extra space at the sides.

### Analysis

- Bug from 30b75af: the new `.shrink-btn { …; display: inline-block }` comes after `.pc-view { display:
  none }` in `style.css` with the same specificity, so it showed the buttons below 1120 px again. The old
  `<a>` got `display` from the element rule `a { … }`, which loses against a class.
- The buttons are placed 12 px outside the editor area (`left: -12px`, `left: calc(100% - 12px)`), which
  made the page wider than a phone screen: most likely the extra space at the sides.
- Fix: no `display` in `.shrink-btn` (absolute positioning makes the button a block anyway; on PC
  `.pc-view` sets `display: block !important`). Test in `collapseButtons.test.ts`: none of the three
  `.shrink-btn` rules sets `display` (the first pattern overlapped matches and missed the rule; fixed with a
  lookbehind; a comment mentioning "display" needed the check to look for `display:`). Fails without the fix.

### Delta

| File | Change |
|---|---|
| `src/style.css` | `display` removed from `.shrink-btn`, comment why |
| `src/components/collapseButtons.test.ts` | New check |
| `docs/app_state.md` | Tests |

### Versioning

No version change (v1.3.0, not yet released; the bug was never released, no changelog entry).

### Content Record

- Lint OK; typecheck OK; 427 tests, OK; build OK (Node 26.13.1) via `./app.sh devel test`.
- Needs a check on a phone: no collapse buttons, no extra space / sideways scrolling; PC unchanged.
- `docs/app_state.md` updated.

### VCS

```
FIX: hide the collapse buttons on phones again (v1.3.0)

- a display rule on .shrink-btn (30b75af) overrode .pc-view, so the
  buttons showed on phones and, placed outside the editor area, made
  the page wider than the screen

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Header fits the screen; no iPhone zoom on the select box (v1.3.0)

### Context

The user reported: on phones the page fits on first load, but after a database is loaded not everything is
visible; on desktop the select box's arrow is cut at the right.

### Analysis

- Measured with headless Chrome (installed Google Chrome, DevTools protocol via Node's WebSocket; script and
  profile in the scratchpad, nothing installed) against `vite preview`, as a 390×844 and 375×667 phone and
  a 1280×800 desktop, before and after selecting "Exercice 5 - Commandes" with `SELECT * FROM Client`.
- Header wider than the screen on every size: `header` has padding (phone `0 20px 0 5px`, desktop
  `0 16px`) on top of its width, `.flex-item-fill-space` `padding-left: 10px` on top of `width: 100%` /
  `calc(100% - 250px)` (content-box): page 415 / 400 / 1312 px wide on 390 / 375 / 1280 px screens; the
  select box's arrow at 1269–1285 px on a 1280 px screen.
- "After loading" on phones: in the emulation the page width did not change (wide result tables scroll inside
  `.output-table`). Most likely cause on a real iPhone: the select box's search field had 9pt (12 px) text
  on phones; iOS Safari zooms in on focused text fields under 16 px and stays zoomed. Not reproducible headless.
- Fix: `header, .flex-item-fill-space { box-sizing: border-box; }`; the mobile `--vs-font-size: 9pt` rule
  removed (16 px default). After the fix: page width = screen width at 375, 390, 820 and 1280 px, before and
  after loading; screenshots checked.
- Tests: `headerLayout.test.ts` (border-box rule, no select font under 16 px), failed before; the 9pt check in
  `selectStyles.test.ts` replaced.
- A zsh loop did not split "375 667 1" into words (width became NaN); rerun in bash.

### Delta

| File | Change |
|---|---|
| `src/style.css` | `border-box` for header and select area; mobile 9pt rule removed |
| `src/components/headerLayout.test.ts` | New source test |
| `src/components/selectStyles.test.ts` | 9pt check replaced |
| `changelog.md` | v1.3.0 Fixed entries |
| `docs/app_state.md` | Known issues (layout measurement), tests |

### Versioning

No version change (v1.3.0, not yet released).

### Content Record

- Lint OK; typecheck OK; 429 tests, OK; build OK (Node 26.13.1) via `./app.sh devel test`.
- To confirm on a real iPhone: choosing a database no longer zooms the page.
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
FIX: keep the header within the screen and avoid iPhone zoom (v1.3.0)

- header and select area count their padding inside their width; the
  header was 25-32 px wider than the screen and cut the select arrow
- the select box keeps 16 px text on phones: iOS Safari zoomed in on
  the 12 px field and stayed zoomed after choosing a database

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Browser check of the header / iPhone zoom fix

### Context

The user confirmed: the select box is complete on desktop and the iPhone no longer zooms after choosing
a database.

### Delta

| File | Change |
|---|---|
| `docs/app_state.md` | Layout fix recorded as confirmed |

### Versioning

No version change (v1.3.0, not yet released; documentation only).

### Content Record

- No code change (last run: lint OK; typecheck OK; 429 tests, OK; build OK).
- `docs/app_state.md` updated; `changelog.md` not changed.

### VCS

```
DOCS: record the check of the header and iPhone zoom fix (v1.3.0)

- the user confirmed the complete select box on desktop and no zoom
  on the iPhone

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Browser check of the foreign keys

### Context

The user confirmed in the browser that the foreign key test queries on "Exercice 5 - Commandes" (INSERT
with a missing customer, DELETE of a customer with orders, DELETE of an order with lines) are refused with
the explanation.

### Delta

| File | Change |
|---|---|
| `docs/app_state.md` | Foreign keys recorded as checked |

### Versioning

No version change (v1.3.0, not yet released; documentation only).

### Content Record

- No code change (last run: lint OK; typecheck OK; 429 tests, OK; build OK).
- `docs/app_state.md` updated; `changelog.md` not changed.

### VCS

```
DOCS: record the browser check of the foreign keys (v1.3.0)

- the user confirmed that inserts and deletes breaking a foreign key
  are refused with the explanation

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Browser check of the MS Access conversions

### Context

The user confirmed that the MS Access conversions of v1.1.0 (date literals, LIKE wildcards, date
arithmetic) work in the browser.

### Delta

| File | Change |
|---|---|
| `docs/app_state.md` | "not yet tried in a real browser" note removed (Tests); recorded as checked |

### Versioning

No version change (v1.3.0, not yet released; documentation only).

### Content Record

- No code change (last run: lint OK; typecheck OK; 429 tests, OK; build OK).
- `docs/app_state.md` updated; `changelog.md` not changed.

### VCS

```
DOCS: record the browser check of the MS Access conversions (v1.3.0)

- the user confirmed the date literals, LIKE wildcards and date
  arithmetic of v1.1.0 in the browser

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Lazy-loaded SQL editor, with measurement (v1.3.0)

### Context

Item "faster first load": the page stayed blank until the whole JavaScript (mostly Monaco) was loaded.
The user asked for lazy loading with a before/after measurement.

### Analysis

- Measurement script (scratchpad, installed Chrome headless via the DevTools protocol): slow 4G
  (150 ms latency, 1.6 Mbit/s down, 750 kbit/s up), CPU 4× slower, cache off, 390×844 phone; time from
  navigation start to first contentful paint, to the select box, to `.monaco-editor`; 3 runs, median.
- Before: main JavaScript 4,691 kB / 1,206 kB gzipped; first content, select box and editor all at 8.4 s.
- Change: `SqlExercise.vue` loads `SqlEditor.vue` with `defineAsyncComponent` (`delay: 0`), placeholder
  `EditorLoading.vue` ("Loading editor…", classes `sql-editor` / `editor-container`, so the PC flex rules
  size it like the editor; 180 px otherwise via `.editor-placeholder`), `EditorLoadError.vue` if the file
  cannot be loaded. Monaco and the worker setup are imported only by `SqlEditor.vue`.
- After: main JavaScript 673 kB / 178 kB gzipped, editor file 4,013 kB / 1,026 kB gzipped; first content and
  select box at 1.5 s, editor at 9.0 s (about 0.6 s later: its file is requested once the page runs).
  Screenshot 3 s into the load: page complete, placeholder at the editor's size.
- A first CSS insertion failed (anchor `.sql-editor-input__area {` occurs twice); added at a unique anchor.
- Test `lazyEditor.test.ts`: async loading with placeholder and error component, no static `SqlEditor`
  import, Monaco imported only by the editor and its worker setup; failed before.

### Justification

Same total download, but students see and use the page about 7 s sooner on a slow phone; replacing
Monaco with a lighter editor would save more but is a much larger change.

### Delta

| File | Change |
|---|---|
| `src/components/SqlExercise.vue` | `defineAsyncComponent` for the editor |
| `src/components/EditorLoading.vue`, `EditorLoadError.vue` | New placeholder / error |
| `src/style.css` | `.editor-placeholder` |
| `src/components/lazyEditor.test.ts` | New source test |
| `changelog.md` | v1.3.0 Changed entry |
| `docs/app_state.md` | Known issues (measurement), tests |

### Versioning

No version change (v1.3.0, not yet released).

### Content Record

- Lint OK; typecheck OK; 432 tests, OK; build OK (Node 26.13.1) via `./app.sh devel test`.
- Needs a browser check: placeholder briefly visible, editor appears in place (PC and phone).
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
ADD: load the SQL editor after the page appears (v1.3.0)

- the Monaco editor is loaded as its own file, with a "Loading editor…"
  placeholder of the same size and a message if it cannot be loaded
- slow 4G phone: page visible after 1.5 s instead of 8.4 s; main
  JavaScript 178 kB instead of 1,206 kB gzipped

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Browser check of the lazy-loaded editor

### Context

The user confirmed in the browser (PC and phone) that the editor appears in place of "Loading editor…"
and works as before.

### Delta

| File | Change |
|---|---|
| `docs/app_state.md` | Lazy-loaded editor recorded as checked |

### Versioning

No version change (v1.3.0, not yet released; documentation only).

### Content Record

- No code change (last run: lint OK; typecheck OK; 432 tests, OK; build OK).
- `docs/app_state.md` updated; `changelog.md` not changed.

### VCS

```
DOCS: record the browser check of the lazy-loaded editor (v1.3.0)

- the user confirmed the editor appears in place of the placeholder
  on PC and phone

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Remaining steps postponed; ready to deploy v1.3.0

### Context

The user postponed the remaining steps (missing MS Access functions, component tests, option C, mobile
layout) and is deploying v1.3.0. Option C was explained: the six PrimeVue pieces (Dialog, Drawer, Tabs,
ToggleSwitch, Divider, Tooltip) and the Aura theme, their replacements (native `<dialog>`, own components, or
Reka UI), component tests first, one piece per commit.

### Delta

| File | Change |
|---|---|
| `docs/app_state.md` | Postponed steps listed under open decisions |

### Versioning

No version change (v1.3.0, about to be released by the user; documentation only).

### Content Record

- `./app.sh live deploy --dry-run` run before handing over (result in the chat).
- `docs/app_state.md` updated; `changelog.md` not changed.

### VCS

```
DOCS: note the postponed steps before the v1.3.0 deploy (v1.3.0)

- missing MS Access functions, component tests, replacing PrimeVue and
  the mobile layout are listed in app_state.md for a later session

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

## Deploy script lists unpushed commits (v1.3.1)

### Context

The user asked that `./app.sh live deploy` shows the commits not yet pushed to the server and asks for
confirmation. Meanwhile the user had deployed v1.3.0 (tag at 205ed16, gh-pages "Deploy build v1.3.0"), so
this change is v1.3.1.

### Analysis

- `live_deploy` already asked "Continue?" (skipped with `--yes`) but did not show what would be pushed.
- New `show_unpushed_commits`: after the fetch and the build, lists `origin/main..main` newest first
  (`%h %s`) with the count, or says there is nothing to push; sets `UNPUSHED_COUNT`.
- The question names the count: "Push these N commits and deploy vX.Y.Z?" ("Deploy vX.Y.Z?" when there is
  nothing to push); `--dry-run` shows the list too, `--yes` still skips the question.
- The dry run refuses uncommitted changes, so it is shown after this commit.

### Delta

| File | Change |
|---|---|
| `app.sh` | `show_unpushed_commits`; question with the count |
| `README.md` | Deploy command description |
| `package.json`, `package-lock.json` | Version bump |
| `changelog.md` | v1.3.1 section |
| `docs/app_state.md` | Version, deployment, live site line |

### Versioning

1.3.0 → 1.3.1

### Content Record

- `bash -n app.sh` OK; lint OK; typecheck OK; 432 tests, OK; build OK (Node 26.13.1) via `./app.sh devel test`.
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
CHORE: list unpushed commits before deploying (v1.3.1)

- ./app.sh live deploy shows the commits not yet on origin/main (also
  with --dry-run) and asks "Push these N commits and deploy vX.Y.Z?"

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## CI actions v6 (v1.3.1)

### Context

The user checked GitHub Actions and saw a warning "Node.js 20 is deprecated … actions/upload-artifact@v4"
in a job named `build`: that is GitHub's own "pages build and deployment" workflow (not in the repository),
no action possible. Our workflow (job `test-and-build`) used `actions/checkout@v4` and `actions/setup-node@v4`,
which also target Node 20. The user asked to update to v6.

### Analysis

- Web search: `actions/checkout` v6 and `actions/setup-node` v6 run on Node 24 (runner ≥ v2.327.1, given on
  GitHub-hosted runners); a `setup-node` v7 tag appears on mirrors but was not confirmed on GitHub.
- `ci.yml`: both actions → `@v6`, with a comment; options (`node-version: 26`, `cache: npm`) unchanged.
  YAML parses (Ruby). The workflow cannot be run locally: the next push shows the result.

### Delta

| File | Change |
|---|---|
| `.github/workflows/ci.yml` | `actions/checkout@v6`, `actions/setup-node@v6` |
| `changelog.md` | v1.3.1 Changed entry |
| `docs/app_state.md` | CI line |

### Versioning

No version change (v1.3.1, not yet released).

### Content Record

- No app code change (last run: lint OK; typecheck OK; 432 tests, OK; build OK).
- To check after the next push: the "CI" run is green and has no Node 20 warning.
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
CHORE: use actions/checkout and setup-node v6 in CI (v1.3.1)

- v4 of both actions ran on Node 20, which GitHub deprecated; v6 runs
  on Node 24

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## CI confirmed green

### Context

The user confirmed that the GitHub Actions "CI" run for the v1.3.0 push is green: the first confirmed
run of the workflow (added in v1.0.16; lint and type check added in this session).

### Delta

| File | Change |
|---|---|
| `docs/app_state.md` | "CI not yet run" note replaced: green for v1.3.0, v6 actions still to confirm, pages warning explained |

### Versioning

No version change (v1.3.1, not yet released; documentation only).

### Content Record

- No code change (last run: lint OK; typecheck OK; 432 tests, OK; build OK).
- `docs/app_state.md` updated; `changelog.md` not changed.

### VCS

```
DOCS: record the first green CI run on GitHub (v1.3.1)

- the user confirmed the CI run for the v1.3.0 push is green; the v6
  actions are to be confirmed with the next push

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## v1.3.1 deployed; pages warning explained again

### Context

The user deployed v1.3.1 (tag at ae0d4fa, gh-pages "Deploy build v1.3.1") while the previous docs commit
(60f4afc) was being made; that commit is after the release (documentation only). The user saw the
"Node.js 20 is deprecated … actions/upload-artifact@v4" warning again in "pages build and deployment".

### Analysis

- The warning belongs to GitHub's own pages workflow, not to this repository: nothing to change.
- `docs/app_state.md` still said v1.3.1 was local: corrected to "live site runs v1.3.1"; the v6 actions are
  to be confirmed with the CI run of ae0d4fa.

### Delta

| File | Change |
|---|---|
| `docs/app_state.md` | Live version, CI note |

### Versioning

No version change (v1.3.1 released; documentation only — the next code change gets v1.3.2 or higher).

### Content Record

- No code change (last run: lint OK; typecheck OK; 432 tests, OK; build OK).
- `docs/app_state.md` updated; `changelog.md` not changed.

### VCS

```
DOCS: v1.3.1 is live; pages workflow warning is GitHub's own

- app_state.md: live site runs v1.3.1; the Node 20 warning of "pages
  build and deployment" cannot be fixed in this repository

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Component tests with @vue/test-utils (v1.3.2)

### Context

Item 8: components were only checked through their source text. The user asked to set up real component
tests.

### Analysis

- Dev dependencies `@vue/test-utils` 2.6.0 and `happy-dom` 21.0.4 (both MIT; licence test green). Component
  test files start with `// @vitest-environment happy-dom`; the other tests stay in Node.
- `npm audit` then reported 5 moderate findings via test-utils → js-beautify → editorconfig / glob →
  minimatch (GHSA-g3hv-75wg-m249) and glob (GHSA-qxr8-q827-836c). Fixed with `overrides` scoped to
  `js-beautify` (`glob` ^15.0.0, `editorconfig` ^4.0.2, both on minimatch 11.0.10); js-beautify uses them only
  in its CLI. Audit: 0 vulnerabilities.
- `src/test/mountOptions.ts`: PrimeVue (theme none) and the tooltip directive, as in main.ts.
- `DataTable.test.ts` (4), `ParameterDialog.test.ts` (7), `SqlExercise.test.ts` (6: page with a textarea
  stand-in for Monaco — the mock needs `__esModule: true` for `defineAsyncComponent` — and real sql.js).
- Bug found: Cancel and × of the parameter dialog answered only through PrimeVue's `hide` event, which comes
  from its closing animation (test-utils replaces transitions, so the answer never came). Now a `watch` on
  the `visible` state answers `null` (Cancel, Esc, ×); after Run query `finish()` has already answered. The two
  tests fail without the change. Esc cannot be simulated (PrimeVue binds it in the same animation hook).
- Duplicated source checks removed (collapse button ARIA, dialog `autofocus`); the CSS and animation-related
  source checks stay. CLAUDE.md, README and app_state describe the component tests.
- Full run: 448 tests in 4.2 s (was 0.5 s; the page tests wait for the 500 ms live-update debounce), no Vue warnings.

### Justification

Rendering covers what students do (clicks, typing, the select box) and replaces checks of attribute text; it
is also the safety net for replacing PrimeVue later (option C).

### Delta

| File | Change |
|---|---|
| `package.json`, `package-lock.json` | devDependencies, `overrides`, version |
| `src/test/mountOptions.ts` | New: PrimeVue mount options |
| `src/components/DataTable.test.ts`, `ParameterDialog.test.ts`, `SqlExercise.test.ts` | New component tests |
| `src/components/ParameterDialog.vue` | Cancel / × / Esc via `watch(visible)` instead of `@hide` |
| `src/components/collapseButtons.test.ts`, `parameterDialogFocus.test.ts` | Duplicated source checks removed |
| `CLAUDE.md`, `README.md` | How components are tested |
| `changelog.md` | v1.3.2 section |
| `docs/app_state.md` | Version, tests, audit/overrides, postponed list |

### Versioning

1.3.1 → 1.3.2

### Content Record

- Lint OK; typecheck OK; 448 tests, OK; build OK (Node 26.13.1) via `./app.sh devel test`; `npm audit` 0.
- To check in the browser: the parameter dialog's Cancel, × and Esc still stop the query.
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
ADD: component tests with @vue/test-utils in happy-dom (v1.3.2)

- DataTable, ParameterDialog and the whole page are rendered and used in
  tests (Monaco replaced by a textarea, real sql.js)
- found and fixed: the parameter dialog's Cancel / x answered only from
  PrimeVue's closing animation; now from the visible state
- npm overrides inside js-beautify keep npm audit at 0

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## devel start / preview in the background (v1.3.2)

### Context

The user asked that `./app.sh devel start` starts the server in the background and gives the terminal back;
chosen: background by default with `--fg` for the old behaviour, log files in the project folder, the same for
`devel preview`; no server info in `live status`.

### Analysis

- `start_server_in_background kind log cmd…`: refuses a second server of the same kind (shows the running one
  and its addresses), starts `nohup … &` with output in the log, waits up to 20 s for Vite's "Local:" line,
  then prints the Local / Network lines (real port, e.g. 5174 when 5173 is taken) and the log / stop commands;
  if the process ends or no address appears, it shows the last 20 log lines and exits with an error.
- `project_server_pids dev|preview` tells the servers apart by the `preview` argument (on top of the existing
  cwd-based `project_vite_pids`); `devel stop` stops both kinds as before (messages made neutral).
- `devel log [preview]`: `tail -f` of `.dev-server.log` / `.preview-server.log` (already ignored by `*.log`).
- `devel preview` serves with `--host`, so phones in the same network reach it (the dev server already had it).
- macOS details: `sed -E` for the address filter (`\|` is not BSD basic regex).
- Tried: start (port 5173 is taken by Docker Desktop → 5174), second start (shows the running one), HTTP 200,
  log, stop; preview in the background (HTTP 200 on 4173, network address), log preview, stop; `--fg` starts in
  the foreground; unknown option rejected. A test harness for `--fg` hung (its timer killed npm, not the Vite
  child holding the pipe); cleaned up with `devel stop`.

### Delta

| File | Change |
|---|---|
| `app.sh` | Background start for dev and preview, `--fg`, `devel log`, neutral stop messages, usage |
| `README.md`, `CLAUDE.md` | Commands |
| `changelog.md` | v1.3.2 Changed entry |
| `docs/app_state.md` | Configuration |

### Versioning

No version change (v1.3.2, not yet released).

### Content Record

- `bash -n app.sh` OK; lint OK; typecheck OK; 448 tests, OK; build OK (Node 26.13.1).
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
CHORE: run devel start and preview in the background (v1.3.2)

- ./app.sh devel start / devel preview start the server in the
  background, wait for it and show its local and network addresses;
  --fg keeps the old foreground behaviour
- no second server of the same kind; ./app.sh devel log [preview]
  follows the output; the preview is reachable from phones too

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Exams overlay designed, postponed

### Context

The user proposed an "Exams…" entry in the database select box that opens an overlay to load an exam
database from a folder. Discussed and designed; the user asked not to build it yet.

### Analysis

- A static site cannot list a folder at runtime; Vite's `import.meta.glob` finds the files at build time.
- Everything on GitHub Pages and in the public repository is readable; options were A public folder, B add
  shortly before exams, C encrypted files with a password, D load a local file. The user chose A (only old
  exams, public on purpose).
- Agreed: name from a `-- Exam: …` first line (file name as fallback); flat folder, no subfolders; search
  field; order by file name newest first (convention `YYYY-MM-description.sql`, checked by a test); "Exam: …"
  shown in the select box after loading; every exam file tested with foreign keys enforced.

### Delta

| File | Change |
|---|---|
| `docs/app_state.md` | Design recorded as planned work |

### Versioning

No version change (v1.3.2, not yet released; documentation only).

### Content Record

- No code change (last run: lint OK; typecheck OK; 448 tests, OK; build OK).
- `docs/app_state.md` updated; `changelog.md` not changed.

### VCS

```
DOCS: record the planned "Exams…" overlay (v1.3.2)

- design agreed with the user (public folder of old exams, comment line
  names, flat list with search, newest first); not built yet

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Browser check of the parameter dialog cancel (v1.3.2)

### Context

The user confirmed in the browser that Cancel, × and Esc close the parameter dialog and cancel the query
("Query cancelled."), after the change to `watch(visible)` in v1.3.2.

### Delta

| File | Change |
|---|---|
| `docs/app_state.md` | Recorded as checked |

### Versioning

No version change (v1.3.2, not yet released; documentation only).

### Content Record

- No code change (last run: lint OK; typecheck OK; 448 tests, OK; build OK).
- `docs/app_state.md` updated; `changelog.md` not changed.

### VCS

```
DOCS: record the browser check of the dialog cancel (v1.3.2)

- the user confirmed Cancel, x and Esc cancel the parameter query

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Fix: drawer content cut off on the right (v1.3.2)

### Context

Starting option C (replace PrimeVue's Divider and ToggleSwitch), a headless Chrome screenshot of the
settings drawer showed its content cut off on the right (switches half visible, horizontal scrollbar).

### Analysis

- Measured: `.p-drawer` 320 px wide, `.p-drawer-content` `width: 100%` (320 px) plus 20 px padding each side
  with `box-sizing: content-box` = 360 px. PrimeVue assumes border-box; the app uses the browser default.
  The same applies to the help drawer (top) and the table structure drawer (phones).
- Fix: `.p-drawer, .p-drawer * { box-sizing: border-box; }` (scoped to PrimeVue's drawers). After: content
  316 px inside the 320 px drawer, rows 276 px; screenshot shows switches, text and line completely.
- Test: `headerLayout.test.ts` checks the rule (fails without it). The new `SettingsDrawer.test.ts` (written
  for the ToggleSwitch replacement) is not part of this commit.

### Delta

| File | Change |
|---|---|
| `src/style.css` | Drawer box-sizing rule |
| `src/components/headerLayout.test.ts` | Stylesheet check |
| `changelog.md` | v1.3.2 Fixed entry |
| `docs/app_state.md` | Layout note, tests |

### Versioning

No version change (v1.3.2, not yet released).

### Content Record

- Lint OK; typecheck OK; 449 tests, OK (committed state); build OK (Node 26.13.1).
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
FIX: drawers no longer cut off their content on the right (v1.3.2)

- PrimeVue's drawer content is 100% wide plus padding, which only fits
  with border-box; with the app's content-box it stuck out 40 px

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Option C step 1: Divider and ToggleSwitch replaced (v1.3.2)

### Context

The user started option C (replace PrimeVue) with its two simplest pieces, both only in the settings drawer.

### Analysis

- Tests first, against the PrimeVue version: `SettingsDrawer.test.ts` (switches reflect the stored levels,
  toggling saves to the logger and localStorage, a separator line, and each switch named by its label). The
  first three passed with PrimeVue; the name test failed (PrimeVue's switches had no label in our use).
- A screenshot of the drawer showed its content cut off on the right: fixed and committed separately (f485afa).
- Replacement: `<input type="checkbox" role="switch" class="switch">` with `<label for>` and
  `aria-describedby` (description), styled like Aura's switch (2.5 × 1.5 rem track, 1 rem white knob, green
  `#10b981` when on, focus ring on keyboard focus); `<hr class="divider">`. Icons `aria-hidden`.
- Before/after screenshots (headless Chrome, 1280 px): same look. No other file imports
  `primevue/toggleswitch` or `primevue/divider`.

### Delta

| File | Change |
|---|---|
| `src/components/SettingsDrawer.vue` | Native switch and `<hr>`; header comment; docs for `toggle` |
| `src/components/SettingsDrawer.test.ts` | New component test |
| `changelog.md` | v1.3.2 Changed entry |
| `docs/app_state.md` | Option C progress, tests |

### Versioning

No version change (v1.3.2, not yet released).

### Content Record

- Lint OK; typecheck OK; 453 tests, OK; build OK (Node 26.13.1) via `./app.sh devel test`.
- Needs a browser check: switches look and work as before (mouse, label click, Tab + Space).
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
REFACTOR: replace PrimeVue's ToggleSwitch and Divider in the settings (v1.3.2)

- the log level switches are native checkboxes (role="switch") with a
  label, so screen readers name them; the line is an <hr>
- same look as before; first step of replacing PrimeVue

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Option C step 2: own tooltip directive (v1.3.2)

### Context

The user confirmed the switches and drawers in the browser and asked to go on with the Tooltip.

### Analysis

- Uses: `v-tooltip.top` on foreign key columns (DataTable, TableInfo), `v-tooltip.bottom` on the live
  indicator. PrimeVue adds a `role="tooltip"` element to `<body>` on mouseenter; it sets no
  `aria-describedby`.
- Tests first (`tooltip.test.ts`, 5): hover shows / leave hides the FK target, no tooltip for a column without
  FK, the live indicator hint follows its state, `aria-describedby` + Esc, removal on unmount. PrimeVue passed
  4; the `aria-describedby` test failed.
- `src/directives/tooltip.ts`: same syntax; shows on mouseenter and focus, hides on mouseleave, blur and Esc;
  bubble `role="tooltip"` in `<body>`, `aria-describedby` on the element; above or below, centred, kept in the
  window (flips below when there is no room above), arrow via `--arrow-left`; updated text; removed on unmount.
  Registered in `main.ts` and the test mount options instead of PrimeVue's; styles `.app-tooltip` in
  `style.css` (replaces the `.p-tooltip` font rule; z-index 1300 above drawers and dialogs).
- Screenshots (headless Chrome, 1280 px): before/after look the same (dark `#334155` bubble, white 12 px
  text, arrow); the gap was set to the arrow's length (5 px) so the arrow touches the element as before;
  the `bottom` placement checked on the live indicator.

### Delta

| File | Change |
|---|---|
| `src/directives/tooltip.ts` | New directive |
| `src/main.ts`, `src/test/mountOptions.ts` | Own directive instead of PrimeVue's |
| `src/style.css` | `.app-tooltip` styles (instead of `.p-tooltip`) |
| `src/components/tooltip.test.ts` | New component tests |
| `changelog.md` | v1.3.2 Changed entry |
| `docs/app_state.md` | Option C progress (switches checked), tests |

### Versioning

No version change (v1.3.2, not yet released).

### Content Record

- Lint OK; typecheck OK; 458 tests, OK; build OK (Node 26.13.1) via `./app.sh devel test`.
- Needs a browser check: FK tooltips (record and structure view), live indicator tooltip.
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
REFACTOR: own v-tooltip directive instead of PrimeVue's Tooltip (v1.3.2)

- same syntax and look; also shown on keyboard focus, closed with Esc
  and linked with aria-describedby for screen readers
- second step of replacing PrimeVue

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Option C step 3: own output tabs (v1.3.2)

### Context

The user confirmed the tooltips in the browser and asked to go on with the Tabs (phone / tablet layout:
"Output" and "Available Tables").

### Analysis

- Before: screenshots and computed styles (headless Chrome, 390 × 844): tabs 165 × 49 px, padding 16 × 18 px,
  14 px / 600; active `#0556f3` on `#f5f8ff`, inactive `#64748b` on `#fbfbfb`; most of it came from PrimeVue's
  own styles, the button text used the browser's default font.
- Test first (SqlExercise.test.ts): tab names and roles, Output selected, one shown panel with the result,
  click switches to the tables, ArrowLeft moves the focus. Passed with PrimeVue once the test event set `code`
  as well as `key` (PrimeVue reads `code`).
- Replacement: `role="tablist"` with two `role="tab"` buttons (`aria-selected`, `aria-controls`, roving
  `tabindex`), two `role="tabpanel"` with `v-show` (keeps the scroll position); ←/→ (wrapping), Home, End
  select and focus. CSS: PrimeVue tab rules (`.p-tab-active`, `.p-tablist`, `.p-tabpanels`, `.p-tabs`) replaced
  by rules for the markup with the measured values; app font; focus ring.
- After: the same computed values; screenshots the same except the app font and the blue line under the
  active tab, which the old CSS asked for but PrimeVue's tab bar covered.

### Delta

| File | Change |
|---|---|
| `src/components/SqlExercise.vue` | Own tabs markup, `activeTab`, `onTabKey`; PrimeVue Tabs imports removed |
| `src/style.css` | Tab rules for the new markup; PrimeVue tab rules removed |
| `src/components/SqlExercise.test.ts` | New tabs test |
| `changelog.md` | v1.3.2 Changed entry |
| `docs/app_state.md` | Option C progress (tooltip checked), tests |

### Versioning

No version change (v1.3.2, not yet released).

### Content Record

- Lint OK; typecheck OK; 459 tests, OK; build OK (Node 26.13.1) via `./app.sh devel test`.
- Needs a browser check on a phone / narrow window: tabs look and switch as before, arrow keys.
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
REFACTOR: own output tabs instead of PrimeVue's Tabs (v1.3.2)

- "Output" / "Available Tables" on phones and tablets: tablist, tab and
  tabpanel markup with arrow keys, same sizes and colours as before
- third step of replacing PrimeVue

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Option C step 4: parameter dialog as native <dialog> (v1.3.2)

### Context

The user chose the Dialog as the simpler of the two
remaining PrimeVue pieces (one place, 7 component tests, native `<dialog>` covers backdrop, Esc, focus).

### Analysis

- Before (headless Chrome): PrimeVue dialog 462 px (phones 358 at 16/16), 12 px radius, white, xl shadow,
  `#334155` text, header padding 20 px, title 20 px / 600, × 42 × 58 px, content padding 0 20 20, backdrop
  black 40 %; first field focused.
- `ParameterDialog.vue`: `<dialog>` with `showModal()` after the fields are rendered (the browser focuses the
  `autofocus` field), `aria-labelledby` title, own header with × (`aria-label="Close"`), `@close` → `finish(null)`
  (Esc: the browser closes it); `finish` closes the dialog and answers once. `visible` / `watch` removed.
- CSS for the dialog, backdrop, header, title, ×, body and a short open animation (`style.css`).
- Headless check found the dialog in the top-left corner: the global `* { margin: 0 }` rule overrode the
  browser's `margin: auto` centring → `margin: auto` / top variant `16px auto auto`; source check added.
- After: PC x = 409 as before and centred vertically; phones 16/16, 358 px as before; 18 px lower because the
  × is 40 × 40; first field focused. Real keys in Chrome: Esc closes and shows "Query cancelled.", typing 50 +
  Enter runs the query (4 rows).
- Tests: 2 new (modal named by its title, Esc via the dialog's close), 1 source check (centring); the 7
  behaviour tests unchanged and green; focus test header updated.

### Delta

| File | Change |
|---|---|
| `src/components/ParameterDialog.vue` | Native `<dialog>`; PrimeVue Dialog removed |
| `src/style.css` | Dialog styles |
| `src/components/ParameterDialog.test.ts`, `parameterDialogFocus.test.ts` | New tests, comments |
| `changelog.md` | v1.3.2 Changed entry |
| `docs/app_state.md` | Option C progress, UI, tests |

### Versioning

No version change (v1.3.2, not yet released).

### Content Record

- Lint OK; typecheck OK; 462 tests, OK; build OK (Node 26.13.1) via `./app.sh devel test`.
- Needs a browser check: dialog look and position (PC centred, phone top), Esc, ×, Cancel, Enter.
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
REFACTOR: parameter dialog as the browser's <dialog> (v1.3.2)

- replaces PrimeVue's Dialog: native backdrop, Esc and focus; the
  autofocus field gets the cursor when it opens; same look as before
- fourth step of replacing PrimeVue

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Option C step 5: drawers as AppDrawer (v1.3.2)

### Context

The user confirmed the native parameter dialog and asked to go on with the drawers (help top, settings
right, table structure on phones left).

### Analysis

- Before (headless Chrome): white panel with xl shadow, header 20 px padding (help: 0 20 px), title 24 px /
  600, × 40 px round grey, content padding 0 20 px 20 px with max-height 80vh (global rule), backdrop black
  40 %; help 1280 × 684 at the top, settings 320 px right, phone drawer 320 px left; focus on × when opening.
- Tests first (SqlExercise.test.ts, a `drawerShown` helper that works for PrimeVue and `<dialog>`): help,
  settings and ☰ open their drawers; passed with PrimeVue. Closing could only be tested after the change
  (test-utils skips PrimeVue's animations).
- `AppDrawer.vue`: `<dialog>` + `showModal()` driven by `v-model:visible`, `position` top / left / right, header
  with title (`aria-labelledby`) and × (`aria-label="Close"`), `@close` (Esc), click on the dialog element itself =
  backdrop → close; slide-in animations; styles `.app-drawer*` (border-box, fixed at the edge, 320 px sides).
- Used in HelpDrawer, SettingsDrawer and SqlExercise; the ☰ `<span>` became a `<button>` with
  `aria-label="Show the table structure"` and `aria-expanded`.
- Tooltips: a modal dialog is in the browser's top layer, above a bubble in `<body>` → the directive puts the
  bubble into the open dialog containing its element and positions it relative to that dialog (test fails without).
- After: same sizes and positions (help 1280 × 682, settings 960/0 320 × 800, phone 0/0 320 × 844), focus on ×;
  the settings content now uses the full height (the old 80vh cap applied to all drawers). Real browser: the FK
  tooltip shows above the phone drawer's content.
- Tests: 3 opening tests (baseline), closing with × / Esc / backdrop, name + click inside does not close, ☰
  button name and state, tooltip in dialog. No PrimeVue component is used any more.

### Delta

| File | Change |
|---|---|
| `src/components/AppDrawer.vue` | New shared drawer |
| `src/components/HelpDrawer.vue`, `SettingsDrawer.vue`, `SqlExercise.vue` | AppDrawer instead of PrimeVue Drawer; ☰ button |
| `src/directives/tooltip.ts` | Bubble inside an open dialog |
| `src/style.css` | `.app-drawer*` styles, ☰ button; PrimeVue drawer rules removed |
| `src/components/SqlExercise.test.ts`, `SettingsDrawer.test.ts`, `tooltip.test.ts`, `headerLayout.test.ts` | Tests |
| `changelog.md` | v1.3.2 Changed entry |
| `docs/app_state.md` | Option C progress, UI, tests |

### Versioning

No version change (v1.3.2, not yet released).

### Content Record

- Lint OK; typecheck OK; 467 tests, OK; build OK (Node 26.13.1) via `./app.sh devel test`.
- Needs a browser check: the three drawers (look, slide-in, ×, Esc, backdrop click), ☰ on a phone, FK tooltip
  inside the phone drawer.
- Next: remove primevue / @primeuix/themes (plugin setup, test options, licence pins).
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
REFACTOR: own AppDrawer instead of PrimeVue's Drawer (v1.3.2)

- help, settings and the phone table structure use one drawer built on
  the browser's <dialog>: same look, close with x, Esc or the backdrop
- the menu icon is a real button; tooltips inside a drawer stay visible
- fifth step of replacing PrimeVue: no PrimeVue component is used any more

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Option C done: PrimeVue removed (v1.3.2)

### Context

The user confirmed the drawers in the browser and asked to remove PrimeVue.

### Analysis

- No PrimeVue variable (`--p-…`) or class (`.p-…`) is used in `src/` any more.
- Before/after proof: six views captured with headless Chrome (PC page with results, help drawer, settings
  drawer, parameter dialog; phone page, table structure drawer). Two runs on the same build gave identical PNG
  files (deterministic), so the comparison is by file hash.
- Removed: the PrimeVue plugin and Aura theme in `main.ts`; `primevue` and `@primeuix/themes`; the PrimeVue pins
  test in `licenses.test.ts` (the open-source check stays and would catch PrimeVue 5). The test mount options keep
  only the tooltip directive (`withPrimeVue` → `withAppGlobals` in 5 test files).
- After: all six views pixel-identical; main JavaScript 673 → 372 kB (178 → 120 kB gzipped); 464 tests (two
  fewer licence checks, no pins test); `npm audit` 0.
- Docs: CLAUDE.md overview and test rule, README licences, app_state (decision record replaced by a summary of
  the replacement, tests, sizes, planned exams overlay), changelog (Changed: smaller first download; Removed).

### Delta

| File | Change |
|---|---|
| `src/main.ts` | No PrimeVue plugin / theme |
| `src/test/mountOptions.ts` + 5 test files | `withAppGlobals` (tooltip directive only) |
| `src/licenses.test.ts` | Pins test removed, header updated |
| `package.json`, `package-lock.json` | `primevue`, `@primeuix/themes` removed |
| `CLAUDE.md`, `README.md` | PrimeVue mentions |
| `changelog.md` | v1.3.2 Changed and Removed entries |
| `docs/app_state.md` | Summary of option C, tests, sizes |

### Versioning

No version change (v1.3.2, not yet released).

### Content Record

- Lint OK; typecheck OK; 464 tests, OK; build OK (Node 26.13.1) via `./app.sh devel test`.
- Six views pixel-identical before / after; first download 178 → 120 kB gzipped.
- `changelog.md` and `docs/app_state.md` updated.

### VCS

```
CHORE: remove PrimeVue and its theme (v1.3.2)

- every PrimeVue piece was already replaced by own components or the
  browser's own elements; the plugin setup and both packages go
- six views are pixel-identical before and after; the first download
  shrinks from 178 to 120 kB gzipped

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Browser check after removing PrimeVue

### Context

The user confirmed in the browser that the app works after PrimeVue's removal (help, settings, parameter
query, phone drawer).

### Delta

| File | Change |
|---|---|
| `docs/app_state.md` | Recorded as checked |

### Versioning

No version change (v1.3.2, not yet released; documentation only).

### Content Record

- No code change (last run: lint OK; typecheck OK; 464 tests, OK; build OK).

### VCS

```
DOCS: record the browser check after removing PrimeVue (v1.3.2)

- the user confirmed the app works without PrimeVue

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Record the v1.3.2 release and green CI

### Context

The user asked which steps remain and how to see CI on GitHub, then asked to check the CI run of v1.3.1.

### Analysis

`gh` is not installed; the public GitHub API (`actions/runs`, `check-runs` with annotations) was read with
curl. CI runs for ae0d4fa (v1.3.1) and e9776a0 (v1.3.2) both succeeded with 0 annotations. After
`git fetch`, `main` matched `origin/main`, tag `v1.3.2` pointed at e9776a0 and `gh-pages` held
"Deploy build v1.3.2" (f6875c6). The first answer ("v1.3.2 not pushed / not deployed") had used stale
remote refs and was corrected in the chat.

### Justification

Documentation only, so no version bump, as for the earlier DOCS commits.

### Delta

| File | Change |
|---|---|
| `docs/app_state.md` | Live site is v1.3.2; CI with v6 actions confirmed green, no Node 20 warning |

### Versioning

No version change (v1.3.2, released; documentation only).

### Content Record

- CI on GitHub: https://github.com/ffasbend/sqlEditor/actions (workflow "CI"); with the GitHub CLI:
  `gh run list --workflow ci.yml`, `gh run view --log-failed`, `gh run watch`.
- v1.3.1 and v1.3.2 CI: `test-and-build` success, no annotations.
- Remaining: "Exams…" overlay (needs the exam files), missing MS Access functions, mobile layout,
  TypeScript 7 (waits for typescript-eslint).
- No code change (last run: lint OK; typecheck OK; 464 tests, OK; build OK). `docs/app_state.md` updated;
  `changelog.md` unchanged (nothing for users).

### VCS

```
DOCS: record the v1.3.2 release and green CI (v1.3.2)

- the live site runs v1.3.2; CI passed for v1.3.1 and v1.3.2 with the
  v6 actions and without the Node 20 warning

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## First exam database: 2025-sept-hotel.sql

### Context

The user exported an old exam database from MS Access (`hotel_custom.sql`, made by `access2sql.py`) and asked
whether it is fine and can be used for the planned "Exams…" feature; then added a `-- Exam:` first line,
renamed it to `2025-sept-hotel.sql` and asked to move it into the agreed folder.

### Analysis

Loaded in sql.js with foreign keys enforced (scratchpad script): loads OK, `PRAGMA foreign_key_check` empty;
10 rooms, 20 clients, 10 reservations, 9 payments; no double bookings, no payment after departure;
reservations 1–5 fully paid, 6 partly, 7–10 unpaid. The `PRAGMA journal_mode=WAL` and `foreign_keys=ON`
lines and the generator comments are harmless and stay. `Étage` only matches with a capital É.

### Justification

The file is only moved, not wired into the app: the "Exams…" feature is not built yet. The name keeps the
month name at the user's request; the conflict with the planned `YYYY-MM` rule is recorded as open.

### Delta

| File | Change |
|---|---|
| `src/databases/exams/2025-sept-hotel.sql` | New: first exam database (moved from the project root) |
| `docs/app_state.md` | Exam file recorded; naming and `Étage` noted as open |

### Versioning

No version change (v1.3.2; the file is not used by the app).

### Content Record

- Comment lines are skipped by SQLite; only the first line `-- Exam: …` will be read. The PRAGMAs run but
  change nothing; a future `PRAGMA foreign_keys=OFF` would turn off reference checks, so the exam tests
  should check that foreign keys are still on after loading.
- The `-- Source:` line (local folder name) will be public.
- Month names in file names sort alphabetically (2026-feb before 2026-jan); `2025-09-hotel.sql` was
  recommended, the user keeps `2025-sept-hotel.sql` for now.
- No code change; lint, type check, tests and build not run (last run: lint OK; typecheck OK; 464 tests, OK;
  build OK). `docs/app_state.md` updated; `changelog.md` unchanged (nothing for users yet).

### VCS

```
CHORE: add the first exam database, 2025-sept-hotel.sql (v1.3.2)

- old exam (hotel) exported from MS Access, for the planned "Exams…"
  overlay; loads with foreign keys enforced, not used by the app yet

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## "Exams…" overlay for old exam databases (v1.4.0)

### Context

The user asked to build the planned "Exams…" feature: the last entry of the database select box opens an
overlay with a search field and a flat list of old exam databases (files in `src/databases/exams/`); the
chosen exam is loaded and the select box shows "Exam: <name>"; Cancel / Esc keeps the current database.

### Analysis

- `import.meta.glob` gives each exam its own lazily loaded chunk, but the list needs every exam's name from its
  first line `-- Exam: …` without downloading the files. A small Vite plugin in `vite.config.js` answers
  `<file>.sql?exam-title` with `export default "<name>"`; an eager glob with that query gives the names, a lazy
  glob with `?raw` the scripts. Vitest uses the same config, so the tests see the same list.
- vue3-select-component sets its model before emitting `option-selected`, so choosing "Exams…" can put the
  previous label back at once and open the dialog.
- The user named the file `2025-sept-hotel.sql` (month name). Sorting by file name would put feb before jan, so
  the date is parsed from the name: `YYYY-MM-…` or an English / French month name, newest first.
- The dialog downloads the exam before closing, so a failed download (no connection) is shown in the dialog.

### Justification

- Plugin + two globs instead of an eager `?raw` glob: keeps the main bundle small as exams are added
  (378 kB vs 377 kB before; each exam 1–2 kB gzipped, downloaded only when chosen).
- Month names accepted instead of renaming files: follows the user's naming and keeps the order right.
- The exam dialog reuses the parameter dialog's CSS classes (same frame, header, Cancel, top position on phones)
  instead of duplicating them.
- The chosen exam stays as an entry of the select box, so the box can show it with the existing
  label-as-value setup.

### Delta

| File | Change |
|---|---|
| `src/utils/examFiles.ts` | New: `examTitle`, `examDateKey` (naming rule, month names), `sortExams`, `filterExams`, type `ExamEntry` |
| `src/utils/exams.ts` | New: the exam list from `src/databases/exams/*.sql` (names eager, SQL lazy), newest first |
| `vite.config.js` | `examTitlePlugin` for the `?exam-title` import |
| `src/components/ExamDialog.vue` | New: `<dialog>` with search, list, keyboard, loading / error, Cancel / × / Esc |
| `src/components/SqlExercise.vue` | Select options = samples + last exam + "Exams…"; `onDatabaseOption` |
| `src/style.css` | Exam dialog styles (search, count, scrolling list, status, error) |
| `src/utils/examFiles.test.ts`, `src/utils/exams.test.ts`, `src/components/ExamDialog.test.ts` | New tests |
| `src/components/SqlExercise.test.ts` | "Exams…" loads a real exam; Cancel keeps the database |
| `src/components/HelpDrawer.vue`, `README.md` | How to use "Exams…"; how to add an exam file |
| `package.json`, `package-lock.json`, `changelog.md` | v1.4.0 |
| `docs/app_state.md` | Feature, data model, UI, rules, tests, open items |

### Versioning

1.3.2 → 1.4.0

### Content Record

- "Exams…" is the last entry of the select box (only shown if there are exam files). The dialog lists the exams
  newest first with name and file name; typing narrows the list (every word, any case, accents ignored), Enter
  chooses the first one, ↓ / ↑ move through the list. The exam is downloaded, the dialog closes, the select box
  shows "Exam: <name>" and the tables and the live query update.
- Adding an exam: drop `YYYY-MM-description.sql` or `YYYY-<month>-description.sql` (e.g. `2025-sept-hotel.sql`)
  into `src/databases/exams/` with a first line `-- Exam: <name>`; no list to edit. The tests check the name and
  load every exam with foreign keys enforced; a file that turns them off fails.
- Only `2025-sept-hotel.sql` is committed; the exam files the user added during the session
  (`2023-juin-restaurant`, `2024-juin-cartes`, `2024-sept-gym`, `2025-juin-loisirs`) were left uncommitted.
- Not yet checked in a real browser (look on PC and phone, Esc, focus).
- Lint OK; typecheck OK; 491 tests, OK (committed files; 500 with three of the user's extra exam files present);
  build OK (Node 26.13.1). `changelog.md` and `docs/app_state.md` updated.

### VCS

```
ADD: "Exams…" overlay for old exam databases (v1.4.0)

- last entry of the database select box opens a searchable list of
  the exam files in src/databases/exams/, newest first; the chosen
  exam is loaded and shown as "Exam: <name>", Cancel/Esc keeps the
  current database
- names come from each file's "-- Exam:" line at build time; each
  exam is its own file, downloaded only when chosen
- file names may use a month number or name (2025-sept-hotel.sql);
  tests check the names and load every exam with foreign keys on

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Five exam databases committed (v1.4.0)

### Context

The user asked to test and commit the exam files added during the session: `2023-juin-restaurant.sql`,
`2024-juin-cartes.sql`, `2024-sept-gym.sql`, `2025-juin-loisirs.sql` (next to `2025-sept-hotel.sql`).

### Analysis

All pass the exam tests (naming rule, first-line name, loaded with foreign keys enforced, no violations,
foreign keys still on). Tables (rows): restaurant — Client(6), Catégorie(4), Réservation(7), Plat(16),
Commander(15); cartes — Élève(11), TypeSalle(8), Carte(11), Salle(10), Accéder(20); gym — Workout(6),
Equipement(7), Exercice(11), Composer(15); loisirs — Lieu(10), Employé(15), Activité(15), inscrire(20).
The table `Élève` (cartes), like the column `Étage` (hotel), only matches with the capital É.

Correction to the previous entry: its "491 tests with the committed exam file" was measured with two exam
files present (`2023-juin-restaurant.sql` had appeared and was not moved aside); with the hotel exam alone the
suite has 488 tests.

### Justification

v1.4.0 is not released yet (latest tag v1.3.2), so the files go into v1.4.0 without a new version.

### Delta

| File | Change |
|---|---|
| `src/databases/exams/2023-juin-restaurant.sql`, `2024-juin-cartes.sql`, `2024-sept-gym.sql`, `2025-juin-loisirs.sql` | New exam databases (by the user) |
| `changelog.md` | v1.4.0: five exam databases |
| `docs/app_state.md` | Exam list with tables, `Élève` note, `-- Source:` note, test count |

### Versioning

No version change (v1.4.0, not yet released).

### Content Record

- Each file's `-- Source:` comment shows the teacher's folder name, e.g. `2023 GCG INFOR juin (myTube,
  restaurant)`; the exam files are public.
- Lint OK; typecheck OK; 500 tests, OK (16 for the 5 exam files); build OK (Node 26.13.1).
  `changelog.md` and `docs/app_state.md` updated.

### VCS

```
CHORE: add four more exam databases (v1.4.0)

- restaurant (2023 juin), cartes (2024 juin), gym (2024 sept) and
  loisirs (2025 juin); all load with foreign keys enforced

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Browser check of the exam dialog, v1.4.0 released

### Context

The user reported the "Exams…" feature as all OK in the browser and had pushed and deployed v1.4.0.

### Delta

| File | Change |
|---|---|
| `docs/app_state.md` | Exam dialog checked by the user; live site v1.4.0 (tag at ae4ee2c), CI green |

### Versioning

No version change (v1.4.0, released; documentation only).

### Content Record

- CI run for ae4ee2c: success. GitHub Pages deployment of 7943420 ("Deploy build v1.4.0") was still waiting.
- Remaining: missing MS Access functions, mobile layout (needs the user's input), TypeScript 7 (waits for
  typescript-eslint).
- No code change (last run: lint OK; typecheck OK; 500 tests, OK; build OK). `docs/app_state.md` updated.

### VCS

```
DOCS: record the browser check of the exam dialog (v1.4.0)

- the user checked "Exams…" in the browser; v1.4.0 is live, CI green

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Primary key for the Employé table (v1.4.1)

### Context

The user reported that the database "Cours p. 80 ... 95 - Employé" has no primary key.

### Analysis

- `src/databases/cours-p-80-95-employe.sql` declared `Numéro float` without a key (the comment said
  "clé primaire"). The other sample databases use `Numéro int NOT NULL` + `PRIMARY KEY (Numéro)`.
- The 19 `Numéro` values (1–19) are unique, so the key holds.
- Added a test in `CurrentDB.test.ts`: every table of every sample database has a primary key. It failed
  for `Employé` only before the fix.

### Justification

Same style as the other sample databases, so the table panel shows the key in bold. The test catches a missing
key in any future sample database. `docs/dbs/Cours p80-95 - Employes.sql` (outside the app) was not changed.

### Delta

| File | Change |
|---|---|
| `src/databases/cours-p-80-95-employe.sql` | `Numéro int NOT NULL`, `PRIMARY KEY (Numéro)` |
| `src/classes/CurrentDB.test.ts` | New test per sample database: every table has a primary key |
| `package.json`, `package-lock.json` | Version 1.4.1 |
| `changelog.md` | v1.4.1: Employé primary key |
| `docs/app_state.md` | Version, Employé key, test result |

### Versioning

1.4.0 → 1.4.1

### Content Record

- The Employé table now has the primary key `Numéro` (int, NOT NULL).
- Lint OK; typecheck OK; 511 tests, OK; build OK (Node 26.13.1). Nothing skipped.
  `changelog.md` and `docs/app_state.md` updated.

### VCS

```
FIX: add primary key to the Employé table (v1.4.1)

- Numéro becomes int NOT NULL with PRIMARY KEY (Numéro), like the
  other sample databases
- new test: every table of every sample database has a primary key

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Immediate syntax errors for queries that do not run live (v1.5.0)

### Context

The user noted that `SELECT ; * from Employé` only disables live updates ("Live updates only run a single
query. Click "Run SQL".") and asked whether an error should be shown at once. After a discussion, the user
asked to implement it.

### Analysis

- `liveBlockReason` splits at `;` and blocks the query before SQLite sees it, so the typo is shown only after
  **Run SQL**.
- sql.js `db.iterateStatements()` compiles one statement at a time and throws at the first one that fails;
  freeing the statements without stepping them runs nothing (checked on a scratch DB: a DELETE was not run).
- Compile errors other than syntax are unreliable here: `CREATE TABLE X …; INSERT INTO X …` gives "no such table: X",
  and a `[parameter]` gives "no such column".

### Justification

Compile-only checking gives the real SQLite message with no risk to the data and no SQL parser of our own.
Filtering to syntax errors avoids false errors; anything else keeps the old "Click Run SQL" message. The check
is skipped when the user switched live updates off.

### Delta

| File | Change |
|---|---|
| `src/utils/syntaxCheck.ts` | New: `findSyntaxError(db, sql)`: toSqlite, compile each statement, report syntax errors ("Statement n:" with several) |
| `src/utils/syntaxCheck.test.ts` | New: errors per statement, ignored compile errors, MS Access error, nothing run |
| `src/composables/useQueryRunner.ts` | Blocked live query: show the syntax error in red (`queryError`), status message unchanged |
| `src/composables/useQueryRunner.test.ts` | Immediate syntax errors for the three block reasons, cleared after a fix, not when live is off |
| `src/components/HelpDrawer.vue`, `README.md` | Syntax errors shown at once for Run SQL queries |
| `package.json`, `package-lock.json` | Version 1.5.0 |
| `changelog.md` | v1.5.0: immediate syntax errors |
| `docs/app_state.md` | Feature, business rule, tests |

### Versioning

1.4.1 → 1.5.0

### Content Record

- Blocked queries are compiled (never run) after the live delay; the first syntax error is shown below the
  editor, e.g. `Statement 1: near ";": syntax error`. The status message above still says why it does not run live.
- Only "syntax error", "incomplete input", "unrecognized token" and MS Access conversion errors are shown.
- Caveat: SQLite reads `SELECT Nom FORM Client` as an alias, so the error points at `Client`, not `FORM`.
- Lint OK; typecheck OK; 528 tests, OK; build OK (Node 26.13.1). Nothing skipped.
  `changelog.md` and `docs/app_state.md` updated.

### VCS

```
ADD: show syntax errors of queries that do not run live (v1.5.0)

- a query blocked from live updates (several statements, not a SELECT,
  parameters) is compiled without running while typing; a syntax error
  (e.g. "SELECT ; * FROM Employé", "DELET FROM t") is shown at once
- only real syntax errors and MS Access conversion errors are shown;
  "no such table/column" may come from an earlier statement or a parameter
- help drawer and README updated

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Font size setting for the whole app (v1.6.0)

### Context

The user asked to discuss changing the font size, then chose whole-app scaling with presets in the settings drawer.

### Analysis

- About 45 fixed `font-size: …px` values in `src/style.css`; Monaco had a fixed `fontSize: 14` and ignores CSS.
- Approach: all text sizes in rem, `html { font-size: calc(100% * var(--font-scale, 1)) }`, four presets
  (0.875 / 1 / 1.125 / 1.25) stored in `localStorage` (`fontSize`), applied before mounting; Monaco gets
  `14 × scale` px through a shared `ref` and `updateOptions`.
- Text fields keep `max(16px, 1rem)` (iOS Safari zooms in on smaller text fields), also the select box's `--vs-font-size`.
- Headless Chrome check (PC 1366 px, phone 390 px; Small / Normal / Extra large; settings drawer at Extra large)
  found the PC header breaking at Extra large (fixed 250 px for the title): now 15.625rem. Side drawers 20rem.

### Justification

rem + one root variable scales every text with one value and keeps the browser's own default size as base;
browser zoom would also scale the layout and is not discoverable for students. Only font sizes were converted,
not paddings and widths, to keep the layout as it is.

### Delta

| File | Change |
|---|---|
| `src/utils/fontSize.ts` | New: presets, stored value, `applyFontSize`, `setFontSize`, `editorFontSize`, shared `fontSizeId` |
| `src/utils/fontSize.test.ts` | New: presets, storage (blocked/broken), scale on `<html>`, Monaco size |
| `src/fontSizeStyles.test.ts` | New: no px font sizes in style.css, root scale, text fields ≥ 16 px |
| `src/style.css` | px font sizes → rem; root scale; select box font; title space 15.625rem; side drawers 20rem |
| `src/components/SettingsDrawer.vue` | Title "Settings"; "Font size" radio group (segmented buttons) |
| `src/components/SettingsDrawer.test.ts` | Font size buttons shown, selected, saved |
| `src/components/SqlEditor.vue` | Monaco font size from the setting, updated live |
| `src/main.ts` | Stored font size applied before mounting |
| `src/components/SqlExercise.test.ts` | Drawer title "Settings" |
| `src/components/HelpDrawer.vue`, `README.md` | Font size setting explained |
| `package.json`, `package-lock.json` | Version 1.6.0 |
| `changelog.md` | v1.6.0 |
| `docs/app_state.md` | Features, UI, configuration, business rules, tests, known issues |

### Versioning

1.5.0 → 1.6.0

### Content Record

- Settings (⚙) → Font size: Small / Normal / Large / Extra large; the whole app and the SQL editor
  (12 / 14 / 16 / 18 px) change at once; remembered in `localStorage`.
- Caveats: fixed px heights and widths do not grow; at Extra large on a phone the toolbar text wraps. The grey band
  between editor and output on phones exists at Normal too. Not yet checked by the user in a real browser.
- Lint OK; typecheck OK; 541 tests, OK; build OK (Node 26.13.1). Nothing skipped.
  `changelog.md` and `docs/app_state.md` updated.

### VCS

```
ADD: font size setting for the whole app (v1.6.0)

- settings drawer (now "Settings"): Small / Normal / Large / Extra large,
  stored in localStorage and applied before the page mounts
- all text sizes in style.css are rem, scaled by --font-scale on <html>;
  Monaco gets 14 px x scale; text fields stay >= 16 px for iOS Safari
- header title space and side drawers grow with the text (checked in
  headless Chrome on PC and phone)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Ctrl + mouse wheel zoom in the SQL editor (v1.7.0)

### Context

After the font size setting (v1.6.0) the user asked to add Ctrl + mouse wheel zoom in the editor.

### Analysis

- Monaco has it built in: option `mouseWheelZoom` (Ctrl + wheel; on macOS Cmd + wheel or Ctrl, i.e. a trackpad pinch).
  It changes Monaco's global `EditorZoom` level (-5 … 20, about 10 % per step), kept in memory only.
- Choosing a font size preset runs `editor.action.fontZoomReset` (from `register.all`), so the preset size is exact.
- Headless Chrome (CDP mouse wheel events): 2 × Ctrl + wheel 14 → 16.8 px; plain wheel scrolls; Large → 16 px, Normal → 14 px.

### Justification

Monaco's own option needs no own wheel handling and matches VS Code behaviour; the zoom is not stored because
the stored font size preset is the lasting setting and a reload should give the known size.

### Delta

| File | Change |
|---|---|
| `src/components/SqlEditor.vue` | `mouseWheelZoom: true`; preset change resets the zoom |
| `src/components/SqlEditor.test.ts` | New: fake Monaco; start size, wheel zoom on, resize + reset on preset change |
| `src/components/HelpDrawer.vue`, `README.md` | Editor zoom explained |
| `package.json`, `package-lock.json` | Version 1.7.0 |
| `changelog.md` | v1.7.0 |
| `docs/app_state.md` | Features, business rules, tests, known issues |

### Versioning

1.6.0 → 1.7.0

### Content Record

- Ctrl + mouse wheel over the editor (Mac: Cmd + wheel or pinch) zooms only the editor text; a reload or a new
  font size in the settings undoes it.
- Lint OK; typecheck OK; 544 tests, OK; build OK (Node 26.13.1). Nothing skipped.
  `changelog.md` and `docs/app_state.md` updated.

### VCS

```
ADD: Ctrl + mouse wheel zoom in the SQL editor (v1.7.0)

- Ctrl + wheel (Mac: Cmd + wheel or trackpad pinch) zooms the editor
  text with Monaco's mouseWheelZoom; in memory only, a reload undoes it
- choosing a font size preset resets the zoom, so the editor shows
  exactly the chosen size
- checked in headless Chrome; help drawer and README updated

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Grey gap between editor and output on phone and tablet (v1.7.1)

### Context

The user asked to fix the grey gap between the editor and the output on mobile (noted as a known issue in v1.6.0).

### Analysis

- Measured in headless Chrome (390 × 844): `.sql-editor__area` = 50% of `.sql-section` (396 px),
  `.sql-editor-input__area` = `calc(100% - 35px)` = 361 px with a grey background, but the Monaco editor is a fixed 180 px
  on phone / tablet. The toolbar + status line are 79 px, not 35 px, so the grey box also reached 44 px into the output.
- Fix (only below 1120 px, `@media (max-width: 1119.98px)`): `.sql-section` flex column; editor area and its input box
  `height: auto`, `flex: none`; `.output__wrapper` `flex: 1 1 auto; min-height: 200px`.
- After: editor box 184 px, output starts at its bottom edge and fills the rest; with 73 result rows they scroll inside
  the output (390 × 844 and 820 × 1180); PC 1366 px unchanged.

### Justification

Letting the output take the free space gives more room to results on a small screen than stretching the editor; the
PC layout (resizable, editor fills its area) is not touched because the media query stops below 1120 px.

### Delta

| File | Change |
|---|---|
| `src/style.css` | New phone / tablet block: flex column, editor area auto height, output fills the rest |
| `src/components/mobileLayout.test.ts` | New: stylesheet checks for that block |
| `package.json`, `package-lock.json` | Version 1.7.1 |
| `changelog.md` | v1.7.1 |
| `docs/app_state.md` | UI, tests, known issues (gap removed; 28 px phone page overflow noted) |

### Versioning

1.7.0 → 1.7.1

### Content Record

- The grey gap is gone on phone and tablet; the output starts right below the editor and uses the rest of the screen.
- Caveat (older than this fix): on a phone the page is 28 px taller than the screen (`.sql-section` assumes a 53 px
  header, the phone header is 81 px), so the bottom of the output needs a small page scroll.
- Lint OK; typecheck OK; 548 tests, OK; build OK (Node 26.13.1). Nothing skipped.
  `changelog.md` and `docs/app_state.md` updated.

### VCS

```
FIX: no grey gap between editor and output on phone and tablet (v1.7.1)

- below 1120 px the editor area was 50% of the page while the editor is
  a fixed 180 px: an empty grey band, and its grey box (sized for a 35 px
  toolbar) reached 44 px into the output
- the editor area now takes only the height it needs and the output tabs
  fill the rest (flex column); PC layout unchanged
- checked in headless Chrome at 390 and 820 px with 73 result rows

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Page fits the screen on phone and tablet (v1.7.2)

### Context

After v1.7.1 the user asked to fix the 28 px page overflow on phones.

### Analysis

- `.sql-section` was `calc(100vh - 53px)`; the phone header wraps to 81 px (tablet 41 px), so a fixed value cannot fit.
- Below 1120 px: `.app-root` (new class on App.vue's root div) is a flex column `height: 100vh; height: 100dvh`; header
  `flex: none`; `.sql-content` and `.sql-section` `flex: 1 1 0; min-height: 0`, columns; `body { overflow: auto }`.
- First try with `flex: 1 0 auto` let the output grow with its content (page 3342 px with 73 rows): basis 0 needed.
- Second finding: the output panel was `calc(100% - 20px)` under a ~50 px tab bar, 30 px below the output; the output is
  now a column too (tabs `flex: none`, panel `flex: 1 1 0; min-height: 0`).
- Headless Chrome, 73 rows: 390 × 844 and 820 × 1180 page = screen height, output ends at the screen's bottom edge, rows
  scroll inside; 844 × 390 output 200 px, page scrolls to 473 px; PC 1366 px same as before.

### Justification

Letting flexbox share the height removes every assumed header / tab bar height (they differ per width and with the
font size setting); `100dvh` avoids the iOS address bar hiding the bottom of the page.

### Delta

| File | Change |
|---|---|
| `src/App.vue` | Root div gets class `app-root` |
| `src/style.css` | Phone / tablet block: one-screen flex column, basis-0 sharing, output tabs as column, body scroll |
| `src/components/mobileLayout.test.ts` | Checks for the new rules |
| `package.json`, `package-lock.json` | Version 1.7.2 |
| `changelog.md` | v1.7.2 |
| `docs/app_state.md` | UI, tests, known issue removed |

### Versioning

1.7.1 → 1.7.2

### Content Record

- Phone and tablet pages now fit the screen exactly; results scroll inside the output; a phone in landscape scrolls the page.
- The overflow on phones was 58 px in total (28 px header + 30 px output panel), not only 28 px.
- Lint OK; typecheck OK; 550 tests, OK; build OK (Node 26.13.1). Nothing skipped.
  `changelog.md` and `docs/app_state.md` updated.

### VCS

```
FIX: page fits the screen exactly on phone and tablet (v1.7.2)

- the middle section was 100vh - 53px while the phone header is 81 px,
  and the output panel was 100% - 20px under a 50 px tab bar: the page
  was 58 px too tall on phones and the last result rows were hidden
- below 1120 px the page is now a flex column one screen tall (100dvh,
  fallback 100vh); header, editor and tabs take what they need and the
  output panel scrolls in the rest; too short screens scroll the page
- checked in headless Chrome at 390x844, 820x1180, 844x390; PC unchanged

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Phone editor toolbar on one line (v1.7.3)

### Context

The user asked for an explanation of fixing the toolbar wrapping at Extra large on phones, then chose short "Live" labels
and a non-breaking "Run SQL".

### Analysis

- At 390 px the toolbar needed ~390 px at Normal and ~470 px at Extra large; the indicator text was ~45% of it.
- LiveIndicator.vue renders the full state and a short one ("Live" / "Live off", `aria-hidden`); below 760 px the
  short one is shown and the full one visually hidden (clip-path), so screen readers still read the full state.
- `.cta-btn { white-space: nowrap }`.
- Measuring "Live off" showed 9 px overflow at 360 px + Extra large and 49 px at 320 px + Extra large. Phone spacing
  tightened (Input tab, indicator, Run SQL padding: about 40 px) and `.editor-btn__wrapper { flex-wrap: wrap }` as fallback.
- Result (headless Chrome, 320 / 360 / 390 px × 4 font sizes × live on / off): one 48 px line everywhere except
  320 px + Extra large + "Live off" (2 rows, 69 px), never wider than the screen; tablet 820 px still shows the full text.

### Justification

The dot's colour already carries the state, so the short label loses no information on screen; hiding the "Input" tab
or two toolbar rows were the alternatives, which change the look more or cost height.

### Delta

| File | Change |
|---|---|
| `src/components/LiveIndicator.vue` | Full + short label (computed), phone media query, nowrap |
| `src/components/LiveIndicator.test.ts` | New: labels per state, aria-hidden, phone-only style |
| `src/style.css` | `.cta-btn` nowrap; phone toolbar spacing and wrap fallback |
| `src/components/mobileLayout.test.ts` | Checks for these rules |
| `src/components/HelpDrawer.vue`, `README.md` | Short labels and colours explained |
| `package.json`, `package-lock.json` | Version 1.7.3 |
| `changelog.md` | v1.7.3 |
| `docs/app_state.md` | UI, tests, known issue removed |

### Versioning

1.7.2 → 1.7.3

### Content Record

- Phones show 🟢 Live / 🔴 Live off / ⚪ Live off; Run SQL stays on one line; the toolbar fits from 360 px at every font size.
- Caveat: at 320 px + Extra large with live updates off, the buttons move to a second row (by design, no overflow).
- Lint OK; typecheck OK; 557 tests, OK; build OK (Node 26.13.1). Nothing skipped.
  `changelog.md` and `docs/app_state.md` updated.

### VCS

```
FIX: phone editor toolbar stays on one line (v1.7.3)

- the live indicator shows "Live" / "Live off" on phones instead of the
  full sentence, which stays for screen readers (visually hidden)
- "Run SQL" never breaks over two lines (white-space: nowrap)
- less spacing in the phone toolbar; if it still does not fit (320 px at
  Extra large), the buttons wrap to a second row instead of overflowing
- checked in headless Chrome at 320/360/390 px, all font sizes, live on/off

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Live indicator as a real button (v1.7.4)

### Context

The user asked whether the live indicator could become a real button and still look the same, then chose the plain
button (name = state text) and the tooltip "Click or press Enter to …".

### Analysis

- LiveIndicator.vue was a `<div @click>`: not focusable, no Enter / Space, no button role.
- Now `<button type="button">` with a reset (`appearance: none; background: none; border: 0; padding: 0; margin: 0;
  font: inherit; color: inherit; text-align: inherit`), `position: relative` for the visually hidden phone label, and
  `:focus-visible` ring (#0556f3, as the other buttons). The dot is `aria-hidden`.
- First attempt put an HTML comment before the `<button>`: Vue then renders a fragment with two roots (tests saw a
  DIV root, the tooltip directive did not attach); the comment moved inside the button.
- Headless Chrome: 8 toolbar screenshots (390 / 1366 px × Normal / Extra large × on / off, including right after a mouse
  click) byte-identical to the div version; Tab reaches it after 5 presses, outline solid rgb(5, 86, 243), tooltip shown,
  Enter → "User-disabled live updates", Space → back.

### Justification

A native button gives focus, Enter / Space and the role without own key handling; option 2 (`aria-pressed`) could
not express "off for this query".

### Delta

| File | Change |
|---|---|
| `src/components/LiveIndicator.vue` | `<button type="button">`, text-look reset, focus ring, dot aria-hidden, tooltip text |
| `src/components/LiveIndicator.test.ts` | Button role/type/name, focus + click, style checks |
| `src/components/tooltip.test.ts` | New tooltip text |
| `src/components/HelpDrawer.vue`, `README.md` | Tab + Enter mentioned |
| `package.json`, `package-lock.json` | Version 1.7.4 |
| `changelog.md` | v1.7.4 |
| `docs/app_state.md` | UI, tests |

### Versioning

1.7.3 → 1.7.4

### Content Record

- The indicator looks the same (screenshots byte-identical); keyboard users reach it with Tab and toggle it with
  Enter or Space; screen readers say e.g. "Auto-enabled live updates, button, Click or press Enter to disable live updates".
- Lint OK; typecheck OK; 560 tests, OK; build OK (Node 26.13.1). Nothing skipped.
  `changelog.md` and `docs/app_state.md` updated.

### VCS

```
FIX: live indicator is a real button, usable with the keyboard (v1.7.4)

- the indicator was a clickable div: not reachable with Tab, no Enter /
  Space, read as plain text; it is now a <button type="button">
- drawn without the browser button look (font, colour, spacing
  inherited), so it looks the same; focus ring on keyboard focus only
- the dot is aria-hidden (not read as "green circle"); tooltip says
  "Click or press Enter to ..."
- headless Chrome: screenshots byte-identical to before; Tab, focus
  ring, tooltip, Enter and Space checked

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```
