<script lang="ts">
import type {
  TableColumn,
  TableColumnFilters,
  TableColumnTypes,
  TableRowColor,
  TableRowKey,
  TableRowKeyReader,
  TableSortDirection,
} from '../../shared/types/table'
import type { ClassNameValue } from '../../shared/utils/tv'
import type { TableSlotName, TableThemeVariants } from './table.theme'

export interface TableProps<Row> {
  rows?: Row[]
  columns?: TableColumn<Row>[]
  columnTypes?: TableColumnTypes
  rowKey?: TableRowKeyReader<Row>
  locale?: string
  caption?: string
  showCaption?: boolean
  searchQuery?: string
  searchMatcher?: (row: Row, searchQuery: string) => boolean
  columnFilters?: TableColumnFilters
  rowsPerPage?: number
  serverSide?: boolean
  groupBy?: string
  groupLabel?: (groupValue: unknown, groupRows: Row[]) => string
  childrenKey?: string
  pinnedRows?: TableRowKey[]
  selectable?: boolean
  isRowSelectable?: (row: Row) => boolean
  loading?: boolean
  loadingRowCount?: number
  emptyText?: string
  variant?: TableThemeVariants['variant']
  dividers?: TableThemeVariants['dividers']
  size?: TableThemeVariants['size']
  striped?: boolean
  hoverable?: boolean
  hideHeader?: boolean
  sticky?: boolean | 'header' | 'footer'
  maxHeight?: string
  surface?: TableThemeVariants['surface']
  responsive?: TableThemeVariants['responsive']
  lineNumbers?: boolean
  rowHeight?: number
  rowClass?: (row: Row) => ClassNameValue
  rowColor?: (row: Row) => TableRowColor | undefined
  rowLabel?: (row: Row) => string
  selectAllLabel?: string
  selectRowLabel?: (rowLabel: string) => string
  loadingLabel?: string
  detailsColumnLabel?: string
  lineNumberColumnLabel?: string
  toggleRowDetailsLabel?: (rowLabel: string, isExpanded: boolean) => string
  toggleRowChildrenLabel?: (rowLabel: string, isExpanded: boolean) => string
  toggleGroupLabel?: (groupLabel: string, isCollapsed: boolean) => string
  ui?: Partial<Record<TableSlotName, ClassNameValue>>
  class?: ClassNameValue
}

export interface TableCellSlotProps<Row> {
  row: Row
  column: TableColumn<Row>
  value: unknown
  formattedValue: string
  rowIndex: number
}

export interface TableHeaderSlotProps<Row> {
  column: TableColumn<Row>
  sortDirection?: TableSortDirection
  sortPriority?: number
}

export interface TableCellClickPayload<Row> {
  row: Row
  column: TableColumn<Row>
  value: unknown
}

export interface TableExpandedSlotProps<Row> {
  row: Row
}

export interface TableFooterSlotProps<Row> {
  column: TableColumn<Row>
  rows: Row[]
  value: unknown
  formattedValue: string
}

export type TableSlots<Row> = {
  caption?: () => unknown
  empty?: () => unknown
  expanded?: (expandedSlotProps: TableExpandedSlotProps<Row>) => unknown
} & {
  [cellSlotName: `${string}-cell`]: ((cellSlotProps: TableCellSlotProps<Row>) => unknown) | undefined
} & {
  [headerSlotName: `${string}-header`]: ((headerSlotProps: TableHeaderSlotProps<Row>) => unknown) | undefined
} & {
  [footerSlotName: `${string}-footer`]: ((footerSlotProps: TableFooterSlotProps<Row>) => unknown) | undefined
}
</script>

<script setup lang="ts" generic="Row, RowKey extends TableRowKey = TableRowKey">
import { ArrowDown, ArrowUp, ArrowUpDown, Check, ChevronDown, ChevronRight, Minus } from 'lucide-vue-next'
import { computed, type FunctionalComponent, h, shallowRef, useId, useTemplateRef, watch } from 'vue'
import { KButton } from '../../elements/button'
import { KCheckbox } from '../../elements/checkbox'
import { KLoadingIndicator } from '../../elements/loading-indicator'
import { KTooltip } from '../../elements/tooltip'
import { useRowSelection } from '../../shared/composables/useRowSelection'
import { useTableRows } from '../../shared/composables/useTableRows'
import type { TableColumnPinning, TableSort } from '../../shared/types/table'
import {
  formatCellValue,
  formatColumnValue,
  readCellValue,
  readRowKey,
  resolveColumnAlign,
  resolveTableColumnType,
} from '../../shared/utils/tableColumns'
import { aggregateColumnValues } from '../../shared/utils/tableGroups'
import { createRowMatcher, createRowQueryKey, hasActiveRowFiltering, sortTableRows } from '../../shared/utils/tableRows'
import { hasMatchingDescendant, readRowChildren, type TableDisplayRow } from '../../shared/utils/tableTree'
import { toggleColumnSort } from '../../shared/utils/toggleColumnSort'
import { isDevelopmentBuild, warnInDevelopment } from '../../shared/utils/warnInDevelopment'
import { tableTheme } from './table.theme'
import TableCellText from './TableCellText.vue'
import { usePinnedColumnOffsets } from './usePinnedColumnOffsets'
import { type TableSectionItem, useTableSections } from './useTableSections'

