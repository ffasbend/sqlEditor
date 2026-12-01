// @vitest-environment happy-dom
// src/components/ParameterDialog.test.ts
// Renders the parameter dialog (the browser's <dialog>, PrimeVue's Dialog before
// option C) and uses it like a student: fields per parameter, remembered values,
// invalid dates under the field, Enter, Run query, Cancel, × and Esc.
import { describe, it, expect, afterEach } from 'vitest'
import { mount, flushPromises, type VueWrapper } from '@vue/test-utils'
import { nextTick } from 'vue'
import ParameterDialog from './ParameterDialog.vue'
import { withAppGlobals } from '../test/mountOptions'
import type { ParameterInputs } from '../utils/accessSql'

type Dialog = { open: (names: string[], previous: ParameterInputs) => Promise<ParameterInputs | null> }

let wrapper: VueWrapper | undefined

afterEach(() => {
  wrapper?.unmount()
  document.body.innerHTML = ''
})

/**
 * Mounts the dialog and opens it.
 * @param names - Parameter names.
 * @param previous - Remembered values.
 * @returns The answer promise and helpers to reach the rendered dialog.
 */
const openDialog = async (names: string[], previous: ParameterInputs = {}) => {
  wrapper = mount(ParameterDialog, { attachTo: document.body, global: withAppGlobals })
  const answer = (wrapper.vm as unknown as Dialog).open(names, previous)
  await nextTick()
  await flushPromises()
  const field = (i: number) => document.getElementById(`parameter-${i}`) as HTMLInputElement
  /** Types a value like the user (sets it and fires the input event for v-model). */
  const type = async (i: number, value: string) => {
    field(i).value = value
    field(i).dispatchEvent(new Event('input'))
    await nextTick()
  }
  const button = (text: string) =>
    [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === text) as HTMLButtonElement
  return { answer, field, type, button }
}

/** Resolves to 'pending' if the promise has not settled yet. */
const settled = <T>(promise: Promise<T>) =>
  Promise.race([promise, new Promise<'pending'>((r) => setTimeout(() => r('pending'), 20))])

describe('ParameterDialog', () => {
  it('shows one labelled field per parameter, filled with the remembered values', async () => {
    const { field } = await openDialog(['Born before', 'Name pattern'], { 'Name pattern': 's*' })
    expect(document.body.textContent).toContain('This query asks for 2 values.')
    expect(document.querySelector('label[for="parameter-0"]')?.textContent).toBe('Born before')
    expect(document.querySelector('label[for="parameter-1"]')?.textContent).toBe('Name pattern')
    expect(field(0).value).toBe('')
    expect(field(1).value).toBe('s*')
  })

  it('runs the query with the typed values', async () => {
    const { answer, type, button } = await openDialog(['Born before', 'Name pattern'])
    await type(0, '1/1/1980')
    await type(1, 's*')
    button('Run query').click()
    await flushPromises()
    expect(await answer).toEqual({ 'Born before': '1/1/1980', 'Name pattern': 's*' })
  })

  it('shows an invalid date under its field and stays open until it is fixed', async () => {
    const { answer, field, type, button } = await openDialog(['Born before'])
    await type(0, '#13/40/1980#')
    button('Run query').click()
    await flushPromises()

    expect(await settled(answer)).toBe('pending')
    expect(document.getElementById('parameter-0-error')?.textContent).toMatch(/Invalid date #13\/40\/1980#/)
    expect(field(0).getAttribute('aria-invalid')).toBe('true')
    expect(field(0).getAttribute('aria-describedby')).toBe('parameter-0-error')

    await type(0, '12/31/1979')
    button('Run query').click()
    await flushPromises()
    expect(await answer).toEqual({ 'Born before': '12/31/1979' })
  })

  it('Cancel stops the query', async () => {
    const { answer, button } = await openDialog(['Born before'])
    button('Cancel').click()
    await flushPromises()
    expect(await answer).toBeNull()
  })

  // Bug found by this test: the answer came from PrimeVue's hide event, which fires from
  // its closing animation; now it follows the visible state (Cancel, Esc, ×).
  it('the × button stops the query too', async () => {
    const { answer } = await openDialog(['Born before'])
    const close = document.querySelector('button[aria-label="Close"]') as HTMLButtonElement
    expect(close).not.toBeNull()
    close.click()
    await flushPromises()
    expect(await answer).toBeNull()
  })

  it('opens as a modal dialog named by its title', async () => {
    await openDialog(['A'])
    const dialog = document.querySelector('dialog') as HTMLDialogElement
    expect(dialog.open).toBe(true)
    const title = document.getElementById(dialog.getAttribute('aria-labelledby') ?? '')
    expect(title?.textContent).toBe('Enter parameter values')
  })

  it('Esc stops the query (the browser closes the dialog)', async () => {
    const { answer } = await openDialog(['A'])
    ;(document.querySelector('dialog') as HTMLDialogElement).close()
    await flushPromises()
    expect(await answer).toBeNull()
  })

  it('Enter moves to the next field and runs the query from the last one', async () => {
    const { answer, field, type } = await openDialog(['A', 'B'])
    expect(field(0).getAttribute('enterkeyhint')).toBe('next')
    expect(field(1).getAttribute('enterkeyhint')).toBe('go')

    await type(0, '1')
    field(0).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await flushPromises()
    expect(document.activeElement).toBe(field(1))
    expect(await settled(answer)).toBe('pending')

    await type(1, '2')
    field(1).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await flushPromises()
    expect(await answer).toEqual({ A: '1', B: '2' })
  })

  it('marks the first field autofocus (the browser focuses it when the dialog opens)', async () => {
    const { field } = await openDialog(['A', 'B'])
    expect(field(0).hasAttribute('autofocus')).toBe(true)
    expect(field(1).hasAttribute('autofocus')).toBe(false)
  })
})
