import type { SidebarGroup, SidebarItem, SidebarSubLink } from './Sidebar.vue'

export interface VisibleSidebarItem {
  sidebarItem: SidebarItem
  sidebarItemKey: string
  visibleSubLinks: SidebarSubLink[]
}

export interface VisibleSidebarGroup {
  sidebarGroup: SidebarGroup
  groupKey: string
  visibleItems: VisibleSidebarItem[]
}

function isShown(sidebarEntry: { visible?: boolean }) {
  return sidebarEntry.visible !== false
}

/** Keep the groups, links and sub-links to show, with keys that stay the same when others hide. */
export function keepVisibleSidebarGroups(sidebarGroups: SidebarGroup[]): VisibleSidebarGroup[] {
  return sidebarGroups.flatMap((sidebarGroup, groupIndex) => {
    if (!isShown(sidebarGroup)) return []

    const visibleItems = sidebarGroup.items.flatMap((sidebarItem, itemIndex) => {
      if (!isShown(sidebarItem)) return []

      const visibleSubLinks = (sidebarItem.items ?? []).filter(isShown)

      if (sidebarItem.items?.length && visibleSubLinks.length === 0) return []

      return [{ sidebarItem, sidebarItemKey: `${groupIndex}-${itemIndex}`, visibleSubLinks }]
    })

    return visibleItems.length > 0 ? [{ sidebarGroup, groupKey: String(groupIndex), visibleItems }] : []
  })
}
