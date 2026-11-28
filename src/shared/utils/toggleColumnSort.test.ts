import { describe, expect, it } from 'vitest'
import type { TableSort } from '../types/table'
import { toggleColumnSort } from './toggleColumnSort'

const amountColumn = { key: 'amount' }
const dateColumn = { key: 'date', firstSortDirection: 'descending' as const }

describe('toggleColumnSort', () => {
  it('goes from the first direction to the other one, then back to unsorted', () => {
    const ascendingSort = toggleColumnSort([], amountColumn)
    const descendingSort = toggleColumnSort(ascendingSort, amountColumn)

    expect(ascendingSort).toEqual([{ key: 'amount', direction: 'ascending' }])
    expect(descendingSort).toEqual([{ key: 'amount', direction: 'descending' }])
    expect(toggleColumnSort(descendingSort, amountColumn)).toEqual([])
  })

  it('starts with the first direction of the column', () => {
    expect(toggleColumnSort([], dateColumn)).toEqual([{ key: 'date', direction: 'descending' }])
  })

  it('makes a clicked column the only sort, even when it was part of several', () => {
    const severalColumns: TableSort = [
      { key: 'date', direction: 'descending' },
      { key: 'amount', direction: 'descending' },
    ]

    expect(toggleColumnSort(severalColumns, amountColumn)).toEqual([{ key: 'amount', direction: 'ascending' }])
  })

  it('adds, flips and removes a column in place while keeping the others', () => {
    const dateSort: TableSort = [{ key: 'date', direction: 'descending' }]
    const withAmount = toggleColumnSort(dateSort, amountColumn, { keepsOtherColumns: true })
    const withFlippedAmount = toggleColumnSort(withAmount, amountColumn, { keepsOtherColumns: true })

    expect(withAmount).toEqual([
      { key: 'date', direction: 'descending' },
      { key: 'amount', direction: 'ascending' },
    ])
    expect(withFlippedAmount[1]).toEqual({ key: 'amount', direction: 'descending' })
    expect(toggleColumnSort(withFlippedAmount, amountColumn, { keepsOtherColumns: true })).toEqual(dateSort)
  })
})
