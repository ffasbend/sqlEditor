// src/components/feedbackStyles.test.ts
// Checks that the message below the editor only uses styles the app defines.
// Bug before v1.1.2: it used Bootstrap classes (alert, alert-danger, d-block, mt-2)
// although Bootstrap is not installed, so errors and warnings had no colour, and
// "row(s) affected" was meant to be red.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/** Reads a source file relative to this test. */
const read = (path: string): string => readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf-8')

// The messages are set in the query runner and shown by SqlExercise.vue
const exercise = read('../composables/useQueryRunner.ts') + read('./SqlExercise.vue')
const editor = read('./SqlEditor.vue')
const styles = read('../style.css')

describe('feedback below the editor', () => {
  const kinds = [...exercise.matchAll(/showFeedback\([^;]*?,\s*'(\w*)'\)/g)].map((m) => m[1])

  it('uses no Bootstrap classes', () => {
    expect(exercise + editor).not.toMatch(/\balert(-\w+)?\b|\bd-block\b|\bmt-2\b/)
  })

  it('has a style for every kind it uses', () => {
    expect(kinds).toEqual(expect.arrayContaining(['error', 'warning', 'success']))
    for (const kind of new Set(kinds.filter(Boolean))) {
      expect(styles).toContain(`.feedback--${kind} {`)
    }
  })

  it('shows affected rows as success and query errors as error', () => {
    expect(exercise).toMatch(/showFeedback\([^;]*row\(s\) affected[`'],\s*'success'\)/)
    expect(exercise).toMatch(/showFeedback\([^;]*error\.message[^;]*,\s*'error'\)/)
  })
})