const props = withDefaults(defineProps<TableProps<Row>>(), {
  rows: () => [],
  loadingRowCount: 4,
  emptyText: 'No results',
  variant: 'plain',
  dividers: 'rows',
  size: 'md',
  surface: 'widget',
  responsive: 'scroll',
  selectAllLabel: 'Select all rows',
  selectRowLabel: (rowLabel: string) => `Select ${rowLabel}`,
  childrenKey: 'children',
  loadingLabel: 'Loading',
  detailsColumnLabel: 'Details',
  lineNumberColumnLabel: 'Row',
  toggleRowDetailsLabel: (rowLabel: string, isExpanded: boolean) =>
    `${isExpanded ? 'Hide' : 'Show'} details for ${rowLabel}`,
  toggleRowChildrenLabel: (rowLabel: string, isExpanded: boolean) =>
    `${isExpanded ? 'Collapse' : 'Expand'} ${rowLabel}`,
  toggleGroupLabel: (groupLabel: string, isCollapsed: boolean) =>
    `${isCollapsed ? 'Expand' : 'Collapse'} ${groupLabel}`,
})

const emit = defineEmits<{
  rowClick: [row: Row, clickEvent: MouseEvent]
  rowDblclick: [row: Row, clickEvent: MouseEvent]
  cellClick: [cellClickPayload: TableCellClickPayload<Row>, clickEvent: MouseEvent]
}>()

const slots = defineSlots<TableSlots<Row>>()

const sort = defineModel<TableSort>('sort', { default: () => [] })
const selectedRows = defineModel<RowKey[]>('selectedRows', { default: () => [] })
const page = defineModel<number>('page', { default: 1 })
const matchingRowCount = defineModel<number>('matchingRowCount', { default: 0 })
const expandedRows = defineModel<RowKey[]>('expandedRows', { default: () => [] })
const collapsedGroups = defineModel<string[]>('collapsedGroups', { default: () => [] })

const tableId = useId()

const interactiveElementSelector = 'a, button, input, select, textarea, label, [role="button"], [role="menuitem"]'
const skeletonBarWidths = ['w-24', 'w-16', 'w-20']
const selectionColumnKey = '__selection'
const detailsColumnKey = '__details'
const lineNumberColumnKey = '__lineNumber'

const resolvedRowKey = computed(() => props.rowKey ?? ('id' as TableRowKeyReader<Row>))

const columnSettings = computed(() => ({ columnTypes: props.columnTypes, locale: props.locale }))

const tableRowsOptions = {
  columns: () => props.columns,
  columnTypes: () => props.columnTypes,
  locale: () => props.locale,
  searchQuery: () => props.searchQuery,
  get searchMatcher() {
    return props.searchMatcher
  },
  columnFilters: () => props.columnFilters,
  sort,
  page,
  rowsPerPage: () => props.rowsPerPage,
  serverSide: () => props.serverSide,
  childrenKey: () => props.childrenKey,
  rowKey: resolvedRowKey,
  pinnedRows: () => props.pinnedRows,
}

const {
  resolvedColumns,
  matchingRows,
  visibleRows,
  matchingRowCount: currentMatchingRowCount,
} = useTableRows(() => props.rows, tableRowsOptions)

const displayedDataColumns = computed(() => {
  const shownColumns = resolvedColumns.value.filter((column) => !column.hidden)

  return [
    ...shownColumns.filter((column) => column.pinned === 'start'),
    ...shownColumns.filter((column) => column.pinned !== 'start' && column.pinned !== 'end'),
    ...shownColumns.filter((column) => column.pinned === 'end'),
  ]
})

const rowFiltering = computed(() => ({
  columns: resolvedColumns.value,
  ...columnSettings.value,
  searchQuery: props.searchQuery,
  searchMatcher: props.searchMatcher,
  columnFilters: props.columnFilters,
  childrenKey: props.childrenKey,
}))

const isFilteringTree = computed(
  () => !props.serverSide && isTreeTable.value && hasActiveRowFiltering(rowFiltering.value),
)

const matchesRowOnItsOwn = computed(() => createRowMatcher(rowFiltering.value))

const collapsedRowKeysWhileFiltering = shallowRef(new Set<TableRowKey>())

watch(
  () => createRowQueryKey(props.searchQuery, props.columnFilters),
  () => {
    collapsedRowKeysWhileFiltering.value = new Set()
  },
)

