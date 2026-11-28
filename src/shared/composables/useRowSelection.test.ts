import { describe, expect, it } from 'vitest'
import { ref } from 'vue'
import { useRowSelection } from './useRowSelection'

interface Transaction {
  id: string
  merchant: string
  isSettled: boolean
}

const pageTransactions: Transaction[] = [
  { id: 'txn-1', merchant: 'Corner Coffee', isSettled: false },
  { id: 'txn-2', merchant: 'Acme Corp', isSettled: true },
  { id: 'txn-3', merchant: 'Streamly', isSettled: false },
]

describe('useRowSelection', () => {
  it('checks rows one by one and tells whether some or all of them are checked', () => {
    const selectedTransactionIds = ref<string[]>([])
    const { toggleRow, isRowSelected, selectionState } = useRowSelection(pageTransactions, selectedTransactionIds)

    expect(selectionState.value).toBe('none')

    toggleRow(pageTransactions[0]!)

    expect(isRowSelected(pageTransactions[0]!)).toBe(true)
    expect(selectionState.value).toBe('some')

    toggleRow(pageTransactions[0]!)

    expect(selectedTransactionIds.value).toEqual([])
  })

  it('checks all the given rows while keeping the keys of other pages', () => {
    const selectedTransactionIds = ref(['txn-9'])
    const { toggleAllRows, selectionState, selectedRowCount } = useRowSelection(
      pageTransactions,
      selectedTransactionIds,
    )

    toggleAllRows()

    expect(selectionState.value).toBe('all')
    expect(selectedTransactionIds.value).toEqual(['txn-9', 'txn-1', 'txn-2', 'txn-3'])
    expect(selectedRowCount.value).toBe(4)

    toggleAllRows()

    expect(selectedTransactionIds.value).toEqual(['txn-9'])
  })

  it('leaves rows that cannot be selected aside, and reads keys from any field', () => {
    const selectedMerchants = ref<string[]>([])
    const { toggleAllRows, toggleRow, selectionState, clearSelection } = useRowSelection(
      pageTransactions,
      selectedMerchants,
      { rowKey: 'merchant', isRowSelectable: (transaction) => !transaction.isSettled },
    )

    toggleRow(pageTransactions[1]!)
    toggleAllRows()

    expect(selectedMerchants.value).toEqual(['Corner Coffee', 'Streamly'])
    expect(selectionState.value).toBe('all')

    clearSelection()

    expect(selectedMerchants.value).toEqual([])
  })
})

describe('useRowSelection row keys', () => {
  it('reads the row keys with a function', () => {
    const selectedMerchants = ref<string[]>([])
    const { toggleRow } = useRowSelection(pageTransactions, selectedMerchants, {
      rowKey: (transaction) => transaction.merchant,
    })

    toggleRow(pageTransactions[1]!)

    expect(selectedMerchants.value).toEqual(['Acme Corp'])
  })
})
