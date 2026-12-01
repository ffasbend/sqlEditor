// src/components/parameterDialogFocus.test.ts
// Checks how ParameterDialog.vue gets the cursor into its first field: the field is
// marked autofocus and the browser's <dialog> focuses it when it opens; nothing focuses
// a field by itself on opening. History: with PrimeVue's Dialog (before option C), a
// field focused on its `show` event lost the focus to the × button when the open
// animation ended. (Source checks; the rendering is tested in ParameterDialog.test.ts.)
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const source = readFileSync(fileURLToPath(new URL('./ParameterDialog.vue', import.meta.url)), 'utf-8')
const template = source.slice(source.indexOf('<template>'), source.indexOf('</template>'))
const styles = readFileSync(fileURLToPath(new URL('../style.css', import.meta.url)), 'utf-8').replace(/\s+/g, ' ')

describe('ParameterDialog focus', () => {
  // `autofocus` on the first field is tested by rendering (ParameterDialog.test.ts).
  it('does not focus a field on @show (PrimeVue moves the focus away afterwards)', () => {
    expect(template).not.toMatch(/@show=/)
  })

  // The browser centres a modal <dialog> with margin: auto; the global "* { margin: 0 }"
  // rule in style.css put it in the top-left corner (found in a headless Chrome check).
  it('keeps the dialog centred (margin: auto) and 16 px from the top on phones', () => {
    expect(styles).toMatch(/\.parameter-dialog \{[^}]*margin: auto;/)
    expect(styles).toContain('.parameter-dialog--top { margin: 16px auto auto; }')
  })

  it('selects the text on focus, so a remembered value is replaced by typing', () => {
    expect(template).toMatch(/<input[^>]*@focus="selectText"/)
  })
})
