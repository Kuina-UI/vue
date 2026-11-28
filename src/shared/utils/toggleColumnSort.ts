import type { TableColumn, TableSort, TableSortDirection } from '../types/table'

const oppositeSortDirections: Record<TableSortDirection, TableSortDirection> = {
  ascending: 'descending',
  descending: 'ascending',
}

function findNextSortDirection(currentDirection: TableSortDirection | undefined, firstDirection: TableSortDirection) {
  if (!currentDirection) return firstDirection

  return currentDirection === firstDirection ? oppositeSortDirections[firstDirection] : undefined
}

/** Move a column to its next sort state, alone like a click, or among the others like Shift + click. */
export function toggleColumnSort<Row>(
  currentSort: TableSort,
  sortedColumn: Pick<TableColumn<Row>, 'key' | 'firstSortDirection'>,
  { keepsOtherColumns = false }: { keepsOtherColumns?: boolean } = {},
): TableSort {
  const firstDirection = sortedColumn.firstSortDirection ?? 'ascending'
  const currentEntry = currentSort.find((sortEntry) => sortEntry.key === sortedColumn.key)

  if (!keepsOtherColumns) {
    const isOnlySortedColumn = currentEntry !== undefined && currentSort.length === 1
    const nextDirection = isOnlySortedColumn
      ? findNextSortDirection(currentEntry.direction, firstDirection)
      : firstDirection

    return nextDirection ? [{ key: sortedColumn.key, direction: nextDirection }] : []
  }

  const nextDirection = findNextSortDirection(currentEntry?.direction, firstDirection)

  if (!currentEntry) return [...currentSort, { key: sortedColumn.key, direction: firstDirection }]

  return nextDirection
    ? currentSort.map((sortEntry) =>
        sortEntry === currentEntry ? { ...sortEntry, direction: nextDirection } : sortEntry,
      )
    : currentSort.filter((sortEntry) => sortEntry !== currentEntry)
}