const isTreeTable = computed(() => props.rows.some((row) => readRowChildren(row, props.childrenKey).length > 0))

function isRowAutoExpanded(row: Row) {
  return (
    isFilteringTree.value &&
    !collapsedRowKeysWhileFiltering.value.has(findRowKey(row)) &&
    hasMatchingDescendant(row, props.childrenKey, matchesRowOnItsOwn.value)
  )
}

function orderChildRows(childRows: Row[]) {
  if (props.serverSide) return childRows

  return sortTableRows(childRows, { columns: resolvedColumns.value, ...columnSettings.value, sort: sort.value })
}

const { tableSections, displayedRows } = useTableSections(visibleRows, {
  columns: resolvedColumns,
  mergedColumns: () => displayedDataColumns.value.filter((column) => column.mergeRepeated),
  columnSettings,
  groupBy: () => props.groupBy,
  groupLabel: () => props.groupLabel,
  childrenKey: () => props.childrenKey,
  hasRowDetails: () => slots.expanded !== undefined,
  expandedRowKeys: expandedRows,
  collapsedGroupKeys: collapsedGroups,
  findRowKey,
  isRowAutoExpanded,
  orderChildRows,
})

const { selectionState, isRowSelected, isRowSelectable, toggleRow, toggleAllRows } = useRowSelection(
  displayedRows,
  selectedRows,
  { rowKey: resolvedRowKey, isRowSelectable: (row) => props.isRowSelectable?.(row) ?? true },
)

watch(
  currentMatchingRowCount,
  (rowCount) => {
    if (!props.serverSide) matchingRowCount.value = rowCount
  },
  { immediate: true },
)

watch(
  () => props.rows,
  (currentRows) => {
    if (!isDevelopmentBuild()) return

    const seenRowKeys = new Set<TableRowKey>()

    for (const row of currentRows) {
      const rowKey = readRowKey(row, resolvedRowKey.value)

      if (rowKey === undefined || rowKey === null) {
        warnInDevelopment('A table row has no key. Give each row an `id`, or set `row-key`.')
        return
      }

      if (seenRowKeys.has(rowKey)) {
        warnInDevelopment(`Two table rows share the key "${rowKey}". Each row needs its own key.`)
        return
      }

      seenRowKeys.add(rowKey)
    }
  },
  { immediate: true },
)

const hasRowBackgrounds = computed(
  () => props.striped || props.hoverable || props.selectable || props.rowColor !== undefined,
)

const edgeSpacing = computed(() => {
  if (props.variant === 'card') return 'card'
  if (props.dividers === 'grid' || hasRowBackgrounds.value) return 'inset'
  return 'flush'
})

const hasStickyHeader = computed(() => props.sticky === true || props.sticky === 'header')

const hasStickyFooter = computed(() => props.sticky === true || props.sticky === 'footer')

const isStacked = computed(() => props.responsive === 'stack')

const tableSlots = computed(() =>
  tableTheme({
    variant: props.variant,
    size: props.size,
    dividers: props.dividers,
    edgeSpacing: edgeSpacing.value,
    surface: props.variant === 'card' ? 'widget' : props.surface,
    responsive: props.responsive,
    stickyHeader: hasStickyHeader.value,
    stickyFooter: hasStickyFooter.value,
    hasFixedRowHeight: props.rowHeight !== undefined,
    showsCaption: props.showCaption,
    hidesHeader: props.hideHeader,
    isLoading: props.loading,
    striped: props.striped,
    hoverable: props.hoverable,
  }),
)

interface RenderedColumn {
  key: string
  column?: TableColumn<Row>
  pinned?: TableColumnPinning
}

const controlColumnPinning = computed<TableColumnPinning | undefined>(() =>
  displayedDataColumns.value[0]?.pinned === 'start' ? 'start' : undefined,
)

const renderedColumns = computed<RenderedColumn[]>(() => {
  const controlColumnKeys = [
    ...(props.selectable ? [selectionColumnKey] : []),
    ...(slots.expanded ? [detailsColumnKey] : []),
    ...(props.lineNumbers ? [lineNumberColumnKey] : []),
  ]

  return [
    ...controlColumnKeys.map((key) => ({ key, pinned: controlColumnPinning.value })),
    ...displayedDataColumns.value.map((column) => ({ key: column.key, column, pinned: column.pinned })),
  ]
})

const tableElement = useTemplateRef<HTMLTableElement>('tableElement')

const { pinnedColumnStyles } = usePinnedColumnOffsets(tableElement, () => renderedColumns.value)

