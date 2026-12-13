export interface KuinaLabels {
  'alert.close': string
  'avatar.overflow': (overflowCount: number) => string
  'datePicker.clear': string
  'datePicker.previousMonth': string
  'datePicker.nextMonth': string
  'datePicker.placeholder': string
  'dateRangePicker.placeholder': string
  'dialog.confirm': string
  'dialog.cancel': string
  'dialog.close': string
  'input.clear': string
  'link.opensNewTab': string
  'loading.label': string
  'pagination.label': string
  'pagination.rowsPerPage': string
  'pagination.page': string
  'pagination.pageCount': (pageCount: number) => string
  'pagination.previous': string
  'pagination.next': string
  'progress.label': string
  'select.placeholder': string
  'select.searchPlaceholder': string
  'select.clear': string
  'select.loading': string
  'select.noResults': (searchQuery: string) => string
  'sidebar.label': string
  'slider.reset': string
  'slider.start': string
  'slider.end': string
  'table.empty': string
  'table.selectAll': string
  'table.selectRow': (rowLabel: string) => string
  'table.loading': string
  'table.loadingMore': string
  'table.detailsColumn': string
  'table.lineNumberColumn': string
  'table.reorderColumn': string
  'table.reorderRow': (rowLabel: string) => string
  'table.reorderHint': string
  'table.rowMoved': (rowLabel: string, position: number, rowCount: number) => string
  'table.rowMenu': (rowLabel: string) => string
  'table.rowPreview': (rowLabel: string) => string
  'table.toggleRowDetails': (rowLabel: string, isExpanded: boolean) => string
  'table.toggleRowChildren': (rowLabel: string, isExpanded: boolean) => string
  'table.toggleGroup': (groupLabel: string, isCollapsed: boolean) => string
  'toast.region': string
  'toast.close': string
  'toast.progress': string
}

export type KuinaLabelKey = keyof KuinaLabels
