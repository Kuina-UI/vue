import { computed, type ComputedRef, type Ref } from 'vue'
import type { TableColumn, TableColumnSettings, TableRowKey } from '../../shared/types/table'
import { readValueAtPath } from '../../shared/utils/readValueAtPath'
import { formatCellValue, readCellValue } from '../../shared/utils/tableColumns'
import { groupTableRows } from '../../shared/utils/tableGroups'
import { flattenTableRows, type TableDisplayRow } from '../../shared/utils/tableTree'

export interface TableMergedCell<Row> {
  rowSpan: number
  lastRow: Row
}

export interface TableSectionItem<Row> {
  itemKey: string
  kind: 'row' | 'details'
  row: Row
  displayRow: TableDisplayRow<Row>
  rowIndex: number
  mergedCells: Record<string, TableMergedCell<Row>>
}

export interface TableSectionGroup<Row> {
  groupKey: string
  label: string
  rows: Row[]
  isCollapsed: boolean
}

export interface TableSection<Row> {
  sectionKey: string
  group?: TableSectionGroup<Row>
  items: TableSectionItem<Row>[]
}

interface TableSectionsOptions<Row> {
  columns: ComputedRef<TableColumn<Row>[]>
  mergedColumns: () => TableColumn<Row>[]
  columnSettings: ComputedRef<TableColumnSettings>
  groupBy: () => string | undefined
  groupLabel: () => ((groupValue: unknown, groupRows: Row[]) => string) | undefined
  childrenKey: () => string | undefined
  hasRowDetails: () => boolean
  expandedRowKeys: Ref<TableRowKey[]>
  collapsedGroupKeys: Ref<string[]>
  findRowKey: (row: Row) => TableRowKey
  isRowAutoExpanded: (row: Row) => boolean
  orderChildRows: (childRows: Row[]) => Row[]
}

function isSameCellValue(firstValue: unknown, secondValue: unknown) {
  if (firstValue instanceof Date && secondValue instanceof Date) return firstValue.getTime() === secondValue.getTime()

  return Object.is(firstValue, secondValue)
}

/** Merge the cells that repeat the value of the row above, without crossing opened details or tree levels. */
function mergeRepeatedCells<Row>(sectionItems: TableSectionItem<Row>[], mergedColumns: TableColumn<Row>[]) {
  for (const mergedColumn of mergedColumns) {
    let runningMergedCell: TableMergedCell<Row> | undefined
    let runningCellValue: unknown
    let runningDepth = 0

    for (const sectionItem of sectionItems) {
      if (sectionItem.kind === 'details') {
        runningMergedCell = undefined
        continue
      }

      const cellValue = readCellValue(sectionItem.row, mergedColumn)
      const continuesMergedCell =
        runningMergedCell !== undefined &&
        sectionItem.displayRow.depth === runningDepth &&
        isSameCellValue(cellValue, runningCellValue)

      if (continuesMergedCell && runningMergedCell) {
        runningMergedCell.rowSpan++
        runningMergedCell.lastRow = sectionItem.row
        sectionItem.mergedCells[mergedColumn.key] = { rowSpan: 0, lastRow: sectionItem.row }
        continue
      }

      runningMergedCell = { rowSpan: 1, lastRow: sectionItem.row }
      runningCellValue = cellValue
      runningDepth = sectionItem.displayRow.depth
      sectionItem.mergedCells[mergedColumn.key] = runningMergedCell
    }
  }

  return sectionItems
}

/** Split the shown rows into the sections of the table: groups, rows with their children, and opened details. */
export function useTableSections<Row>(visibleRows: ComputedRef<Row[]>, sectionsOptions: TableSectionsOptions<Row>) {
  function isRowExpanded(row: Row) {
    return sectionsOptions.expandedRowKeys.value.includes(sectionsOptions.findRowKey(row))
  }

  function buildSectionItems(sectionRows: Row[], firstRowIndex: number) {
    const displayRows = flattenTableRows(sectionRows, {
      childrenKey: sectionsOptions.childrenKey(),
      isRowExpanded: (row) => isRowExpanded(row) || sectionsOptions.isRowAutoExpanded(row),
      orderChildRows: sectionsOptions.orderChildRows,
    })

    const sectionItems = displayRows.flatMap<TableSectionItem<Row>>((displayRow, displayRowIndex) => {
      const rowKey = String(sectionsOptions.findRowKey(displayRow.row))
      const rowItem = {
        itemKey: `row-${rowKey}`,
        kind: 'row' as const,
        row: displayRow.row,
        displayRow,
        rowIndex: firstRowIndex + displayRowIndex,
        mergedCells: {},
      }

      if (!sectionsOptions.hasRowDetails() || !isRowExpanded(displayRow.row)) return [rowItem]

      return [rowItem, { ...rowItem, itemKey: `details-${rowKey}`, kind: 'details' as const, mergedCells: {} }]
    })

    return mergeRepeatedCells(sectionItems, sectionsOptions.mergedColumns())
  }

  function resolveGroupLabel(groupValue: unknown, groupRows: Row[], groupColumn: TableColumn<Row> | undefined) {
    const customGroupLabel = sectionsOptions.groupLabel()

    if (customGroupLabel) return customGroupLabel(groupValue, groupRows)
    if (groupColumn && groupRows[0] !== undefined) {
      return formatCellValue(groupRows[0], groupColumn, sectionsOptions.columnSettings.value)
    }

    return String(groupValue ?? '')
  }

  const tableSections = computed<TableSection<Row>[]>(() => {
    const groupBy = sectionsOptions.groupBy()

    if (!groupBy) return [{ sectionKey: 'all-rows', items: buildSectionItems(visibleRows.value, 0) }]

    const groupColumn = sectionsOptions.columns.value.find((column) => column.key === groupBy)
    const readGroupValue = (row: Row) => (groupColumn ? readCellValue(row, groupColumn) : readValueAtPath(row, groupBy))
    let nextRowIndex = 0

    return groupTableRows(visibleRows.value, readGroupValue).map((rowGroup) => {
      const isCollapsed = sectionsOptions.collapsedGroupKeys.value.includes(rowGroup.groupKey)
      const sectionItems = isCollapsed ? [] : buildSectionItems(rowGroup.rows, nextRowIndex)

      nextRowIndex += sectionItems.filter((sectionItem) => sectionItem.kind === 'row').length

      return {
        sectionKey: `group-${rowGroup.groupKey}`,
        group: {
          groupKey: rowGroup.groupKey,
          label: resolveGroupLabel(rowGroup.groupValue, rowGroup.rows, groupColumn),
          rows: rowGroup.rows,
          isCollapsed,
        },
        items: sectionItems,
      }
    })
  })

  const displayedRows = computed(() =>
    tableSections.value.flatMap((tableSection) =>
      tableSection.items.flatMap((sectionItem) => (sectionItem.kind === 'row' ? [sectionItem.row] : [])),
    ),
  )

  return { tableSections, displayedRows }
}
