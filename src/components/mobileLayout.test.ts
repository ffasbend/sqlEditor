// src/components/mobileLayout.test.ts
// Phone / tablet layout (below 1120 px): the editor is a fixed 180 px there. Before v1.7.1 its
// area was 50% of the page, which left an empty grey band between the editor and the output
// (and its grey box, sized for a 35 px toolbar, reached 44 px into the output). Now the editor
// area takes only the height it needs and the output fills the rest (measured in headless
// Chrome at 390 and 820 px). (No browser in these tests: the stylesheet is checked.)
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const styles = readFileSync(fileURLToPath(new URL('../style.css', import.meta.url)), 'utf-8')
  .replace(/\/\*[\s\S]*?\*\//g, '') // without comments
  .replace(/\s+/g, ' ')

/** The phone / tablet block of the stylesheet (everything below the PC layout). */
const phoneTablet = styles.match(/@media screen and \(max-width: 1119\.98px\) \{(.*?\}) \}/)?.[1] ?? ''

describe('phone and tablet layout', () => {
  it('has its own block, just below the PC layout (min-width: 1120px)', () => {
    expect(phoneTablet).not.toBe('')
    expect(styles).toContain('@media screen and (min-width: 1120px)')
  })

  it('stacks editor and output in a column', () => {
    expect(phoneTablet).toContain('.sql-section { display: flex; flex-direction: column; }')
  })

  it('gives the editor area only the height it needs (no grey band)', () => {
    expect(phoneTablet).toContain('.sql-editor__area, .sql-editor-input__area { height: auto; }')
    expect(phoneTablet).toContain('.sql-editor__area { flex: none; }')
  })

  it('lets the output fill the rest of the page', () => {
    expect(phoneTablet).toContain('.output__wrapper { flex: 1 1 auto; height: auto; min-height: 200px; }')
  })
})
