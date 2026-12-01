// vite.config.js
// Vite build/dev-server configuration, also used by Vitest for the unit tests.
import { readFileSync } from 'node:fs'
import { basename } from 'node:path'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { examTitle } from './src/utils/examFiles.ts'

// package.json is the single source of truth for the app version.
// It is injected at build time as the global constant __APP_VERSION__.
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8'))

/** Import query that turns an exam .sql file into its name only (see examTitlePlugin). */
const EXAM_TITLE_QUERY = '?exam-title'

/**
 * Vite plugin for the "Exams…" list (src/utils/exams.ts): importing an exam file with
 * `?exam-title` gives only its name (first line `-- Exam: …`, else the file name), so the
 * list can show every exam while each exam's SQL stays in its own file, downloaded only
 * when chosen.
 * @returns The plugin.
 */
const examTitlePlugin = () => ({
  name: 'exam-title',
  /**
   * Builds the module for `<file>.sql?exam-title`: `export default "<name>"`.
   * @param {string} id - The module id (file path plus query).
   * @returns {string | null} The module code, or null for other modules.
   */
  load(id) {
    if (!id.endsWith(EXAM_TITLE_QUERY)) return null
    const file = id.slice(0, -EXAM_TITLE_QUERY.length)
    // the dev server reloads the name when the file changes
    this.addWatchFile(file)
    return `export default ${JSON.stringify(examTitle(basename(file), readFileSync(file, 'utf-8')))}`
  },
})

// https://vite.dev/config/
export default defineConfig({
  base: '', // base URL, make path relative
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  // The Monaco editor worker is bundled by Vite itself (src/utils/monacoWorker.ts).
  plugins: [vue(), examTitlePlugin()],
  server: {
    allowedHosts: true,
  },
  test: {
    // Unit tests live next to the code they test: src/**/<name>.test.{js,ts}
    include: ['src/**/*.test.{js,ts}'],
    environment: 'node',
  },
})
