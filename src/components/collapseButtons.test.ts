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

describe('collapse buttons of the side columns', () => {
  // Button, aria-expanded / aria-controls and the click are tested by rendering the page
  // (SqlExercise.test.ts); these checks cover the source and the stylesheet.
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
