// src/components/mobileLayout.test.ts
// Phone / tablet layout (below 1120 px): the editor is a fixed 180 px there. Before v1.7.1 its
// area was 50% of the page, which left an empty grey band between the editor and the output
// (and its grey box, sized for a 35 px toolbar, reached 44 px into the output). Now the editor
// area takes only the height it needs and the output fills the rest (measured in headless
// Chrome at 390 and 820 px). Before v1.7.2 the middle section was 100vh - 53px while the phone
// header is 81 px (page 28 px taller than the screen) and the output panel was 100% - 20px under
// a 50 px tab bar (30 px more): now the page is a column exactly one screen tall (100dvh), and
// only the free height is shared, so a long result scrolls inside the output.
// (No browser in these tests: the stylesheet is checked.)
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

  it('makes the page a column exactly one screen tall (visible height on phones)', () => {
    expect(phoneTablet).toContain('.app-root { display: flex; flex-direction: column; height: 100vh; height: 100dvh; }')
    expect(phoneTablet).toContain('.app-root > header { flex: none; }')
    expect(phoneTablet).toContain('.sql-content { flex: 1 1 0; min-height: 0; display: flex; flex-direction: column; }')
  })

  it('stacks editor and output in a column sharing only the free height', () => {
    expect(phoneTablet).toContain('.sql-section { flex: 1 1 0; min-height: 0; height: auto; display: flex; flex-direction: column; }')
  })

  it('lets the page scroll when the screen is too short (phone in landscape)', () => {
    expect(phoneTablet).toContain('body { overflow: auto; }')
  })

  it('gives the editor area only the height it needs (no grey band)', () => {
    expect(phoneTablet).toContain('.sql-editor__area, .sql-editor-input__area { height: auto; }')
    expect(phoneTablet).toContain('.sql-editor__area { flex: none; }')
  })

  // v1.7.3: the toolbar wrapped to 2-3 lines on phones (measured in headless Chrome at 320,
  // 360 and 390 px, every font size, live updates on and off)
  it('keeps "Run SQL" on one line', () => {
    expect(styles).toMatch(/\.cta-btn \{ white-space: nowrap;/)
  })

  it('tightens the phone toolbar and lets its buttons wrap instead of leaving the screen', () => {
    const phone = styles.match(/@media screen and \(max-width: 759px\) \{(.*?\}) \}/)?.[1] ?? ''
    expect(phone).toContain('.input-tab { padding-left: 8px; padding-right: 8px; }')
    expect(phone).toContain('.live-indicator-content { padding: 1px 0; margin-left: 0; }')
    expect(phone).toContain('.cta-btn { padding-left: 8px; padding-right: 8px; }')
    expect(phone).toContain('.editor-btn__wrapper { flex-wrap: wrap; row-gap: 4px; }')
  })

  it('lets the output fill the rest of the page, the tab panel below the tabs', () => {
    expect(phoneTablet).toContain('.output__wrapper { flex: 1 1 0; height: auto; min-height: 200px; display: flex; flex-direction: column; }')
    expect(phoneTablet).toContain('.output-header__container { flex: none; }')
    expect(phoneTablet).toContain('.output__wrapper > .output-panels { flex: 1 1 0; min-height: 0; height: auto; }')
  })
})
