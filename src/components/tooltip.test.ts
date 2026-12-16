// @vitest-environment happy-dom
// src/components/tooltip.test.ts
// The v-tooltip directive as students meet it: the foreign key hint on table columns
// and the hint on the live status indicator. Written before PrimeVue's Tooltip was
// replaced by an own directive, so both had to pass (except what PrimeVue lacked).
import { describe, it, expect, afterEach } from 'vitest'
import { mount, flushPromises, type VueWrapper } from '@vue/test-utils'
import DataTable from './DataTable.vue'
import LiveIndicator from './LiveIndicator.vue'
import { TableColumn } from '../classes/TableColumn'
import { ForeignKey } from '../classes/ForeignKey'
import { withAppGlobals } from '../test/mountOptions'

let wrapper: VueWrapper | undefined

afterEach(() => {
  wrapper?.unmount()
  document.body.innerHTML = ''
})

/** The visible tooltip's text, or null if none is shown. */
const tooltipText = () => document.querySelector('[role="tooltip"]')?.textContent?.trim() ?? null

/** Lets the directive react (PrimeVue shows and hides with timers). */
const settle = async () => {
  await flushPromises()
  await new Promise((r) => setTimeout(r, 50))
}

/** Mounts a table with a foreign key column and returns its header spans. */
const mountTable = () => {
  const fk = new ForeignKey('NumClient', 'Client', 'NumClient', 'NO ACTION', 'NO ACTION')
  const columns = [
    new TableColumn(0, 'NumCommande', 'INT', true, null, true),
    new TableColumn(1, 'NumClient', 'INT', false, null, false, fk),
  ]
  wrapper = mount(DataTable, { props: { columns, rows: [] }, attachTo: document.body, global: withAppGlobals })
  return wrapper.findAll('th span').map((s) => s.element as HTMLElement)
}

describe('v-tooltip', () => {
  it('shows the target of a foreign key on hover and hides it on leave', async () => {
    const [, fkHeader] = mountTable()
    expect(tooltipText()).toBeNull()
    fkHeader.dispatchEvent(new MouseEvent('mouseenter'))
    await settle()
    expect(tooltipText()).toBe('Client > NumClient')
    fkHeader.dispatchEvent(new MouseEvent('mouseleave'))
    await settle()
    expect(tooltipText()).toBeNull()
  })

  it('shows nothing for a column without foreign key', async () => {
    const [pkHeader] = mountTable()
    pkHeader.dispatchEvent(new MouseEvent('mouseenter'))
    await settle()
    expect(tooltipText()).toBeNull()
  })

  it('shows the live indicator hint, following its state', async () => {
    wrapper = mount(LiveIndicator, {
      props: { isAutoDisabled: false, isUserDisabled: false },
      attachTo: document.body,
      global: withAppGlobals,
    })
    const indicator = wrapper.element as HTMLElement
    indicator.dispatchEvent(new MouseEvent('mouseenter'))
    await settle()
    expect(tooltipText()).toBe('Click or press Enter to disable live updates')
    indicator.dispatchEvent(new MouseEvent('mouseleave'))
    await wrapper.setProps({ isUserDisabled: true })
    indicator.dispatchEvent(new MouseEvent('mouseenter'))
    await settle()
    expect(tooltipText()).toBe('Click or press Enter to re-enable live updates')
  })

  it('links the tooltip to its element for screen readers and closes with Esc', async () => {
    const [, fkHeader] = mountTable()
    fkHeader.dispatchEvent(new MouseEvent('mouseenter'))
    await settle()
    const tip = document.querySelector('[role="tooltip"]') as HTMLElement
    expect(tip.id).not.toBe('')
    expect(fkHeader.getAttribute('aria-describedby')).toBe(tip.id)
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await settle()
    expect(tooltipText()).toBeNull()
    expect(fkHeader.hasAttribute('aria-describedby')).toBe(false)
  })

  // A modal <dialog> (the drawers) lies above everything else; a bubble added to <body>
  // would be hidden behind it.
  it('puts the bubble inside an open dialog when its element is in one', async () => {
    const dialog = document.createElement('dialog')
    document.body.appendChild(dialog)
    dialog.showModal()
    const fk = new ForeignKey('NumClient', 'Client', 'NumClient', 'NO ACTION', 'NO ACTION')
    wrapper = mount(DataTable, {
      props: { columns: [new TableColumn(1, 'NumClient', 'INT', false, null, false, fk)], rows: [] },
      attachTo: dialog,
      global: withAppGlobals,
    })
    ;(wrapper.find('th span').element as HTMLElement).dispatchEvent(new MouseEvent('mouseenter'))
    await settle()
    expect(dialog.querySelector('[role="tooltip"]')?.textContent).toBe('Client > NumClient')
  })

  it('removes a visible tooltip when its element disappears', async () => {
    const [, fkHeader] = mountTable()
    fkHeader.dispatchEvent(new MouseEvent('mouseenter'))
    await settle()
    wrapper?.unmount()
    wrapper = undefined
    await settle()
    expect(tooltipText()).toBeNull()
  })
})
