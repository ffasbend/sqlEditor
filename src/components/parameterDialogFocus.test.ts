// src/components/parameterDialogFocus.test.ts
// Checks how ParameterDialog.vue gets the cursor into its first field.
// Bug before the fix: the dialog focused the first field on PrimeVue's `show` event,
// which fires when the open animation STARTS. When the animation ends, PrimeVue's
// Dialog focuses the first element marked `autofocus`, else its close button (×), so the
// cursor jumped from the field to the × button. (No component mounting in these tests:
// the source is checked instead.)
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const source = readFileSync(fileURLToPath(new URL('./ParameterDialog.vue', import.meta.url)), 'utf-8')
const template = source.slice(source.indexOf('<template>'), source.indexOf('</template>'))

describe('ParameterDialog focus', () => {
  it('marks the first field with autofocus, so PrimeVue focuses it after the animation', () => {
    expect(template).toMatch(/<input[^>]*:autofocus="i === 0"/)
  })

  it('does not focus a field on @show (PrimeVue moves the focus away afterwards)', () => {
    expect(template).not.toMatch(/@show=/)
  })

  it('selects the text on focus, so a remembered value is replaced by typing', () => {
    expect(template).toMatch(/<input[^>]*@focus="selectText"/)
  })
})
