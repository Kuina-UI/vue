import { afterEach, describe, expect, it, vi } from 'vitest'
import type { TableColumn } from '../types/table'
import { countTablePages, filterTableRows, pinTableRows, sliceTablePage, sortTableRows } from './tableRows'

interface Transaction {
  id: string
  merchant: string
  category: string
  date: string
  amount: number | null
}

const transactions: Transaction[] = [
  { id: 'txn-1', merchant: 'Café Lumière', category: 'food', date: '2026-11-24', amount: -6.75 },
  { id: 'txn-2', merchant: 'Acme Corp', category: 'salary', date: '2026-11-21', amount: 4850 },
  { id: 'txn-3', merchant: 'Streamly', category: 'subscriptions', date: '2026-11-19', amount: null },
  { id: 'txn-4', merchant: 'Green Bowl', category: 'food', date: '2026-11-12', amount: -15.42 },
  { id: 'txn-5', merchant: 'Skyway Airlines', category: 'travel', date: '2026-11-16', amount: -428.4 },
]

const transactionColumns: TableColumn<Transaction>[] = [
  { key: 'merchant' },
  { key: 'category', searchable: false },
  { key: 'date', type: 'date' },
  { key: 'amount', type: 'decimal', formatOptions: { style: 'currency', currency: 'USD' } },
]

function listMerchants(rows: Transaction[]) {
  return rows.map((transaction) => transaction.merchant)
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('filterTableRows', () => {
  it('finds rows whatever the accents and the case, in raw and shown values', () => {
    const filtering = { columns: transactionColumns, locale: 'en-US' }

    expect(listMerchants(filterTableRows(transactions, { ...filtering, searchQuery: 'cafe' }))).toEqual([
      'Café Lumière',
    ])
    expect(listMerchants(filterTableRows(transactions, { ...filtering, searchQuery: 'nov 21' }))).toEqual(['Acme Corp'])
    expect(listMerchants(filterTableRows(transactions, { ...filtering, searchQuery: '$4,850' }))).toEqual(['Acme Corp'])
    expect(listMerchants(filterTableRows(transactions, { ...filtering, searchQuery: '2026-11-12' }))).toEqual([
      'Green Bowl',
    ])
  })

  it('skips columns that are not searchable, and accepts a search of your own', () => {
    expect(filterTableRows(transactions, { columns: transactionColumns, searchQuery: 'travel' })).toEqual([])
    expect(
      listMerchants(
        filterTableRows(transactions, {
          columns: transactionColumns,
          searchQuery: 'travel',
          searchMatcher: (transaction, searchQuery) => transaction.category === searchQuery,
        }),
      ),
    ).toEqual(['Skyway Airlines'])
  })

  it('applies column filters by value, by list of values or with the filter of the column', () => {
    const filtering = { columns: transactionColumns }

    const foodFilter = { category: 'food' }

    expect(listMerchants(filterTableRows(transactions, { ...filtering, columnFilters: foodFilter }))).toEqual([
      'Café Lumière',
      'Green Bowl',
    ])
    expect(
      listMerchants(filterTableRows(transactions, { ...filtering, columnFilters: { category: ['salary', 'travel'] } })),
    ).toEqual(['Acme Corp', 'Skyway Airlines'])
    expect(filterTableRows(transactions, { ...filtering, columnFilters: { category: '', amount: [] } })).toHaveLength(5)

    const incomeColumns: TableColumn<Transaction>[] = [
      { key: 'amount', filter: (amount, wantsIncome) => wantsIncome === Number(amount) > 0 },
    ]

    const incomeFiltering = { columns: incomeColumns, columnFilters: { amount: true } }

    expect(listMerchants(filterTableRows(transactions, incomeFiltering))).toEqual(['Acme Corp'])
  })

  it('warns when a filter names no column', () => {
    const consoleWarning = vi.spyOn(console, 'warn').mockImplementation(() => {})

    filterTableRows(transactions, { columns: transactionColumns, columnFilters: { status: 'pending' } })

    expect(consoleWarning).toHaveBeenCalledWith(expect.stringContaining('"status"'))
  })
})

describe('sortTableRows', () => {
  it('sorts by several columns in turn and keeps empty cells last', () => {
    const sortedRows = sortTableRows(transactions, {
      columns: transactionColumns,
      sort: [
        { key: 'category', direction: 'ascending' },
        { key: 'amount', direction: 'descending' },
      ],
    })

    expect(listMerchants(sortedRows)).toEqual([
      'Café Lumière',
      'Green Bowl',
      'Acme Corp',
      'Streamly',
      'Skyway Airlines',
    ])

    const amountsDescending = sortTableRows(transactions, {
      columns: transactionColumns,
      sort: [{ key: 'amount', direction: 'descending' }],
    })

    expect(listMerchants(amountsDescending).at(-1)).toBe('Streamly')
  })

  it('keeps the given order without sort entries, and does not change the rows it receives', () => {
    expect(sortTableRows(transactions, { columns: transactionColumns, sort: [] })).toBe(transactions)

    sortTableRows(transactions, { columns: transactionColumns, sort: [{ key: 'date', direction: 'ascending' }] })

    expect(transactions[0]?.merchant).toBe('Café Lumière')
  })
})

describe('table pages', () => {
  it('cuts rows into pages and counts at least one page', () => {
    expect(listMerchants(sliceTablePage(transactions, 2, 2))).toEqual(['Streamly', 'Green Bowl'])
    expect(sliceTablePage(transactions, 1, undefined)).toBe(transactions)
    expect(countTablePages(5, 2)).toBe(3)
    expect(countTablePages(0, 25)).toBe(1)
  })
})

describe('pinTableRows', () => {
  it('moves the pinned rows to the top in the order of their keys and skips unknown keys', () => {
    const pinnedRows = pinTableRows(transactions, ['txn-4', 'txn-9', 'txn-2', 'txn-4'], 'id')

    expect(listMerchants(pinnedRows)).toEqual([
      'Green Bowl',
      'Acme Corp',
      'Café Lumière',
      'Streamly',
      'Skyway Airlines',
    ])
  })

  it('reads the keys with a function and returns the rows as they are without pinned keys', () => {
    expect(pinTableRows(transactions, [], 'id')).toBe(transactions)
    expect(listMerchants(pinTableRows(transactions, ['STREAMLY'], (row) => row.merchant.toUpperCase()))[0]).toBe(
      'Streamly',
    )
  })
})
