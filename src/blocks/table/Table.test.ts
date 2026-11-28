import { afterEach, describe, expect, it, vi } from 'vitest'
import { type Component, createApp, h, nextTick, ref, type App, type Slots } from 'vue'
import type { TableColumn, TableRowKey, TableSort } from '../../shared/types/table'
import { KTable, type TableProps } from '.'

interface Transaction {
  id: string
  merchant: string
  category: string
  date: string
  amount: number
  isRecurring: boolean
}

const transactions: Transaction[] = [
  { id: 'txn-1', merchant: 'Corner Coffee', category: 'food', date: '2026-11-24', amount: -6.75, isRecurring: false },
  { id: 'txn-2', merchant: 'Acme Corp', category: 'salary', date: '2026-11-21', amount: 4850, isRecurring: true },
  {
    id: 'txn-3',
    merchant: 'Streamly',
    category: 'subscriptions',
    date: '2026-11-19',
    amount: -11.99,
    isRecurring: true,
  },
  { id: 'txn-4', merchant: 'Café Lumière', category: 'food', date: '2026-11-12', amount: -15.42, isRecurring: false },
]

const transactionColumns: TableColumn<Transaction>[] = [
  { key: 'merchant', label: 'Merchant', sortable: true },
  { key: 'date', label: 'Date', type: 'date', sortable: true, firstSortDirection: 'descending' },
  {
    key: 'amount',
    label: 'Amount',
    type: 'decimal',
    formatOptions: { style: 'currency', currency: 'USD' },
    sortable: true,
  },
]

const mountedApps: App[] = []

