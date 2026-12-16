// @vitest-environment happy-dom
// src/components/SqlEditor.test.ts
// Renders the SQL editor with Monaco replaced by a fake (Monaco does not run in happy-dom)
// and checks its font size: the size of the font size setting, Ctrl / Cmd + mouse wheel
// zoom switched on, and a new font size preset resetting that zoom.
import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount, flushPromises, type VueWrapper } from '@vue/test-utils'
import { fontSizeId } from '../utils/fontSize'

/** The fake Monaco editor: records the options and the actions run on it. */
const fake = vi.hoisted(() => {
  const state = {
    createOptions: undefined as Record<string, unknown> | undefined,
    updates: [] as Record<string, unknown>[],
    actionsRun: [] as string[],
  }
  const editor = {
    onDidChangeModelContent: () => ({ dispose: () => {} }),
    getValue: () => '',
    setValue: () => {},
    updateOptions: (options: Record<string, unknown>) => { state.updates.push(options) },
    getAction: (id: string) => ({ run: async () => { state.actionsRun.push(id) } }),
    dispose: () => {},
  }
  return { state, editor }
})

vi.mock('monaco-editor/editor', () => ({
  editor: {
    create: (_element: HTMLElement, options: Record<string, unknown>) => {
      fake.state.createOptions = options
      return fake.editor
    },
  },
}))
vi.mock('monaco-editor/features/register.all', () => ({}))
vi.mock('monaco-editor/languages/definitions/sql/register', () => ({}))
vi.mock('../utils/monacoWorker', () => ({}))

const { default: SqlEditor } = await import('./SqlEditor.vue')

let wrapper: VueWrapper | undefined

afterEach(() => {
  wrapper?.unmount()
  fontSizeId.value = 'normal'
  fake.state.createOptions = undefined
  fake.state.updates = []
  fake.state.actionsRun = []
})

describe('SqlEditor font size', () => {
  it('starts with the size of the font size setting', () => {
    fontSizeId.value = 'large'
    wrapper = mount(SqlEditor)
    expect(fake.state.createOptions?.fontSize).toBe(16)
  })

  it('zooms with Ctrl / Cmd + mouse wheel', () => {
    wrapper = mount(SqlEditor)
    expect(fake.state.createOptions?.mouseWheelZoom).toBe(true)
  })

  it('a new font size preset resizes the editor and resets the mouse wheel zoom', async () => {
    wrapper = mount(SqlEditor)
    fontSizeId.value = 'xlarge'
    await flushPromises()
    expect(fake.state.updates).toEqual([{ fontSize: 18 }])
    expect(fake.state.actionsRun).toEqual(['editor.action.fontZoomReset'])
  })
})
