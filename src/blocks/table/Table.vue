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
  rowHeight?: number
  rowClass?: (row: Row) => ClassNameValue
  rowColor?: (row: Row) => TableRowColor | undefined
  rowLabel?: (row: Row) => string
  selectAllLabel?: string
  selectRowLabel?: (rowLabel: string) => string
  loadingLabel?: string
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

export type TableSlots<Row> = {
  caption?: () => unknown
  empty?: () => unknown
} & {
  [cellSlotName: `${string}-cell`]: ((cellSlotProps: TableCellSlotProps<Row>) => unknown) | undefined
} & {
  [headerSlotName: `${string}-header`]: ((headerSlotProps: TableHeaderSlotProps<Row>) => unknown) | undefined
}

</script>

<script setup lang="ts" generic="Row, RowKey extends TableRowKey = TableRowKey">
import { ArrowDown, ArrowUp, ArrowUpDown, Check, Minus } from 'lucide-vue-next'
import { computed, watch } from 'vue'
import { KCheckbox } from '../../elements/checkbox'
import { KLoadingIndicator } from '../../elements/loading-indicator'
import { KTooltip } from '../../elements/tooltip'
import { useRowSelection } from '../../shared/composables/useRowSelection'
import { useTableRows } from '../../shared/composables/useTableRows'
import type { TableSort } from '../../shared/types/table'
import {
  formatCellValue,
  readCellValue,
  readRowKey,
  resolveColumnAlign,
  resolveTableColumnType,
} from '../../shared/utils/tableColumns'
import { toggleColumnSort } from '../../shared/utils/toggleColumnSort'
import { isDevelopmentBuild, warnInDevelopment } from '../../shared/utils/warnInDevelopment'
import { tableTheme } from './table.theme'
import TableCellText from './TableCellText.vue'

