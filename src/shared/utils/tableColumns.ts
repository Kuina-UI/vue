import type {
  TableCellAlign,
  TableColumn,
  TableColumnSettings,
  TableColumnType,
  TableRowKey,
  TableRowKeyReader,
} from '../types/table'
import { readValueAtPath } from './readValueAtPath'
import { builtInTableColumnTypes } from './tableColumnTypes'
import { warnInDevelopment } from './warnInDevelopment'

const isoDateTimePattern = /^\d{4}-\d{2}-\d{2}(T[\d:.]+(Z|[+-]\d{2}:\d{2})?)?$/

/** Describe the columns of a table with autocompletion on the keys and paths of your rows. */
export function defineTableColumns<Row>(columns: TableColumn<Row>[]) {
  return columns
}

export function isEmptyCellValue(cellValue: unknown) {
  return cellValue === undefined || cellValue === null || cellValue === ''
}

export function readCellValue<Row>(row: Row, column: TableColumn<Row>) {
  if (typeof column.accessor === 'function') return column.accessor(row)

  return readValueAtPath(row, column.accessor ?? column.key)
}

export function readRowKey<Row>(row: Row, rowKey: TableRowKeyReader<Row>): TableRowKey {
  if (typeof rowKey === 'function') return rowKey(row)

  return readValueAtPath(row, rowKey) as TableRowKey
}

export function resolveTableColumnType<Row>(
  column: TableColumn<Row>,
  { columnTypes }: TableColumnSettings = {},
): TableColumnType {
  const columnTypeName = column.type ?? 'text'
  const availableColumnTypes: Record<string, TableColumnType> = { ...builtInTableColumnTypes, ...columnTypes }
  const columnType = availableColumnTypes[columnTypeName]

  if (columnType) return columnType

  warnInDevelopment(`The column "${column.key}" has the unknown type "${columnTypeName}". Add it to column-types.`)
  return builtInTableColumnTypes.text
}

export function resolveColumnAlign<Row>(
  column: TableColumn<Row>,
  columnSettings: TableColumnSettings = {},
): TableCellAlign {
  return column.align ?? resolveTableColumnType(column, columnSettings).align ?? 'start'
}

/** Format a value with the type and the format options of a column, like a group total. */
export function formatColumnValue<Row>(
  columnValue: unknown,
  column: TableColumn<Row>,
  columnSettings: TableColumnSettings = {},
) {
  if (isEmptyCellValue(columnValue)) return ''

  const columnType = resolveTableColumnType(column, columnSettings)
  const valueContext = { locale: columnSettings.locale, formatOptions: column.formatOptions }

  return columnType.format ? columnType.format(columnValue, valueContext) : String(columnValue)
}

export function formatCellValue<Row>(row: Row, column: TableColumn<Row>, columnSettings: TableColumnSettings = {}) {
  const cellValue = readCellValue(row, column)

  return column.format ? column.format(cellValue, row) : formatColumnValue(cellValue, column, columnSettings)
}

/** Compare two rows on one column, keeping empty cells after the others whatever the direction. */
export function compareRowsOnColumn<Row>(
  firstRow: Row,
  secondRow: Row,
  column: TableColumn<Row>,
  columnSettings: TableColumnSettings = {},
) {
  const firstValue = readCellValue(firstRow, column)
  const secondValue = readCellValue(secondRow, column)
  const isFirstEmpty = isEmptyCellValue(firstValue)
  const isSecondEmpty = isEmptyCellValue(secondValue)

  if (isFirstEmpty || isSecondEmpty) {
    return { comparison: Number(isFirstEmpty) - Number(isSecondEmpty), hasEmptyCell: true }
  }

  if (column.compare) {
    return { comparison: column.compare(firstValue, secondValue, firstRow, secondRow), hasEmptyCell: false }
  }

  const columnType = resolveTableColumnType(column, columnSettings)
  const valueContext = { locale: columnSettings.locale, formatOptions: column.formatOptions }
  const comparison = columnType.compare
    ? columnType.compare(firstValue, secondValue, valueContext)
    : String(firstValue).localeCompare(String(secondValue))

  return { comparison, hasEmptyCell: false }
}

/** Turn a key like "createdAt" or "first_name" into a label like "Created at" or "First name". */
export function humanizeColumnKey(columnKey: string) {
  const spacedKey = columnKey
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .trim()
    .toLowerCase()

  return spacedKey.charAt(0).toUpperCase() + spacedKey.slice(1)
}

function inferColumnTypeName(sampleValue: unknown) {
  if (typeof sampleValue === 'number') return 'number'
  if (typeof sampleValue === 'boolean') return 'boolean'
  if (sampleValue instanceof Date) return 'date'
  if (typeof sampleValue === 'string' && isoDateTimePattern.test(sampleValue)) return 'date'

  return 'text'
}

function isShownValue(sampleValue: unknown) {
  return typeof sampleValue !== 'object' || sampleValue === null || sampleValue instanceof Date
}

/** Build columns from the fields of the first row, when a table is given rows only. */
export function inferTableColumns<Row>(rows: Row[]): TableColumn<Row>[] {
  const [firstRow] = rows

  if (typeof firstRow !== 'object' || firstRow === null) return []

  return Object.entries(firstRow)
    .filter(([, sampleValue]) => isShownValue(sampleValue))
    .map(([fieldName, sampleValue]) => ({
      key: fieldName,
      label: humanizeColumnKey(fieldName),
      type: inferColumnTypeName(sampleValue),
    }))
}