function mountTable(tableProps: Partial<TableProps<Transaction>> = {}, tableSlots: Partial<Slots> = {}) {
  const sort = ref<TableSort>([])
  const selectedRows = ref<TableRowKey[]>([])
  const page = ref(1)
  const matchingRowCount = ref(0)
  const tableEvents = { rowClick: vi.fn(), cellClick: vi.fn() }
  const appRoot = document.createElement('div')
  document.body.append(appRoot)

  const app = createApp({
    render: () =>
      h(
        KTable as Component,
        {
          'rows': transactions,
          'columns': transactionColumns,
          'caption': 'Recent transactions',
          'locale': 'en-US',
          ...tableProps,
          'sort': sort.value,
          'onUpdate:sort': (nextSort: TableSort) => {
            sort.value = nextSort
          },
          'selectedRows': selectedRows.value,
          'onUpdate:selectedRows': (nextSelectedRows: TableRowKey[]) => {
            selectedRows.value = nextSelectedRows
          },
          'page': page.value,
          'onUpdate:page': (nextPage: number) => {
            page.value = nextPage
          },
          'matchingRowCount': matchingRowCount.value,
          'onUpdate:matchingRowCount': (nextRowCount: number) => {
            matchingRowCount.value = nextRowCount
          },
          'onRowClick': tableEvents.rowClick,
          'onCellClick': tableEvents.cellClick,
        },
        tableSlots,
      ),
  })
  app.mount(appRoot)
  mountedApps.push(app)

  return {
    sort,
    selectedRows,
    page,
    matchingRowCount,
    tableEvents,
    appRoot,
    findHeaderCells: () => [...appRoot.querySelectorAll('th')],
    findBodyRows: () => [...appRoot.querySelectorAll('tbody tr')],
    readColumn: (columnIndex: number) =>
      [...appRoot.querySelectorAll('tbody tr')].map((bodyRow) => bodyRow.children[columnIndex]?.textContent?.trim()),
    findSortButton: (columnLabel: string) =>
      [...appRoot.querySelectorAll<HTMLButtonElement>('th button')].find((sortButton) =>
        sortButton.textContent?.includes(columnLabel),
      )!,
    findCheckboxes: () => [...appRoot.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')],
  }
}

async function flushVueUpdates() {
  for (let tickIndex = 0; tickIndex < 5; tickIndex++) await nextTick()
}

afterEach(() => {
  mountedApps.splice(0).forEach((mountedApp) => mountedApp.unmount())
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

describe('KTable', () => {
  it('formats each column with its type and lines numbers up at the end', () => {
    const { appRoot, findHeaderCells, readColumn } = mountTable()

    expect(appRoot.querySelector('caption')?.textContent?.trim()).toBe('Recent transactions')
    const headerLabels = findHeaderCells().map((headerCell) => headerCell.textContent?.trim())

    expect(headerLabels).toEqual(['Merchant', 'Date', 'Amount'])
    expect(readColumn(1)).toEqual(['Nov 24, 2026', 'Nov 21, 2026', 'Nov 19, 2026', 'Nov 12, 2026'])
    expect(readColumn(2)).toEqual(['-$6.75', '$4,850.00', '-$11.99', '-$15.42'])
    expect(appRoot.querySelector('tbody td:last-child')?.className).toContain('text-end')
    expect(appRoot.querySelector('tbody td:last-child')?.className).toContain('tabular-nums')
  })

  it('builds its columns from the rows when none are given', () => {
    const { findHeaderCells, appRoot } = mountTable({ columns: undefined })

    expect(findHeaderCells().map((headerCell) => headerCell.textContent?.trim())).toEqual([
      'Id',
      'Merchant',
      'Category',
      'Date',
      'Amount',
      'Is recurring',
    ])
    expect(appRoot.querySelector('tbody tr td:last-child svg')).not.toBeNull()
    expect(appRoot.querySelector('tbody tr td:last-child .sr-only')?.textContent).toBe('No')
  })

  it('renders custom cells and headers from slots named after the column key', () => {
    const { appRoot, readColumn } = mountTable(
      {},
      {
        'merchant-cell': ({ row, formattedValue }: { row: Transaction; formattedValue: string }) => [
          h('strong', `${formattedValue} (${row.category})`),
        ],
        'amount-header': ({ column }: { column: TableColumn<Transaction> }) => [h('em', `${column.label} in USD`)],
      },
    )

    expect(readColumn(0)[0]).toBe('Corner Coffee (food)')
    expect(appRoot.querySelector('th em')?.textContent).toBe('Amount in USD')
  })

  describe('sorting', () => {
    it('sorts on a header click, then the other way, then not at all', async () => {
      const { sort, findSortButton, readColumn, findHeaderCells } = mountTable()

      findSortButton('Amount').click()
      await flushVueUpdates()

      expect(sort.value).toEqual([{ key: 'amount', direction: 'ascending' }])
      expect(readColumn(2)).toEqual(['-$15.42', '-$11.99', '-$6.75', '$4,850.00'])
      expect(findHeaderCells()[2]?.getAttribute('aria-sort')).toBe('ascending')

      findSortButton('Amount').click()
      await flushVueUpdates()

      expect(readColumn(2)[0]).toBe('$4,850.00')

      findSortButton('Amount').click()
      await flushVueUpdates()

      expect(sort.value).toEqual([])
    })

    it('adds a column with Shift and shows the priority of each sorted column', async () => {
      const { sort, appRoot, findSortButton } = mountTable()

      findSortButton('Date').click()
      await flushVueUpdates()
      findSortButton('Amount').dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true }))
      await flushVueUpdates()

      expect(sort.value).toEqual([
        { key: 'date', direction: 'descending' },
        { key: 'amount', direction: 'ascending' },
      ])
      const sortPriorities = [...appRoot.querySelectorAll('th span[aria-hidden="true"]')].map((sortPriority) =>
        sortPriority.textContent?.trim(),
      )

      expect(sortPriorities).toEqual(['1', '2'])
    })

    it('leaves server rows in their order and only reports the asked sort', async () => {
      const { sort, findSortButton, readColumn } = mountTable({ serverSide: true })

      findSortButton('Merchant').click()
      await flushVueUpdates()

      expect(sort.value).toEqual([{ key: 'merchant', direction: 'ascending' }])
      expect(readColumn(0)[0]).toBe('Corner Coffee')
    })
  })

  describe('selection', () => {
    it('selects rows one by one and all at once, with an indeterminate box in between', async () => {
      const { selectedRows, findCheckboxes } = mountTable({ selectable: true })
      await flushVueUpdates()

      findCheckboxes()[1]?.click()
      await flushVueUpdates()

      expect(selectedRows.value).toEqual(['txn-1'])
      expect(findCheckboxes()[0]?.indeterminate).toBe(true)

      findCheckboxes()[0]?.click()
      await flushVueUpdates()

      expect(selectedRows.value).toEqual(['txn-1', 'txn-2', 'txn-3', 'txn-4'])
      expect(findCheckboxes()[0]?.indeterminate).toBe(false)
    })

    it('names each box after its row and keeps rows that cannot be selected out', async () => {
      const { appRoot, findCheckboxes } = mountTable({
        selectable: true,
        isRowSelectable: (transaction) => transaction.amount < 0,
      })

      expect(appRoot.querySelectorAll('label span.sr-only')[1]?.textContent).toBe('Select Corner Coffee')
      expect(findCheckboxes()[2]?.disabled).toBe(true)
    })
  })

  describe('search, filters and pages', () => {
    it('shows the rows that match, reports their count and cuts them into pages', async () => {
      const { readColumn, matchingRowCount } = mountTable({ searchQuery: 'cafe', columnFilters: { category: 'food' } })
      await flushVueUpdates()

      expect(readColumn(0)).toEqual(['Café Lumière'])
      expect(matchingRowCount.value).toBe(1)

      const pagedTable = mountTable({ rowsPerPage: 3 })
      pagedTable.page.value = 2
      await flushVueUpdates()

      expect(pagedTable.readColumn(0)).toEqual(['Café Lumière'])
      expect(pagedTable.matchingRowCount.value).toBe(4)
    })

    it('says when nothing matches, with a text or a slot', () => {
      expect(mountTable({ searchQuery: 'nothing' }).appRoot.querySelector('tbody td')?.textContent?.trim()).toBe(
        'No results',
      )
      const emptyTable = mountTable({ rows: [] }, { empty: () => [h('span', 'No transactions yet')] })

      expect(emptyTable.appRoot.querySelector('tbody td')?.textContent).toBe('No transactions yet')
    })
  })

  describe('loading', () => {
    it('shows skeleton rows when nothing is loaded yet, and a spinner over loaded rows', () => {
      const emptyTable = mountTable({ rows: [], loading: true, loadingRowCount: 3 })

      expect(emptyTable.findBodyRows()).toHaveLength(3)
      expect(emptyTable.appRoot.querySelector('table')?.getAttribute('aria-busy')).toBe('true')

      const loadedTable = mountTable({ loading: true })

      expect(loadedTable.appRoot.querySelector('[role="status"]')?.getAttribute('aria-label')).toBe('Loading')
      expect(loadedTable.appRoot.querySelector('tbody')?.className).toContain('opacity-50')
    })
  })

  describe('rows', () => {
    it('emits row clicks with the row, but not from controls inside the row', async () => {
      const { tableEvents, findBodyRows, findCheckboxes } = mountTable({ selectable: true })

      ;(findBodyRows()[1]?.children[2] as HTMLElement).click()
      findCheckboxes()[1]?.click()
      await flushVueUpdates()

      expect(tableEvents.rowClick).toHaveBeenCalledTimes(1)
      expect(tableEvents.rowClick.mock.calls[0]?.[0]).toEqual(transactions[1])
      expect(tableEvents.cellClick.mock.calls[0]?.[0]).toMatchObject({ row: transactions[1], value: '2026-11-21' })
    })

    it('gives rows a fixed height and cuts long texts', () => {
      const { findBodyRows, appRoot } = mountTable({
        rowHeight: 40,
        columns: [{ key: 'merchant', label: 'Merchant', maxWidth: '6rem' }],
      })

      expect(findBodyRows()[0]?.getAttribute('style')).toContain('height: 40px')
      expect(appRoot.querySelector('tbody td')?.className).toContain('py-0')
      expect(appRoot.querySelector<HTMLElement>('tbody td span')?.style.maxWidth).toBe('6rem')
    })

    it('colors rows and warns about rows that share a key', () => {
      const consoleWarning = vi.spyOn(console, 'warn').mockImplementation(() => {})
      const { findBodyRows } = mountTable({
        rows: [...transactions, { ...transactions[0]! }],
        rowColor: (transaction) => (transaction.amount > 0 ? 'success' : undefined),
      })

      expect(findBodyRows()[1]?.className).toContain('bg-green-500/8')
      expect(consoleWarning).toHaveBeenCalledWith(expect.stringContaining('share the key "txn-1"'))
    })
  })
})

