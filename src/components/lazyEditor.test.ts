// src/components/lazyEditor.test.ts
// The Monaco editor is most of the app's JavaScript. It is loaded as a separate file
// after the page appears (defineAsyncComponent), so a phone on a slow connection shows
// the page first instead of a blank screen (measured: about 8.4 s blank on slow 4G
// before). A single static import of Monaco anywhere else would pull it back into
// the main file. (No build in these tests: the sources are checked.)
import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const SRC = fileURLToPath(new URL('../', import.meta.url))
const read = (path: string): string => readFileSync(join(SRC, path), 'utf-8')

/**
 * Lists the app's source files (tests excluded), relative to src/.
 * @param dir - Directory to scan.
 * @returns Relative paths.
 */
const sourceFiles = (dir: string = SRC): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return sourceFiles(path)
    return /\.(ts|vue)$/.test(name) && !/\.test\.ts$/.test(name) ? [relative(SRC, path)] : []
  })

describe('lazy-loaded editor', () => {
  const exercise = read('components/SqlExercise.vue')

  it('loads SqlEditor asynchronously, with a placeholder and an error message', () => {
    expect(exercise).toMatch(/defineAsyncComponent\(\{[\s\S]*loader: \(\) => import\('\.\/SqlEditor\.vue'\)/)
    expect(exercise).toMatch(/loadingComponent: EditorLoading/)
    expect(exercise).toMatch(/errorComponent: EditorLoadError/)
    expect(exercise).not.toMatch(/import SqlEditor from/)
  })

  it('imports Monaco only in the editor and its worker setup', () => {
    const importers = sourceFiles().filter((file) => /from ['"]monaco-editor|import ['"]monaco-editor/.test(read(file)))
    expect(importers.sort()).toEqual(['components/SqlEditor.vue', 'utils/monacoWorker.ts'])
  })

  it('imports the worker setup only from the editor', () => {
    const importers = sourceFiles().filter((file) => read(file).includes("utils/monacoWorker'"))
    expect(importers).toEqual(['components/SqlEditor.vue'])
  })
})
