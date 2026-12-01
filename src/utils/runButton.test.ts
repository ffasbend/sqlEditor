// src/utils/runButton.test.ts
// Unit tests for the "Run SQL" button rule, and a check that SqlExercise.vue uses it.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { isRunSqlDisabled } from './runButton'

describe('isRunSqlDisabled', () => {
  it('is disabled for a query that runs live', () => {
    expect(isRunSqlDisabled(false, false)).toBe(true)
  })

  it('is enabled for a query that cannot run live (non-SELECT, parameters, several statements)', () => {
    expect(isRunSqlDisabled(false, true)).toBe(false)
  })

  it('is enabled when the user switched live updates off', () => {
    expect(isRunSqlDisabled(true, false)).toBe(false)
    expect(isRunSqlDisabled(true, true)).toBe(false)
  })
})

describe('Run SQL button in SqlExercise.vue', () => {
  const source = readFileSync(
    fileURLToPath(new URL('../components/SqlExercise.vue', import.meta.url)),
    'utf-8'
  )
  // Bug before v1.1.1: a failed run disabled the button until the SQL was edited,
  // so a parameter query could not be run again with other values.
  it('does not depend on the error of the last run', () => {
    const binding = source.match(/:disabled="([^"]*)"\s*class="cta-btn"/)?.[1]
    expect(binding).toBeDefined()
    expect(binding).toContain('isRunSqlDisabled(')
    expect(binding).not.toMatch(/error/i)
  })
})
