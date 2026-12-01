// src/licenses.test.ts
// Checks that every direct dependency is under an open-source licence. PrimeVue 5 and
// @primeuix/themes 3 moved to the commercial "PrimeUI License" (licence key, yearly
// renewal), so the project stays on PrimeVue 4.5 (MIT); an update to such a package
// must be a decision, not an accident of `npm install`. See docs/app_state.md.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/** Licences that allow free use, also in a public app (SPDX ids). */
const OPEN_SOURCE = new Set(['MIT', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', 'ISC', '0BSD'])

/**
 * Reads a JSON file relative to the project root.
 * @param path - Path relative to the project root.
 * @returns The parsed JSON.
 */
const readJson = (path: string): Record<string, unknown> =>
  JSON.parse(readFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), 'utf-8'))

const pkg = readJson('package.json') as {
  dependencies: Record<string, string>
  devDependencies: Record<string, string>
}
const names = [...Object.keys(pkg.dependencies), ...Object.keys(pkg.devDependencies)]

describe('dependency licences', () => {
  it.each(names)('%s is open source', (name) => {
    const license = readJson(`node_modules/${name}/package.json`).license
    expect(OPEN_SOURCE).toContain(license)
  })

  it('keeps PrimeVue on 4.5.x and its theme on 2.0.x (v5 / v3 are commercial)', () => {
    expect(pkg.dependencies.primevue).toBe('~4.5.5')
    expect(pkg.dependencies['@primeuix/themes']).toBe('~2.0.3')
  })
})
