import type { ClassNameValue } from '../utils/tv'
import type { ValuePath } from './value-path'

export type TableCellAlign = 'start' | 'center' | 'end'

export type TableSortDirection = 'ascending' | 'descending'

export interface TableSortEntry {
  key: string
  direction: TableSortDirection
}

export type TableSort = TableSortEntry[]

export type TableColumnFilters = Record<string, unknown>

export type TableRowKey = string | number

export type TableRowKeyReader<Row> = (keyof Row & string) | ((row: Row) => TableRowKey)

export type TableFormatOptions = Intl.NumberFormatOptions & Intl.DateTimeFormatOptions

export interface TableValueContext {
  locale?: string
  formatOptions?: TableFormatOptions
}

export interface TableColumnType {
  align?: TableCellAlign
  tabularNumbers?: boolean
  format?: (cellValue: unknown, valueContext: TableValueContext) => string
  compare?: (firstValue: unknown, secondValue: unknown, valueContext: TableValueContext) => number
}

export type TableColumnTypes = Record<string, TableColumnType>

export type BuiltInTableColumnTypeName = 'text' | 'number' | 'decimal' | 'percentage' | 'date' | 'boolean'

export type TableAggregate<Row> = 'sum' | 'average' | 'count' | 'min' | 'max' | ((rows: Row[]) => unknown)

export type TableColumnPinning = 'start' | 'end'

export type TableFooter<Row> = string | number | ((matchingRows: Row[]) => unknown)

export interface TableColumn<Row = Record<string, unknown>> {
  key: string
  label?: string
  accessor?: ValuePath<Row> | ((row: Row) => unknown)
  type?: BuiltInTableColumnTypeName | (string & {})
  formatOptions?: TableFormatOptions
  format?: (cellValue: unknown, row: Row) => string
  align?: TableCellAlign
  sortable?: boolean
  compare?: (firstValue: unknown, secondValue: unknown, firstRow: Row, secondRow: Row) => number
  firstSortDirection?: TableSortDirection
  searchable?: boolean
  filter?: (cellValue: unknown, filterValue: unknown, row: Row) => boolean
  hint?: string
  width?: string
  maxWidth?: string
  hideLabel?: boolean
  wrap?: boolean
  headerClass?: ClassNameValue
  cellClass?: ClassNameValue | ((row: Row) => ClassNameValue)
  aggregate?: TableAggregate<Row>
  pinned?: TableColumnPinning
  hidden?: boolean
  mergeRepeated?: boolean
  footer?: TableFooter<Row>
}

export type TableRowColor = 'success' | 'warning' | 'danger' | 'info'

export interface TableColumnSettings {
  columnTypes?: TableColumnTypes
  locale?: string
}
