// @vitest-environment happy-dom
// src/components/LiveIndicator.test.ts
// The live updates indicator: full state text (shown on wider screens, always read by screen
// readers) and the short "Live" / "Live off" label that phones show instead, so the editor
// toolbar stays on one line (it wrapped to 2–3 lines before v1.7.3). happy-dom does not apply
// media queries, so which one is visible is checked in the component's style. Since v1.7.4 it
// is a real <button> (reachable with Tab, Enter / Space toggle it, read as "button").
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import LiveIndicator from './LiveIndicator.vue'
import { withAppGlobals } from '../test/mountOptions'

/**
 * Renders the indicator in a state and returns its two labels.
 * @param props - The indicator's state.
 * @returns The full and the short label elements' text and aria-hidden.
 */
const labels = (props: { isAutoDisabled: boolean; isUserDisabled?: boolean }) => {
  const wrapper = mount(LiveIndicator, { props, global: withAppGlobals })
  const full = wrapper.get('.live-indicator-content--full')
  const short = wrapper.get('.live-indicator-content--short')
  return {
    full: full.text(),
    short: short.text(),
    fullHidden: full.attributes('aria-hidden'),
    shortHidden: short.attributes('aria-hidden'),
  }
}

describe('LiveIndicator labels', () => {
  it('on: full "Auto-enabled live updates", short "Live"', () => {
    expect(labels({ isAutoDisabled: false })).toMatchObject({ full: 'Auto-enabled live updates', short: 'Live' })
  })

  it('off for this query: full "Auto-disabled live updates", short "Live off"', () => {
    expect(labels({ isAutoDisabled: true })).toMatchObject({ full: 'Auto-disabled live updates', short: 'Live off' })
  })

  it('off by the user: full "User-disabled live updates", short "Live off"', () => {
    expect(labels({ isAutoDisabled: false, isUserDisabled: true }))
      .toMatchObject({ full: 'User-disabled live updates', short: 'Live off' })
  })

  it('lets screen readers read only the full state', () => {
    expect(labels({ isAutoDisabled: false })).toMatchObject({ fullHidden: undefined, shortHidden: 'true' })
  })

  it('shows the short label only on phones, keeping the full one for screen readers there', () => {
    // path built with node:path: happy-dom replaces the URL class
    const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'LiveIndicator.vue'), 'utf-8')
      .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ')
    expect(source).toContain('.live-indicator-content--short { display: none; }')
    const phone = source.match(/@media screen and \(max-width: 759px\) \{(.*?\}) \}/)?.[1] ?? ''
    expect(phone).toContain('.live-indicator-content--short { display: inline; }')
    expect(phone).toMatch(/\.live-indicator-content--full \{ position: absolute;[^}]*clip-path: inset\(50%\)/)
    expect(phone).not.toMatch(/--full \{[^}]*display: none/)
  })

  it('is a button named by its state (the dot is not read out)', () => {
    const wrapper = mount(LiveIndicator, { props: { isAutoDisabled: true }, global: withAppGlobals })
    const button = wrapper.element as HTMLButtonElement
    expect(button.tagName).toBe('BUTTON')
    expect(button.type).toBe('button')
    expect(wrapper.get('.live-indicator-symbol').attributes('aria-hidden')).toBe('true')
    // accessible name: the text not hidden from screen readers
    const name = [...button.querySelectorAll('span')]
      .filter((span) => span.getAttribute('aria-hidden') !== 'true')
      .map((span) => span.textContent?.trim()).join(' ')
    expect(name).toBe('Auto-disabled live updates')
  })

  it('toggles with a click and with Enter / Space (the browser turns them into a click)', async () => {
    const wrapper = mount(LiveIndicator, { props: { isAutoDisabled: false }, attachTo: document.body, global: withAppGlobals })
    const button = wrapper.element as HTMLButtonElement
    await wrapper.trigger('click')
    // happy-dom does not turn keys into clicks; a real <button> does, and it can get the focus
    button.focus()
    expect(document.activeElement).toBe(button)
    button.click()
    expect(wrapper.emitted('click')).toHaveLength(2)
    wrapper.unmount()
  })

  it('looks like text, with a focus ring for the keyboard only', () => {
    const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'LiveIndicator.vue'), 'utf-8')
      .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ')
    const rule = source.match(/\.live-indicator \{([^}]*)\}/)?.[1] ?? ''
    for (const declaration of ['appearance: none;', 'background: none;', 'border: 0;', 'padding: 0;', 'font: inherit;', 'color: inherit;']) {
      expect(rule).toContain(declaration)
    }
    expect(source).toContain('.live-indicator:focus-visible { outline: 2px solid #0556f3;')
    expect(source).not.toMatch(/\.live-indicator:focus \{/)
  })
})
