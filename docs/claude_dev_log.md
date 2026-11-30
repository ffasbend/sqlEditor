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
