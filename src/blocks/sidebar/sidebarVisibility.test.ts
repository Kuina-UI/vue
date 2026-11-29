import { ChartColumn, LayoutGrid, Receipt, Users } from '@lucide/vue'
import { describe, expect, it } from 'vitest'
import type { SidebarGroup } from './Sidebar.vue'
import { keepVisibleSidebarGroups } from './sidebarVisibility'

function readShownLabels(sidebarGroups: SidebarGroup[]) {
  return keepVisibleSidebarGroups(sidebarGroups).map((visibleGroup) => ({
    group: visibleGroup.sidebarGroup.label,
    links: visibleGroup.visibleItems.map((visibleItem) => ({
      label: visibleItem.sidebarItem.label,
      subLinks: visibleItem.visibleSubLinks.map((sidebarSubLink) => sidebarSubLink.label),
    })),
  }))
}

describe('keepVisibleSidebarGroups', () => {
  it('shows everything that is not set to visible: false', () => {
    expect(
      readShownLabels([
        {
          label: 'Dashboards',
          items: [
            { label: 'Overview', icon: LayoutGrid, visible: true },
            { label: 'Bills', icon: Receipt, visible: false },
          ],
        },
        { label: 'Administration', visible: false, items: [{ label: 'Users', icon: Users }] },
      ]),
    ).toEqual([{ group: 'Dashboards', links: [{ label: 'Overview', subLinks: [] }] }])
  })

  it('hides a link whose sub-links are all hidden, and a group whose links are all hidden', () => {
    expect(
      readShownLabels([
        { label: 'Planning', items: [{ label: 'Funds', icon: Receipt, visible: false }] },
        {
          label: 'Analytics',
          items: [
            { label: 'Reports', icon: ChartColumn, items: [{ label: 'Taxes', visible: false }] },
            {
              label: 'Exports',
              icon: ChartColumn,
              items: [{ label: 'CSV' }, { label: 'PDF', visible: false }],
            },
          ],
        },
      ]),
    ).toEqual([{ group: 'Analytics', links: [{ label: 'Exports', subLinks: ['CSV'] }] }])
  })

  it('keeps the key of each link when the links before it are hidden', () => {
    const [visibleGroup] = keepVisibleSidebarGroups([
      {
        items: [
          { label: 'Overview', icon: LayoutGrid, visible: false },
          { label: 'Reports', icon: ChartColumn, items: [{ label: 'Taxes' }] },
        ],
      },
    ])

    expect(visibleGroup!.visibleItems[0]!.sidebarItemKey).toBe('0-1')
  })
})
