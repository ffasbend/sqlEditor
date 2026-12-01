// @vitest-environment happy-dom
// src/components/SettingsDrawer.test.ts
// Renders the settings drawer (log levels) and uses its switches. Written before
// PrimeVue's ToggleSwitch and Divider were replaced by own markup, so both versions
// had to pass (except the accessible name, which the PrimeVue switches lacked).
import { describe, it, expect, afterEach } from 'vitest'
import { mount, flushPromises, type VueWrapper } from '@vue/test-utils'
import SettingsDrawer from './SettingsDrawer.vue'
import { logger } from '../utils/logger'
import { withPrimeVue } from '../test/mountOptions'

let wrapper: VueWrapper | undefined

afterEach(() => {
  wrapper?.unmount()
  document.body.innerHTML = ''
  for (const level of ['success', 'error', 'info', 'debug'] as const) logger.setLevel(level, level === 'success')
  localStorage.clear()
})

/** Mounts the drawer, opens it and returns its switches in display order. */
const openDrawer = async () => {
  wrapper = mount(SettingsDrawer, { attachTo: document.body, global: withPrimeVue })
  ;(wrapper.vm as unknown as { open: () => void }).open()
  await flushPromises()
  return [...document.querySelectorAll<HTMLInputElement>('input[role="switch"]')]
}

describe('SettingsDrawer', () => {
  it('shows one switch per log level, reflecting the stored levels', async () => {
    logger.setLevel('error', true)
    const switches = await openDrawer()
    expect(document.body.textContent).toContain('Log Levels')
    expect(switches).toHaveLength(4) // success, error, info, debug
    expect(switches.map((s) => s.checked)).toEqual([true, true, false, false])
  })

  it('switching a level on saves it (also for the next page load)', async () => {
    const switches = await openDrawer()
    switches[3].click() // debug
    await flushPromises()
    expect(logger.getLevels().debug).toBe(true)
    expect(JSON.parse(localStorage.getItem('loggerLevels') ?? '{}').debug).toBe(true)
    expect(switches[3].checked).toBe(true)

    switches[3].click()
    await flushPromises()
    expect(logger.getLevels().debug).toBe(false)
  })

  it('gives each switch its label as name for screen readers', async () => {
    const switches = await openDrawer()
    const names = switches.map((s) => s.labels?.[0]?.textContent?.trim() ?? s.getAttribute('aria-label') ?? '')
    expect(names).toEqual(['Successful queries', 'Errors', 'Info', 'Full debug'])
  })

  it('separates the levels from the hint with a line', async () => {
    await openDrawer()
    expect(document.querySelector('.p-drawer hr, .p-drawer [role="separator"]')).not.toBeNull()
    expect(document.body.textContent).toContain('Changes are saved automatically')
  })
})
