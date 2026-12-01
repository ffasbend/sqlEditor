// @vitest-environment happy-dom
// src/components/SqlExercise.test.ts
// Renders the whole page (PrimeVue drawers and tabs, select box, buttons) and uses it.
// Stand-ins: the Monaco editor (does not run in happy-dom) is replaced by a textarea
// with the same props and events; the database is real sql.js, loaded the Node way.
import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount, flushPromises, type VueWrapper } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import { withPrimeVue } from '../test/mountOptions'

// The editor: a textarea that emits what SqlEditor.vue emits.
// (__esModule: Vue's async component loader takes `default` only from a marked module)
vi.mock('./SqlEditor.vue', () => ({
  __esModule: true,
  default: defineComponent({
    name: 'SqlEditorStandIn',
    props: { modelValue: { type: String, default: '' }, error: { type: String, default: '' } },
    emits: ['update:modelValue', 'change'],
    setup(props, { emit }) {
      return () => h('div', [
        h('textarea', {
          id: 'editor-stand-in',
          value: props.modelValue,
          onInput: (e: Event) => {
            const value = (e.target as HTMLTextAreaElement).value
            emit('update:modelValue', value)
            emit('change', value)
          },
        }),
        props.error ? h('div', { class: 'invalid-feedback' }, props.error) : null,
      ])
    },
  }),
}))

// The database: real sql.js; in Node it finds its wasm file by itself.
vi.mock('../utils/database', async () => {
  const { default: initSqlJs } = await import('sql.js')
  const { registerAccessFunctions } = await import('../utils/accessSql')
  const SQL = await initSqlJs()
  let db: import('sql.js').Database | null = null
  return {
    initDatabase: async (sql: string) => {
      db?.close()
      db = registerAccessFunctions(new SQL.Database())
      db.run('PRAGMA foreign_keys = ON;')
      db.run(sql)
      return db
    },
    getDatabase: () => db,
  }
})

const { default: SqlExercise } = await import('./SqlExercise.vue')

let wrapper: VueWrapper | undefined

afterEach(() => {
  wrapper?.unmount()
  document.body.innerHTML = ''
  localStorage.clear()
})

/** Mounts the page and waits for the async editor and the empty database. */
const mountPage = async () => {
  wrapper = mount(SqlExercise, { attachTo: document.body, global: withPrimeVue })
  await flushPromises()
  await new Promise((r) => setTimeout(r, 50))
  await flushPromises()
  return wrapper
}

/** Types into the editor stand-in and waits for the live update (debounced 500 ms). */
const typeQuery = async (sql: string) => {
  const editor = document.getElementById('editor-stand-in') as HTMLTextAreaElement
  editor.value = sql
  editor.dispatchEvent(new Event('input'))
  await new Promise((r) => setTimeout(r, 600))
  await flushPromises()
}