const columnLayouts = computed(() => {
  const columnPinnings = renderedColumns.value.map((renderedColumn) => renderedColumn.pinned)
  const lastStartPinnedIndex = columnPinnings.lastIndexOf('start')
  const firstEndPinnedIndex = columnPinnings.indexOf('end')

  return renderedColumns.value.map(({ key, column, pinned }, columnIndex) => {
    const columnPosition = {
      isFirstColumn: columnIndex === 0,
      isLastColumn: columnIndex === renderedColumns.value.length - 1,
      isControlColumn: column === undefined,
      align: column ? resolveColumnAlign(column, columnSettings.value) : ('start' as const),
    }
    const columnPinning = {
      pinned,
      isPinnedEdge: columnIndex === lastStartPinnedIndex || columnIndex === firstEndPinnedIndex,
    }
    const cellVariants = {
      ...columnPosition,
      ...columnPinning,
      isOpaque: pinned !== undefined,
      wraps: Boolean(column?.wrap) && props.rowHeight === undefined,
      usesTabularNumbers: column
        ? Boolean(resolveTableColumnType(column, columnSettings.value).tabularNumbers)
        : key === lineNumberColumnKey,
    }
    const staticCellClass = typeof column?.cellClass === 'function' ? undefined : column?.cellClass

    return {
      key,
      column,
      cellVariants,
      headerCellClass: tableSlots.value.headerCell({
        ...columnPosition,
        ...columnPinning,
        isOpaque: hasStickyHeader.value || pinned !== undefined,
        class: [props.ui?.headerCell, column?.headerClass],
      }),
      cellClass: tableSlots.value.cell({ ...cellVariants, class: [props.ui?.cell, staticCellClass] }),
      footerCellClass: tableSlots.value.footerCell({
        ...columnPosition,
        ...columnPinning,
        isOpaque: hasStickyFooter.value || pinned !== undefined,
        class: props.ui?.footerCell,
      }),
      skeletonCellClass: tableSlots.value.skeletonCell({ ...columnPosition, class: props.ui?.skeletonCell }),
      skeletonContentClass: tableSlots.value.skeletonContent({
        align: columnPosition.align,
        class: props.ui?.skeletonContent,
      }),
    }
  })
})

const emptyCellClass = computed(() =>
  tableSlots.value.emptyCell({ isFirstColumn: true, isLastColumn: true, class: props.ui?.emptyCell }),
)

const leadingControlColumnCount = computed(() => renderedColumns.value.filter(({ column }) => !column).length)

const groupHeaderColumnSpan = computed(() => leadingControlColumnCount.value + 1)

const groupTotalColumnLayouts = computed(() => columnLayouts.value.slice(groupHeaderColumnSpan.value))

const groupHeaderCellClass = computed(() => {
  const lastSpannedColumnVariants = columnLayouts.value[groupHeaderColumnSpan.value - 1]?.cellVariants

  return tableSlots.value.cell({
    isFirstColumn: true,
    isLastColumn: groupTotalColumnLayouts.value.length === 0,
    pinned: lastSpannedColumnVariants?.pinned,
    isPinnedEdge: lastSpannedColumnVariants?.isPinnedEdge,
    isOpaque: lastSpannedColumnVariants?.isOpaque,
    class: tableSlots.value.groupHeaderCell({ class: props.ui?.groupHeaderCell }),
  })
})

const groupTotalCellClasses = computed(() =>
  groupTotalColumnLayouts.value.map((columnLayout) =>
    tableSlots.value.cell({
      ...columnLayout.cellVariants,
      class: tableSlots.value.groupTotalCell({ class: props.ui?.groupTotalCell }),
    }),
  ),
)

const detailsCellClass = computed(() =>
  tableSlots.value.cell({
    isFirstColumn: true,
    isLastColumn: true,
    class: tableSlots.value.detailsCell({ class: props.ui?.detailsCell }),
  }),
)

const showsSkeletonRows = computed(() => props.loading && props.rows.length === 0)

const lineNumberOffset = computed(() => (props.rowsPerPage ? (page.value - 1) * props.rowsPerPage : 0))

const showsFooter = computed(() => displayedDataColumns.value.some(hasFooterContent))

const footerValues = computed(() => {
  const footerValuesByColumnKey: Record<string, { value: unknown; formattedValue: string }> = {}

  for (const column of displayedDataColumns.value) {
    const { footer } = column

    if (footer === undefined) continue

    if (typeof footer === 'string') {
      footerValuesByColumnKey[column.key] = { value: footer, formattedValue: footer }
      continue
    }

    const footerValue = typeof footer === 'function' ? footer(matchingRows.value) : footer

    footerValuesByColumnKey[column.key] = {
      value: footerValue,
      formattedValue: formatColumnValue(footerValue, column, columnSettings.value),
    }
  }

  return footerValuesByColumnKey
})

function hasFooterContent(column: TableColumn<Row> | undefined) {
  return column !== undefined && (column.footer !== undefined || slots[`${column.key}-footer`] !== undefined)
}

const rowHeightStyle = computed(() => (props.rowHeight === undefined ? undefined : { height: `${props.rowHeight}px` }))

