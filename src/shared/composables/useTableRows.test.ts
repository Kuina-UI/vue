import { describe, expect, it } from 'vitest'
import { effectScope, nextTick, ref } from 'vue'
import type { TableColumn, TableSort } from '../types/table'
import { useTableRows } from './useTableRows'

interface Transaction {
  id: string
  merchant: string
  amount: number
}

const transactions: Transaction[] = [
  { id: 'txn-1', merchant: 'Corner Coffee', amount: -6.75 },
  { id: 'txn-2', merchant: 'Acme Corp', amount: 4850 },
  { id: 'txn-3', merchant: 'Streamly', amount: -11.99 },
  { id: 'txn-4', merchant: 'Coffee Lab', amount: -4.2 },
  { id: 'txn-5', merchant: 'Skyway Airlines', amount: -428.4 },
]

const transactionColumns: TableColumn<Transaction>[] = [{ key: 'merchant' }, { key: 'amount', type: 'number' }]

function runInScope<ScopeResult>(runScope: () => ScopeResult) {
  return effectScope().run(runScope) as ScopeResult
}

describe('useTableRows', () => {
  it('searches, sorts and cuts the rows into the asked page', () => {
    const searchQuery = ref('')
    const sort = ref<TableSort>([{ key: 'amount', direction: 'ascending' }])
    const page = ref(1)
    const { visibleRows, matchingRowCount, pageCount } = runInScope(() =>
      useTableRows(transactions, { columns: transactionColumns, searchQuery, sort, page, rowsPerPage: 2 }),
    )

    expect(visibleRows.value.map((transaction) => transaction.merchant)).toEqual(['Skyway Airlines', 'Streamly'])
    expect(pageCount.value).toBe(3)

    searchQuery.value = 'coffee'

    expect(matchingRowCount.value).toBe(2)
    expect(visibleRows.value.map((transaction) => transaction.merchant)).toEqual(['Corner Coffee', 'Coffee Lab'])
  })

  it('goes back to the first page when the search changes, and stays within the pages left', async () => {
    const searchQuery = ref('')
    const page = ref(3)
    runInScope(() => useTableRows(transactions, { columns: transactionColumns, searchQuery, page, rowsPerPage: 2 }))

    searchQuery.value = 'o'
    await nextTick()

    expect(page.value).toBe(1)

    const rowsPerPage = ref(1)
    const lastPage = ref(5)
    runInScope(() => useTableRows(transactions, { columns: transactionColumns, page: lastPage, rowsPerPage }))

    rowsPerPage.value = 2
    await nextTick()

    expect(lastPage.value).toBe(3)
  })

  it('keeps the page when the filters are rebuilt with the same values, like a parent rendering again', async () => {
    const page = ref(1)
    const parentRenderCount = ref(0)
    runInScope(() =>
      useTableRows(transactions, {
        columns: transactionColumns,
        columnFilters: () => ({ merchant: parentRenderCount.value < 0 ? 'never' : undefined }),
        page,
        rowsPerPage: 2,
      }),
    )

    page.value = 3
    parentRenderCount.value++
    await nextTick()

    expect(page.value).toBe(3)
  })

  it('puts pinned rows first, before the sort, and counts them in the first page', () => {
    const { visibleRows, matchingRowCount } = runInScope(() =>
      useTableRows(transactions, {
        columns: transactionColumns,
        sort: [{ key: 'amount', direction: 'ascending' }],
        pinnedRows: ['txn-2'],
        rowKey: (transaction) => transaction.id,
        rowsPerPage: 2,
      }),
    )

    expect(visibleRows.value.map((transaction) => transaction.merchant)).toEqual(['Acme Corp', 'Skyway Airlines'])
    expect(matchingRowCount.value).toBe(5)
  })

  it('leaves server rows as they come, and builds columns when none are given', () => {
    const { visibleRows, resolvedColumns } = runInScope(() =>
      useTableRows(transactions, { searchQuery: 'nothing matches', rowsPerPage: 2, serverSide: true }),
    )

    expect(visibleRows.value).toEqual(transactions)
    expect(resolvedColumns.value.map((column) => column.key)).toEqual(['id', 'merchant', 'amount'])
  })
})