const props = withDefaults(defineProps<TableProps<Row>>(), {
  rows: () => [],
  loadingRowCount: 4,
  emptyText: 'No results',
  variant: 'plain',
  dividers: 'rows',
  size: 'md',
  selectAllLabel: 'Select all rows',
  selectRowLabel: (rowLabel: string) => `Select ${rowLabel}`,
  loadingLabel: 'Loading',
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

const interactiveElementSelector = 'a, button, input, select, textarea, label, [role="button"], [role="menuitem"]'
const skeletonBarWidths = ['w-24', 'w-16', 'w-20']
const selectionColumnKey = '__selection'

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
}

const {
  resolvedColumns,
  visibleRows,
  matchingRowCount: currentMatchingRowCount,
} = useTableRows(() => props.rows, tableRowsOptions)

const { selectionState, isRowSelected, isRowSelectable, toggleRow, toggleAllRows } = useRowSelection(
  visibleRows,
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

const tableSlots = computed(() =>
  tableTheme({
    variant: props.variant,
    size: props.size,
    dividers: props.dividers,
    edgeSpacing: edgeSpacing.value,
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
}

const renderedColumns = computed<RenderedColumn[]>(() => [
  ...(props.selectable ? [{ key: selectionColumnKey }] : []),
  ...resolvedColumns.value.map((column) => ({ key: column.key, column })),
])

const columnLayouts = computed(() =>
  renderedColumns.value.map(({ key, column }, columnIndex) => {
    const columnPosition = {
      isFirstColumn: columnIndex === 0,
      isLastColumn: columnIndex === renderedColumns.value.length - 1,
      isControlColumn: column === undefined,
      align: column ? resolveColumnAlign(column, columnSettings.value) : ('start' as const),
    }
    const cellVariants = {
      ...columnPosition,
      wraps: Boolean(column?.wrap) && props.rowHeight === undefined,
      usesTabularNumbers: column ? Boolean(resolveTableColumnType(column, columnSettings.value).tabularNumbers) : false,
    }
    const staticCellClass = typeof column?.cellClass === 'function' ? undefined : column?.cellClass

    return {
      key,
      column,
      cellVariants,
      headerCellClass: tableSlots.value.headerCell({
        ...columnPosition,
        class: [props.ui?.headerCell, column?.headerClass],
      }),
      cellClass: tableSlots.value.cell({ ...cellVariants, class: [props.ui?.cell, staticCellClass] }),
      skeletonCellClass: tableSlots.value.skeletonCell({ ...columnPosition, class: props.ui?.skeletonCell }),
      skeletonContentClass: tableSlots.value.skeletonContent({
        align: columnPosition.align,
        class: props.ui?.skeletonContent,
      }),
    }
  }),
)

const emptyCellClass = computed(() =>
  tableSlots.value.emptyCell({ isFirstColumn: true, isLastColumn: true, class: props.ui?.emptyCell }),
)

const showsSkeletonRows = computed(() => props.loading && props.rows.length === 0)

const rowHeightStyle = computed(() => (props.rowHeight === undefined ? undefined : { height: `${props.rowHeight}px` }))

function findSkeletonBarWidth(skeletonCellIndex: number) {
  return skeletonBarWidths[skeletonCellIndex % skeletonBarWidths.length]
}

function findRowKey(row: Row) {
  return readRowKey(row, resolvedRowKey.value)
}

function findRowLabel(row: Row) {
  if (props.rowLabel) return props.rowLabel(row)

  const [firstColumn] = resolvedColumns.value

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

function resolveRowClass(row: Row) {
  return tableSlots.value.row({
    isSelected: props.selectable && isRowSelected(row),
    rowColor: props.rowColor?.(row),
    class: [props.ui?.row, props.rowClass?.(row)],
  })
}

function resolveCellClass(columnLayout: (typeof columnLayouts.value)[number], row: Row) {
  const { column } = columnLayout

  if (typeof column?.cellClass !== 'function') return columnLayout.cellClass

  return tableSlots.value.cell({ ...columnLayout.cellVariants, class: [props.ui?.cell, column.cellClass(row)] })
}

function createCellSlotProps(row: Row, column: TableColumn<Row>, rowIndex: number) {
  return {
    row,
    column,
    rowIndex,
    value: readCellValue(row, column),
    formattedValue: formatCellValue(row, column, columnSettings.value),
  }
}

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
    <div :class="tableSlots.scroller({ class: ui?.scroller })">
      <table :class="tableSlots.table({ class: ui?.table })" :aria-busy="loading || undefined">
        <caption v-if="caption || slots.caption" :class="tableSlots.caption({ class: ui?.caption })">
          <slot name="caption">{{ caption }}</slot>
        </caption>

        <thead :class="tableSlots.header({ class: ui?.header })">
          <tr>
            <th
              v-for="columnLayout in columnLayouts"
              :key="columnLayout.key"
              scope="col"
              :style="columnLayout.column?.width ? { width: columnLayout.column.width } : undefined"
              :aria-sort="
                columnLayout.column && findSortEntry(columnLayout.column)?.priority === 1
                  ? findSortEntry(columnLayout.column)?.direction
                  : undefined
              "
              :class="columnLayout.headerCellClass"
            >
              <KCheckbox
                v-if="!columnLayout.column"
                :label="selectAllLabel"
                :model-value="selectionState === 'all'"
                :indeterminate="selectionState === 'some'"
                hide-label
                @update:model-value="toggleAllRows"
              />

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
                  v-if="!columnLayout.column"
                  :class="tableSlots.skeletonCheckbox({ class: ui?.skeletonCheckbox })"
                />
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

        <tbody v-else :class="tableSlots.body({ class: ui?.body })">
          <tr
            v-for="(row, rowIndex) in visibleRows"
            :key="findRowKey(row)"
            :style="rowHeightStyle"
            :class="resolveRowClass(row)"
            @click="emitRowClick(row, $event)"
            @dblclick="emitRowDoubleClick(row, $event)"
          >
            <td
              v-for="columnLayout in columnLayouts"
              :key="columnLayout.key"
              :class="resolveCellClass(columnLayout, row)"
              @click="emitCellClick(row, columnLayout.column, $event)"
            >
              <KCheckbox
                v-if="!columnLayout.column"
                :label="selectRowLabel(findRowLabel(row))"
                :model-value="isRowSelected(row)"
                :disabled="!isRowSelectable(row)"
                hide-label
                @update:model-value="(shouldSelect: boolean) => toggleRow(row, shouldSelect)"
              />

              <slot
                v-else-if="slots[`${columnLayout.key}-cell`]"
                :name="`${columnLayout.key}-cell`"
                v-bind="createCellSlotProps(row, columnLayout.column, rowIndex)"
              />

              <template v-else-if="columnLayout.column.type === 'boolean' && !columnLayout.column.format">
                <component
                  :is="readCellValue(row, columnLayout.column) ? Check : Minus"
                  aria-hidden="true"
                  :class="
                    tableSlots.booleanIcon({
                      isTruthy: Boolean(readCellValue(row, columnLayout.column)),
                      class: ui?.booleanIcon,
                    })
                  "
                />
                <span class="sr-only">{{ formatCellValue(row, columnLayout.column, columnSettings) }}</span>
              </template>

              <TableCellText
                v-else-if="columnLayout.column.maxWidth"
                :text="formatCellValue(row, columnLayout.column, columnSettings)"
                :max-width="columnLayout.column.maxWidth"
                :text-class="tableSlots.cellText({ class: ui?.cellText })"
              />

              <bdi v-else>{{ formatCellValue(row, columnLayout.column, columnSettings) }}</bdi>
            </td>
          </tr>
        </tbody>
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
