// eslint.config.js
// ESLint (flat config) for the JS, TS and Vue sources: recommended rules of ESLint,
// typescript-eslint and eslint-plugin-vue. Only correctness rules, no formatting.
// Run with `npm run lint` (also run in CI).
import js from '@eslint/js'
import pluginVue from 'eslint-plugin-vue'
import tseslint from 'typescript-eslint'
import globals from 'globals'

export default tseslint.config(
  { ignores: ['dist/**', 'node_modules/**', 'public/**'] },

  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...pluginVue.configs['flat/recommended'],

  {
    files: ['**/*.{js,ts,vue}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        ...globals.browser,
        // injected by vite.config.js at build time
        __APP_VERSION__: 'readonly',
      },
    },
    rules: {
      // Catches a URL pasted as a statement (`https://x.y/z();` = label + comment),
      // which silently removed a call in v1.0.10 (see source-sanity.test.ts).
      'no-labels': 'error',
      // Unused variables are dead code; `_name` marks an intentionally unused one.
      '@typescript-eslint/no-unused-vars': ['error', {
        argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none',
      }],
      // No `any`: use the real type, `unknown` (and narrow it) or a generic.
      '@typescript-eslint/no-explicit-any': 'error',
      // The template formatting rules of the Vue preset are style, not correctness.
      'vue/max-attributes-per-line': 'off',
      'vue/singleline-html-element-content-newline': 'off',
      'vue/multiline-html-element-content-newline': 'off',
      'vue/html-self-closing': 'off',
      'vue/html-indent': 'off',
      'vue/html-closing-bracket-newline': 'off',
      'vue/first-attribute-linebreak': 'off',
      'vue/attributes-order': 'off',
      'vue/attribute-hyphenation': 'off',
      'vue/v-on-event-hyphenation': 'off',
    },
  },

  // <script lang="ts"> in .vue files: parse with the TypeScript parser
  {
    files: ['**/*.vue'],
    languageOptions: { parserOptions: { parser: tseslint.parser } },
  },

  // Node scripts and tests
  {
    files: ['*.config.js', 'src/**/*.test.{js,ts}'],
    languageOptions: { globals: { ...globals.node } },
  },
)
