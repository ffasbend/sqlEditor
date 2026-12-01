// src/components/selectStyles.test.ts
// Checks how the database select box (vue3-select-component 1.x) is wired and styled.
// Its stylesheet sets `*, :before, :after { box-sizing: border-box }` for the WHOLE
// page; the app is laid out with the browser default (content-box), so style.css must
// restore that and keep border-box only inside the select box and its menu.
// (No component mounting in these tests: the sources are checked.)
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/** Reads a source file relative to this test. */
const read = (path: string): string => readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf-8')

const styles = read('../style.css').replace(/\s+/g, ' ')
const exercise = read('./SqlExercise.vue')

describe('database select box', () => {
  it('restores the default box-sizing for the app', () => {
    expect(styles).toContain('html *, html *::before, html *::after { box-sizing: content-box; }')
  })

  it('keeps border-box inside the select box and its menu', () => {
    expect(styles).toMatch(/\[data-assembled-select\], \[data-assembled-select\] \*,[^{]*\[data-select-popover\] \*[^{]*\{ box-sizing: border-box; \}/)
  })

  it('uses the smaller font on small screens through the component variable', () => {
    expect(styles).toContain('.select-db [data-assembled-select] { --vs-font-size: 9pt; }')
    expect(styles).not.toMatch(/\.search-input|\.single-value/) // class names of 0.9, gone in 1.x
  })

  it('imports the 1.x component and its stylesheet, with an id and an accessible name', () => {
    expect(exercise).toContain("import { Select as VueSelect } from 'vue3-select-component';")
    expect(exercise).toContain("import 'vue3-select-component/styles.css';")
    expect(exercise).toMatch(/<VueSelect[^>]*id="select-db-input"[^>]*aria-label="Select a database"/s)
    expect(exercise).not.toContain('inputId=')
  })

  // The selected value is written into the page (a `modelvalue` attribute of the menu):
  // with the SQL script as value, the whole script of the database ended up there.
  it('uses the database label, not its SQL script, as the selected value', () => {
    expect(exercise).toMatch(/<VueSelect[^>]*:get-option-value="\(option\) => option\.label"/s)
  })
})
