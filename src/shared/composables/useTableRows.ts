import { computed, isRef, type MaybeRef, type MaybeRefOrGetter, toValue, unref, watch } from 'vue'
import type {
  TableColumn,
  TableColumnFilters,
  TableColumnTypes,
  TableRowKey,
  TableRowKeyReader,
  TableSort,
} from '../types/table'
import { inferTableColumns } from '../utils/tableColumns'
import {
  countTablePages,
  createRowQueryKey,
  filterTableRows,
  pinTableRows,
  sliceTablePage,
  sortTableRows,
} from '../utils/tableRows'

export interface TableRowsOptions<Row> {
  columns?: MaybeRefOrGetter<TableColumn<Row>[] | undefined>
  columnTypes?: MaybeRefOrGetter<TableColumnTypes | undefined>
  locale?: MaybeRefOrGetter<string | undefined>
  searchQuery?: MaybeRefOrGetter<string | undefined>
  searchMatcher?: (row: Row, searchQuery: string) => boolean
  columnFilters?: MaybeRefOrGetter<TableColumnFilters | undefined>
  sort?: MaybeRefOrGetter<TableSort | undefined>
  page?: MaybeRef<number>
  rowsPerPage?: MaybeRefOrGetter<number | undefined>
  serverSide?: MaybeRefOrGetter<boolean | undefined>
  childrenKey?: MaybeRefOrGetter<string | undefined>
  rowKey?: MaybeRef<TableRowKeyReader<Row> | undefined>
  pinnedRows?: MaybeRefOrGetter<TableRowKey[] | undefined>
}

/** Search, filter, sort and page rows, for a table or any list, back to page one when the query changes. */
export function useTableRows<Row>(rows: MaybeRefOrGetter<Row[]>, rowsOptions: TableRowsOptions<Row> = {}) {
  const resolvedColumns = computed(() => toValue(rowsOptions.columns) ?? inferTableColumns(toValue(rows)))
  const isServerSide = computed(() => Boolean(toValue(rowsOptions.serverSide)))

  const columnSettings = computed(() => ({
    columns: resolvedColumns.value,
    columnTypes: toValue(rowsOptions.columnTypes),
    locale: toValue(rowsOptions.locale),
  }))

  const matchingRows = computed(() => {
    if (isServerSide.value) return toValue(rows)

    return filterTableRows(toValue(rows), {
      ...columnSettings.value,
      searchQuery: toValue(rowsOptions.searchQuery),
      searchMatcher: rowsOptions.searchMatcher,
      columnFilters: toValue(rowsOptions.columnFilters),
      childrenKey: toValue(rowsOptions.childrenKey),
    })
  })

  const sortedRows = computed(() => {
    if (isServerSide.value) return matchingRows.value

    const rowsInSortOrder = sortTableRows(matchingRows.value, {
      ...columnSettings.value,
      sort: toValue(rowsOptions.sort),
    })

    return pinTableRows(
      rowsInSortOrder,
      toValue(rowsOptions.pinnedRows),
      unref(rowsOptions.rowKey) ?? ('id' as TableRowKeyReader<Row>),
    )
  })

  const matchingRowCount = computed(() => matchingRows.value.length)

  const pageCount = computed(() => countTablePages(matchingRowCount.value, toValue(rowsOptions.rowsPerPage)))

  const visibleRows = computed(() => {
    if (isServerSide.value) return sortedRows.value

    return sliceTablePage(sortedRows.value, toValue(rowsOptions.page) ?? 1, toValue(rowsOptions.rowsPerPage))
  })

  const pageRef = rowsOptions.page

  if (isRef(pageRef)) {
    const rowQueryKey = computed(() =>
      createRowQueryKey(
        toValue(rowsOptions.searchQuery),
        toValue(rowsOptions.columnFilters),
        toValue(rowsOptions.sort),
      ),
    )

    watch(rowQueryKey, () => {
      pageRef.value = 1
    })

    watch(pageCount, (currentPageCount) => {
      if (!isServerSide.value && pageRef.value > currentPageCount) pageRef.value = currentPageCount
    })
  }

  return { resolvedColumns, matchingRows, sortedRows, visibleRows, matchingRowCount, pageCount }
}