function findSkeletonBarWidth(skeletonCellIndex: number) {
  return skeletonBarWidths[skeletonCellIndex % skeletonBarWidths.length]
}

function findRowKey(row: Row) {
  return readRowKey(row, resolvedRowKey.value)
}

function findRowLabel(row: Row) {
  if (props.rowLabel) return props.rowLabel(row)

  const [firstColumn] = displayedDataColumns.value

  return firstColumn ? formatCellValue(row, firstColumn, columnSettings.value) : String(findRowKey(row))
}

function findSortEntry(column: TableColumn<Row>) {
  const sortIndex = sort.value.findIndex((sortEntry) => sortEntry.key === column.key)

  return sortIndex === -1 ? undefined : { direction: sort.value[sortIndex]!.direction, priority: sortIndex + 1 }
}

function findSortIcon(sortDirection: TableSortDirection | undefined) {
  if (sortDirection === 'ascending') return ArrowUp
  if (sortDirection === 'descending') return ArrowDown
  return ArrowUpDown
}

function toggleSortFromHeader(column: TableColumn<Row>, clickEvent: MouseEvent) {
  sort.value = toggleColumnSort(sort.value, column, { keepsOtherColumns: clickEvent.shiftKey })
}

function findRowTint(row: Row) {
  if (props.selectable && isRowSelected(row)) return 'selected'

  return props.rowColor?.(row) ?? 'none'
}

function resolveRowClass(row: Row) {
  const rowTint = findRowTint(row)
  const hasRowTint = rowTint !== 'none'

  return tableSlots.value.row({
    isSelected: rowTint === 'selected',
    rowColor: rowTint === 'selected' || rowTint === 'none' ? undefined : rowTint,
    striped: props.striped && !hasRowTint,
    hoverable: props.hoverable && !hasRowTint,
    class: [props.ui?.row, props.rowClass?.(row)],
  })
}

type ColumnLayout = (typeof columnLayouts.value)[number]

function isRowDetailsOpen(row: Row) {
  return slots.expanded !== undefined && expandedRows.value.includes(findRowKey(row) as RowKey)
}

function findMergedRowSpan(columnLayout: ColumnLayout, sectionItem: TableSectionItem<Row>) {
  return sectionItem.mergedCells[columnLayout.key]?.rowSpan ?? 1
}

function resolveCellClass(columnLayout: ColumnLayout, sectionItem: TableSectionItem<Row>) {
  const { column } = columnLayout
  const { row } = sectionItem
  const mergedCell = sectionItem.mergedCells[columnLayout.key]
  const isMerged = (mergedCell?.rowSpan ?? 1) > 1
  const isFollowedByDetails = isRowDetailsOpen(mergedCell?.lastRow ?? row)
  const rowTint = columnLayout.cellVariants.isOpaque ? findRowTint(row) : 'none'

  if (typeof column?.cellClass !== 'function' && !isFollowedByDetails && !isMerged && rowTint === 'none') {
    return columnLayout.cellClass
  }

  const rowCellClass = typeof column?.cellClass === 'function' ? column.cellClass(row) : column?.cellClass

  return tableSlots.value.cell({
    ...columnLayout.cellVariants,
    isFollowedByDetails,
    isMerged,
    rowTint,
    class: [props.ui?.cell, rowCellClass],
  })
}

function isTreeColumn(columnLayout: ColumnLayout) {
  return isTreeTable.value && columnLayout.column !== undefined && columnLayout.column === displayedDataColumns.value[0]
}

function findDetailsRowId(row: Row) {
  return `${tableId}-${findRowKey(row)}-details`
}

function toggleRowKey(rowKeys: RowKey[], row: Row, shouldInclude: boolean) {
  const toggledRowKey = findRowKey(row) as RowKey
  const otherRowKeys = rowKeys.filter((rowKey) => rowKey !== toggledRowKey)

  return shouldInclude ? [...otherRowKeys, toggledRowKey] : otherRowKeys
}

function toggleRowDetails(row: Row) {
  expandedRows.value = toggleRowKey(expandedRows.value, row, !isRowDetailsOpen(row))
}

function toggleRowChildren(displayRow: TableDisplayRow<Row>) {
  const rowKey = findRowKey(displayRow.row)
  const keptCollapsedRowKeys = new Set(collapsedRowKeysWhileFiltering.value)

  if (displayRow.isExpanded) keptCollapsedRowKeys.add(rowKey)
  else keptCollapsedRowKeys.delete(rowKey)

  collapsedRowKeysWhileFiltering.value = keptCollapsedRowKeys
  expandedRows.value = toggleRowKey(expandedRows.value, displayRow.row, !displayRow.isExpanded)
}

function toggleGroup(groupKey: string) {
  collapsedGroups.value = collapsedGroups.value.includes(groupKey)
    ? collapsedGroups.value.filter((collapsedGroupKey) => collapsedGroupKey !== groupKey)
    : [...collapsedGroups.value, groupKey]
}

