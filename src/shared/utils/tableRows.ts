import type {
  TableColumn,
  TableColumnFilters,
  TableColumnSettings,
  TableRowKey,
  TableRowKeyReader,
  TableSort,
} from '../types/table'
import { normalizeSearchText } from './normalizeSearchText'
import { compareRowsOnColumn, formatCellValue, isEmptyCellValue, readCellValue, readRowKey } from './tableColumns'
import { hasMatchingDescendant } from './tableTree'
import { warnInDevelopment } from './warnInDevelopment'

export interface TableRowFiltering<Row> extends TableColumnSettings {
  columns: TableColumn<Row>[]
  searchQuery?: string
  searchMatcher?: (row: Row, searchQuery: string) => boolean
  columnFilters?: TableColumnFilters
  childrenKey?: string
}

export interface TableRowSorting<Row> extends TableColumnSettings {
  columns: TableColumn<Row>[]
  sort?: TableSort
}

function isEmptyFilterValue(filterValue: unknown) {
  return isEmptyCellValue(filterValue) || (Array.isArray(filterValue) && filterValue.length === 0)
}

function matchesFilterValue(cellValue: unknown, filterValue: unknown): boolean {
  if (Array.isArray(filterValue)) {
    return filterValue.some((acceptedValue) => matchesFilterValue(cellValue, acceptedValue))
  }

  return cellValue === filterValue || (!isEmptyCellValue(cellValue) && String(cellValue) === String(filterValue))
}

function findColumn<Row>(columns: TableColumn<Row>[], columnKey: string, usage: string) {
  const matchingColumn = columns.find((column) => column.key === columnKey)

  if (!matchingColumn) warnInDevelopment(`The ${usage} uses the key "${columnKey}", but no column has it.`)

  return matchingColumn
}

function matchesSearchQuery<Row>(row: Row, normalizedQuery: string, rowFiltering: TableRowFiltering<Row>) {
  return rowFiltering.columns.some((column) => {
    if (column.searchable === false) return false

    const cellValue = readCellValue(row, column)
    const rawText = typeof cellValue === 'object' || isEmptyCellValue(cellValue) ? '' : String(cellValue)
    const shownText = formatCellValue(row, column, rowFiltering)

    return (
      normalizeSearchText(rawText).includes(normalizedQuery) || normalizeSearchText(shownText).includes(normalizedQuery)
    )
  })
}

function matchesColumnFilters<Row>(row: Row, rowFiltering: TableRowFiltering<Row>) {
  return Object.entries(rowFiltering.columnFilters ?? {}).every(([columnKey, filterValue]) => {
    if (isEmptyFilterValue(filterValue)) return true

    const filteredColumn = findColumn(rowFiltering.columns, columnKey, 'filter')

    if (!filteredColumn) return true

    const cellValue = readCellValue(row, filteredColumn)

    return filteredColumn.filter
      ? filteredColumn.filter(cellValue, filterValue, row)
      : matchesFilterValue(cellValue, filterValue)
  })
}

export function hasActiveRowFiltering<Row>(rowFiltering: TableRowFiltering<Row>) {
  const hasSearchQuery = normalizeSearchText(rowFiltering.searchQuery ?? '') !== ''
  const hasColumnFilter = Object.values(rowFiltering.columnFilters ?? {}).some(
    (filterValue) => !isEmptyFilterValue(filterValue),
  )

  return hasSearchQuery || hasColumnFilter
}

/** Build the test that tells whether one row, on its own, matches the search and every column filter. */
export function createRowMatcher<Row>(rowFiltering: TableRowFiltering<Row>) {
  const searchQuery = rowFiltering.searchQuery ?? ''
  const normalizedQuery = normalizeSearchText(searchQuery)

  return (row: Row) => {
    const matchesSearch =
      !normalizedQuery ||
      (rowFiltering.searchMatcher
        ? rowFiltering.searchMatcher(row, searchQuery)
        : matchesSearchQuery(row, normalizedQuery, rowFiltering))

    return matchesSearch && matchesColumnFilters(row, rowFiltering)
  }
}

/** Keep the rows that match the search and every column filter; in a tree, a row also stays for a matching child. */
export function filterTableRows<Row>(rows: Row[], rowFiltering: TableRowFiltering<Row>) {
  const matchesRow = createRowMatcher(rowFiltering)

  return rows.filter((row) => matchesRow(row) || hasMatchingDescendant(row, rowFiltering.childrenKey, matchesRow))
}

/** Sort rows by each sort entry in turn, keeping the original order between equal rows. */
export function sortTableRows<Row>(rows: Row[], rowSorting: TableRowSorting<Row>) {
  const sortedColumns = (rowSorting.sort ?? []).flatMap((sortEntry) => {
    const sortedColumn = findColumn(rowSorting.columns, sortEntry.key, 'sort')

    return sortedColumn ? [{ sortedColumn, direction: sortEntry.direction }] : []
  })

  if (sortedColumns.length === 0) return rows

  return [...rows].sort((firstRow, secondRow) => {
    for (const { sortedColumn, direction } of sortedColumns) {
      const { comparison, hasEmptyCell } = compareRowsOnColumn(firstRow, secondRow, sortedColumn, rowSorting)

      if (comparison !== 0) return hasEmptyCell || direction === 'ascending' ? comparison : -comparison
    }

    return 0
  })
}

/** Move the pinned rows to the top, in the order of their keys, and keep the other rows in place. */
export function pinTableRows<Row>(
  rows: Row[],
  pinnedRowKeys: TableRowKey[] | undefined,
  rowKey: TableRowKeyReader<Row>,
) {
  if (!pinnedRowKeys?.length) return rows

  const rowsByKey = new Map<TableRowKey, Row>(rows.map((row) => [readRowKey(row, rowKey), row]))
  const pinnedRows = [...new Set(pinnedRowKeys)].flatMap<Row>((pinnedRowKey) =>
    rowsByKey.has(pinnedRowKey) ? [rowsByKey.get(pinnedRowKey) as Row] : [],
  )
  const pinnedRowSet = new Set(pinnedRows)

  return [...pinnedRows, ...rows.filter((row) => !pinnedRowSet.has(row))]
}

/** Turn the search, the filters and the sort into text, so an equal object written again changes nothing. */
export function createRowQueryKey(
  searchQuery: string | undefined,
  columnFilters?: TableColumnFilters,
  sort?: TableSort,
) {
  return JSON.stringify([searchQuery ?? '', columnFilters ?? {}, sort ?? []])
}

export function countTablePages(rowCount: number, rowsPerPage: number | undefined) {
  if (!rowsPerPage) return 1

  return Math.max(1, Math.ceil(rowCount / rowsPerPage))
}

export function sliceTablePage<Row>(rows: Row[], page: number, rowsPerPage: number | undefined) {
  if (!rowsPerPage) return rows

  const firstRowIndex = (page - 1) * rowsPerPage

  return rows.slice(firstRowIndex, firstRowIndex + rowsPerPage)
}
