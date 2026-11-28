import { describe, expect, it } from 'vitest'
import type { TableColumn } from '../types/table'
import { aggregateColumnValues, groupTableRows } from './tableGroups'

interface Expense {
  id: string
  category: string
  date: string
  amount: number | null
}

const expenses: Expense[] = [
  { id: 'exp-1', category: 'Food', date: '2026-11-24', amount: -6.75 },
  { id: 'exp-2', category: 'Travel', date: '2026-11-16', amount: -428.4 },
  { id: 'exp-3', category: 'Food', date: '2026-11-12', amount: -15.42 },
  { id: 'exp-4', category: 'Travel', date: '2026-11-06', amount: null },
]

describe('groupTableRows', () => {
  it('gathers rows by value, in the order their first row appears', () => {
    const expenseGroups = groupTableRows(expenses, (expense) => expense.category)

    expect(expenseGroups.map((expenseGroup) => expenseGroup.groupKey)).toEqual(['Food', 'Travel'])
    expect(expenseGroups[0]?.rows.map((expense) => expense.id)).toEqual(['exp-1', 'exp-3'])
  })
})

describe('aggregateColumnValues', () => {
  function aggregateAmounts(aggregate: TableColumn<Expense>['aggregate']) {
    return aggregateColumnValues(expenses, { key: 'amount', type: 'number', aggregate })
  }

  it('sums, averages and counts, leaving empty cells out of the numbers', () => {
    expect(aggregateAmounts('sum')).toBeCloseTo(-450.57)
    expect(aggregateAmounts('average')).toBeCloseTo(-150.19)
    expect(aggregateAmounts('count')).toBe(4)
  })

  it('finds the lowest and the highest value with the order of the column type', () => {
    expect(aggregateAmounts('min')).toBe(-428.4)
    expect(aggregateAmounts('max')).toBe(-6.75)
    expect(aggregateColumnValues(expenses, { key: 'date', type: 'date', aggregate: 'max' })).toBe('2026-11-24')
  })

  it('accepts a function of its own and returns nothing without an aggregate', () => {
    expect(aggregateAmounts((expenseRows) => expenseRows.filter((expense) => expense.amount === null).length)).toBe(1)
    expect(aggregateAmounts(undefined)).toBeUndefined()
  })
})
