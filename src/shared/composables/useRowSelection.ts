import { computed, type MaybeRef, type MaybeRefOrGetter, type Ref, toValue, unref } from 'vue'
import type { TableRowKey, TableRowKeyReader } from '../types/table'
import { readRowKey } from '../utils/tableColumns'

export type RowSelectionState = 'none' | 'some' | 'all'

export interface RowSelectionOptions<Row> {
  rowKey?: MaybeRef<TableRowKeyReader<Row> | undefined>
  isRowSelectable?: (row: Row) => boolean
}

/** Check rows one by one or all at once, keeping their keys in a ref, where "all" covers the given rows only. */
export function useRowSelection<Row, RowKey extends TableRowKey = TableRowKey>(
  rows: MaybeRefOrGetter<Row[]>,
  selectedRowKeys: Ref<RowKey[]>,
  selectionOptions: RowSelectionOptions<Row> = {},
) {
  function findRowKey(row: Row) {
    return readRowKey(row, unref(selectionOptions.rowKey) ?? ('id' as TableRowKeyReader<Row>)) as RowKey
  }

  function isRowSelectable(row: Row) {
    return selectionOptions.isRowSelectable?.(row) ?? true
  }

  function isRowSelected(row: Row) {
    return selectedRowKeys.value.includes(findRowKey(row))
  }

  const selectableRows = computed(() => toValue(rows).filter(isRowSelectable))

  const selectionState = computed<RowSelectionState>(() => {
    const selectedRowCount = selectableRows.value.filter(isRowSelected).length

    if (selectedRowCount === 0) return 'none'

    return selectedRowCount === selectableRows.value.length ? 'all' : 'some'
  })

  const selectedRowCount = computed(() => selectedRowKeys.value.length)

  function toggleRow(row: Row, shouldSelect = !isRowSelected(row)) {
    if (!isRowSelectable(row) || shouldSelect === isRowSelected(row)) return

    const toggledRowKey = findRowKey(row)

    selectedRowKeys.value = shouldSelect
      ? [...selectedRowKeys.value, toggledRowKey]
      : selectedRowKeys.value.filter((selectedRowKey) => selectedRowKey !== toggledRowKey)
  }

  function toggleAllRows(shouldSelect = selectionState.value !== 'all') {
    const scopedRowKeys = new Set(selectableRows.value.map(findRowKey))
    const keptRowKeys = selectedRowKeys.value.filter((selectedRowKey) => !scopedRowKeys.has(selectedRowKey))

    selectedRowKeys.value = shouldSelect ? [...keptRowKeys, ...scopedRowKeys] : keptRowKeys
  }

  function clearSelection() {
    selectedRowKeys.value = []
  }

  return {
    selectionState,
    selectedRowCount,
    isRowSelected,
    isRowSelectable,
    toggleRow,
    toggleAllRows,
    clearSelection,
  }
}
