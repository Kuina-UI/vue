import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest'
import type { TableColumn } from '../types/table'
import type { ValuePath } from '../types/value-path'
import {
  compareRowsOnColumn,
  defineTableColumns,
  formatCellValue,
  humanizeColumnKey,
  inferTableColumns,
  readCellValue,
  readRowKey,
  resolveColumnAlign,
} from './tableColumns'
import { defineTableColumnTypes } from './tableColumnTypes'

interface Transaction {
  id: string
  merchant: string
  amount: number
  fee: number
  date: string
  isRecurring: boolean
  createdAt: Date
  tags: string[]
  customer: { name: string; address: { city: string } | null }
}

const coffeeTransaction: Transaction = {
  id: 'txn-1048',
  merchant: 'Corner Coffee',
  amount: -6.75,
  fee: 0.25,
  date: '2026-11-24',
  isRecurring: false,
  createdAt: new Date('2026-11-24T08:30:00Z'),
  tags: ['coffee'],
  customer: { name: 'Avery Collins', address: { city: 'Lyon' } },
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('table column paths', () => {
  it('completes the keys and nested paths of a row, without going into dates or lists', () => {
    expectTypeOf<ValuePath<Transaction>>().toEqualTypeOf<
      | 'id'
      | 'merchant'
      | 'amount'
      | 'fee'
      | 'date'
      | 'isRecurring'
      | 'createdAt'
      | 'tags'
      | 'customer'
      | 'customer.name'
      | 'customer.address'
      | 'customer.address.city'
    >()
  })

  it('keeps the row type in the functions of defineTableColumns', () => {
    defineTableColumns<Transaction>([
      {
        key: 'net',
        accessor: (transaction) => {
          expectTypeOf(transaction).toEqualTypeOf<Transaction>()
          return transaction.amount - transaction.fee
        },
      },
    ])
  })
})

describe('readCellValue', () => {
  it('reads the key, a path or a function', () => {
    expect(readCellValue(coffeeTransaction, { key: 'merchant' })).toBe('Corner Coffee')
    expect(readCellValue(coffeeTransaction, { key: 'city', accessor: 'customer.address.city' })).toBe('Lyon')
    expect(
      readCellValue(coffeeTransaction, { key: 'net', accessor: (transaction) => transaction.amount - transaction.fee }),
    ).toBe(-7)
  })

  it('reads the key of a row from a field or a function', () => {
    expect(readRowKey(coffeeTransaction, 'id')).toBe('txn-1048')
    expect(readRowKey(coffeeTransaction, (transaction) => transaction.merchant)).toBe('Corner Coffee')
  })
})

describe('formatCellValue', () => {
  it('formats with the column type, its options and the locale', () => {
    const amountColumn: TableColumn<Transaction> = {
      key: 'amount',
      type: 'decimal',
      formatOptions: { style: 'currency', currency: 'EUR' },
    }

    expect(formatCellValue(coffeeTransaction, amountColumn, { locale: 'en-US' })).toBe('-€6.75')
    expect(formatCellValue(coffeeTransaction, { key: 'date', type: 'date' }, { locale: 'en-US' })).toBe('Nov 24, 2026')
    expect(formatCellValue(coffeeTransaction, { key: 'isRecurring', type: 'boolean' })).toBe('No')
  })

  it('moves the fraction digits of a type to fit the ones a column asks for', () => {
    const wholeAmountColumn: TableColumn<Transaction> = {
      key: 'amount',
      type: 'decimal',
      formatOptions: { style: 'currency', currency: 'USD', maximumFractionDigits: 0 },
    }
    const preciseAmountColumn: TableColumn<Transaction> = {
      key: 'amount',
      type: 'decimal',
      formatOptions: { minimumFractionDigits: 3 },
    }

    expect(formatCellValue({ ...coffeeTransaction, amount: 2140.4 }, wholeAmountColumn, { locale: 'en-US' })).toBe(
      '$2,140',
    )
    expect(formatCellValue({ ...coffeeTransaction, amount: 1.2345 }, preciseAmountColumn, { locale: 'en-US' })).toBe(
      '1.235',
    )
  })

  it('lets a column format the value its own way, and leaves empty cells empty', () => {
    expect(formatCellValue(coffeeTransaction, { key: 'merchant', format: (merchant) => `${merchant}!` })).toBe(
      'Corner Coffee!',
    )
    expect(formatCellValue({ ...coffeeTransaction, merchant: '' }, { key: 'merchant', type: 'number' })).toBe('')
  })

  it('uses column types of your own, and warns about unknown ones', () => {
    const consoleWarning = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const statusColumnTypes = defineTableColumnTypes({
      status: { align: 'center', format: (statusValue) => String(statusValue).toUpperCase() },
    })

    const statusColumn = { key: 'merchant', type: 'status' }

    expect(formatCellValue(coffeeTransaction, statusColumn, { columnTypes: statusColumnTypes })).toBe('CORNER COFFEE')
    expect(resolveColumnAlign({ key: 'merchant', type: 'status' }, { columnTypes: statusColumnTypes })).toBe('center')
    expect(formatCellValue(coffeeTransaction, { key: 'merchant', type: 'priority' })).toBe('Corner Coffee')
    expect(consoleWarning).toHaveBeenCalledWith(expect.stringContaining('unknown type "priority"'))
  })

  it('aligns numbers at the end and booleans in the center by default', () => {
    expect(resolveColumnAlign({ key: 'amount', type: 'number' })).toBe('end')
    expect(resolveColumnAlign({ key: 'isRecurring', type: 'boolean' })).toBe('center')
    expect(resolveColumnAlign({ key: 'merchant' })).toBe('start')
    expect(resolveColumnAlign({ key: 'amount', type: 'number', align: 'start' })).toBe('start')
  })
})

describe('compareRowsOnColumn', () => {
  it('compares with the column type, or with the compare function of the column', () => {
    const smallerAmount = { ...coffeeTransaction, amount: -82.13 }

    const amountColumn = { key: 'amount', type: 'number' }

    expect(compareRowsOnColumn(smallerAmount, coffeeTransaction, amountColumn).comparison).toBeLessThan(0)
    expect(
      compareRowsOnColumn(smallerAmount, coffeeTransaction, {
        key: 'amount',
        compare: (firstAmount, secondAmount) => Math.abs(Number(firstAmount)) - Math.abs(Number(secondAmount)),
      }).comparison,
    ).toBeGreaterThan(0)
  })

  it('compares text the way people read it, numbers inside text included', () => {
    const secondInvoice = { ...coffeeTransaction, merchant: 'Invoice 2' }
    const tenthInvoice = { ...coffeeTransaction, merchant: 'invoice 10' }

    expect(compareRowsOnColumn(secondInvoice, tenthInvoice, { key: 'merchant' }).comparison).toBeLessThan(0)
  })
})

describe('inferTableColumns', () => {
  it('builds labelled and typed columns from the simple fields of the first row', () => {
    expect(inferTableColumns([coffeeTransaction])).toEqual([
      { key: 'id', label: 'Id', type: 'text' },
      { key: 'merchant', label: 'Merchant', type: 'text' },
      { key: 'amount', label: 'Amount', type: 'number' },
      { key: 'fee', label: 'Fee', type: 'number' },
      { key: 'date', label: 'Date', type: 'date' },
      { key: 'isRecurring', label: 'Is recurring', type: 'boolean' },
      { key: 'createdAt', label: 'Created at', type: 'date' },
    ])
    expect(inferTableColumns([])).toEqual([])
  })

  it('turns keys into readable labels', () => {
    expect(humanizeColumnKey('first_name')).toBe('First name')
    expect(humanizeColumnKey('billingAddressLine2')).toBe('Billing address line2')
  })
})
