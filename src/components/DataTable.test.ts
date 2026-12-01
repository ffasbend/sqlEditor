// @vitest-environment happy-dom
// src/components/DataTable.test.ts
// Renders DataTable (query results and table records) and checks what students see.
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import DataTable from './DataTable.vue'
import { TableColumn } from '../classes/TableColumn'
import { ForeignKey } from '../classes/ForeignKey'
import { withAppGlobals } from '../test/mountOptions'

describe('DataTable', () => {
  it('shows column names and rows of a query result', () => {
    const wrapper = mount(DataTable, {
      props: { columns: ['Nom', 'Prix'], rows: [['Dracula', 20], ['Roter Drache', 17]] },
      global: withAppGlobals,
    })
    expect(wrapper.findAll('th').map((th) => th.text())).toEqual(['Nom', 'Prix'])
    expect(wrapper.findAll('tbody tr').map((tr) => tr.findAll('td').map((td) => td.text())))
      .toEqual([['Dracula', '20'], ['Roter Drache', '17']])
  })

  it('shows NULL greyed out, unlike an empty text', () => {
    const wrapper = mount(DataTable, {
      props: { columns: ['a', 'b'], rows: [[null, '']] },
      global: withAppGlobals,
    })
    const [nullCell, emptyCell] = wrapper.findAll('td')
    expect(nullCell.find('.null-value').text()).toBe('NULL')
    expect(emptyCell.text()).toBe('')
    expect(emptyCell.find('.null-value').exists()).toBe(false)
  })

  it('shows decimals with at most 12 significant digits', () => {
    const wrapper = mount(DataTable, { props: { columns: ['x'], rows: [[33 * 1.1]] }, global: withAppGlobals })
    expect(wrapper.find('td').text()).toBe('36.3')
  })

  it('marks primary and foreign keys of a database table', () => {
    const fk = new ForeignKey('NumClient', 'Client', 'NumClient', 'NO ACTION', 'NO ACTION')
    const columns = [
      new TableColumn(0, 'NumCommande', 'INT', true, null, true),
      new TableColumn(1, 'NumClient', 'INT', false, null, false, fk),
    ]
    const wrapper = mount(DataTable, { props: { columns, rows: [[1, 25]] }, global: withAppGlobals })
    const [pk, fkCol] = wrapper.findAll('th span')
    expect(pk.classes()).toContain('primary-key')
    expect(pk.classes()).not.toContain('foreign-key')
    expect(fkCol.classes()).toContain('foreign-key')
    expect(fkCol.text()).toBe('NumClient')
  })
})
