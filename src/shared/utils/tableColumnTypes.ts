import type { TableColumnType, TableColumnTypes, TableFormatOptions, TableValueContext } from '../types/table'
import { isoDateToUtcDate } from './isoDate'

const isoDatePattern = /^\d{4}-\d{2}-\d{2}$/

const numberFormats = new Map<string, Intl.NumberFormat>()
const dateFormats = new Map<string, Intl.DateTimeFormat>()
const textCollators = new Map<string, Intl.Collator>()

function findNumberFormat(locale: string | undefined, formatOptions: Intl.NumberFormatOptions) {
  const formatKey = `${locale}|${JSON.stringify(formatOptions)}`
  let numberFormat = numberFormats.get(formatKey)

  if (!numberFormat) {
    numberFormat = new Intl.NumberFormat(locale, formatOptions)
    numberFormats.set(formatKey, numberFormat)
  }

  return numberFormat
}

function findDateFormat(locale: string | undefined, formatOptions: Intl.DateTimeFormatOptions) {
  const formatKey = `${locale}|${JSON.stringify(formatOptions)}`
  let dateFormat = dateFormats.get(formatKey)

  if (!dateFormat) {
    dateFormat = new Intl.DateTimeFormat(locale, formatOptions)
    dateFormats.set(formatKey, dateFormat)
  }

  return dateFormat
}

function findTextCollator(locale: string | undefined) {
  const collatorKey = String(locale)
  let textCollator = textCollators.get(collatorKey)

  if (!textCollator) {
    textCollator = new Intl.Collator(locale, { numeric: true, sensitivity: 'base' })
    textCollators.set(collatorKey, textCollator)
  }

  return textCollator
}

function isIsoDate(cellValue: unknown): cellValue is string {
  return typeof cellValue === 'string' && isoDatePattern.test(cellValue)
}

/** Read a date cell, where a `YYYY-MM-DD` day stays the same day in every time zone. */
function toCellDate(cellValue: unknown) {
  if (cellValue instanceof Date) return cellValue
  if (isIsoDate(cellValue)) return isoDateToUtcDate(cellValue)

  return new Date(cellValue as string | number)
}

function resolveDateFormatOptions(cellValue: unknown, formatOptions: TableFormatOptions | undefined) {
  const hasCustomFormat = formatOptions !== undefined && Object.keys(formatOptions).length > 0
  const dateFormatOptions: Intl.DateTimeFormatOptions = hasCustomFormat ? { ...formatOptions } : { dateStyle: 'medium' }

  if (isIsoDate(cellValue) && dateFormatOptions.timeZone === undefined) dateFormatOptions.timeZone = 'UTC'

  return dateFormatOptions
}

/** Merge the format options of a column into the defaults of its type, moving a default fraction digit bound that the column crosses. */
function mergeNumberFormatOptions(
  defaultFormatOptions: Intl.NumberFormatOptions,
  columnFormatOptions: Intl.NumberFormatOptions = {},
) {
  const mergedFormatOptions = { ...defaultFormatOptions, ...columnFormatOptions }
  const { minimumFractionDigits = 0, maximumFractionDigits } = mergedFormatOptions

  if (maximumFractionDigits === undefined || minimumFractionDigits <= maximumFractionDigits) return mergedFormatOptions
  if (columnFormatOptions.minimumFractionDigits === undefined) {
    return { ...mergedFormatOptions, minimumFractionDigits: maximumFractionDigits }
  }
  if (columnFormatOptions.maximumFractionDigits === undefined) {
    return { ...mergedFormatOptions, maximumFractionDigits: minimumFractionDigits }
  }

  return mergedFormatOptions
}

function createNumberColumnType(defaultFormatOptions: Intl.NumberFormatOptions): TableColumnType {
  return {
    align: 'end',
    tabularNumbers: true,
    format: (cellValue, { locale, formatOptions }: TableValueContext) =>
      findNumberFormat(locale, mergeNumberFormatOptions(defaultFormatOptions, formatOptions)).format(Number(cellValue)),
    compare: (firstValue, secondValue) => Number(firstValue) - Number(secondValue),
  }
}

export const builtInTableColumnTypes = {
  text: {
    format: (cellValue) => String(cellValue),
    compare: (firstValue, secondValue, { locale }) =>
      findTextCollator(locale).compare(String(firstValue), String(secondValue)),
  },
  number: createNumberColumnType({}),
  decimal: createNumberColumnType({ minimumFractionDigits: 2, maximumFractionDigits: 2 }),
  percentage: createNumberColumnType({ style: 'percent', maximumFractionDigits: 1 }),
  date: {
    format: (cellValue, { locale, formatOptions }) =>
      findDateFormat(locale, resolveDateFormatOptions(cellValue, formatOptions)).format(toCellDate(cellValue)),
    compare: (firstValue, secondValue) => toCellDate(firstValue).getTime() - toCellDate(secondValue).getTime(),
  },
  boolean: {
    align: 'center',
    format: (cellValue) => (cellValue ? 'Yes' : 'No'),
    compare: (firstValue, secondValue) => Number(Boolean(firstValue)) - Number(Boolean(secondValue)),
  },
} satisfies TableColumnTypes

/** Declare column types of your own, like a status ordered by importance, with the same shape as the built-in ones. */
export function defineTableColumnTypes<ColumnTypes extends TableColumnTypes>(columnTypes: ColumnTypes) {
  return columnTypes
}