function formatGroupTotal(groupRows: Row[], column: TableColumn<Row> | undefined) {
  if (!column) return ''

  return formatColumnValue(aggregateColumnValues(groupRows, column, columnSettings.value), column, columnSettings.value)
}

function resolveToggleIconClass(isCollapsed: boolean) {
  return isCollapsed ? 'rtl:-scale-x-100' : undefined
}

const TableCellContent: FunctionalComponent<{ sectionItem: TableSectionItem<Row>; column: TableColumn<Row> }> = ({
  sectionItem,
  column,
}) => {
  const { row } = sectionItem.displayRow
  const cellValue = readCellValue(row, column)
  const formattedValue = formatCellValue(row, column, columnSettings.value)
  const cellSlot = slots[`${column.key}-cell`]

  if (cellSlot) {
    return cellSlot({ row, column, rowIndex: sectionItem.rowIndex, value: cellValue, formattedValue }) as never
  }

  if (column.type === 'boolean' && !column.format) {
    return [
      h(cellValue ? Check : Minus, {
        'aria-hidden': 'true',
        'class': tableSlots.value.booleanIcon({ isTruthy: Boolean(cellValue), class: props.ui?.booleanIcon }),
      }),
      h('span', { class: 'sr-only' }, formattedValue),
    ]
  }

  if (column.maxWidth) {
    return h(TableCellText, {
      text: formattedValue,
      maxWidth: column.maxWidth,
      textClass: tableSlots.value.cellText({ class: props.ui?.cellText }),
    })
  }

  return h('bdi', formattedValue)
}

TableCellContent.props = ['sectionItem', 'column']

function isFromInteractiveElement(clickEvent: MouseEvent) {
  const clickedElement = clickEvent.target
  const clickedRow = clickEvent.currentTarget

  if (!(clickedElement instanceof Element) || !(clickedRow instanceof Element)) return false

  const interactiveElement = clickedElement.closest(interactiveElementSelector)

  return interactiveElement !== null && clickedRow.contains(interactiveElement)
}

function emitRowClick(row: Row, clickEvent: MouseEvent) {
  if (!isFromInteractiveElement(clickEvent)) emit('rowClick', row, clickEvent)
}

function emitRowDoubleClick(row: Row, clickEvent: MouseEvent) {
  if (!isFromInteractiveElement(clickEvent)) emit('rowDblclick', row, clickEvent)
}

function emitCellClick(row: Row, column: TableColumn<Row> | undefined, clickEvent: MouseEvent) {
  if (column) emit('cellClick', { row, column, value: readCellValue(row, column) }, clickEvent)
}
</script>

