import type { TableColumn, TableColumnSettings } from '../types/table'
import { compareRowsOnColumn, isEmptyCellValue, readCellValue } from './tableColumns'

export interface TableRowGroup<Row> {
  groupKey: string
  groupValue: unknown
  rows: Row[]
}

/** Gather rows that share a value, keeping the groups in the order their first row appears. */
export function groupTableRows<Row>(rows: Row[], readGroupValue: (row: Row) => unknown): TableRowGroup<Row>[] {
  const groupsByKey = new Map<string, TableRowGroup<Row>>()

  for (const row of rows) {
    const groupValue = readGroupValue(row)
    const groupKey = String(groupValue ?? '')
    const existingGroup = groupsByKey.get(groupKey)

    if (existingGroup) existingGroup.rows.push(row)
    else groupsByKey.set(groupKey, { groupKey, groupValue, rows: [row] })
  }

  return [...groupsByKey.values()]
}

function findEdgeRow<Row>(
  rows: Row[],
  column: TableColumn<Row>,
  columnSettings: TableColumnSettings,
  keepsLowest: boolean,
) {
  const filledRows = rows.filter((row) => !isEmptyCellValue(readCellValue(row, column)))

  return filledRows.reduce<Row | undefined>((edgeRow, row) => {
    if (edgeRow === undefined) return row

    const { comparison } = compareRowsOnColumn(row, edgeRow, column, columnSettings)

    return (keepsLowest ? comparison < 0 : comparison > 0) ? row : edgeRow
  }, undefined)
}

/** Total the values of a column over some rows with its `aggregate`, like a sum or an average. */
export function aggregateColumnValues<Row>(
  rows: Row[],
  column: TableColumn<Row>,
  columnSettings: TableColumnSettings = {},
) {
  const { aggregate } = column

  if (aggregate === undefined) return undefined
  if (typeof aggregate === 'function') return aggregate(rows)
  if (aggregate === 'count') return rows.length

  if (aggregate === 'min' || aggregate === 'max') {
    const edgeRow = findEdgeRow(rows, column, columnSettings, aggregate === 'min')
    return edgeRow === undefined ? undefined : readCellValue(edgeRow, column)
  }

  const numericValues = rows
    .map((row) => readCellValue(row, column))
    .filter((cellValue) => !isEmptyCellValue(cellValue))
    .map(Number)
  const valueSum = numericValues.reduce((runningSum, numericValue) => runningSum + numericValue, 0)

  if (aggregate === 'sum') return valueSum

  return numericValues.length === 0 ? undefined : valueSum / numericValues.length
}
