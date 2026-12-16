// @vitest-environment happy-dom
// src/components/LiveIndicator.test.ts
// The live updates indicator: full state text (shown on wider screens, always read by screen
// readers) and the short "Live" / "Live off" label that phones show instead, so the editor
// toolbar stays on one line (it wrapped to 2–3 lines before v1.7.3). happy-dom does not apply
// media queries, so which one is visible is checked in the component's style.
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
})
