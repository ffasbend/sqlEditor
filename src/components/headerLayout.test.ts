// src/components/headerLayout.test.ts
// The header with the database select box must fit the screen on every device.
// Bugs before v1.3.0 (measured in headless Chrome):
// - the header's padding and the select area's padding-left came on top of their
//   widths (content-box), so the header was 25 px (phone) / 32 px (1280 px desktop)
//   wider than the screen and the select box's arrow was cut off;
// - on phones the select box had 9pt (12 px) text: iOS Safari zooms in when a text
//   field under 16 px gets the focus and stays zoomed, so after choosing a database
//   the page no longer fit the screen.
// (No browser in these tests: the stylesheet is checked.)
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const styles = readFileSync(fileURLToPath(new URL('../style.css', import.meta.url)), 'utf-8')
  .replace(/\/\*[\s\S]*?\*\//g, '') // without comments
  .replace(/\s+/g, ' ')

describe('header and database select box', () => {
  it('counts the padding inside the width of the header and the select area', () => {
    expect(styles).toContain('header, .flex-item-fill-space { box-sizing: border-box; }')
  })

  // Found in a headless Chrome screenshot (v1.3.2): PrimeVue's drawer content is
  // width: 100% plus padding; with content-box it stuck out 40 px and was cut off.
  it('lets the PrimeVue drawers count their padding inside their width', () => {
    expect(styles).toContain('.p-drawer, .p-drawer * { box-sizing: border-box; }')
  })

  it('never makes the select box text smaller than 16 px (iOS Safari would zoom in)', () => {
    expect(styles).not.toMatch(/--vs-font-size: ?(9pt|1[0-5]px|[0-9]px)/)
  })
})
