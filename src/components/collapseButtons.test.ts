// src/components/collapseButtons.test.ts
// The ‹ › buttons that hide / show the side columns (PC layout) must work with the
// keyboard and tell screen readers what they do. Bug before v1.3.0: they were <a>
// elements without href, which Tab skips and which have no role.
// (No component mounting in these tests: the source is checked.)
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const read = (path: string): string => readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf-8')
const exercise = read('./SqlExercise.vue')
const styles = read('../style.css').replace(/\s+/g, ' ')

/**
 * Cuts out the opening tag of the element with the given id.
 * @param id - The element id.
 * @returns The tag text, or '' if not found.
 */
const openingTag = (id: string): string => {
  const at = exercise.indexOf(`id="${id}"`)
  if (at < 0) return ''
  const start = exercise.lastIndexOf('<', at)
  return exercise.slice(start, exercise.indexOf('>', at) + 1)
}

describe('collapse buttons of the side columns', () => {
  it.each([
    ['shrink-btn-left', 'leftCollapsed', 'left-side'],
    ['shrink-btn-right', 'rightCollapsed', 'right-side'],
  ])('%s is a button with its state for screen readers', (id, state, column) => {
    const tag = openingTag(id)
    expect(tag).toMatch(/^<button\b/)
    expect(tag).toContain('type="button"')
    expect(tag).toContain(`:aria-expanded="!${state}"`)
    expect(tag).toContain(`aria-controls="${column}"`)
    expect(tag).toMatch(/:aria-label="/)
  })

  it('has no clickable <a> without href left', () => {
    expect(exercise).not.toMatch(/<a\s+@click/)
  })

  // Bug in 30b75af: `.shrink-btn { display: inline-block }` came after
  // `.pc-view { display: none }` (same specificity), so the buttons showed on phones
  // and, placed 12 px outside the editor area, made the page wider than the screen.
  it('leaves display to .pc-view, so the buttons stay hidden on phones and tablets', () => {
    // every rule whose selector is exactly ".shrink-btn" (after a rule or a comment)
    const rules = [...styles.matchAll(/(?<=(?:\}|\*\/) )\.shrink-btn \{([^}]*)\}/g)].map((m) => m[1])
    expect(rules).toHaveLength(3)
    for (const body of rules) expect(body).not.toMatch(/(?:^|;|\{|\s)display\s*:/)
  })

  it('shows a focus ring for keyboard users', () => {
    expect(styles).toMatch(/\.shrink-btn:focus-visible \{[^}]*outline: 2px solid/)
  })
})