describe('KTable structure', () => {
  function mountStructuredTable(tableProps: Record<string, unknown> = {}, tableSlots: Partial<Slots> = {}) {
    const expandedRows = ref<TableRowKey[]>([])
    const collapsedGroups = ref<string[]>([])
    const appRoot = document.createElement('div')
    document.body.append(appRoot)

    const app = createApp({
      render: () =>
        h(
          KTable as Component,
          {
            'columns': transactionColumns,
            'rows': transactions,
            'caption': 'Recent transactions',
            'locale': 'en-US',
            ...tableProps,
            'expandedRows': expandedRows.value,
            'onUpdate:expandedRows': (nextExpandedRows: TableRowKey[]) => {
              expandedRows.value = nextExpandedRows
            },
            'collapsedGroups': collapsedGroups.value,
            'onUpdate:collapsedGroups': (nextCollapsedGroups: string[]) => {
              collapsedGroups.value = nextCollapsedGroups
            },
          },
          tableSlots,
        ),
    })
    app.mount(appRoot)
    mountedApps.push(app)

    return {
      expandedRows,
      collapsedGroups,
      appRoot,
      findButton: (buttonLabel: string) =>
        [...appRoot.querySelectorAll<HTMLButtonElement>('tbody button')].find(
          (tableButton) =>
            tableButton.textContent?.trim() === buttonLabel || tableButton.getAttribute('aria-label') === buttonLabel,
        ),
      readFirstColumn: () =>
        [...appRoot.querySelectorAll('tbody tr')].map((bodyRow) =>
          bodyRow.querySelector('td, th')?.textContent?.trim(),
        ),
    }
  }

  describe('row details', () => {
    it('adds a toggle that opens the details of a row under it', async () => {
      const { expandedRows, appRoot, findButton } = mountStructuredTable(
        {},
        { expanded: ({ row }: { row: Transaction }) => [h('p', `Details of ${row.merchant}`)] },
      )

      expect(appRoot.querySelectorAll('thead th')).toHaveLength(4)
      expect(appRoot.querySelector('thead th .sr-only')?.textContent).toBe('Details')

      const toggleButton = findButton('Show details for Acme Corp')!
      toggleButton.click()
      await flushVueUpdates()

      const detailsRow = appRoot.querySelector('tbody tr[id]')

      expect(expandedRows.value).toEqual(['txn-2'])
      expect(detailsRow?.textContent).toBe('Details of Acme Corp')
      expect(findButton('Hide details for Acme Corp')?.getAttribute('aria-controls')).toBe(detailsRow?.id)
      expect(findButton('Hide details for Acme Corp')?.getAttribute('aria-expanded')).toBe('true')
    })
  })

  describe('groups', () => {
    const groupedColumns: TableColumn<Transaction>[] = [
      { key: 'merchant', label: 'Merchant' },
      { key: 'category', label: 'Category', format: (category) => String(category).toUpperCase() },
      { key: 'amount', label: 'Amount', type: 'decimal', aggregate: 'sum' },
    ]

    it('groups rows by a column, with a label, a count and totals', () => {
      const { appRoot } = mountStructuredTable({ columns: groupedColumns, groupBy: 'category' })
      const groupHeaders = [...appRoot.querySelectorAll('tbody th[scope="rowgroup"]')]

      expect(appRoot.querySelectorAll('tbody')).toHaveLength(3)
      expect(groupHeaders.map((groupHeader) => groupHeader.textContent?.replace(/\s+/g, ' ').trim())).toEqual([
        'FOOD 2',
        'SALARY 1',
        'SUBSCRIPTIONS 1',
      ])
      expect(appRoot.querySelector('tbody tr td:last-child')?.textContent?.trim()).toBe('-22.17')
    })

    it('collapses a group and names it with a function of your own', async () => {
      const { collapsedGroups, appRoot, findButton } = mountStructuredTable({
        columns: groupedColumns,
        groupBy: 'category',
        groupLabel: (category: unknown, categoryRows: Transaction[]) => `${String(category)} (${categoryRows.length})`,
      })

      findButton('Collapse food (2)')?.click()
      await flushVueUpdates()

      expect(collapsedGroups.value).toEqual(['food'])
      expect(appRoot.querySelectorAll('tbody')[0]?.querySelectorAll('tr')).toHaveLength(1)
    })
  })

  describe('tree', () => {
    interface Account {
      id: string
      name: string
      balance: number
      children?: Account[]
    }

    const accounts: Account[] = [
      {
        id: 'assets',
        name: 'Assets',
        balance: 12000,
        children: [
          { id: 'checking', name: 'Checking', balance: 2000 },
          {
            id: 'savings',
            name: 'Savings',
            balance: 10000,
            children: [{ id: 'holiday-fund', name: 'Holiday fund', balance: 1500 }],
          },
        ],
      },
      { id: 'liabilities', name: 'Liabilities', balance: -800 },
    ]

    const accountColumns: TableColumn<Account>[] = [
      { key: 'name', label: 'Name' },
      { key: 'balance', label: 'Balance', type: 'number', sortable: true },
    ]

    it('shows children under an expanded row, indented one level deeper', async () => {
      const { expandedRows, appRoot, findButton, readFirstColumn } = mountStructuredTable({
        columns: accountColumns,
        rows: accounts,
      })

      expect(readFirstColumn()).toEqual(['Assets', 'Liabilities'])

      findButton('Expand Assets')?.click()
      await flushVueUpdates()

      expect(expandedRows.value).toEqual(['assets'])
      expect(readFirstColumn()).toEqual(['Assets', 'Checking', 'Savings', 'Liabilities'])
      expect(appRoot.querySelectorAll<HTMLElement>('tbody td span[style]')[1]?.style.paddingInlineStart).toBe('1.5rem')
    })

    it('opens the rows that lead to a child found by the search, and sorts children too', async () => {
      const searchedTable = mountStructuredTable({ columns: accountColumns, rows: accounts, searchQuery: 'holiday' })

      expect(searchedTable.readFirstColumn()).toEqual(['Assets', 'Checking', 'Savings', 'Holiday fund'])

      const sortedTable = mountStructuredTable({
        columns: accountColumns,
        rows: accounts,
        sort: [{ key: 'balance', direction: 'descending' }],
      })
      sortedTable.findButton('Expand Assets')?.click()
      await flushVueUpdates()

      expect(sortedTable.readFirstColumn()).toEqual(['Assets', 'Savings', 'Checking', 'Liabilities'])
    })
  })
})

describe('KTable pages with filters written in the template', () => {
  it('keeps the asked page when the parent renders again with an equal filter object', async () => {
    const page = ref(1)
    const categoryFilter = ref<string>()
    const appRoot = document.createElement('div')
    document.body.append(appRoot)

    const app = createApp({
      render: () =>
        h(KTable as Component, {
          'columns': transactionColumns,
          'rows': transactions,
          'caption': 'Recent transactions',
          'rowsPerPage': 2,
          'columnFilters': { category: categoryFilter.value },
          'page': page.value,
          'onUpdate:page': (nextPage: number) => {
            page.value = nextPage
          },
        }),
    })
    app.mount(appRoot)
    mountedApps.push(app)

    page.value = 2
    await flushVueUpdates()

    expect(page.value).toBe(2)
    expect(appRoot.querySelector('tbody td')?.textContent?.trim()).toBe('Streamly')

    categoryFilter.value = 'food'
    await flushVueUpdates()

    expect(page.value).toBe(1)
  })
})
