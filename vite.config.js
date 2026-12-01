// vite.config.js
// Vite build/dev-server configuration, also used by Vitest for the unit tests.
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// package.json is the single source of truth for the app version.
// It is injected at build time as the global constant __APP_VERSION__.
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8'))

// https://vite.dev/config/
export default defineConfig({
  base: '', // base URL, make path relative
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  // The Monaco editor worker is bundled by Vite itself (src/utils/monacoWorker.ts).
  plugins: [vue()],
  server: {
    allowedHosts: true,
  },
  test: {
    // Unit tests live next to the code they test: src/**/<name>.test.{js,ts}
    include: ['src/**/*.test.{js,ts}'],
    environment: 'node',
  },
})
