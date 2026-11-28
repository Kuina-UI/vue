import { readValueAtPath } from './readValueAtPath'

export interface TableDisplayRow<Row> {
  row: Row
  depth: number
  hasChildren: boolean
  isExpanded: boolean
}

export interface TableRowFlattening<Row> {
  childrenKey?: string
  isRowExpanded: (row: Row) => boolean
  orderChildRows?: (childRows: Row[]) => Row[]
}

export function readRowChildren<Row>(row: Row, childrenKey: string | undefined): Row[] {
  if (!childrenKey) return []

  const childRows = readValueAtPath(row, childrenKey)

  return Array.isArray(childRows) ? (childRows as Row[]) : []
}

export function hasMatchingDescendant<Row>(
  row: Row,
  childrenKey: string | undefined,
  matchesRow: (row: Row) => boolean,
): boolean {
  return readRowChildren(row, childrenKey).some(
    (childRow) => matchesRow(childRow) || hasMatchingDescendant(childRow, childrenKey, matchesRow),
  )
}

/** List the rows to show in order, with the children of expanded rows right under them. */
export function flattenTableRows<Row>(
  rows: Row[],
  rowFlattening: TableRowFlattening<Row>,
  depth = 0,
): TableDisplayRow<Row>[] {
  return rows.flatMap((row) => {
    const childRows = readRowChildren(row, rowFlattening.childrenKey)
    const hasChildren = childRows.length > 0
    const isExpanded = hasChildren && rowFlattening.isRowExpanded(row)
    const displayRow = { row, depth, hasChildren, isExpanded }

    if (!isExpanded) return [displayRow]

    const orderedChildRows = rowFlattening.orderChildRows?.(childRows) ?? childRows

    return [displayRow, ...flattenTableRows(orderedChildRows, rowFlattening, depth + 1)]
  })
}
