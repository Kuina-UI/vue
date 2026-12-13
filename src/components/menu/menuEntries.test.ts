import { describe, expect, it, vi } from 'vitest'
import type { MenuEntry } from './Menu.vue'
import { collectMenuItems, extractMenuShortcuts, keepVisibleMenuEntries } from './menuEntries'

function createTransactionEntries() {
  const editTransaction = vi.fn()
  const moveToHousehold = vi.fn()
  const showPending = vi.fn()
  const deleteTransaction = vi.fn()

  const menuEntries: MenuEntry[] = [
    { label: 'Avery Collins', readOnly: true },
    { label: 'Edit', shortcut: 'mod+e', onSelect: editTransaction },
    { separator: true },
    { label: 'Move to', submenu: [{ label: 'Household', shortcut: 'mod+1', onSelect: moveToHousehold }] },
    { label: 'Show', items: [{ label: 'Pending', type: 'checkbox', shortcut: 'mod+p', onSelect: showPending }] },
    { label: 'Duplicate', shortcut: 'mod+d' },
    { label: 'Delete', shortcut: 'mod+backspace', disabled: true, onSelect: deleteTransaction },
  ]

  return { menuEntries, editTransaction, moveToHousehold, showPending }
}

describe('collectMenuItems', () => {
  it('lists the items, including the ones in groups and submenus, without headings or separators', () => {
    const { menuEntries } = createTransactionEntries()

    expect(collectMenuItems(menuEntries).map((menuItem) => menuItem.label)).toEqual([
      'Edit',
      'Move to',
      'Household',
      'Pending',
      'Duplicate',
      'Delete',
    ])
  })
})

describe('keepVisibleMenuEntries', () => {
  it('gives back the very same entries when none is hidden, separators and empty groups included', () => {
    const menuEntries: MenuEntry[] = [
      { separator: true },
      { label: 'Edit' },
      { separator: true },
      { separator: true },
      { label: 'Show', items: [] },
      { label: 'Move to', submenu: [] },
      { separator: true },
    ]

    expect(keepVisibleMenuEntries(menuEntries)).toBe(menuEntries)
  })

  it('leaves out the hidden items and the separators they leave at an edge or next to another', () => {
    const menuEntries: MenuEntry[] = [
      { label: 'Edit', visible: false },
      { separator: true },
      { label: 'Duplicate' },
      { separator: true },
      { label: 'Archive', visible: false },
      { separator: true },
      { label: 'Export' },
      { separator: true },
      { label: 'Delete', visible: false },
    ]

    expect(keepVisibleMenuEntries(menuEntries)).toEqual([{ label: 'Duplicate' }, { separator: true }, { label: 'Export' }])
  })

  it('leaves out a hidden group, and a group or submenu whose items are all hidden', () => {
    const menuEntries: MenuEntry[] = [
      { label: 'Edit' },
      { label: 'Sort by', visible: false, items: [{ label: 'Newest first' }] },
      { label: 'Show', items: [{ label: 'Pending', visible: false }] },
      { label: 'Move to', submenu: [{ label: 'Household', visible: false }] },
      { label: 'Copy to', submenu: [{ label: 'Household' }, { label: 'Business', visible: false }] },
    ]

    expect(keepVisibleMenuEntries(menuEntries)).toEqual([
      { label: 'Edit' },
      { label: 'Copy to', submenu: [{ label: 'Household' }] },
    ])
  })
})

describe('extractMenuShortcuts', () => {
  it('ignores the shortcut of a hidden item', () => {
    const menuEntries: MenuEntry[] = [
      { label: 'Edit', shortcut: 'mod+e', onSelect: vi.fn() },
      { label: 'Delete', shortcut: 'mod+backspace', visible: false, onSelect: vi.fn() },
    ]

    expect(Object.keys(extractMenuShortcuts(menuEntries))).toEqual(['mod+e'])
  })

  it('keeps the shortcuts of enabled items that do something when selected', () => {
    const { menuEntries } = createTransactionEntries()

    expect(Object.keys(extractMenuShortcuts(menuEntries))).toEqual(['mod+e', 'mod+1', 'mod+p'])
  })

  it('selects the item when its shortcut runs, passing the keyboard event', () => {
    const { menuEntries, moveToHousehold } = createTransactionEntries()
    const keyboardEvent = new KeyboardEvent('keydown', { key: '1', ctrlKey: true })
    const moveToHouseholdShortcut = extractMenuShortcuts(menuEntries)['mod+1']

    if (typeof moveToHouseholdShortcut === 'function') moveToHouseholdShortcut(keyboardEvent, { shortcut: 'mod+1' })

    expect(moveToHousehold).toHaveBeenCalledWith(keyboardEvent)
  })
})
