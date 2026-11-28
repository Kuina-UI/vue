import { describe, expect, it } from 'vitest'
import { filterTableRows } from './tableRows'
import { flattenTableRows, hasMatchingDescendant, readRowChildren } from './tableTree'

interface Account {
  id: string
  name: string
  children?: Account[]
}

const accounts: Account[] = [
  {
    id: 'assets',
    name: 'Assets',
    children: [
      { id: 'checking', name: 'Checking' },
      { id: 'savings', name: 'Savings', children: [{ id: 'holiday-fund', name: 'Holiday fund' }] },
    ],
  },
  { id: 'liabilities', name: 'Liabilities', children: [{ id: 'credit-card', name: 'Credit card' }] },
]

function listShownAccounts(expandedAccountIds: string[]) {
  return flattenTableRows(accounts, {
    childrenKey: 'children',
    isRowExpanded: (account) => expandedAccountIds.includes(account.id),
  }).map((displayRow) => `${'  '.repeat(displayRow.depth)}${displayRow.row.name}${displayRow.hasChildren ? ' +' : ''}`)
}

describe('flattenTableRows', () => {
  it('shows the children of expanded rows only, one level deeper', () => {
    expect(listShownAccounts([])).toEqual(['Assets +', 'Liabilities +'])
    expect(listShownAccounts(['assets', 'savings'])).toEqual([
      'Assets +',
      '  Checking',
      '  Savings +',
      '    Holiday fund',
      'Liabilities +',
    ])
  })

  it('orders child rows with the given order, like the sort of the table', () => {
    const shownNames = flattenTableRows(accounts, {
      childrenKey: 'children',
      isRowExpanded: () => true,
      orderChildRows: (childAccounts) => [...childAccounts].reverse(),
    }).map((displayRow) => displayRow.row.name)

    expect(shownNames.slice(0, 4)).toEqual(['Assets', 'Savings', 'Holiday fund', 'Checking'])
  })
})

describe('tree search', () => {
  it('reads children and finds matches deep in the tree', () => {
    expect(readRowChildren(accounts[0], 'children')).toHaveLength(2)
    expect(readRowChildren(accounts[0], undefined)).toEqual([])
    expect(hasMatchingDescendant(accounts[0]!, 'children', (account) => account.name === 'Holiday fund')).toBe(true)
  })

  it('keeps a parent whose child matches the search', () => {
    const matchingAccounts = filterTableRows(accounts, {
      columns: [{ key: 'name' }],
      searchQuery: 'holiday',
      childrenKey: 'children',
    })

    expect(matchingAccounts.map((account) => account.name)).toEqual(['Assets'])
  })
})