const runSqlButton = () =>
  [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Run SQL') as HTMLButtonElement

describe('SqlExercise page', () => {
  it('collapse buttons hide and show the side columns and say so to screen readers', async () => {
    await mountPage()
    const left = document.getElementById('shrink-btn-left') as HTMLButtonElement
    const leftColumn = document.getElementById('left-side') as HTMLElement
    expect(left.tagName).toBe('BUTTON')
    expect(left.getAttribute('aria-expanded')).toBe('true')
    expect(left.getAttribute('aria-controls')).toBe('left-side')
    expect(leftColumn.classList).toContain('table-info__wrapper')

    left.click()
    await nextTick()
    expect(left.getAttribute('aria-expanded')).toBe('false')
    expect(left.getAttribute('aria-label')).toBe('Show the table structure')
    expect(leftColumn.classList).toContain('hide-table-info__wrapper')

    const right = document.getElementById('shrink-btn-right') as HTMLButtonElement
    right.click()
    await nextTick()
    expect(right.getAttribute('aria-expanded')).toBe('false')
    expect(document.getElementById('right-side')?.classList).toContain('hide-available-table__wrapper')
  })

  it('enables Run SQL only for queries that do not run live', async () => {
    await mountPage()
    await typeQuery('SELECT 1')
    expect(runSqlButton().disabled).toBe(true)
    await typeQuery('CREATE TABLE t (a)')
    expect(runSqlButton().disabled).toBe(false)
    expect(document.body.textContent).toContain('Live updates only support SELECT queries')
  })

  it('runs a non-SELECT with Run SQL and shows the affected rows in green', async () => {
    await mountPage()
    await typeQuery('CREATE TABLE t (a); INSERT INTO t VALUES (1), (2)')
    runSqlButton().click()
    await flushPromises()
    const feedback = document.querySelector('.feedback')
    expect(feedback?.textContent?.trim()).toBe('2 row(s) affected')
    expect(feedback?.classList).toContain('feedback--success')
  })

  it('shows an explained error in red and marks the editor', async () => {
    await mountPage()
    await typeQuery('CREATE TABLE t (a INTEGER PRIMARY KEY); INSERT INTO t VALUES (1), (1)')
    runSqlButton().click()
    await flushPromises()
    const feedback = document.querySelector('.feedback')
    expect(feedback?.classList).toContain('feedback--error')
    expect(feedback?.textContent).toMatch(/UNIQUE constraint failed: t\.a\. A record with this a already exists/)
    expect(document.querySelector('.invalid-feedback')?.textContent).toBe('Query error')
  })

  it('choosing a database in the select box fills the table panels and runs the query', async () => {
    localStorage.setItem('sqlQuery', 'SELECT NumCommande FROM Commande WHERE NumCommande <= 2')
    await mountPage()
    expect(document.body.textContent).toContain('No Database selected')

    ;(document.querySelector('[data-select-trigger]') as HTMLElement).click()
    await flushPromises()
    const option = [...document.querySelectorAll('[role=option]')]
      .find((o) => o.textContent?.includes('Exercice 5 - Commandes')) as HTMLElement
    expect(option).toBeDefined()
    option.click()
    await new Promise((r) => setTimeout(r, 600)) // live update of the saved query (debounced)
    await flushPromises()

    expect(document.querySelector('[data-select-trigger]')?.textContent).toContain('Exercice 5 - Commandes')
    const tableNames = [...document.querySelectorAll('#right-side .table-name')].map((e) => e.textContent?.trim())
    expect(tableNames).toEqual(['Article', 'Client', 'Commande', 'Concerner'])
    const result = document.querySelector('.output-area__table table')
    expect([...(result?.querySelectorAll('tbody td') ?? [])].map((td) => td.textContent?.trim())).toEqual(['1', '2'])
    expect(document.body.textContent).not.toContain('No Database selected')
  })

  // Phone / tablet layout: "Output" and "Available Tables" tabs (PrimeVue Tabs before
  // option C, own markup after; both had to pass).
  it('switches between the output and the available tables with the tabs', async () => {
    localStorage.setItem('sqlQuery', 'SELECT NumCommande FROM Commande WHERE NumCommande = 1')
    await mountPage()
    ;(document.querySelector('[data-select-trigger]') as HTMLElement).click()
    await flushPromises()
    ;([...document.querySelectorAll('[role=option]')]
      .find((o) => o.textContent?.includes('Exercice 5')) as HTMLElement).click()
    await new Promise((r) => setTimeout(r, 600))
    await flushPromises()

    const tabs = [...document.querySelectorAll<HTMLElement>('.output__wrapper [role="tab"]')]
    expect(tabs.map((t) => t.textContent?.trim())).toEqual(['Output', 'Available Tables'])
    expect(tabs.map((t) => t.getAttribute('aria-selected'))).toEqual(['true', 'false'])
    /** Text of the tab panels that are shown (an inactive one is hidden or not rendered). */
    const shownPanels = () => [...document.querySelectorAll<HTMLElement>('.output__wrapper [role="tabpanel"]')]
      .filter((p) => !p.hidden && p.style.display !== 'none')
      .map((p) => p.textContent ?? '')
    expect(shownPanels()).toHaveLength(1)
    expect(shownPanels()[0]).toContain('NumCommande')
    expect(shownPanels()[0]).not.toContain('Concerner')

    tabs[1].click()
    await flushPromises()
    expect(tabs.map((t) => t.getAttribute('aria-selected'))).toEqual(['false', 'true'])
    expect(shownPanels()).toHaveLength(1)
    expect(shownPanels()[0]).toContain('Concerner')

    // keyboard: the arrow keys move between the tabs
    tabs[1].focus()
    tabs[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', code: 'ArrowLeft', bubbles: true }))
    await flushPromises()
    expect(document.activeElement).toBe(tabs[0])
  })

  it('opens the help drawer with the app version', async () => {
    await mountPage()
    const help = [...document.querySelectorAll('button.editor-btn')][0] as HTMLButtonElement
    help.click()
    await flushPromises()
    expect(document.body.textContent).toContain(`Online SQL Editor Help (v${__APP_VERSION__})`)
    expect(document.body.textContent).toContain('Support for MS Access')
  })
})
