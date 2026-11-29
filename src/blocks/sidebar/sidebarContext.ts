import { type Component, inject, type InjectionKey, type Ref } from 'vue'
import type { ClassNameValue } from '../../shared/utils/tv'
import type { SidebarSubLink } from './Sidebar.vue'
import type { sidebarTheme, SidebarSlotName } from './sidebar.theme'
import type { VisibleSidebarGroup } from './sidebarVisibility'

export interface SidebarContext {
  sidebarSlots: Readonly<Ref<ReturnType<typeof sidebarTheme>>>
  sidebarUi: Readonly<Ref<Partial<Record<SidebarSlotName, ClassNameValue>> | undefined>>
  visibleSidebarGroups: Readonly<Ref<VisibleSidebarGroup[]>>
  isSubLinkListExpanded: (sidebarItemKey: string) => boolean
  toggleSubLinkList: (sidebarItemKey: string) => void
  isSidebarLinkActive: (sidebarLink: SidebarSubLink) => boolean
  resolveSidebarLinkElement: (sidebarLink: SidebarSubLink) => SidebarLinkElement
}

export interface SidebarLinkElement {
  tag: string | Component
  attributes: Record<string, unknown>
}

export const sidebarContextKey: InjectionKey<SidebarContext> = Symbol('sidebarContext')

/** Read what a sidebar shares with the copies of its content and with its links. */
export function useSidebarContext() {
  const sidebarContext = inject(sidebarContextKey)

  if (!sidebarContext) throw new Error('[Kuina UI] A sidebar part was used outside of KSidebar.')

  return sidebarContext
}
