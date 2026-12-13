import type { ShortcutDefinitions } from '../../shared/types/shortcut'
import type { MenuEntry, MenuGroup, MenuHeader, MenuItem, MenuSeparator } from './Menu.vue'

export function isMenuSeparator(menuEntry: MenuEntry): menuEntry is MenuSeparator {
  return 'separator' in menuEntry
}

export function isMenuGroup(menuEntry: MenuEntry): menuEntry is MenuGroup {
  return 'items' in menuEntry
}

export function isMenuHeader(menuEntry: MenuEntry): menuEntry is MenuHeader {
  return 'readOnly' in menuEntry
}

export function isMenuItem(menuEntry: MenuEntry): menuEntry is MenuItem {
  return !isMenuSeparator(menuEntry) && !isMenuGroup(menuEntry) && !isMenuHeader(menuEntry)
}

/** Tell whether the entries hold at least one item, alone or in a group. */
export function hasMenuItems(menuEntries: MenuEntry[]): boolean {
  return menuEntries.some((menuEntry) => isMenuItem(menuEntry) || isMenuGroup(menuEntry))
}

function isShown(menuEntry: MenuItem | MenuGroup) {
  return menuEntry.visible !== false
}

function keepsEveryEntry<KeptEntry>(givenEntries: KeptEntry[], keptEntries: KeptEntry[]) {
  return (
    keptEntries.length === givenEntries.length &&
    keptEntries.every((keptEntry, entryIndex) => keptEntry === givenEntries[entryIndex])
  )
}

function keepVisibleMenuItem(menuItem: MenuItem): MenuItem[] {
  if (!isShown(menuItem)) return []
  if (!menuItem.submenu) return [menuItem]

  const visibleSubmenuEntries = keepVisibleMenuEntries(menuItem.submenu)

  if (visibleSubmenuEntries === menuItem.submenu) return [menuItem]

  return hasMenuItems(visibleSubmenuEntries) ? [{ ...menuItem, submenu: visibleSubmenuEntries }] : []
}

function keepVisibleMenuGroup(menuGroup: MenuGroup): MenuGroup[] {
  if (!isShown(menuGroup)) return []

  const visibleGroupItems = menuGroup.items.flatMap(keepVisibleMenuItem)

  if (keepsEveryEntry(menuGroup.items, visibleGroupItems)) return [menuGroup]

  return visibleGroupItems.length > 0 ? [{ ...menuGroup, items: visibleGroupItems }] : []
}

/** Drop the separators that hidden entries left at an edge of the menu or next to another separator. */
function removeStrandedSeparators(menuEntries: MenuEntry[]): MenuEntry[] {
  const entriesWithoutLeadingOrDoubledSeparators = menuEntries.reduce<MenuEntry[]>((keptEntries, menuEntry) => {
    const previousEntry = keptEntries[keptEntries.length - 1]
    const isStrandedSeparator = isMenuSeparator(menuEntry) && (!previousEntry || isMenuSeparator(previousEntry))

    return isStrandedSeparator ? keptEntries : [...keptEntries, menuEntry]
  }, [])
  const lastEntry = entriesWithoutLeadingOrDoubledSeparators[entriesWithoutLeadingOrDoubledSeparators.length - 1]

  return lastEntry && isMenuSeparator(lastEntry)
    ? entriesWithoutLeadingOrDoubledSeparators.slice(0, -1)
    : entriesWithoutLeadingOrDoubledSeparators
}

/** Keep the entries to show: an item or group whose `visible` is false goes, with a group or submenu it leaves empty and a separator it strands. Without hidden entries, the same entries come back untouched. */
export function keepVisibleMenuEntries(menuEntries: MenuEntry[]): MenuEntry[] {
  const visibleMenuEntries = menuEntries.flatMap((menuEntry): MenuEntry[] => {
    if (isMenuGroup(menuEntry)) return keepVisibleMenuGroup(menuEntry)
    if (isMenuItem(menuEntry)) return keepVisibleMenuItem(menuEntry)
    return [menuEntry]
  })

  return keepsEveryEntry(menuEntries, visibleMenuEntries) ? menuEntries : removeStrandedSeparators(visibleMenuEntries)
}

/** List every selectable item of a menu, including the ones in groups and submenus. */
export function collectMenuItems(menuEntries: MenuEntry[]): MenuItem[] {
  return menuEntries.flatMap((menuEntry) => {
    if (isMenuGroup(menuEntry)) return collectMenuItems(menuEntry.items)
    if (!isMenuItem(menuEntry)) return []
    return [menuEntry, ...collectMenuItems(menuEntry.submenu ?? [])]
  })
}

/** Turn the shortcuts shown in menu items into shortcuts for useShortcuts, so pressing one selects its item. */
export function extractMenuShortcuts(menuEntries: MenuEntry[]): ShortcutDefinitions {
  const shortcutDefinitions: ShortcutDefinitions = {}

  for (const menuItem of collectMenuItems(keepVisibleMenuEntries(menuEntries))) {
    const selectMenuItem = menuItem.onSelect

    if (!menuItem.shortcut || menuItem.disabled || !selectMenuItem) continue

    shortcutDefinitions[menuItem.shortcut] = (keyboardEvent) => selectMenuItem(keyboardEvent)
  }

  return shortcutDefinitions
}
