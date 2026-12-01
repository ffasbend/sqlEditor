// @vitest-environment happy-dom
// src/components/ExamDialog.test.ts
// Renders the exam dialog (the browser's <dialog>) with made-up exams and uses it like a
// student: search, choose with a click or Enter, arrow keys, a failed download, Cancel,
// × and Esc.
import { describe, it, expect, afterEach } from 'vitest'
import { mount, flushPromises, type VueWrapper } from '@vue/test-utils'
import { nextTick } from 'vue'
import ExamDialog, { type ChosenExam } from './ExamDialog.vue'
import { withAppGlobals } from '../test/mountOptions'
import type { ExamEntry } from '../utils/examFiles'

type Dialog = { open: () => Promise<ChosenExam | null> }

let wrapper: VueWrapper | undefined

afterEach(() => {
  wrapper?.unmount()
  document.body.innerHTML = ''
})

/**
 * A made-up exam whose download gives `SQL of <file>` (or fails).
 * @param file - File name.
 * @param name - Name shown.
 * @param fails - True: the download fails (like a lost connection).
 * @returns The exam.
 */
const exam = (file: string, name: string, fails = false): ExamEntry => ({
  file,
  name,
  load: () => (fails ? Promise.reject(new Error('offline')) : Promise.resolve(`SQL of ${file}`)),
})

const EXAMS = [
  exam('2026-01-drones.sql', 'Gestion des réservations de drones'),
  exam('2025-sept-hotel.sql', '2025 GCG INFOR sept (hotel)'),
  exam('2025-06-broken.sql', 'Broken download', true),
]

/**
 * Mounts the dialog and opens it.
 * @returns The answer promise and helpers to reach the rendered dialog.
 */
const openDialog = async () => {
  wrapper = mount(ExamDialog, { props: { exams: EXAMS }, attachTo: document.body, global: withAppGlobals })
  const answer = (wrapper.vm as unknown as Dialog).open()
  await nextTick()
  await flushPromises()
  const search = () => document.getElementById('exam-search') as HTMLInputElement
  /** Types into the search field like the user. */
  const type = async (value: string) => {
    search().value = value
    search().dispatchEvent(new Event('input'))
    await nextTick()
  }
  const examButtons = () => [...document.querySelectorAll<HTMLButtonElement>('.exam-dialog__exam')]
  const button = (text: string) =>
    [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === text) as HTMLButtonElement
  const dialog = () => document.querySelector('dialog') as HTMLDialogElement
  const vm = wrapper.vm as unknown as Dialog
  return { answer, vm, search, type, examButtons, button, dialog }
}

/** Resolves to 'pending' if the promise has not settled yet. */
const settled = <T>(promise: Promise<T>) =>
  Promise.race([promise, new Promise<'pending'>((r) => setTimeout(() => r('pending'), 20))])

describe('ExamDialog', () => {
  it('opens as a modal named "Exams" with every exam listed, in the given order', async () => {
    const { dialog, examButtons } = await openDialog()
    expect(dialog().open).toBe(true)
    expect(dialog().getAttribute('aria-labelledby')).toBe('exam-dialog-title')
    expect(document.getElementById('exam-dialog-title')?.textContent).toBe('Exams')
    expect(examButtons().map((b) => b.querySelector('.exam-dialog__name')?.textContent)).toEqual([
      'Gestion des réservations de drones', '2025 GCG INFOR sept (hotel)', 'Broken download',
    ])
    expect(examButtons()[1].textContent).toContain('2025-sept-hotel.sql')
    expect(document.getElementById('exam-count')?.textContent).toBe('3 exams')
  })

  it('narrows the list while typing and says when nothing matches', async () => {
    const { type, examButtons } = await openDialog()
    await type('hotel')
    expect(examButtons()).toHaveLength(1)
    expect(document.getElementById('exam-count')?.textContent).toBe('1 exam')
    await type('reservation')
    expect(examButtons()[0].textContent).toContain('drones')
    await type('nothing like this')
    expect(examButtons()).toHaveLength(0)
    expect(document.getElementById('exam-count')?.textContent).toBe('No exam found.')
  })

  it('gives the clicked exam with its SQL and closes', async () => {
    const { answer, examButtons, dialog } = await openDialog()
    examButtons()[1].click()
    const chosen = await answer
    expect(chosen?.exam.file).toBe('2025-sept-hotel.sql')
    expect(chosen?.sql).toBe('SQL of 2025-sept-hotel.sql')
    expect(dialog().open).toBe(false)
  })

  it('Enter in the search field chooses the first exam listed', async () => {
    const { answer, type, search } = await openDialog()
    await type('2025')
    search().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
    expect((await answer)?.exam.file).toBe('2025-sept-hotel.sql')
  })

  it('↓ / ↑ move between the search field and the exams', async () => {
    const { search, examButtons } = await openDialog()
    search().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }))
    expect(document.activeElement).toBe(examButtons()[0])
    examButtons()[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }))
    expect(document.activeElement).toBe(examButtons()[1])
    examButtons()[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }))
    examButtons()[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }))
    expect(document.activeElement).toBe(search())
  })

  it('stays open with a message when the download fails', async () => {
    const { answer, examButtons, dialog } = await openDialog()
    examButtons()[2].click()
    await flushPromises()
    expect(await settled(answer)).toBe('pending')
    expect(dialog().open).toBe(true)
    expect(document.querySelector('[role=alert]')?.textContent).toContain('Could not load "Broken download"')
    // another exam still works
    examButtons()[0].click()
    expect((await answer)?.exam.file).toBe('2026-01-drones.sql')
  })

  it.each(['Cancel', '×', 'Esc'])('%s closes without choosing', async (how) => {
    const { answer, button, dialog } = await openDialog()
    if (how === 'Cancel') button('Cancel').click()
    else if (how === '×') (document.querySelector('[aria-label="Close"]') as HTMLButtonElement).click()
    else dialog().close() // what the browser does on Esc
    expect(await answer).toBeNull()
    expect(dialog().open).toBe(false)
  })

  it('starts with an empty search each time it opens', async () => {
    const { answer, vm, type, button, search } = await openDialog()
    await type('hotel')
    button('Cancel').click()
    await answer
    void vm.open()
    await nextTick()
    await flushPromises()
    expect(search().value).toBe('')
  })
})