<template>
  <div :class="tableSlots.root({ class: [ui?.root, props.class] })">
    <div :class="tableSlots.scroller({ class: ui?.scroller })" :style="maxHeight ? { maxHeight } : undefined">
      <table ref="tableElement" :class="tableSlots.table({ class: ui?.table })" :aria-busy="loading || undefined">
        <caption v-if="caption || slots.caption" :class="tableSlots.caption({ class: ui?.caption })">
          <slot name="caption">{{ caption }}</slot>
        </caption>

        <thead :class="tableSlots.header({ class: ui?.header })">
          <tr>
            <th
              v-for="columnLayout in columnLayouts"
              :key="columnLayout.key"
              scope="col"
              :style="[
                columnLayout.column?.width ? { width: columnLayout.column.width } : undefined,
                pinnedColumnStyles[columnLayout.key],
              ]"
              :aria-sort="
                columnLayout.column && findSortEntry(columnLayout.column)?.priority === 1
                  ? findSortEntry(columnLayout.column)?.direction
                  : undefined
              "
              :class="columnLayout.headerCellClass"
            >
              <span v-if="columnLayout.key === detailsColumnKey" class="sr-only">{{ detailsColumnLabel }}</span>

              <span v-else-if="columnLayout.key === lineNumberColumnKey" class="sr-only">
                {{ lineNumberColumnLabel }}
              </span>

              <KCheckbox
                v-else-if="columnLayout.key === selectionColumnKey"
                :label="selectAllLabel"
                :model-value="selectionState === 'all'"
                :indeterminate="selectionState === 'some'"
                hide-label
                @update:model-value="toggleAllRows"
              />

              <template v-else-if="!columnLayout.column" />

              <slot
                v-else-if="slots[`${columnLayout.key}-header`]"
                :name="`${columnLayout.key}-header`"
                :column="columnLayout.column"
                :sort-direction="findSortEntry(columnLayout.column)?.direction"
                :sort-priority="findSortEntry(columnLayout.column)?.priority"
              />

              <span v-else-if="columnLayout.column.hideLabel" class="sr-only">{{ columnLayout.column.label }}</span>

              <KTooltip v-else-if="columnLayout.column.sortable" :content="columnLayout.column.hint">
                <button
                  type="button"
                  :class="tableSlots.sortButton({ align: columnLayout.cellVariants.align, class: ui?.sortButton })"
                  @click="toggleSortFromHeader(columnLayout.column, $event)"
                >
                  {{ columnLayout.column.label }}
                  <component
                    :is="findSortIcon(findSortEntry(columnLayout.column)?.direction)"
                    :class="
                      tableSlots.sortIcon({
                        isSorted: findSortEntry(columnLayout.column) !== undefined,
                        class: ui?.sortIcon,
                      })
                    "
                  />
                  <span
                    v-if="sort.length > 1 && findSortEntry(columnLayout.column)"
                    aria-hidden="true"
                    :class="tableSlots.sortPriority({ class: ui?.sortPriority })"
                  >
                    {{ findSortEntry(columnLayout.column)?.priority }}
                  </span>
                </button>
              </KTooltip>

              <KTooltip
                v-else-if="columnLayout.column.hint"
                :label="columnLayout.column.label"
                :content="columnLayout.column.hint"
                side="bottom"
                :align="columnLayout.cellVariants.align"
              />

              <template v-else>{{ columnLayout.column.label }}</template>
            </th>
          </tr>
        </thead>

        <tbody v-if="showsSkeletonRows">
          <tr v-for="skeletonRowIndex in loadingRowCount" :key="skeletonRowIndex">
            <td
              v-for="(columnLayout, columnIndex) in columnLayouts"
              :key="columnLayout.key"
              :class="columnLayout.skeletonCellClass"
            >
              <span :class="columnLayout.skeletonContentClass">
                <span
                  v-if="columnLayout.key === selectionColumnKey"
                  :class="tableSlots.skeletonCheckbox({ class: ui?.skeletonCheckbox })"
                />
                <template v-else-if="!columnLayout.column" />
                <span
                  v-else
                  :class="
                    tableSlots.skeletonBar({
                      class: [findSkeletonBarWidth(skeletonRowIndex + columnIndex), ui?.skeletonBar],
                    })
                  "
                />
              </span>
            </td>
          </tr>
        </tbody>

        <tbody v-else-if="visibleRows.length === 0">
          <tr>
            <td :colspan="columnLayouts.length" :class="emptyCellClass">
              <slot name="empty">{{ emptyText }}</slot>
            </td>
          </tr>
        </tbody>

        <template v-else>
          <tbody
            v-for="tableSection in tableSections"
            :key="tableSection.sectionKey"
            :class="tableSlots.body({ class: ui?.body })"
          >
            <tr v-if="tableSection.group">
              <th
                scope="rowgroup"
                :colspan="groupHeaderColumnSpan"
                :style="pinnedColumnStyles[columnLayouts[0]?.key ?? '']"
                :class="groupHeaderCellClass"
              >
                <span :class="tableSlots.groupHeader({ class: ui?.groupHeader })">
                  <KButton
                    :label="toggleGroupLabel(tableSection.group.label, tableSection.group.isCollapsed)"
                    :leading-icon="tableSection.group.isCollapsed ? ChevronRight : ChevronDown"
                    :aria-expanded="!tableSection.group.isCollapsed"
                    :ui="{ leadingIcon: resolveToggleIconClass(tableSection.group.isCollapsed) }"
                    variant="ghost"
                    color="gray"
                    size="3xs"
                    square
                    @click="toggleGroup(tableSection.group.groupKey)"
                  />
                  {{ tableSection.group.label }}
                  <span :class="tableSlots.groupCount({ class: ui?.groupCount })">
                    {{ tableSection.group.rows.length }}
                  </span>
                </span>
              </th>
              <td
                v-for="(columnLayout, totalColumnIndex) in groupTotalColumnLayouts"
                :key="columnLayout.key"
                :style="pinnedColumnStyles[columnLayout.key]"
                :class="groupTotalCellClasses[totalColumnIndex]"
              >
                <bdi>{{ formatGroupTotal(tableSection.group.rows, columnLayout.column) }}</bdi>
              </td>
            </tr>

            <template v-for="sectionItem in tableSection.items" :key="sectionItem.itemKey">
              <tr
                v-if="sectionItem.kind === 'row'"
                :style="rowHeightStyle"
                :class="resolveRowClass(sectionItem.row)"
                @click="emitRowClick(sectionItem.row, $event)"
                @dblclick="emitRowDoubleClick(sectionItem.row, $event)"
              >
                <template v-for="columnLayout in columnLayouts" :key="columnLayout.key">
                  <td
                    v-if="findMergedRowSpan(columnLayout, sectionItem) > 0"
                    :rowspan="
                      findMergedRowSpan(columnLayout, sectionItem) > 1
                        ? findMergedRowSpan(columnLayout, sectionItem)
                        : undefined
                    "
                    :data-label="isStacked && columnLayout.column ? columnLayout.column.label : undefined"
                    :style="pinnedColumnStyles[columnLayout.key]"
                    :class="resolveCellClass(columnLayout, sectionItem)"
                    @click="emitCellClick(sectionItem.row, columnLayout.column, $event)"
                  >
                    <KCheckbox
                      v-if="columnLayout.key === selectionColumnKey"
                      :label="selectRowLabel(findRowLabel(sectionItem.row))"
                      :model-value="isRowSelected(sectionItem.row)"
                      :disabled="!isRowSelectable(sectionItem.row)"
                      hide-label
                      @update:model-value="(shouldSelect: boolean) => toggleRow(sectionItem.row, shouldSelect)"
                    />

                    <KButton
                      v-else-if="columnLayout.key === detailsColumnKey"
                      :label="toggleRowDetailsLabel(findRowLabel(sectionItem.row), isRowDetailsOpen(sectionItem.row))"
                      :leading-icon="isRowDetailsOpen(sectionItem.row) ? ChevronDown : ChevronRight"
                      :aria-expanded="isRowDetailsOpen(sectionItem.row)"
                      :aria-controls="isRowDetailsOpen(sectionItem.row) ? findDetailsRowId(sectionItem.row) : undefined"
                      :ui="{ leadingIcon: resolveToggleIconClass(!isRowDetailsOpen(sectionItem.row)) }"
                      variant="ghost"
                      color="gray"
                      size="3xs"
                      square
                      @click="toggleRowDetails(sectionItem.row)"
                    />

                    <span
                      v-else-if="columnLayout.key === lineNumberColumnKey"
                      :class="tableSlots.lineNumber({ class: ui?.lineNumber })"
                    >
                      {{ lineNumberOffset + sectionItem.rowIndex + 1 }}
                    </span>

                    <span
                      v-else-if="columnLayout.column && isTreeColumn(columnLayout)"
                      :class="tableSlots.treeCell({ class: ui?.treeCell })"
                      :style="{ paddingInlineStart: `${sectionItem.displayRow.depth * 1.5}rem` }"
                    >
                      <KButton
                        v-if="sectionItem.displayRow.hasChildren"
                        :label="
                          toggleRowChildrenLabel(findRowLabel(sectionItem.row), sectionItem.displayRow.isExpanded)
                        "
                        :leading-icon="sectionItem.displayRow.isExpanded ? ChevronDown : ChevronRight"
                        :aria-expanded="sectionItem.displayRow.isExpanded"
                        :ui="{ leadingIcon: resolveToggleIconClass(!sectionItem.displayRow.isExpanded) }"
                        variant="ghost"
                        color="gray"
                        size="3xs"
                        square
                        @click="toggleRowChildren(sectionItem.displayRow)"
                      />
                      <span v-else :class="tableSlots.treeSpacer({ class: ui?.treeSpacer })" />
                      <TableCellContent :section-item="sectionItem" :column="columnLayout.column" />
                    </span>

                    <TableCellContent
                      v-else-if="columnLayout.column"
                      :section-item="sectionItem"
                      :column="columnLayout.column"
                    />
                  </td>
                </template>
              </tr>

              <tr v-else :id="findDetailsRowId(sectionItem.row)">
                <td :colspan="columnLayouts.length" :class="detailsCellClass">
                  <slot name="expanded" :row="sectionItem.row" />
                </td>
              </tr>
            </template>
          </tbody>
        </template>

        <tfoot v-if="showsFooter" :class="tableSlots.footer({ class: ui?.footer })">
          <tr :class="tableSlots.footerRow({ class: ui?.footerRow })">
            <td
              v-for="columnLayout in columnLayouts"
              :key="columnLayout.key"
              :data-label="isStacked && hasFooterContent(columnLayout.column) ? columnLayout.column?.label : undefined"
              :style="pinnedColumnStyles[columnLayout.key]"
              :class="columnLayout.footerCellClass"
            >
              <template v-if="columnLayout.column">
                <slot
                  v-if="slots[`${columnLayout.key}-footer`]"
                  :name="`${columnLayout.key}-footer`"
                  :column="columnLayout.column"
                  :rows="matchingRows"
                  :value="footerValues[columnLayout.key]?.value"
                  :formatted-value="footerValues[columnLayout.key]?.formattedValue ?? ''"
                />
                <bdi v-else-if="footerValues[columnLayout.key]">
                  {{ footerValues[columnLayout.key]?.formattedValue }}
                </bdi>
              </template>
            </td>
          </tr>
        </tfoot>
      </table>

      <div v-if="loading && !showsSkeletonRows" :class="tableSlots.loadingOverlay({ class: ui?.loadingOverlay })">
        <KLoadingIndicator
          :label="loadingLabel"
          :class="tableSlots.loadingIndicator({ class: ui?.loadingIndicator })"
        />
      </div>
    </div>
  </div>
</template>
